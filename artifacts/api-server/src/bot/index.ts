import {
  makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason,
  makeCacheableSignalKeyStore,
  proto,
  WASocket,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import { mkdirSync, existsSync } from "fs";
import { join } from "path";
import pino from "pino";
import { handleMessage } from "./handler.js";
import { registerCallEvents } from "./events/calls.js";
import { registerStatusEvents } from "./events/status.js";
import { registerGroupEvents } from "./events/group.js";
import { BOT_CONFIG } from "./config.js";
import { logger } from "../lib/logger.js";

const SESSION_DIR = BOT_CONFIG.sessionDir;
if (!existsSync(SESSION_DIR)) mkdirSync(SESSION_DIR, { recursive: true });

// Suppress verbose Baileys logs
const silentLogger = pino({ level: "silent" });

let reconnectAttempts = 0;
const MAX_RECONNECTS = 10;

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
      generateHighQualityLinkPreview: true,
      syncFullHistory: false,
      markOnlineOnConnect: true,
      browser: ["SlayerBot", "Chrome", "1.0.0"],
      getMessage: async (key) => {
        return { conversation: "" };
      },
    });

    // Phone number pairing (if no session)
    if (!state.creds.registered) {
      const phoneNumber = process.env["BOT_PHONE"] || BOT_CONFIG.ownerNumber;
      if (phoneNumber && phoneNumber !== "0000000000") {
        logger.info({ phoneNumber }, "Requesting pairing code...");
        setTimeout(async () => {
          try {
            const code = await sock.requestPairingCode(phoneNumber.replace(/[^0-9]/g, ""));
            logger.info(`\n\n🔑 PAIRING CODE: ${code}\n\nEnter this code in WhatsApp → Linked Devices → Link a Device → Link with phone number\n`);
            console.log(`\n╔══════════════════════════╗\n║  🔑 PAIRING CODE: ${code}  ║\n╚══════════════════════════╝\n`);
          } catch (e) {
            logger.warn({ err: e }, "Could not get pairing code — scan QR code instead");
          }
        }, 3000);
      }
    }

    // Connection updates
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        logger.info("QR code generated — scan it or use phone number pairing");
      }

      if (connection === "close") {
        const reason = (lastDisconnect?.error as Boom)?.output?.statusCode;
        logger.info({ reason }, "Connection closed");

        const shouldReconnect = reason !== DisconnectReason.loggedOut;

        if (shouldReconnect && reconnectAttempts < MAX_RECONNECTS) {
          reconnectAttempts++;
          const delay = Math.min(reconnectAttempts * 5000, 30000);
          logger.info({ attempt: reconnectAttempts, delay }, "Reconnecting...");
          setTimeout(() => startBot(), delay);
        } else if (reason === DisconnectReason.loggedOut) {
          logger.error("Bot logged out. Delete session folder and restart.");
          // Clear session files so fresh QR is shown on next start
          try {
            const { rm } = await import("fs/promises");
            await rm(SESSION_DIR, { recursive: true, force: true });
          } catch {}
          setTimeout(() => startBot(), 5000);
        } else {
          logger.error({ reason }, "Connection closed — not reconnecting");
        }
      } else if (connection === "open") {
        reconnectAttempts = 0;
        const user = sock.user;
        logger.info({ user: user?.name, id: user?.id }, "✅ Bot connected!");
        console.log(`\n✅ ${BOT_CONFIG.name} is ONLINE!\n📱 Number: ${user?.id}\n👤 Name: ${user?.name}\n`);
      }
    });

    // Save credentials on update
    sock.ev.on("creds.update", saveCreds);

    // Handle messages
    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        await handleMessage(sock, msg);
      }
    });

    // Register event handlers
    registerCallEvents(sock);
    registerStatusEvents(sock);
    registerGroupEvents(sock);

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
