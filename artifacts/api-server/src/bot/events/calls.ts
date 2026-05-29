import { WASocket } from "@whiskeysockets/baileys";
import { getSettings, logCall } from "../store.js";
import { logger } from "../../lib/logger.js";

export function registerCallEvents(sock: WASocket) {
  sock.ev.on("call", async (calls) => {
    for (const call of calls) {
      try {
        const from = call.from;
        const status = call.status;
        logCall(from, call.isVideo ? "video" : "voice");
        const settings = getSettings();
        if (settings.antiCall && status === "offer") {
          await sock.rejectCall(call.id, call.from);
          await sock.sendMessage(from, {
            text: `📵 *Auto-rejected!*\n\nI don't accept calls. Please send a text message instead.\n\n_Configured by owner._`
          });
          logger.info({ from }, "Rejected call (anti-call enabled)");
        }
      } catch (e) {
        logger.error({ err: e }, "Error handling call event");
      }
    }
  });
}
