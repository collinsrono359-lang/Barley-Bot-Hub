import { CommandContext } from "../handler.js";
import { getEconomy, saveEconomy, saveUser, getUser, getRichList } from "../store.js";
import { pickRandom, formatNumber } from "../utils/helpers.js";

const DAILY_AMOUNT = 500;
const WEEKLY_AMOUNT = 3500;
const WORK_MIN = 50;
const WORK_MAX = 300;
const COOLDOWN = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  work: 30 * 60 * 1000, // 30 min
};

const SHOP_ITEMS = [
  { id: "role_vip", name: "⭐ VIP Role", price: 5000, desc: "Exclusive VIP tag" },
  { id: "lucky_charm", name: "🍀 Lucky Charm", price: 2000, desc: "+50% gamble wins for 24h" },
  { id: "xp_boost", name: "📈 XP Boost", price: 3000, desc: "Double XP for 1 hour" },
  { id: "shield", name: "🛡️ Shield", price: 1500, desc: "Protect from robbery once" },
  { id: "trophy", name: "🏆 Trophy", price: 10000, desc: "Show off your wealth" },
  { id: "diamond", name: "💎 Diamond", price: 25000, desc: "Rare collectible" },
];

const WORK_MSGS = [
  "drove Uber and earned",
  "sold watermelons and earned",
  "fixed computers and earned",
  "did freelance coding and earned",
  "walked dogs and earned",
  "delivered food and earned",
  "taught a class and earned",
  "did graphic design and earned",
  "ran errands and earned",
  "won a mini-game and earned",
];

export const economyCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async balance(ctx) {
    const econ = getEconomy(ctx.sender);
    await ctx.reply(
      `💰 *Your Balance*\n\n` +
      `👛 Wallet: *$${formatNumber(econ.wallet)}*\n` +
      `🏦 Bank: *$${formatNumber(econ.bank)}*\n` +
      `💵 Total: *$${formatNumber(econ.wallet + econ.bank)}*`
    );
  },

  async daily(ctx) {
    const user = getUser(ctx.sender);
    const now = Date.now();
    const remaining = COOLDOWN.daily - (now - user.lastDaily);
    if (remaining > 0) {
      const h = Math.floor(remaining / 3600000);
      const m = Math.floor((remaining % 3600000) / 60000);
      return ctx.reply(`⏳ Daily cooldown: *${h}h ${m}m* remaining.`);
    }
    const econ = getEconomy(ctx.sender);
    econ.wallet += DAILY_AMOUNT;
    saveEconomy(ctx.sender, econ);
    user.lastDaily = now;
    user.name = ctx.pushName;
    saveUser(ctx.sender, user);
    await ctx.reply(`🎁 *Daily Reward!*\n\n+$${formatNumber(DAILY_AMOUNT)} added to wallet!\n💰 New balance: $${formatNumber(econ.wallet)}`);
  },

  async weekly(ctx) {
    const user = getUser(ctx.sender);
    const now = Date.now();
    const remaining = COOLDOWN.weekly - (now - user.lastWeekly);
    if (remaining > 0) {
      const d = Math.floor(remaining / 86400000);
      const h = Math.floor((remaining % 86400000) / 3600000);
      return ctx.reply(`⏳ Weekly cooldown: *${d}d ${h}h* remaining.`);
    }
    const econ = getEconomy(ctx.sender);
    econ.wallet += WEEKLY_AMOUNT;
    saveEconomy(ctx.sender, econ);
    user.lastWeekly = now;
    user.name = ctx.pushName;
    saveUser(ctx.sender, user);
    await ctx.reply(`🎊 *Weekly Reward!*\n\n+$${formatNumber(WEEKLY_AMOUNT)} added to wallet!\n💰 New balance: $${formatNumber(econ.wallet)}`);
  },

  async work(ctx) {
    const user = getUser(ctx.sender);
    const now = Date.now();
    const remaining = COOLDOWN.work - (now - user.lastWork);
    if (remaining > 0) {
      const m = Math.floor(remaining / 60000);
      return ctx.reply(`⏳ Work cooldown: *${m} minutes* remaining. Rest a bit!`);
    }
    const earned = Math.floor(Math.random() * (WORK_MAX - WORK_MIN + 1)) + WORK_MIN;
    const econ = getEconomy(ctx.sender);
    econ.wallet += earned;
    saveEconomy(ctx.sender, econ);
    user.lastWork = now;
    user.name = ctx.pushName;
    saveUser(ctx.sender, user);
    const msg = pickRandom(WORK_MSGS);
    await ctx.reply(`💼 *Work Done!*\n\n${ctx.pushName} ${msg} *$${formatNumber(earned)}*!\n💰 Wallet: $${formatNumber(econ.wallet)}`);
  },

  async rob(ctx) {
    if (!ctx.mentionedJids[0]) return ctx.reply("🦹 Usage: *.rob @user*");
    const target = ctx.mentionedJids[0];
    if (target === ctx.sender) return ctx.reply("❌ You can't rob yourself!");
    const myEcon = getEconomy(ctx.sender);
    const theirEcon = getEconomy(target);
    if (theirEcon.wallet < 100) return ctx.reply("❌ That person is too broke to rob! (< $100 in wallet)");
    if (myEcon.wallet < 200) return ctx.reply("❌ You need at least $200 in your wallet to attempt a robbery (bail money)!");
    const success = Math.random() > 0.4; // 60% success
    if (success) {
      const stolen = Math.floor(theirEcon.wallet * (0.1 + Math.random() * 0.2));
      myEcon.wallet += stolen;
      theirEcon.wallet -= stolen;
      saveEconomy(ctx.sender, myEcon);
      saveEconomy(target, theirEcon);
      await ctx.reply(`🦹 *Robbery Successful!*\n\nYou robbed *@${target.split("@")[0]}* and got away with *$${formatNumber(stolen)}*! 💨\n💰 Your wallet: $${formatNumber(myEcon.wallet)}`);
    } else {
      const fine = 200;
      myEcon.wallet = Math.max(0, myEcon.wallet - fine);
      saveEconomy(ctx.sender, myEcon);
      await ctx.reply(`🚔 *Caught!*\n\nYou got caught robbing @${target.split("@")[0]}! 😂\nYou paid a fine of *$${formatNumber(fine)}*.\n💰 Wallet: $${formatNumber(myEcon.wallet)}`);
    }
  },

  async transfer(ctx) {
    if (!ctx.mentionedJids[0]) return ctx.reply("💸 Usage: *.transfer @user [amount]*");
    const target = ctx.mentionedJids[0];
    if (target === ctx.sender) return ctx.reply("❌ You can't transfer to yourself!");
    const amount = parseInt(ctx.args[ctx.args.findIndex(a => /^\d+$/.test(a))]);
    if (!amount || amount < 1) return ctx.reply("💸 Specify an amount. Example: *.transfer @user 500*");
    const myEcon = getEconomy(ctx.sender);
    if (myEcon.wallet < amount) return ctx.reply(`❌ Insufficient funds. Wallet: $${formatNumber(myEcon.wallet)}`);
    const theirEcon = getEconomy(target);
    myEcon.wallet -= amount;
    theirEcon.wallet += amount;
    saveEconomy(ctx.sender, myEcon);
    saveEconomy(target, theirEcon);
    await ctx.reply(`💸 *Transfer Complete!*\n\n*$${formatNumber(amount)}* sent to @${target.split("@")[0]}!\n💰 Your wallet: $${formatNumber(myEcon.wallet)}`);
  },

  async shop(ctx) {
    let text = `🏪 *BOT SHOP*\n${"─".repeat(28)}\n\n`;
    SHOP_ITEMS.forEach(item => {
      text += `*${item.name}*\n💰 $${formatNumber(item.price)} | ${item.desc}\nBuy: *.buy ${item.id}*\n\n`;
    });
    text += `─────────────────\n_Use .balance to check your coins_`;
    await ctx.reply(text);
  },

  async buy(ctx) {
    const itemId = ctx.args[0];
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) return ctx.reply(`❌ Item not found. Use *.shop* to see available items.`);
    const econ = getEconomy(ctx.sender);
    if (econ.wallet < item.price) return ctx.reply(`❌ Not enough coins! Need $${formatNumber(item.price)}, you have $${formatNumber(econ.wallet)}.`);
    econ.wallet -= item.price;
    if (!econ.inventory) econ.inventory = [];
    econ.inventory.push(item.id);
    saveEconomy(ctx.sender, econ);
    await ctx.reply(`✅ *Purchased!*\n\n${item.name} — ${item.desc}\nPaid: $${formatNumber(item.price)}\n💰 Remaining: $${formatNumber(econ.wallet)}`);
  },

  async inventory(ctx) {
    const econ = getEconomy(ctx.sender);
    if (!econ.inventory?.length) return ctx.reply("🎒 Your inventory is empty. Use *.shop* to buy items!");
    const itemNames = econ.inventory.map(id => {
      const item = SHOP_ITEMS.find(i => i.id === id);
      return item ? `${item.name}` : id;
    });
    const counts: Record<string, number> = {};
    itemNames.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
    let text = `🎒 *Your Inventory*\n\n`;
    Object.entries(counts).forEach(([name, count]) => {
      text += `${name} ${count > 1 ? `x${count}` : ""}\n`;
    });
    await ctx.reply(text);
  },

  async sell(ctx) {
    const itemId = ctx.args[0];
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) return ctx.reply(`❌ Item not found. Check *.inventory* for your items.`);
    const econ = getEconomy(ctx.sender);
    const idx = econ.inventory?.indexOf(item.id);
    if (idx === undefined || idx === -1) return ctx.reply(`❌ You don't have *${item.name}* in your inventory.`);
    econ.inventory.splice(idx, 1);
    const sellPrice = Math.floor(item.price * 0.7);
    econ.wallet += sellPrice;
    saveEconomy(ctx.sender, econ);
    await ctx.reply(`💰 Sold *${item.name}* for *$${formatNumber(sellPrice)}*!\n(70% of original price)\n💰 Wallet: $${formatNumber(econ.wallet)}`);
  },

  async deposit(ctx) {
    const amount = parseInt(ctx.args[0]);
    if (!amount || amount < 1) return ctx.reply("🏦 Usage: *.deposit [amount]*");
    const econ = getEconomy(ctx.sender);
    if (econ.wallet < amount) return ctx.reply(`❌ Not enough in wallet. Wallet: $${formatNumber(econ.wallet)}`);
    econ.wallet -= amount;
    econ.bank += amount;
    saveEconomy(ctx.sender, econ);
    await ctx.reply(`🏦 *Deposited!*\n\n+$${formatNumber(amount)} to bank\n💵 Wallet: $${formatNumber(econ.wallet)}\n🏦 Bank: $${formatNumber(econ.bank)}`);
  },

  async withdraw(ctx) {
    const amount = parseInt(ctx.args[0]);
    if (!amount || amount < 1) return ctx.reply("💳 Usage: *.withdraw [amount]*");
    const econ = getEconomy(ctx.sender);
    if (econ.bank < amount) return ctx.reply(`❌ Not enough in bank. Bank: $${formatNumber(econ.bank)}`);
    econ.bank -= amount;
    econ.wallet += amount;
    saveEconomy(ctx.sender, econ);
    await ctx.reply(`💳 *Withdrawn!*\n\n+$${formatNumber(amount)} to wallet\n💵 Wallet: $${formatNumber(econ.wallet)}\n🏦 Bank: $${formatNumber(econ.bank)}`);
  },

  async bank(ctx) {
    const econ = getEconomy(ctx.sender);
    await ctx.reply(`🏦 *Bank Statement*\n\n💰 Balance: *$${formatNumber(econ.bank)}*\n\nUse *.deposit* or *.withdraw* to manage funds.`);
  },

  async richlist(ctx) {
    const list = getRichList(10);
    if (!list.length) return ctx.reply("🤑 No rich people yet. Start with *.daily*!");
    let text = `🤑 *TOP 10 RICHEST*\n${"─".repeat(28)}\n\n`;
    const medals = ["🥇", "🥈", "🥉"];
    list.forEach((u, i) => {
      text += `${medals[i] || `${i+1}.`} *${u.name}* — $${formatNumber(u.total)}\n`;
    });
    await ctx.reply(text);
  },

  async gamble(ctx) {
    const amount = parseInt(ctx.args[0]);
    if (!amount || amount < 10) return ctx.reply("🎲 Usage: *.gamble [amount]*\nMinimum: $10");
    const econ = getEconomy(ctx.sender);
    if (econ.wallet < amount) return ctx.reply(`❌ Not enough coins. Wallet: $${formatNumber(econ.wallet)}`);
    const win = Math.random() > 0.5;
    const multiplier = win ? (Math.random() > 0.8 ? 3 : 2) : 0;
    if (win) {
      const earned = amount * multiplier - amount;
      econ.wallet += earned;
      saveEconomy(ctx.sender, econ);
      await ctx.reply(`🎲 *YOU WON!* ${multiplier === 3 ? "🎊 JACKPOT!" : ""}\n\n+$${formatNumber(earned)}\n💰 Wallet: $${formatNumber(econ.wallet)}`);
    } else {
      econ.wallet -= amount;
      saveEconomy(ctx.sender, econ);
      await ctx.reply(`😔 *YOU LOST!*\n\n-$${formatNumber(amount)}\n💰 Wallet: $${formatNumber(econ.wallet)}\n\n_Better luck next time!_`);
    }
  },
};
