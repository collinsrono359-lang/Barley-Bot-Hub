import { CommandContext } from "../handler.js";
import { getUser, saveUser, getLeaderboard, addXP } from "../store.js";
import { formatNumber, progressBar } from "../utils/helpers.js";
import { OWNER } from "../config.js";

function xpForLevel(level: number): number {
  return Math.pow((level - 1) / 0.1, 2);
}

export const levelingCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async level(ctx) {
    const user = getUser(ctx.sender);
    const currentXp = user.xp;
    const currentLevel = user.level;
    const nextLevelXp = xpForLevel(currentLevel + 1);
    const currentLevelXp = xpForLevel(currentLevel);
    const progress = Math.min(100, Math.round((currentXp - currentLevelXp) / (nextLevelXp - currentLevelXp) * 100));
    const bar = progressBar(progress, 15);
    await ctx.reply(
      `📊 *Level Info*\n\n` +
      `👤 ${user.name || ctx.pushName}\n` +
      `⭐ Level: *${currentLevel}*\n` +
      `✨ XP: *${formatNumber(currentXp)}*\n\n` +
      `Progress to Level ${currentLevel + 1}:\n` +
      `[${bar}] ${progress}%\n` +
      `${formatNumber(currentXp)} / ${formatNumber(Math.floor(nextLevelXp))} XP`
    );
  },

  async leaderboard(ctx) {
    const board = getLeaderboard(10);
    if (!board.length) return ctx.reply("📊 No users on the leaderboard yet. Start chatting to earn XP!");
    const medals = ["🥇", "🥈", "🥉"];
    let text = `🏆 *XP LEADERBOARD*\n${"─".repeat(28)}\n\n`;
    board.forEach((u, i) => {
      text += `${medals[i] || `${i+1}.`} *${u.name || "User"}* — Lv.${u.level} | ${formatNumber(u.xp)} XP\n`;
    });
    await ctx.reply(text);
  },

  async rank(ctx) {
    const board = getLeaderboard(1000);
    const rank = board.findIndex(u => u.jid === ctx.sender) + 1;
    const user = getUser(ctx.sender);
    if (rank === 0) return ctx.reply("❓ You're not on the leaderboard yet. Send some messages to earn XP!");
    await ctx.reply(`🏅 *Your Rank*\n\n👤 ${user.name || ctx.pushName}\n🏆 Rank: *#${rank}* of ${board.length}\n⭐ Level: *${user.level}*\n✨ XP: *${formatNumber(user.xp)}*`);
  },

  async xp(ctx) {
    const user = getUser(ctx.sender);
    await ctx.reply(
      `✨ *XP Breakdown*\n\n` +
      `Total XP: *${formatNumber(user.xp)}*\n` +
      `Current Level: *${user.level}*\n` +
      `Next Level at: *${formatNumber(Math.floor(xpForLevel(user.level + 1)))} XP*\n\n` +
      `_Send messages to earn XP!\nEach message = 5-15 XP_`
    );
  },

  async achievements(ctx) {
    const user = getUser(ctx.sender);
    const allBadges = [
      { id: "first_msg", emoji: "💬", name: "First Message", desc: "Send your first message" },
      { id: "level_5", emoji: "⭐", name: "Rising Star", desc: "Reach Level 5" },
      { id: "level_10", emoji: "🌟", name: "Star", desc: "Reach Level 10" },
      { id: "level_25", emoji: "🔥", name: "On Fire", desc: "Reach Level 25" },
      { id: "level_50", emoji: "💎", name: "Diamond", desc: "Reach Level 50" },
      { id: "rich", emoji: "💰", name: "Moneybags", desc: "Have $10,000 in wallet" },
      { id: "social", emoji: "❤️", name: "Social Butterfly", desc: "Give 10 reps" },
    ];
    // Auto-award based on stats
    if (user.level >= 5 && !user.badges.includes("level_5")) user.badges.push("level_5");
    if (user.level >= 10 && !user.badges.includes("level_10")) user.badges.push("level_10");
    if (user.level >= 25 && !user.badges.includes("level_25")) user.badges.push("level_25");
    saveUser(ctx.sender, user);
    let text = `🏅 *Achievements*\n\n`;
    allBadges.forEach(b => {
      const earned = user.badges.includes(b.id);
      text += `${earned ? b.emoji : "🔒"} *${b.name}* — ${b.desc} ${earned ? "✅" : ""}\n`;
    });
    await ctx.reply(text);
  },

  async givexp(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0];
    const amount = parseInt(ctx.args[ctx.args.length - 1]);
    if (!target || !amount) return ctx.reply("Usage: *.givexp @user [amount]*");
    const { leveled, newLevel } = addXP(target, "User", amount);
    await ctx.reply(`✅ Gave ${amount} XP to @${target.split("@")[0]}${leveled ? ` — they leveled up to ${newLevel}!` : ""}`);
  },

  async resetxp(ctx) {
    if (!ctx.isOwner) return ctx.reply("❌ Owner only.");
    const target = ctx.mentionedJids[0];
    if (!target) return ctx.reply("Usage: *.resetxp @user*");
    const user = getUser(target);
    user.xp = 0;
    user.level = 1;
    user.badges = [];
    saveUser(target, user);
    await ctx.reply(`✅ Reset XP for @${target.split("@")[0]}`);
  },
};
