/**
 * Message event handlers:
 *  - Deleted message tracking (anti-delete / history)
 *  - View-once media interception and saving
 *  - Auto-view / auto-like status messages
 * EDUCATIONAL PURPOSE ONLY.
 */

import { WASocket, WAMessage, downloadMediaMessage } from "@whiskeysockets/baileys";
import { getSettings, logDeletedMessage, logViewOnce, incrementMsgStat } from "../store.js";
import { logger } from "../../lib/logger.js";
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { BOT_CONFIG } from "../config.js";
import { pushSSE } from "../state.js";

// In-memory cache: msgId → WAMessage (for deleted-msg recovery)
const msgCache = new Map<string, WAMessage>();
const MAX_CACHE = 500;

function cacheMsg(msg: WAMessage) {
  if (msg.key?.id) {
    msgCache.set(msg.key.id, msg);
    if (msgCache.size > MAX_CACHE) {
      const oldest = msgCache.keys().next().value;
      if (oldest) msgCache.delete(oldest);
    }
  }
}

function getBodyText(msg: WAMessage): string {
  const m = msg.message;
  if (!m) return "";
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ""
  );
}

function getMediaType(msg: WAMessage): string | null {
  const m = msg.message;
  if (!m) return null;
  if (m.imageMessage) return "image";
  if (m.videoMessage) return "video";
  if (m.audioMessage) return "audio";
  if (m.documentMessage) return "document";
  if (m.stickerMessage) return "sticker";
  return null;
}

/** Save a buffer to the viewonce data directory, return path */
function saveViewOnceToDisk(buffer: Buffer, ext: string): string {
  const dir = join(BOT_CONFIG.dataDir, "viewonce");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const fullPath = join(dir, filename);
  writeFileSync(fullPath, buffer);
  return fullPath;
}

export function registerMessageEvents(sock: WASocket) {

  // ── Cache all incoming messages ────────────────────────────────────────────
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;
    for (const msg of messages) {
      if (!msg.key?.id) continue;
      cacheMsg(msg);
      if (!msg.key.fromMe) incrementMsgStat(false);

      // ── View-Once interception ──────────────────────────────────────────
      const m = msg.message;
      const viewOnceMsg = m?.viewOnceMessage?.message || m?.viewOnceMessageV2?.message || m?.viewOnceMessageV2Extension?.message;
      if (viewOnceMsg) {
        const from = msg.key.remoteJid || "";
        const sender = (msg.key.remoteJid?.endsWith("@g.us") ? msg.key.participant : msg.key.remoteJid) || "";
        const senderName = msg.pushName || sender.split("@")[0];

        let mediaType = "unknown";
        let ext = "bin";
        if (viewOnceMsg.imageMessage) { mediaType = "image"; ext = "jpg"; }
        else if (viewOnceMsg.videoMessage) { mediaType = "video"; ext = "mp4"; }
        else if (viewOnceMsg.audioMessage) { mediaType = "audio"; ext = "ogg"; }

        try {
          // Wrap as a standalone message so downloadMediaMessage can fetch it
          const fakeMsg: WAMessage = {
            key: msg.key,
            message: viewOnceMsg,
            messageTimestamp: msg.messageTimestamp,
          };
          const buffer = await downloadMediaMessage(fakeMsg, "buffer", {}, {
            logger: undefined as any,
            reuploadRequest: sock.updateMediaMessage,
          }) as Buffer;

          const savedPath = saveViewOnceToDisk(buffer, ext);
          logViewOnce({ id: msg.key.id!, from, sender, senderName, mediaType, savedPath, timestamp: Date.now() });

          logger.info({ sender, mediaType }, "View-once media saved");

          // Forward to owner DM if enabled
          const { getGroupSettings } = await import("../store.js");
          const gs = from.endsWith("@g.us") ? getGroupSettings(from) : null;
          if (gs?.saveViewOnce || !from.endsWith("@g.us")) {
            const ownerJid = BOT_CONFIG.ownerNumber + "@s.whatsapp.net";
            const caption = `👁️ *View-Once Media Saved*\n\n📍 From: ${from}\n👤 Sender: @${sender.split("@")[0]}\n📂 Type: ${mediaType}`;
            if (mediaType === "image") {
              await sock.sendMessage(ownerJid, { image: buffer, caption }).catch(() => {});
            } else if (mediaType === "video") {
              await sock.sendMessage(ownerJid, { video: buffer, caption, mimetype: "video/mp4" }).catch(() => {});
            }
          }
        } catch (e) {
          logger.warn({ err: e }, "Failed to save view-once media");
        }
      }

      // ── Auto-view / auto-like status ─────────────────────────────────────
      if (msg.key.remoteJid === "status@broadcast" && !msg.key.fromMe) {
        const settings = getSettings();
        if (settings.autoViewStatus) {
          sock.readMessages([msg.key]).catch(() => {});
        }
        if (settings.autoLikeStatus) {
          const statusSender = msg.key.participant || msg.key.remoteJid || "";
          sock.sendMessage(statusSender, { react: { text: "❤️", key: msg.key } }).catch(() => {});
        }
      }
    }
  });

  // ── Detect and log deleted messages ─────────────────────────────────────────
  sock.ev.on("messages.delete", (item) => {
    try {
      if (!("keys" in item)) return;
      for (const key of item.keys) {
        if (!key.id) continue;
        const cached = msgCache.get(key.id);
        if (!cached) continue;

        const from = key.remoteJid || "";
        const sender = (from.endsWith("@g.us") ? key.participant : from) || from;
        const text = getBodyText(cached);
        const mediaType = getMediaType(cached);
        const senderName = cached.pushName || sender.split("@")[0];

        const entry = {
          id: key.id,
          from,
          sender,
          senderName,
          text: text || (mediaType ? `[${mediaType}]` : "[unknown]"),
          mediaType,
          timestamp: Number(cached.messageTimestamp || 0) * 1000,
          deletedAt: Date.now(),
        };

        logDeletedMessage(entry);
        pushSSE("deleted_message", entry);
        logger.info({ sender, from }, "Deleted message logged");
      }
    } catch (e) {
      logger.error({ err: e }, "Error processing deleted message");
    }
  });
}
