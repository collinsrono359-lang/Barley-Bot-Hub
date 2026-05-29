import { CommandContext } from "../handler.js";
import { getSettings, updateSetting, banUser, unbanUser, getBanned, addCustomReply, removeCustomReply, getCustomReplies } from "../store.js";
import { BOT_CONFIG } from "../config.js";
import { exec } from "child_process";
import { promisify } from "util";
import { getMediaBuffer } from "../utils/helpers.js";

const execAsync = promisify(exec);

export const ownerCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async broadcast(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("📢 Usage: *.broadcast [message]*");
    try {
      const chats = await (ctx.sock as any).getChats?.() || [];
      let sent = 0;
      for (const chat of chats.slice(0, 50)) {
        try {
          await ctx.sock.sendMessage(chat.id, { text: `📢 *Broadcast*\n\n${text}` });
          sent++;
          await new Promise(r => setTimeout(r, 500));
        } catch {}
      }
      await ctx.reply(`✅ Broadcast sent to ${sent} chats.`);
    } catch {
      await ctx.reply("❌ Broadcast failed. Could not get chat list.");
    }
  },

  async ban(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0] || (ctx.args[0] ? ctx.args[0].replace(/[^0-9]/g, "") + "@s.whatsapp.net" : null);
    if (!target) return ctx.reply("🚫 Usage: *.ban @user*");
    banUser(target);
    await ctx.reply(`✅ *Banned @${target.split("@")[0]}* from using the bot.`);
  },

  async unban(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0] || (ctx.args[0] ? ctx.args[0].replace(/[^0-9]/g, "") + "@s.whatsapp.net" : null);
    if (!target) return ctx.reply("✅ Usage: *.unban @user*");
    unbanUser(target);
    await ctx.reply(`✅ *Unbanned @${target.split("@")[0]}*.`);
  },

  async banlist(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const banned = getBanned();
    if (!banned.length) return ctx.reply("✅ No banned users.");
    await ctx.reply(`🚫 *Banned Users (${banned.length}):*\n\n${banned.map(b => `• +${b.split("@")[0]}`).join("\n")}`);
  },

  async setprefix(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const prefix = ctx.args[0];
    if (!prefix || prefix.length > 3) return ctx.reply("⚙️ Usage: *.setprefix [prefix]*\nExample: *.setprefix !*");
    updateSetting("prefix", prefix);
    await ctx.reply(`✅ Prefix changed to: *${prefix}*\n\nNew command example: *${prefix}menu*`);
  },

  async setname(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("📛 Usage: *.setname [name]*");
    try {
      await ctx.sock.updateProfileName(name);
      await ctx.reply(`✅ Bot name updated to: *${name}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async setbotbio(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const bio = ctx.args.join(" ");
    if (!bio) return ctx.reply("📋 Usage: *.setbotbio [text]*");
    try {
      await ctx.sock.updateProfileStatus(bio);
      await ctx.reply(`✅ Bot bio updated to: *${bio}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async setpp(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const msg = ctx.quoted || ctx.msg;
    if (!msg.message?.imageMessage) return ctx.reply("🖼️ Reply to an image with *.setpp* to change bot profile picture.");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download image.");
      await ctx.sock.updateProfilePicture(ctx.sock.user?.id || "", buf);
      await ctx.reply("✅ Bot profile picture updated!");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async restart(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    await ctx.reply("🔄 Restarting bot...");
    setTimeout(() => process.exit(0), 1000);
  },

  async eval(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const code = ctx.args.join(" ");
    if (!code) return ctx.reply("⚡ Usage: *.eval [JavaScript code]*");
    try {
      const result = await eval(code);
      const output = typeof result === "object" ? JSON.stringify(result, null, 2) : String(result);
      await ctx.reply(`⚡ *Eval Result:*\n\`\`\`\n${output.slice(0, 1000)}\n\`\`\``);
    } catch (e: any) {
      await ctx.reply(`❌ Error: ${e.message}`);
    }
  },

  async exec(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const cmd = ctx.args.join(" ");
    if (!cmd) return ctx.reply("💻 Usage: *.exec [shell command]*");
    try {
      const { stdout, stderr } = await execAsync(cmd, { timeout: 15000 });
      const output = stdout || stderr || "No output";
      await ctx.reply(`💻 *Shell Output:*\n\`\`\`\n${output.slice(0, 2000)}\n\`\`\``);
    } catch (e: any) {
      await ctx.reply(`❌ Error: ${e.message}`);
    }
  },

  async setpresence(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const status = ctx.args[0]?.toLowerCase();
    const valid = ["available", "unavailable", "composing", "recording", "paused"];
    if (!status || !valid.includes(status)) {
      return ctx.reply(`🟢 Usage: *.setpresence [status]*\nOptions: ${valid.join(", ")}`);
    }
    try {
      await ctx.sock.sendPresenceUpdate(status as any);
      await ctx.reply(`✅ Presence set to: *${status}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async autoreply(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("💬 Usage: *.autoreply on/off*");
    updateSetting("autoReply", toggle === "on");
    await ctx.reply(`✅ Auto-reply *${toggle.toUpperCase()}*.`);
  },

  async setreply(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const input = ctx.args.join(" ");
    const [trigger, response] = input.split("|").map(s => s.trim());
    if (!trigger || !response) return ctx.reply("💬 Usage: *.setreply [trigger | response]*\nExample: *.setreply hello | Hi there!*");
    addCustomReply(trigger, response);
    await ctx.reply(`✅ Auto-reply set!\n\nTrigger: *${trigger}*\nResponse: ${response}`);
  },

  async clearreplies(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const replies = getCustomReplies();
    const count = Object.keys(replies).length;
    Object.keys(replies).forEach(k => removeCustomReply(k));
    await ctx.reply(`✅ Cleared *${count}* custom auto-replies.`);
  },

  async listreplies(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const replies = getCustomReplies();
    const keys = Object.keys(replies);
    if (!keys.length) return ctx.reply("📝 No custom auto-replies set.");
    let text = `📝 *Custom Replies (${keys.length}):*\n\n`;
    keys.forEach(k => { text += `• *${k}* → ${replies[k]}\n`; });
    await ctx.reply(text);
  },

  async joingroup(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const link = ctx.args[0];
    if (!link) return ctx.reply("🔗 Usage: *.joingroup [invite link]*");
    try {
      const code = link.split("chat.whatsapp.com/").pop() || link;
      await ctx.sock.groupAcceptInvite(code);
      await ctx.reply("✅ Joined the group!");
    } catch (e: any) {
      await ctx.reply(`❌ Failed to join: ${e.message}`);
    }
  },

  async leavegroup(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const jid = ctx.args[0] || (ctx.isGroup ? ctx.from : null);
    if (!jid) return ctx.reply("🚪 Usage: *.leavegroup [group JID]*\nOr use in a group.");
    try {
      await ctx.sock.groupLeave(jid);
      await ctx.reply("✅ Left the group.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async listgroups(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    try {
      const chats = await (ctx.sock as any).getChats?.() || [];
      const groups = (chats as any[]).filter((c: any) => c.id?.endsWith("@g.us"));
      if (!groups.length) return ctx.reply("ℹ️ Bot is not in any groups.");
      let text = `👥 *Groups (${groups.length}):*\n\n`;
      groups.slice(0, 20).forEach((g: any, i: number) => {
        text += `${i+1}. ${g.name || "Unknown"}\n   ${g.id ?? ""}\n\n`;
      });
      if (groups.length > 20) text += `... and ${groups.length - 20} more`;
      await ctx.reply(text);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async botstatus(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const s = getSettings();
    const mem = process.memoryUsage();
    await ctx.reply(
      `🤖 *Bot Status*\n\n` +
      `📛 Name: ${BOT_CONFIG.name}\n` +
      `🏷️ Version: ${BOT_CONFIG.version}\n` +
      `⌨️ Prefix: ${s.prefix}\n` +
      `🔁 Auto-reply: ${s.autoReply ? "ON" : "OFF"}\n` +
      `👁️ Auto-view status: ${s.autoViewStatus ? "ON" : "OFF"}\n` +
      `❤️ Auto-like status: ${s.autoLikeStatus ? "ON" : "OFF"}\n` +
      `📞 Anti-call: ${s.antiCall ? "ON" : "OFF"}\n` +
      `🚫 Banned: ${s.banned.length} users\n` +
      `🧠 Memory: ${Math.round(mem.heapUsed/1024/1024)}MB\n` +
      `⏱️ Uptime: ${Math.round(process.uptime()/60)}m`
    );
  },

  async viewstatus(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("👁️ Usage: *.viewstatus on/off*");
    updateSetting("autoViewStatus", toggle === "on");
    await ctx.reply(`👁️ Auto-view status *${toggle.toUpperCase()}*.`);
  },

  async likestatus(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("❤️ Usage: *.likestatus on/off*");
    updateSetting("autoLikeStatus", toggle === "on");
    await ctx.reply(`❤️ Auto-like status *${toggle.toUpperCase()}*.`);
  },

  async anticall(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("📞 Usage: *.anticall on/off*");
    updateSetting("antiCall", toggle === "on");
    await ctx.reply(`📞 Anti-call *${toggle.toUpperCase()}*. ${toggle === "on" ? "All calls will be rejected." : "Calls allowed."}`);
  },

  async calllog(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const { getCallLog } = await import("../store.js");
    const log = getCallLog();
    if (!log.length) return ctx.reply("📞 No calls logged.");
    let text = `📞 *Call Log (${log.length}):*\n\n`;
    log.slice(0, 10).forEach(c => {
      text += `📱 +${c.from.split("@")[0]} — ${c.type}\n⏰ ${new Date(c.time).toLocaleString()}\n\n`;
    });
    await ctx.reply(text);
  },

  async block(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0] || (ctx.args[0] ? ctx.args[0].replace(/[^0-9]/g, "") + "@s.whatsapp.net" : null);
    if (!target) return ctx.reply("🚫 Usage: *.block @user*");
    try {
      await ctx.sock.updateBlockStatus(target, "block");
      await ctx.reply(`✅ Blocked +${target.split("@")[0]}`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async unblock(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0] || (ctx.args[0] ? ctx.args[0].replace(/[^0-9]/g, "") + "@s.whatsapp.net" : null);
    if (!target) return ctx.reply("✅ Usage: *.unblock @user*");
    try {
      await ctx.sock.updateBlockStatus(target, "unblock");
      await ctx.reply(`✅ Unblocked +${target.split("@")[0]}`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async blocklist(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    try {
      const list = await ctx.sock.fetchBlocklist();
      if (!list.length) return ctx.reply("✅ No blocked contacts.");
      await ctx.reply(`🚫 *Blocked (${list.length}):*\n\n${list.map((j: string) => `• +${j.split("@")[0]}`).join("\n")}`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async poststatus(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("📊 Usage: *.poststatus [text]*");
    try {
      await ctx.sock.sendMessage("status@broadcast", { text });
      await ctx.reply("✅ Status posted!");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async statuspic(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const msg = ctx.quoted || ctx.msg;
    if (!msg.message?.imageMessage) return ctx.reply("🖼️ Reply to an image with *.statuspic* to post as status.");
    try {
      const { getMediaBuffer } = await import("../utils/helpers.js");
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download image.");
      const caption = ctx.args.join(" ") || "";
      await ctx.sock.sendMessage("status@broadcast", { image: buf, caption });
      await ctx.reply("✅ Image status posted!");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async clearstatus(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    try {
      await ctx.sock.updateProfileStatus("");
      await ctx.reply("✅ Bot status/bio cleared.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },
};
