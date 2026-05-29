import { CommandContext } from "../handler.js";
import { getUser, saveUser } from "../store.js";
import { formatNumber } from "../utils/helpers.js";

export const socialCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async profile(ctx) {
    const target = ctx.mentionedJids[0] || ctx.sender;
    const user = getUser(target);
    const name = user.name || (target === ctx.sender ? ctx.pushName : "User");
    await ctx.reply(
      `👤 *Profile: ${name}*\n${"─".repeat(24)}\n\n` +
      `⭐ Level: ${user.level}\n` +
      `✨ XP: ${formatNumber(user.xp)}\n` +
      `❤️ Rep: ${user.rep}\n` +
      `💍 Married to: ${user.marriedTo ? "@" + user.marriedTo.split("@")[0] : "Single"}\n` +
      `🏅 Badges: ${user.badges.length > 0 ? user.badges.join(", ") : "None"}\n\n` +
      `📋 Bio: _${user.bio || "No bio set. Use .setbio [text]"}_`
    );
  },

  async setbio(ctx) {
    const bio = ctx.args.join(" ");
    if (!bio) return ctx.reply("📝 Usage: *.setbio [your bio]*");
    if (bio.length > 150) return ctx.reply("❌ Bio too long. Max 150 characters.");
    const user = getUser(ctx.sender);
    user.bio = bio;
    user.name = ctx.pushName;
    saveUser(ctx.sender, user);
    await ctx.reply(`✅ Bio updated!\n\n_"${bio}"_`);
  },

  async rep(ctx) {
    const target = ctx.mentionedJids[0];
    if (!target) return ctx.reply("❤️ Usage: *.rep @user*");
    if (target === ctx.sender) return ctx.reply("❌ You can't rep yourself!");
    const targetUser = getUser(target);
    targetUser.rep = (targetUser.rep || 0) + 1;
    saveUser(target, targetUser);
    await ctx.reply(`❤️ *+1 Rep!*\n\n@${target.split("@")[0]} now has *${targetUser.rep}* reputation!\n_Thanks for being awesome!_`);
  },

  async marry(ctx) {
    const target = ctx.mentionedJids[0];
    if (!target) return ctx.reply("💍 Usage: *.marry @user*");
    if (target === ctx.sender) return ctx.reply("❌ You can't marry yourself! 😂");
    const me = getUser(ctx.sender);
    if (me.marriedTo) return ctx.reply(`❌ You're already married to @${me.marriedTo.split("@")[0]}! Use *.divorce* first.`);
    const them = getUser(target);
    if (them.marriedTo) return ctx.reply(`❌ @${target.split("@")[0]} is already married to someone else!`);
    me.marriedTo = target;
    me.name = ctx.pushName;
    them.marriedTo = ctx.sender;
    saveUser(ctx.sender, me);
    saveUser(target, them);
    await ctx.reply(`💍 *Marriage!*\n\n💒 *${ctx.pushName}* and *@${target.split("@")[0]}* are now married! 🎊\n\n_May your love last forever!_ ❤️`);
  },

  async divorce(ctx) {
    const me = getUser(ctx.sender);
    if (!me.marriedTo) return ctx.reply("❌ You're not married. Use *.marry @user* to propose!");
    const exJid = me.marriedTo;
    const ex = getUser(exJid);
    ex.marriedTo = "";
    me.marriedTo = "";
    saveUser(ctx.sender, me);
    saveUser(exJid, ex);
    await ctx.reply(`💔 *Divorced.*\n\nYou are now single. @${exJid.split("@")[0]} is also free.\n\n_Better things are ahead!_ 🌅`);
  },

  async relationship(ctx) {
    const user = getUser(ctx.sender);
    if (!user.marriedTo) {
      await ctx.reply(`💔 *Relationship Status*\n\n👤 ${ctx.pushName}\n💍 Status: *Single*\n\n_Use .marry @user to propose!_`);
    } else {
      await ctx.reply(`❤️ *Relationship Status*\n\n👤 ${ctx.pushName}\n💍 Status: *Married*\n💑 Partner: @${user.marriedTo.split("@")[0]}\n\n_May your love last forever!_`);
    }
  },
};
