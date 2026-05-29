import { WASocket, WAMessage } from "@whiskeysockets/baileys";
import { getSettings } from "../store.js";
import { logger } from "../../lib/logger.js";

export function registerStatusEvents(sock: WASocket) {
  // Auto-view and auto-like statuses
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    try {
      const settings = getSettings();
      for (const msg of messages) {
        // Status messages come from status@broadcast
        const jid = msg.key?.remoteJid;
        if (jid !== "status@broadcast") continue;
        if (msg.key?.fromMe) continue;
        const sender = msg.key?.participant || msg.key?.remoteJid || "";
        // Auto-view
        if (settings.autoViewStatus) {
          try {
            await sock.readMessages([msg.key]);
            logger.info({ sender }, "Auto-viewed status");
          } catch (e) {
            logger.warn({ err: e }, "Failed to auto-view status");
          }
        }
        // Auto-like
        if (settings.autoLikeStatus) {
          try {
            await sock.sendMessage(sender, {
              react: { text: "❤️", key: msg.key }
            });
            logger.info({ sender }, "Auto-liked status");
          } catch (e) {
            logger.warn({ err: e }, "Failed to auto-like status");
          }
        }
      }
    } catch (e) {
      logger.error({ err: e }, "Error in status event handler");
    }
  });
}
