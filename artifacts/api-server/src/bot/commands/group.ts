import { CommandContext } from "../handler.js";
import { getGroupSettings, saveGroupSettings, getGroupRules, setGroupRules, clearGroupRules } from "../store.js";
import { getMentions } from "../utils/helpers.js";
import { getMediaBuffer } from "../utils/helpers.js";

export const groupCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async add(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ This command works in groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot must be an admin to add members.");
    if (!ctx.isAdmin) return ctx.reply("❌ You must be an admin to use this.");
    const number = ctx.args[0]?.replace(/[^0-9]/g, "");
    if (!number) return ctx.reply("📥 Usage: *.add [phone number]*\nExample: *.add 2348012345678*");
    const jid = `${number}@s.whatsapp.net`;
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.from, [jid], "add");
      await ctx.reply(`✅ Successfully added *+${number}* to the group!`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed to add: ${e.message}`);
    }
  },

  async kick(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    const mentions = ctx.mentionedJids;
    if (!mentions.length) return ctx.reply("👢 Usage: *.kick @user*");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.from, mentions, "remove");
      await ctx.reply(`✅ Removed ${mentions.length} member(s) from the group.`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async promote(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    const mentions = ctx.mentionedJids;
    if (!mentions.length) return ctx.reply("👑 Usage: *.promote @user*");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.from, mentions, "promote");
      await ctx.reply(`✅ Promoted ${mentions.map(m => "@" + m.split("@")[0]).join(", ")} to admin!`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async demote(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    const mentions = ctx.mentionedJids;
    if (!mentions.length) return ctx.reply("👇 Usage: *.demote @user*");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.from, mentions, "demote");
      await ctx.reply(`✅ Demoted ${mentions.map(m => "@" + m.split("@")[0]).join(", ")} from admin.`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async mute(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    try {
      await ctx.sock.groupSettingUpdate(ctx.from, "announcement");
      await ctx.reply("🔇 Group muted. Only admins can send messages now.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async unmute(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    try {
      await ctx.sock.groupSettingUpdate(ctx.from, "not_announcement");
      await ctx.reply("🔊 Group unmuted. Everyone can send messages now.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async close(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    try {
      await ctx.sock.groupSettingUpdate(ctx.from, "locked");
      await ctx.reply("🔒 Group locked. Only admins can edit group info.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async open(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ You need to be an admin.");
    try {
      await ctx.sock.groupSettingUpdate(ctx.from, "unlocked");
      await ctx.reply("🔓 Group opened. All members can edit group info.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async link(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    try {
      const code = await ctx.sock.groupInviteCode(ctx.from);
      await ctx.reply(`🔗 *Group Invite Link*\n\nhttps://chat.whatsapp.com/${code}`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async revoke(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    try {
      await ctx.sock.groupRevokeInvite(ctx.from);
      await ctx.reply("✅ Group invite link has been reset.");
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async groupname(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("📝 Usage: *.groupname [new name]*");
    try {
      await ctx.sock.groupUpdateSubject(ctx.from, name);
      await ctx.reply(`✅ Group name updated to: *${name}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async groupdesc(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const desc = ctx.args.join(" ");
    if (!desc) return ctx.reply("📝 Usage: *.groupdesc [new description]*");
    try {
      await ctx.sock.groupUpdateDescription(ctx.from, desc);
      await ctx.reply(`✅ Group description updated!`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async grouppic(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const msg = ctx.quoted || ctx.msg;
    if (!msg.message?.imageMessage) return ctx.reply("🖼️ Reply to an image with *.grouppic* to set group icon.");
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download image.");
      await ctx.sock.updateProfilePicture(ctx.from, buf);
      await ctx.reply("✅ Group profile picture updated!");
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async everyone(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    try {
      const meta = await ctx.sock.groupMetadata(ctx.from);
      const members = meta.participants.map(p => p.id);
      const msg = ctx.args.join(" ") || "📢 *Attention everyone!*";
      await ctx.sock.sendMessage(ctx.from, {
        text: `📢 ${msg}\n\n${members.map(m => `@${m.split("@")[0]}`).join(" ")}`,
        mentions: members,
      });
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async listmembers(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    try {
      const meta = await ctx.sock.groupMetadata(ctx.from);
      const admins = meta.participants.filter(p => p.admin).map(p => p.id);
      const members = meta.participants;
      let text = `👥 *${meta.subject}* Members (${members.length})\n\n`;
      text += `👑 *Admins (${admins.length}):*\n`;
      admins.forEach((a, i) => { text += `${i+1}. +${a.split("@")[0]}\n`; });
      text += `\n👤 *Members (${members.length - admins.length}):*\n`;
      members.filter(m => !m.admin).forEach((m, i) => { text += `${i+1}. +${m.id.split("@")[0]}\n`; });
      if (text.length > 4000) text = text.slice(0, 3900) + "\n... (truncated)";
      await ctx.reply(text);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async groupinfo(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    try {
      const meta = await ctx.sock.groupMetadata(ctx.from);
      const created = meta.creation ? new Date(meta.creation * 1000).toLocaleDateString() : "Unknown";
      const admins = meta.participants.filter(p => p.admin).length;
      await ctx.reply(
        `ℹ️ *Group Info*\n\n` +
        `📌 Name: *${meta.subject}*\n` +
        `🆔 ID: ${ctx.from}\n` +
        `👥 Members: ${meta.participants.length}\n` +
        `👑 Admins: ${admins}\n` +
        `📅 Created: ${created}\n` +
        `📋 Description:\n${meta.desc || "None"}`
      );
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async admins(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    try {
      const meta = await ctx.sock.groupMetadata(ctx.from);
      const admins = meta.participants.filter(p => p.admin);
      if (!admins.length) return ctx.reply("❌ No admins found.");
      let text = `👑 *Group Admins (${admins.length})*\n\n`;
      admins.forEach((a, i) => {
        text += `${i+1}. +${a.id.split("@")[0]} ${a.admin === "superadmin" ? "👑" : "⭐"}\n`;
      });
      await ctx.reply(text);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async antilink(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("🔗 Usage: *.antilink on/off*");
    const gs = getGroupSettings(ctx.from);
    gs.antiLink = toggle === "on";
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`🔗 Anti-link *${toggle.toUpperCase()}*. ${toggle === "on" ? "Links will now be deleted." : "Links are allowed."}`);
  },

  async welcome(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("👋 Usage: *.welcome on/off*");
    const gs = getGroupSettings(ctx.from);
    gs.welcome = toggle === "on";
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`👋 Welcome messages *${toggle.toUpperCase()}*.`);
  },

  async goodbye(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const toggle = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(toggle)) return ctx.reply("👋 Usage: *.goodbye on/off*");
    const gs = getGroupSettings(ctx.from);
    gs.goodbye = toggle === "on";
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`👋 Goodbye messages *${toggle.toUpperCase()}*.`);
  },

  async setwelcome(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const msg = ctx.args.join(" ");
    if (!msg) return ctx.reply("📝 Usage: *.setwelcome [message]*\nPlaceholders: {name} {group}");
    const gs = getGroupSettings(ctx.from);
    gs.welcomeMsg = msg;
    saveGroupSettings(ctx.from, gs);
    await ctx.reply(`✅ Welcome message updated!\n\n_Preview:_\n${msg.replace("{name}", ctx.pushName).replace("{group}", "GroupName")}`);
  },

  async kickall(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isBotAdmin) return ctx.reply("❌ Bot needs admin rights.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const botJid = ctx.sock.user?.id || "";
    try {
      const meta = await ctx.sock.groupMetadata(ctx.from);
      const nonAdmins = meta.participants
        .filter(p => !p.admin && p.id !== botJid)
        .map(p => p.id);
      if (!nonAdmins.length) return ctx.reply("ℹ️ No non-admin members to remove.");
      await ctx.reply(`⚠️ Kicking ${nonAdmins.length} members...`);
      // Kick in batches of 5
      for (let i = 0; i < nonAdmins.length; i += 5) {
        const batch = nonAdmins.slice(i, i + 5);
        await ctx.sock.groupParticipantsUpdate(ctx.from, batch, "remove");
        await new Promise(r => setTimeout(r, 1000));
      }
      await ctx.reply(`✅ Kicked ${nonAdmins.length} members.`);
    } catch (e: any) {
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  // ── Group Rules ─────────────────────────────────────────────────────────────

  async setrules(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    const rules = ctx.args.join(" ").trim();
    if (!rules) return ctx.reply("📋 Usage: *.setrules [rules text]*\nExample: *.setrules 1. Be respectful\\n2. No spam*");
    setGroupRules(ctx.from, rules);
    await ctx.reply(`✅ Group rules have been set!\n\n📋 *Rules:*\n${rules}`);
  },

  async rules(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    const rules = getGroupRules(ctx.from);
    if (!rules) return ctx.reply("ℹ️ No rules have been set for this group yet.\n_Admins can set rules with .setrules_");
    await ctx.reply(`📋 *${ctx.from.includes("@g.us") ? "Group Rules" : "Rules"}*\n\n${rules}`);
  },

  async clearrules(ctx) {
    if (!ctx.isGroup) return ctx.reply("❌ Groups only.");
    if (!ctx.isAdmin) return ctx.reply("❌ Admins only.");
    clearGroupRules(ctx.from);
    await ctx.reply("✅ Group rules have been cleared.");
  },
};
