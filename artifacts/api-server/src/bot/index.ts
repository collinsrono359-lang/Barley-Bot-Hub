/**
 * SlayerBot — WhatsApp Bot Entry Point
 * Built with Baileys (open-source WhatsApp Web API library)
 * EDUCATIONAL PURPOSE ONLY — Do not use for illegal activities.
 */

import {
  makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
  makeCacheableSignalKeyStore,
} from "@whiskeysockets/baileys";
import type { WASocket } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import { mkdirSync, existsSync } from "fs";
import pino from "pino";
import { handleMessage } from "./handler.js";
import { registerCallEvents } from "./events/calls.js";
import { registerStatusEvents } from "./events/status.js";
import { registerGroupEvents } from "./events/group.js";
import { registerMessageEvents } from "./events/messages.js";
import { BOT_CONFIG } from "./config.js";
import { botState, pushSSE } from "./state.js";
import { getScheduled, updateScheduledStatus, getMsgStats } from "./store.js";
import { logger } from "../lib/logger.js";

const SESSION_DIR = BOT_CONFIG.sessionDir;
if (!existsSync(SESSION_DIR)) mkdirSync(SESSION_DIR, { recursive: true });

const silentLogger = pino({ level: "silent" });

let reconnectAttempts = 0;
const MAX_RECONNECTS = 10;
let schedulerTimer: ReturnType<typeof setInterval> | null = null;

/** Run pending scheduled messages */
function startScheduler(sock: WASocket) {
  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = setInterval(async () => {
    const pending = getScheduled().filter(s => s.status === "pending" && s.scheduledAt <= Date.now());
    for (const msg of pending) {
      try {
        await sock.sendMessage(msg.to, { text: msg.text });
        updateScheduledStatus(msg.id, "sent");
        logger.info({ id: msg.id, to: msg.to }, "Scheduled message sent");
      } catch {
        updateScheduledStatus(msg.id, "failed");
      }
    }
  }, 15000); // check every 15 seconds
}

/** Push dashboard stats every 30s */
function startStatsPush() {
  setInterval(() => {
    const stats = getMsgStats();
    pushSSE("stats", {
      connected: botState.connected,
      uptime: Math.round((Date.now() - botState.startedAt) / 1000),
      ...stats,
    });
  }, 30000);
}

export async function startBot(): Promise<WASocket | null> {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    const { version, isLatest } = await fetchLatestBaileysVersion();
    logger.info({ version, isLatest }, "Starting Baileys");

    const sock = makeWASocket({
      version,
      logger: silentLogger,
      printQRInTerminal: true,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, silentLogger),
      },
      generateHighQualityLinkPreview: false,
      syncFullHistory: false,
      markOnlineOnConnect: true,
      browser: ["SlayerBot", "Chrome", "1.0.0"],
      getMessage: async () => ({ conversation: "" }),
    });

    // Store socket globally for dashboard API
    botState.sock = sock;

    // ── Phone pairing code ─────────────────────────────────────────────────
    if (!state.creds.registered) {
      const phoneNumber = process.env["BOT_PHONE"] || BOT_CONFIG.ownerNumber;
      if (phoneNumber && phoneNumber !== "0000000000") {
        setTimeout(async () => {
          try {
            const code = await sock.requestPairingCode(phoneNumber.replace(/[^0-9]/g, ""));
            const display = `\n╔══════════════════════════════╗\n║  🔑 PAIRING CODE: ${code.padEnd(11)}║\n╚══════════════════════════════╝\n\nEnter in WhatsApp → Linked Devices → Link a Device\n`;
            console.log(display);
            pushSSE("pairing_code", { code });
            logger.info({ code }, "Pairing code generated");
          } catch (e) {
            logger.warn({ err: e }, "Could not get pairing code — scan QR code shown in terminal");
          }
        }, 3000);
      }
    }

    // ── Connection state updates ───────────────────────────────────────────
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        // Convert QR to base64 PNG for dashboard
        try {
          const qrcode = (await import("qrcode")) as typeof import("qrcode");
          const base64 = await qrcode.toDataURL(qr, { width: 300, margin: 2 });
          botState.qrCode = base64;
          botState.connected = false;
          pushSSE("qr", { qr: base64 });
          logger.info("QR code updated — scan via dashboard or terminal");
        } catch {
          // qrcode-terminal fallback — types not needed at runtime
          const qrTerminal = (await import("qrcode-terminal")) as any;
          (qrTerminal.default || qrTerminal).generate(qr, { small: true });
        }
      }

      if (connection === "close") {
        const reason = (lastDisconnect?.error as Boom)?.output?.statusCode;
        botState.connected = false;
        botState.qrCode = "";
        pushSSE("disconnected", { reason });
        logger.info({ reason }, "Connection closed");

        const shouldReconnect = reason !== DisconnectReason.loggedOut;
        if (shouldReconnect && reconnectAttempts < MAX_RECONNECTS) {
          reconnectAttempts++;
          const delay = Math.min(reconnectAttempts * 5000, 30000);
          logger.info({ attempt: reconnectAttempts, delay }, "Reconnecting...");
          setTimeout(() => startBot(), delay);
        } else if (reason === DisconnectReason.loggedOut) {
          logger.error("Bot logged out — clearing session");
          try {
            const { rm } = await import("fs/promises");
            await rm(SESSION_DIR, { recursive: true, force: true });
          } catch {}
          setTimeout(() => startBot(), 5000);
        }
      } else if (connection === "open") {
        reconnectAttempts = 0;
        botState.connected = true;
        botState.qrCode = "";
        botState.connectedAt = Date.now();
        botState.phoneNumber = sock.user?.id?.split(":")[0] || "";
        botState.userName = sock.user?.name || "";

        // Count groups
        try {
          const groups = await sock.groupFetchAllParticipating();
          botState.groupCount = Object.keys(groups).length;
        } catch {}

        pushSSE("connected", {
          phone: botState.phoneNumber,
          name: botState.userName,
        });

        logger.info({ phone: botState.phoneNumber, name: botState.userName }, "✅ Bot connected");
        console.log(`\n✅ ${BOT_CONFIG.name} is ONLINE!\n📱 ${botState.phoneNumber}\n👤 ${botState.userName}\n`);

        startScheduler(sock);
        startStatsPush();

        // Send welcome + menu to owner on first connect
        const ownerJid = BOT_CONFIG.ownerNumber
          ? `${BOT_CONFIG.ownerNumber.replace(/[^0-9]/g, "")}@s.whatsapp.net`
          : null;
        if (ownerJid) {
          setTimeout(async () => {
            try {
              const { mainMenu } = await import("./menu.js");
              const welcome =
                `✅ *${BOT_CONFIG.name} v${BOT_CONFIG.version} is now ONLINE!*\n` +
                `📱 *Number:* ${botState.phoneNumber}\n` +
                `👤 *Name:* ${botState.userName}\n` +
                `👥 *Groups:* ${botState.groupCount}\n` +
                `⏰ *Time:* ${new Date().toLocaleString()}\n\n` +
                mainMenu();
              await sock.sendMessage(ownerJid, { text: welcome });
              logger.info({ to: ownerJid }, "Sent welcome + menu to owner");
            } catch (e) {
              logger.warn({ err: e }, "Could not send welcome menu to owner");
            }
          }, 4000);
        }
      }
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        await handleMessage(sock, msg);
      }
    });

    registerCallEvents(sock);
    registerStatusEvents(sock);
    registerGroupEvents(sock);
    registerMessageEvents(sock);

    return sock;
  } catch (e) {
    logger.error({ err: e }, "Failed to start bot");
    if (reconnectAttempts < MAX_RECONNECTS) {
      reconnectAttempts++;
      setTimeout(() => startBot(), 10000);
    }
    return null;
  }
}
