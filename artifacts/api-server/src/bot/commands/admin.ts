/**
 * Admin / owner commands for group management, scheduling, and moderation.
 * EDUCATIONAL PURPOSE ONLY — Do not use for spam or illegal activities.
 */

import { CommandContext } from "../handler.js";
import {
  getGroupSettings, saveGroupSettings,
  getWarnCount, addWarn, resetWarns, getGroupWarns,
  addScheduled, getScheduled, removeScheduled,
  getDeletedMessages, getViewOnceLog,
} from "../store.js";
import { formatNumber } from "../utils/helpers.js";

export const adminCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {

  // ─── Anti-Media ──────────────────────────────────────────────────────────
  async antimedia(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) {
      return ctx.reply(
        "🚫 *Anti-Media*\n\nUsage: *.antimedia on/off [types]*\n\n" +
        "Types (comma-separated): image, video, document, sticker, audio\n\n" +
        "Example: *.antimedia on image,video*"
      );
    }
    const gs = getGroupSettings(ctx.from);
    gs.antiMedia = toggle === "on";
    if (ctx.args[1]) {
      gs.antiMediaTypes = ctx.args[1].toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    }
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(
      `🚫 Anti-media *${toggle.toUpperCase()}*.\n` +
      `Blocked types: *${gs.antiMediaTypes.join(", ")}*`
    );
  },

  // ─── View-Once ───────────────────────────────────────────────────────────
  async saveviewonce(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("👁️ Usage: *.saveviewonce on/off*");
    const gs = getGroupSettings(ctx.from);
    gs.saveViewOnce = toggle === "on";
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`👁️ View-once auto-save *${toggle.toUpperCase()}*.\n${toggle === "on" ? "View-once media will be forwarded to the owner." : ""}`);
  },

  async viewoncelog(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const log = getViewOnceLog(10);
    if (!log.length) return ctx.reply("👁️ No view-once media saved yet.");
    let text = `👁️ *View-Once Log (last ${log.length}):*\n\n`;
    log.forEach((e, i) => {
      text += `*${i+1}.* ${e.senderName} (${e.mediaType})\n`;
      text += `📍 ${e.from.endsWith("@g.us") ? "Group" : "DM"}\n`;
      text += `⏰ ${new Date(e.timestamp).toLocaleString()}\n\n`;
    });
    await ctx.reply(text);
  },

  // ─── Deleted Messages ────────────────────────────────────────────────────
  async deleted(ctx) {
    if (!ctx.isOwner && !ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const limit = parseInt(ctx.args[0]) || 10;
    const msgs = getDeletedMessages(Math.min(limit, 30));
    if (!msgs.length) return ctx.reply("🗑️ No deleted messages in history.");
    let text = `🗑️ *Deleted Message History (${msgs.length}):*\n\n`;
    msgs.forEach((m, i) => {
      const ago = Math.round((Date.now() - m.deletedAt) / 60000);
      text += `*${i+1}.* ${m.senderName}\n`;
      text += `💬 ${m.text.slice(0, 100)}${m.text.length > 100 ? "..." : ""}\n`;
      text += `⏰ Deleted ${ago < 1 ? "just now" : ago + "m ago"}\n\n`;
    });
    if (text.length > 4000) text = text.slice(0, 3900) + "\n_(truncated)_";
    await ctx.reply(text);
  },

  // ─── Warn System ─────────────────────────────────────────────────────────
  async warn(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const target = ctx.mentionedJids[0];
    if (!target) return ctx.reply("⚠️ Usage: *.warn @user [reason]*");
    const reason = ctx.args.slice(1).join(" ") || "No reason given";
    const entry = addWarn(ctx.from, target, reason);
    const gs = getGroupSettings(ctx.from);
    const limit = gs.warnLimit || 3;
    if (entry.count >= limit && limit > 0) {
      try {
        await ctx.sock.groupParticipantsUpdate(ctx.from, [target], "remove");
        resetWarns(ctx.from, target);
        await ctx.reply(
          `⛔ *@${target.split("@")[0]} has been kicked!*\n\n` +
          `Reached ${limit}/${limit} warnings.\nReason: ${reason}`,
        );
      } catch {
        await ctx.reply(`⚠️ @${target.split("@")[0]} has *${entry.count}/${limit}* warnings but I couldn't kick them (no admin rights?).`);
      }
    } else {
      await ctx.reply(
        `⚠️ *Warning ${entry.count}/${limit}* — @${target.split("@")[0]}\n\n` +
        `Reason: ${reason}\n\n` +
        `${limit - entry.count} warning(s) left before kick.`
      );
    }
  },

  async warnings(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    const target = ctx.mentionedJids[0] || ctx.sender;
    const entry = getWarnCount(ctx.from, target);
    const gs = getGroupSettings(ctx.from);
    await ctx.reply(
      `⚠️ *Warnings: @${target.split("@")[0]}*\n\n` +
      `Count: *${entry.count}/${gs.warnLimit || 3}*\n` +
      `Reasons:\n${entry.reasons.map((r, i) => `${i+1}. ${r}`).join("\n") || "None"}`
    );
  },

  async resetwarn(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const target = ctx.mentionedJids[0];
    if (!target) return ctx.reply("✅ Usage: *.resetwarn @user*");
    resetWarns(ctx.from, target);
    await ctx.reply(`✅ Warnings reset for @${target.split("@")[0]}.`);
  },

  async warnlist(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const warns = getGroupWarns(ctx.from);
    const entries = Object.entries(warns).filter(([, v]) => v.count > 0);
    if (!entries.length) return ctx.reply("✅ No warnings in this group.");
    let text = `⚠️ *Group Warn List*\n\n`;
    entries.forEach(([jid, v]) => {
      text += `@${jid.split("@")[0]}: *${v.count}* warn(s)\n`;
    });
    await ctx.reply(text);
  },

  async setwarnlimit(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin && !ctx.isOwner) return ctx.reply("❌ Admins only.");
    const n = parseInt(ctx.args[0]);
    if (!n || n < 1) return ctx.reply("⚠️ Usage: *.setwarnlimit [number]*\nExample: *.setwarnlimit 3*");
    const gs = getGroupSettings(ctx.from);
    gs.warnLimit = n;
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`✅ Warn limit set to *${n}*. Members will be kicked after ${n} warnings.`);
  },

  // ─── Schedule ────────────────────────────────────────────────────────────
  async schedule(ctx) {
    if (!ctx.isOwner && !ctx.isAdmin) return ctx.reply("❌ Admins only.");
    // Format: .schedule 10m [message] or .schedule 14:30 [message]
    const timeArg = ctx.args[0];
    const text = ctx.args.slice(1).join(" ");
    if (!timeArg || !text) {
      return ctx.reply(
        "⏰ *Schedule Message*\n\n" +
        "Usage: *.schedule [time] [message]*\n\n" +
        "Time formats:\n" +
        "• *5m* — 5 minutes from now\n" +
        "• *2h* — 2 hours from now\n" +
        "• *1d* — 1 day from now\n" +
        "• *HH:MM* — specific time today\n\n" +
        "Example: *.schedule 30m Good morning everyone!*"
      );
    }
    let scheduledAt: number;
    const now = Date.now();
    const minuteMatch = timeArg.match(/^(\d+)m$/i);
    const hourMatch = timeArg.match(/^(\d+)h$/i);
    const dayMatch = timeArg.match(/^(\d+)d$/i);
    const timeMatch = timeArg.match(/^(\d{1,2}):(\d{2})$/);

    if (minuteMatch) scheduledAt = now + parseInt(minuteMatch[1]) * 60000;
    else if (hourMatch) scheduledAt = now + parseInt(hourMatch[1]) * 3600000;
    else if (dayMatch) scheduledAt = now + parseInt(dayMatch[1]) * 86400000;
    else if (timeMatch) {
      const d = new Date();
      d.setHours(parseInt(timeMatch[1]), parseInt(timeMatch[2]), 0, 0);
      if (d.getTime() <= now) d.setDate(d.getDate() + 1);
      scheduledAt = d.getTime();
    } else {
      return ctx.reply("❌ Invalid time format. Use: 5m, 2h, 1d, or 14:30");
    }

    const entry = addScheduled({ to: ctx.from, text, scheduledAt, repeat: false });
    const inMs = scheduledAt - now;
    const inMin = Math.round(inMs / 60000);
    await ctx.reply(
      `✅ *Message Scheduled!*\n\n` +
      `📋 ID: ${entry.id}\n` +
      `⏰ Sends in: ${inMin < 60 ? inMin + " minutes" : Math.round(inMin/60) + " hours"}\n` +
      `💬 Message: ${text.slice(0, 80)}${text.length > 80 ? "..." : ""}\n\n` +
      `_Use .unschedule ${entry.id} to cancel._`
    );
  },

  async unschedule(ctx) {
    if (!ctx.isOwner && !ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const id = ctx.args[0];
    if (!id) return ctx.reply("❌ Usage: *.unschedule [id]*");
    const list = getScheduled();
    if (!list.find(s => s.id === id)) return ctx.reply("❌ No scheduled message with that ID.");
    removeScheduled(id);
    await ctx.reply(`✅ Scheduled message *${id}* cancelled.`);
  },

  async schedlist(ctx) {
    if (!ctx.isOwner && !ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const list = getScheduled().filter(s => s.status === "pending");
    if (!list.length) return ctx.reply("📅 No pending scheduled messages.");
    let text = `📅 *Scheduled Messages (${list.length}):*\n\n`;
    list.forEach(s => {
      const inMs = s.scheduledAt - Date.now();
      const inMin = Math.round(inMs / 60000);
      text += `• *${s.id}*\n  ⏰ In ${inMin}m | 💬 ${s.text.slice(0, 50)}\n\n`;
    });
    await ctx.reply(text);
  },

  // ─── Broadcast to all chats ───────────────────────────────────────────────
  async broadcastall(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply(
      "📢 Usage: *.broadcastall [message]*\n\n" +
      "⚠️ This sends to all chats. Use responsibly."
    );
    await ctx.reply("📢 Starting broadcast...");
    try {
      const chats = await (ctx.sock as any).getChats?.() as any[] || [];
      let sent = 0, failed = 0;
      for (const chat of chats.slice(0, 100)) {
        if (!chat?.id) continue;
        try {
          await ctx.sock.sendMessage(chat.id, { text: `📢 *Broadcast*\n\n${text}` });
          sent++;
          // Rate limit: 1 message per second to avoid ban
          await new Promise(r => setTimeout(r, 1200));
        } catch { failed++; }
      }
      await ctx.reply(`✅ Broadcast complete.\nSent: *${sent}* | Failed: *${failed}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Broadcast failed: ${e.message}`);
    }
  },

  // ─── Mass DM (rate-limited, legitimate use only) ─────────────────────────
  async massdm(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    // Format: .massdm [numbers_comma_separated] | [message]
    const input = ctx.args.join(" ");
    const [numbersPart, ...msgParts] = input.split("|");
    const message = msgParts.join("|").trim();
    const numbers = numbersPart?.split(",").map(n => n.trim().replace(/[^0-9]/g, "")).filter(Boolean);
    if (!numbers?.length || !message) {
      return ctx.reply(
        "📤 *Mass DM*\n\nUsage: *.massdm [numbers] | [message]*\n\n" +
        "Numbers: comma-separated (with country code)\n" +
        "Example: *.massdm 2348012345,2348098765 | Hello everyone!*\n\n" +
        "⚠️ Max 20 numbers per use. Rate-limited to avoid ban."
      );
    }
    if (numbers.length > 20) return ctx.reply("❌ Max 20 numbers at once.");
    await ctx.reply(`📤 Sending to ${numbers.length} contacts...`);
    let sent = 0, failed = 0;
    for (const num of numbers) {
      const jid = `${num}@s.whatsapp.net`;
      try {
        await ctx.sock.sendMessage(jid, { text: message });
        sent++;
        await new Promise(r => setTimeout(r, 1500));
      } catch { failed++; }
    }
    await ctx.reply(`✅ Mass DM done.\nSent: *${sent}* | Failed: *${failed}*`);
  },
};
