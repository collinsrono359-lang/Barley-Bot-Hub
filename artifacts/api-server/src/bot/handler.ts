/**
 * Central message handler — routes commands and applies group protection.
 * EDUCATIONAL PURPOSE ONLY — Do not use for illegal activities.
 */

import { WASocket, WAMessage, GroupMetadata } from "@whiskeysockets/baileys";
import {
  getSettings, getBanned, getCustomReplies, addXP,
  getGroupSettings, saveGroupSettings, addWarn, resetWarns, incrementMsgStat
} from "./store.js";
import { getBodyText, getMentions, getQuotedMsg } from "./utils/helpers.js";
import { mainMenu, getMenuByName } from "./menu.js";
import { getCommand } from "./commands/index.js";
import { BOT_CONFIG, OWNER } from "./config.js";
import { logger } from "../lib/logger.js";

export interface CommandContext {
  sock: WASocket;
  msg: WAMessage;
  from: string;
  sender: string;
  body: string;
  args: string[];
  pushName: string;
  isGroup: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isBotAdmin: boolean;
  quoted: WAMessage | null;
  prefix: string;
  command: string;
  mentionedJids: string[];
  reply: (text: string) => Promise<void>;
  react: (emoji: string) => Promise<void>;
  sendImage: (buffer: Buffer, caption?: string) => Promise<void>;
  sendAudio: (buffer: Buffer) => Promise<void>;
  sendVideo: (buffer: Buffer, caption?: string) => Promise<void>;
  sendSticker: (buffer: Buffer) => Promise<void>;
}

const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|chat\.whatsapp\.com\/[^\s]+)/gi;

function getMediaTypeFromMsg(msg: WAMessage): string | null {
  const m = msg.message;
  if (!m) return null;
  if (m.imageMessage) return "image";
  if (m.videoMessage) return "video";
  if (m.audioMessage) return "audio";
  if (m.documentMessage) return "document";
  if (m.stickerMessage) return "sticker";
  return null;
}

export async function handleMessage(sock: WASocket, msg: WAMessage) {
  try {
    if (!msg.message) return;
    if (msg.key.fromMe) return;

    const from = msg.key.remoteJid!;
    if (!from || from === "status@broadcast") return;

    const isGroup = from.endsWith("@g.us");
    const sender = isGroup ? (msg.key.participant || "") : from;
    if (!sender) return;

    const settings = getSettings();
    const banned = getBanned();
    if (banned.includes(sender)) return;

    const body = getBodyText(msg);
    const pushName = msg.pushName || sender.split("@")[0];
    const prefix = settings.prefix;

    // ── XP gain on every message ──────────────────────────────────────────
    const xpGain = Math.floor(Math.random() * 11) + 5;
    const { leveled, newLevel } = addXP(sender, pushName, xpGain);
    if (leveled) {
      sock.sendMessage(from, {
        text: `🎉 *Level Up!*\n\n@${sender.split("@")[0]} reached *Level ${newLevel}*! 🏆`,
        mentions: [sender],
      }).catch(() => {});
    }

    incrementMsgStat(false);

    // ── Group protection ──────────────────────────────────────────────────
    let isAdmin = false;
    let isBotAdmin = false;

    if (isGroup) {
      let meta: GroupMetadata | null = null;
      try {
        meta = await sock.groupMetadata(from);
        const admins = meta.participants.filter(p => p.admin).map(p => p.id);
        isAdmin = admins.includes(sender);
        const botId = sock.user?.id?.split(":")[0] + "@s.whatsapp.net" || "";
        isBotAdmin = admins.some(a => a.startsWith(botId.split("@")[0]));
      } catch {}

      const gs = getGroupSettings(from);

      // Anti-link
      if (gs.antiLink && !isAdmin && body) {
        URL_REGEX.lastIndex = 0;
        if (URL_REGEX.test(body)) {
          await sock.sendMessage(from, { delete: msg.key }).catch(() => {});
          const entry = addWarn(from, sender, "Sent a link");
          const limit = gs.warnLimit || 3;
          if (entry.count >= limit && limit > 0 && isBotAdmin) {
            await sock.groupParticipantsUpdate(from, [sender], "remove").catch(() => {});
            resetWarns(from, sender);
            await sock.sendMessage(from, {
              text: `⛔ *@${sender.split("@")[0]} kicked* — reached ${limit} warnings (link sending).`,
              mentions: [sender],
            }).catch(() => {});
          } else {
            await sock.sendMessage(from, {
              text: `🔗 *Link removed!*\n@${sender.split("@")[0]}, links are not allowed here.\nWarning *${entry.count}/${limit}*.`,
              mentions: [sender],
            }).catch(() => {});
          }
          return;
        }
      }

      // Anti-media
      if (gs.antiMedia && !isAdmin && isBotAdmin) {
        const mediaType = getMediaTypeFromMsg(msg);
        if (mediaType && gs.antiMediaTypes.includes(mediaType)) {
          await sock.sendMessage(from, { delete: msg.key }).catch(() => {});
          const entry = addWarn(from, sender, `Sent ${mediaType}`);
          const limit = gs.warnLimit || 3;
          if (entry.count >= limit && limit > 0) {
            await sock.groupParticipantsUpdate(from, [sender], "remove").catch(() => {});
            resetWarns(from, sender);
            await sock.sendMessage(from, {
              text: `⛔ *@${sender.split("@")[0]} kicked* — media not allowed (reached ${limit} warnings).`,
              mentions: [sender],
            }).catch(() => {});
          } else {
            await sock.sendMessage(from, {
              text: `🚫 *Media deleted!*\n@${sender.split("@")[0]}, ${mediaType} is not allowed here.\nWarning *${entry.count}/${limit}*.`,
              mentions: [sender],
            }).catch(() => {});
          }
          return;
        }
      }
    }

    // ── Auto-reply triggers ───────────────────────────────────────────────
    if (settings.autoReply && body) {
      const customReplies = getCustomReplies();
      const lower = body.toLowerCase();
      const trigger = Object.keys(customReplies).find(k => lower.includes(k));
      if (trigger) {
        await sock.sendMessage(from, { text: customReplies[trigger] }, { quoted: msg });
        return;
      }
    }

    // ── Commands ──────────────────────────────────────────────────────────
    if (!body.startsWith(prefix)) return;

    const parts = body.slice(prefix.length).trim().split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    const isOwner = sender.includes(BOT_CONFIG.ownerNumber) || sender === OWNER;
    const quoted = getQuotedMsg(msg);
    const mentionedJids = getMentions(msg);

    const reply = async (text: string) => {
      await sock.sendMessage(from, { text }, { quoted: msg });
    };
    const react = async (emoji: string) => {
      await sock.sendMessage(from, { react: { text: emoji, key: msg.key } });
    };
    const sendImage = async (buffer: Buffer, caption = "") => {
      await sock.sendMessage(from, { image: buffer, caption, mimetype: "image/jpeg" }, { quoted: msg });
    };
    const sendAudio = async (buffer: Buffer) => {
      await sock.sendMessage(from, { audio: buffer, mimetype: "audio/mpeg", ptt: false }, { quoted: msg });
    };
    const sendVideo = async (buffer: Buffer, caption = "") => {
      await sock.sendMessage(from, { video: buffer, caption, mimetype: "video/mp4" }, { quoted: msg });
    };
    const sendSticker = async (buffer: Buffer) => {
      await sock.sendMessage(from, { sticker: buffer, mimetype: "image/webp" }, { quoted: msg });
    };

    const ctx: CommandContext = {
      sock, msg, from, sender, body, args, pushName,
      isGroup, isOwner, isAdmin, isBotAdmin, quoted, prefix, command,
      mentionedJids, reply, react, sendImage, sendAudio, sendVideo, sendSticker,
    };

    // Built-in meta commands
    if (command === "menu") {
      await reply(getMenuByName(args[0] || ""));
      return;
    }
    if (command === "help") {
      await reply(args[0] ? `ℹ️ Use *.menu* to see command categories.` : mainMenu());
      return;
    }
    if (command === "list") {
      const { allCommands } = await import("./commands/index.js");
      const cmds = Object.keys(allCommands);
      let text = `📋 *All Commands (${cmds.length})*\n\n${cmds.map(c => prefix + c).join("  ")}`;
      if (text.length > 4000) text = text.slice(0, 3900) + "\n...";
      await reply(text);
      return;
    }

    const handler = getCommand(command);
    if (!handler) return;

    incrementMsgStat(true);
    await react("⏳");
    await handler(ctx);

  } catch (e) {
    logger.error({ err: e }, "Unhandled error in message handler");
    try {
      await sock.sendMessage(msg.key.remoteJid!, {
        text: "❌ An error occurred. Try again or check *.menu* for help."
      }, { quoted: msg });
    } catch {}
  }
}
