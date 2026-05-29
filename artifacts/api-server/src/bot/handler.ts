import { WASocket, WAMessage, GroupMetadata } from "@whiskeysockets/baileys";
import { getSettings, getBanned, getCustomReplies, addXP, getGroupSettings } from "./store.js";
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

export async function handleMessage(sock: WASocket, msg: WAMessage) {
  try {
    if (!msg.message) return;
    if (msg.key.fromMe) return;

    const from = msg.key.remoteJid!;
    if (!from || from === "status@broadcast") return;

    const isGroup = from.endsWith("@g.us");
    const sender = isGroup
      ? (msg.key.participant || "")
      : from;

    if (!sender) return;

    const settings = getSettings();
    const banned = getBanned();
    if (banned.includes(sender)) return;

    const body = getBodyText(msg);
    const pushName = msg.pushName || sender.split("@")[0];
    const prefix = settings.prefix;

    // --- XP gain for every message ---
    const xpGain = Math.floor(Math.random() * 11) + 5;
    const { leveled, newLevel } = addXP(sender, pushName, xpGain);
    if (leveled) {
      await sock.sendMessage(from, {
        text: `🎉 *Level Up!*\n\n@${sender.split("@")[0]} reached *Level ${newLevel}*! 🏆`,
        mentions: [sender],
      }).catch(() => {});
    }

    // --- Auto-reply check ---
    if (settings.autoReply && body) {
      const customReplies = getCustomReplies();
      const lower = body.toLowerCase();
      const trigger = Object.keys(customReplies).find(k => lower.includes(k));
      if (trigger) {
        await sock.sendMessage(from, { text: customReplies[trigger] }, { quoted: msg });
        return;
      }
    }

    // --- Command check ---
    if (!body.startsWith(prefix)) return;

    const parts = body.slice(prefix.length).trim().split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    // --- Group admin checks ---
    let isAdmin = false;
    let isBotAdmin = false;
    if (isGroup) {
      try {
        const meta: GroupMetadata = await sock.groupMetadata(from);
        const admins = meta.participants.filter(p => p.admin).map(p => p.id);
        isAdmin = admins.includes(sender);
        const botJid = sock.user?.id?.split(":")[0] + "@s.whatsapp.net" || "";
        isBotAdmin = admins.some(a => a.includes(botJid.split("@")[0]));

        // Anti-link check
        const gs = getGroupSettings(from);
        if (gs.antiLink && !isAdmin) {
          const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|chat\.whatsapp\.com\/[^\s]+)/gi;
          if (urlRegex.test(body) && !body.startsWith(prefix)) {
            await sock.sendMessage(from, {
              delete: msg.key,
            }).catch(() => {});
            await sock.sendMessage(from, {
              text: `🔗 *Anti-Link Protection*\n\n@${sender.split("@")[0]}, links are not allowed here!`,
              mentions: [sender],
            }).catch(() => {});
            return;
          }
        }
      } catch {}
    }

    const isOwner = sender.includes(BOT_CONFIG.ownerNumber) || sender === OWNER;
    const quoted = getQuotedMsg(msg);
    const mentionedJids = getMentions(msg);

    // Build reply helpers
    const reply = async (text: string) => {
      await sock.sendMessage(from, { text }, { quoted: msg });
    };

    const react = async (emoji: string) => {
      await sock.sendMessage(from, {
        react: { text: emoji, key: msg.key },
      });
    };

    const sendImage = async (buffer: Buffer, caption = "") => {
      await sock.sendMessage(from, {
        image: buffer,
        caption,
        mimetype: "image/jpeg",
      }, { quoted: msg });
    };

    const sendAudio = async (buffer: Buffer) => {
      await sock.sendMessage(from, {
        audio: buffer,
        mimetype: "audio/mpeg",
        ptt: false,
      }, { quoted: msg });
    };

    const sendVideo = async (buffer: Buffer, caption = "") => {
      await sock.sendMessage(from, {
        video: buffer,
        caption,
        mimetype: "video/mp4",
      }, { quoted: msg });
    };

    const sendSticker = async (buffer: Buffer) => {
      await sock.sendMessage(from, {
        sticker: buffer,
        mimetype: "image/webp",
      }, { quoted: msg });
    };

    const ctx: CommandContext = {
      sock, msg, from, sender, body, args, pushName,
      isGroup, isOwner, isAdmin, isBotAdmin, quoted, prefix, command,
      mentionedJids, reply, react, sendImage, sendAudio, sendVideo, sendSticker,
    };

    // --- .menu / .help routing ---
    if (command === "menu") {
      const sub = args[0] || "";
      await reply(getMenuByName(sub));
      return;
    }

    if (command === "help") {
      if (!args[0]) {
        await reply(mainMenu());
        return;
      }
      await reply(`ℹ️ *Help: ${args[0]}*\n\nUse *.menu* to see all command categories.\nType the command for usage instructions.`);
      return;
    }

    if (command === "list") {
      const { getTotalCommandCount, allCommands } = await import("./commands/index.js");
      const cmds = Object.keys(allCommands);
      let text = `📋 *All Commands (${cmds.length})*\n\n`;
      cmds.forEach((c, i) => { text += `${prefix}${c}${i < cmds.length - 1 ? "  " : ""}`; });
      if (text.length > 4000) text = text.slice(0, 3900) + "\n...";
      await reply(text);
      return;
    }

    // --- Find and run command ---
    const handler = getCommand(command);
    if (!handler) return; // Unknown command — silent fail

    await react("⏳");
    await handler(ctx);

  } catch (e) {
    logger.error({ err: e }, "Unhandled error in message handler");
    try {
      await sock.sendMessage(msg.key.remoteJid!, {
        text: "❌ An error occurred processing that command. Try again!"
      }, { quoted: msg });
    } catch {}
  }
}
