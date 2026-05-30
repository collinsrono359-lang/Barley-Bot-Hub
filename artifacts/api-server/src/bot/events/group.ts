/**
 * Group participant events — welcome, goodbye, and auto-show rules on join.
 * EDUCATIONAL PURPOSE ONLY.
 */
import { WASocket } from "@whiskeysockets/baileys";
import { getGroupSettings, getGroupRules } from "../store.js";
import { logger } from "../../lib/logger.js";

export function registerGroupEvents(sock: WASocket) {
  sock.ev.on("group-participants.update", async ({ id, participants, action }) => {
    try {
      const settings = getGroupSettings(id);
      for (const participantItem of participants) {
        const participant = typeof participantItem === "string" ? participantItem : (participantItem as any).id ?? "";
        const number = participant.split("@")[0];

        if (action === "add" && settings.welcome) {
          let welcomeMsg = settings.welcomeMsg || "Welcome {name} to {group}! 🎉";
          try {
            const meta = await sock.groupMetadata(id);
            welcomeMsg = welcomeMsg.replace("{name}", `@${number}`).replace("{group}", meta.subject);
            await sock.sendMessage(id, {
              text: welcomeMsg,
              mentions: [participant as string],
            });
          } catch {}

          // Auto-show group rules on join (if rules are set)
          const rules = getGroupRules(id);
          if (rules) {
            setTimeout(async () => {
              try {
                await sock.sendMessage(id, {
                  text: `📋 *Group Rules*\n\n${rules}\n\n_@${number}, please read the rules above._`,
                  mentions: [participant as string],
                });
              } catch {}
            }, 2000);
          }

        } else if (action === "remove" && settings.goodbye) {
          let goodbyeMsg = settings.goodbyeMsg || "Goodbye {name}! We'll miss you 👋";
          goodbyeMsg = goodbyeMsg.replace("{name}", `@${number}`).replace("{group}", "the group");
          try {
            await sock.sendMessage(id, {
              text: goodbyeMsg,
              mentions: [participant as string],
            });
          } catch {}
        }
      }
    } catch (e) {
      logger.error({ err: e }, "Error in group participant event");
    }
  });
}
