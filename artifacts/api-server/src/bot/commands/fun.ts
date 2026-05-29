import axios from "axios";
import { CommandContext } from "../handler.js";
import { pickRandom } from "../utils/helpers.js";

const DARES = [
  "Text the 5th contact in your phone 'I love you' 😂",
  "Do 20 jumping jacks right now!",
  "Send a voice note singing your favourite song",
  "Change your profile pic to a funny face for 1 hour",
  "Send a message to your parents saying 'I ate a bug today'",
  "Do your best impression of a celebrity and voice note it",
  "Eat a spoon of hot sauce (if you have it)",
  "Post an embarrassing story about yourself here",
  "Call a friend and speak only in an accent for 2 minutes",
  "Do 10 push-ups right now and don't lie about it",
  "Send a voice note saying 'I am the greatest' 5 times",
  "Tag someone and tell them why they're your favourite person",
];

const TRUTHS = [
  "What's the most embarrassing thing you've ever done?",
  "Who was your first crush and what happened?",
  "What's a secret you've never told anyone?",
  "What's the worst thing you've ever said to someone?",
  "Have you ever cheated in a game or test?",
  "What's your biggest fear?",
  "What's the most childish thing you still do?",
  "Have you ever lied to your parents about where you were?",
  "What's the weirdest dream you've ever had?",
  "What song do you secretly love but pretend to hate?",
  "What's something you're genuinely bad at?",
  "Have you ever blamed someone else for something you did?",
];

const EIGHT_BALL = [
  "✅ It is certain.", "✅ It is decidedly so.", "✅ Without a doubt.",
  "✅ Yes, definitely!", "✅ You may rely on it.", "✅ As I see it, yes.",
  "✅ Most likely.", "🤔 Reply hazy, try again.", "🤔 Ask again later.",
  "🤔 Better not tell you now.", "🤔 Cannot predict now.",
  "❌ Don't count on it.", "❌ My reply is no.", "❌ My sources say no.",
  "❌ Outlook not so good.", "❌ Very doubtful.",
];

const ROASTS = [
  "You're the human version of a participation trophy 🏆",
  "If brains were petrol, you wouldn't have enough to power an ant's motorcycle 🐜",
  "I'd agree with you but then we'd both be wrong 😬",
  "You're proof that evolution can go in reverse 🦧",
  "You're not stupid, you just have bad luck thinking 💭",
  "I'd explain it to you but I left my crayons at home 🖍️",
  "You have your whole life to be an idiot. Why not take today off? 😂",
  "I'm jealous of people who've never met you 🤷",
  "You're like a cloud — when you disappear, it's a beautiful day ☀️",
  "Brains aren't everything. In your case they're nothing 😬",
];

const COMPLIMENTS = [
  "You light up every room you walk into ✨",
  "Your smile could cure world hunger fr 😊",
  "You're genuinely one of the most interesting people I know 🌟",
  "The world is a better place with you in it 💫",
  "You're stronger than you think, and more loved than you know 💪❤️",
  "Your energy is absolutely contagious — in the best way 🔥",
  "Everything you set your mind to, you crush it 👑",
  "You have a gift for making others feel seen and valued 💎",
  "You're the type of person that makes strangers feel like friends 🤝",
  "Your potential is limitless, don't let anyone tell you otherwise 🚀",
];

const WOULDYOU = [
  ["Have the ability to fly", "Have the ability to be invisible"],
  ["Live in the past", "Live in the future"],
  ["Be the smartest person", "Be the funniest person"],
  ["Always have fast internet", "Always have perfect weather"],
  ["Know how you'll die", "Know when you'll die"],
  ["Speak every language", "Play every instrument"],
  ["Have $1M now", "Get $5,000/month forever"],
  ["Never use social media again", "Never watch TV/movies again"],
  ["Be famous but hated", "Be unknown but deeply loved"],
  ["Always be underdressed", "Always be overdressed"],
];

const FACTS = [
  "🐙 Octopuses have 3 hearts and blue blood!",
  "🍯 Honey never expires — archaeologists found 3000-year-old honey in Egyptian tombs still edible!",
  "⚡ A bolt of lightning is 5x hotter than the sun's surface.",
  "🦷 Sharks are the only animals that never get cancer (mostly).",
  "🌍 There are more trees on Earth than stars in the Milky Way.",
  "🐧 Penguins propose to their partners with pebbles.",
  "🧠 Your brain generates enough electricity to power a small light bulb.",
  "🦷 An adult has 32 teeth. A snail has over 25,000.",
  "🌊 The Pacific Ocean is larger than all land on Earth combined.",
  "🐘 Elephants are the only animals that can't jump.",
  "😴 You can't sneeze while sleeping — reflexes shut off.",
  "🐝 A bee has to visit 2 million flowers to make 1 pound of honey.",
];

export const funCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async joke(ctx) {
    const res = await axios.get("https://v2.jokeapi.dev/joke/Any?blacklistFlags=nsfw,racist,sexist", { timeout: 8000 });
    const j = res.data;
    if (j.type === "single") {
      await ctx.reply(`😂 *Joke*\n\n${j.joke}`);
    } else {
      await ctx.reply(`😂 *Joke*\n\n${j.setup}\n\n> ${j.delivery}`);
    }
  },

  async dadjoke(ctx) {
    const res = await axios.get("https://icanhazdadjoke.com/", {
      headers: { Accept: "application/json" },
      timeout: 8000,
    });
    await ctx.reply(`👨 *Dad Joke*\n\n${res.data.joke}`);
  },

  async fact(ctx) {
    try {
      const res = await axios.get("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en", { timeout: 8000 });
      await ctx.reply(`🤓 *Random Fact*\n\n${res.data.text}`);
    } catch {
      await ctx.reply(`🤓 *Random Fact*\n\n${pickRandom(FACTS)}`);
    }
  },

  async quote(ctx) {
    try {
      const res = await axios.get("https://api.quotable.io/random", { timeout: 8000 });
      await ctx.reply(`💬 *Quote*\n\n_"${res.data.content}"_\n\n— *${res.data.author}*`);
    } catch {
      const quotes = [
        { content: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
        { content: "In the middle of every difficulty lies opportunity.", author: "Albert Einstein" },
        { content: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle" },
        { content: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
      ];
      const q = pickRandom(quotes);
      await ctx.reply(`💬 *Quote*\n\n_"${q.content}"_\n\n— *${q.author}*`);
    }
  },

  async riddle(ctx) {
    const riddles = [
      { q: "I speak without a mouth and hear without ears. I have no body, but I come alive with the wind. What am I?", a: "An Echo" },
      { q: "The more you take, the more you leave behind. What am I?", a: "Footsteps" },
      { q: "I have cities, but no houses live there. I have mountains, but no trees grow there. What am I?", a: "A Map" },
      { q: "What has hands but can't clap?", a: "A clock" },
      { q: "What gets wetter as it dries?", a: "A towel" },
      { q: "What can you catch but not throw?", a: "A cold" },
      { q: "I'm light as a feather, yet no man can hold me for long. What am I?", a: "Your breath" },
      { q: "What has many keys but can't open a single lock?", a: "A piano" },
    ];
    const r = pickRandom(riddles);
    await ctx.reply(`🧩 *Riddle*\n\n${r.q}\n\n_Reply with your answer! (Answer: spoiler below)_\n||\n|| Answer: *${r.a}* ||`);
  },

  async dare(ctx) {
    await ctx.reply(`🎯 *DARE!*\n\n${pickRandom(DARES)}`);
  },

  async truth(ctx) {
    await ctx.reply(`💭 *TRUTH!*\n\n${pickRandom(TRUTHS)}`);
  },

  async "8ball"(ctx) {
    const question = ctx.args.join(" ");
    if (!question) return ctx.reply("❓ Ask me a question!\n\nExample: *.8ball Will I be rich?*");
    const answer = pickRandom(EIGHT_BALL);
    await ctx.reply(`🎱 *Magic 8 Ball*\n\n❓ ${question}\n\n${answer}`);
  },

  async rps(ctx) {
    const choices = ["rock", "paper", "scissors"];
    const playerChoice = ctx.args[0]?.toLowerCase();
    if (!playerChoice || !choices.includes(playerChoice)) {
      return ctx.reply("✊ *Rock Paper Scissors*\n\nUsage: *.rps rock/paper/scissors*");
    }
    const botChoice = pickRandom(choices);
    const icons: Record<string, string> = { rock: "🪨", paper: "📄", scissors: "✂️" };
    let result = "";
    if (playerChoice === botChoice) result = "🤝 It's a *Tie!*";
    else if (
      (playerChoice === "rock" && botChoice === "scissors") ||
      (playerChoice === "paper" && botChoice === "rock") ||
      (playerChoice === "scissors" && botChoice === "paper")
    ) result = "🏆 You *Win!*";
    else result = "😈 Bot *Wins!*";
    await ctx.reply(`✊ *Rock Paper Scissors*\n\nYou: ${icons[playerChoice]} ${playerChoice}\nBot: ${icons[botChoice]} ${botChoice}\n\n${result}`);
  },

  async dice(ctx) {
    const sides = parseInt(ctx.args[0]) || 6;
    const roll = Math.floor(Math.random() * sides) + 1;
    await ctx.reply(`🎲 *Dice Roll (d${sides})*\n\nYou rolled: *${roll}*`);
  },

  async flip(ctx) {
    const result = Math.random() < 0.5 ? "🪙 *HEADS*" : "🪙 *TAILS*";
    await ctx.reply(`*Coin Flip*\n\n${result}`);
  },

  async pick(ctx) {
    const options = ctx.args.join(" ").split("|").map(s => s.trim()).filter(Boolean);
    if (options.length < 2) return ctx.reply("🎯 Usage: *.pick option1 | option2 | option3*");
    const chosen = pickRandom(options);
    await ctx.reply(`🎯 *Random Pick*\n\nOptions: ${options.join(", ")}\n\n✅ I choose: *${chosen}*`);
  },

  async would(ctx) {
    const input = ctx.args.join(" ");
    let opt1: string, opt2: string;
    if (input.includes("|")) {
      [opt1, opt2] = input.split("|").map(s => s.trim());
    } else {
      [opt1, opt2] = pickRandom(WOULDYOU);
    }
    if (!opt1 || !opt2) return ctx.reply("🤔 Usage: *.would option1 | option2*");
    await ctx.reply(`🤔 *Would You Rather…*\n\n🅰️ ${opt1}\n\n— OR —\n\n🅱️ ${opt2}\n\n_React with 🅰️ or 🅱️!_`);
  },

  async roast(ctx) {
    await ctx.reply(`🔥 *ROASTED!*\n\n${pickRandom(ROASTS)}`);
  },

  async compliment(ctx) {
    await ctx.reply(`💫 *Compliment*\n\n${pickRandom(COMPLIMENTS)}`);
  },

  async ship(ctx) {
    const mentions = ctx.mentionedJids;
    if (mentions.length < 2 && ctx.args.length < 2) {
      return ctx.reply("💕 Usage: *.ship @person1 @person2*");
    }
    const person1 = mentions[0] ? `@${mentions[0].split("@")[0]}` : ctx.args[0];
    const person2 = mentions[1] ? `@${mentions[1].split("@")[0]}` : ctx.args[1];
    const percent = Math.floor(Math.random() * 101);
    const bar = "█".repeat(Math.floor(percent / 10)) + "░".repeat(10 - Math.floor(percent / 10));
    const msg = percent > 80 ? "Perfect match! 💕" : percent > 60 ? "Pretty good! 🥰" : percent > 40 ? "Could work! 🤔" : percent > 20 ? "Needs work... 😬" : "Not meant to be 💔";
    await ctx.reply(`💕 *Ship Meter*\n\n${person1} ❤️ ${person2}\n\n[${bar}] *${percent}%*\n\n${msg}`);
  },

  async rate(ctx) {
    const target = ctx.mentionedJids[0]
      ? `@${ctx.mentionedJids[0].split("@")[0]}`
      : ctx.args.join(" ") || ctx.pushName;
    const rate = Math.floor(Math.random() * 11);
    const bar = "⭐".repeat(rate) + "☆".repeat(10 - rate);
    await ctx.reply(`⭐ *Rating*\n\n${target}\n\n${bar} *${rate}/10*`);
  },

  async hug(ctx) {
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/hug", { timeout: 8000 });
      const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "you";
      await ctx.sendImage(
        Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer" })).data),
        `🤗 *${ctx.pushName}* hugs *${target}*!`
      );
    } catch {
      await ctx.reply(`🤗 *${ctx.pushName}* sends a big warm hug! 💕`);
    }
  },

  async kiss(ctx) {
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/kiss", { timeout: 8000 });
      const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "you";
      await ctx.sendImage(
        Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer" })).data),
        `💋 *${ctx.pushName}* kisses *${target}*!`
      );
    } catch {
      await ctx.reply(`💋 *${ctx.pushName}* blows a kiss! 😘`);
    }
  },

  async slap(ctx) {
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/slap", { timeout: 8000 });
      const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "you";
      await ctx.sendImage(
        Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer" })).data),
        `👋 *${ctx.pushName}* slaps *${target}*! WHAP! 😱`
      );
    } catch {
      await ctx.reply(`👋 *${ctx.pushName}* slaps *${ctx.mentionedJids[0] ? "@" + ctx.mentionedJids[0].split("@")[0] : "you"}* silly! 😂`);
    }
  },

  async punch(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "the air";
    await ctx.reply(`👊 *${ctx.pushName}* punches *${target}*! POW! 💥`);
  },

  async poke(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "you";
    await ctx.reply(`👉 *${ctx.pushName}* pokes *${target}*! hehe 😄`);
  },

  async pat(ctx) {
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/pat", { timeout: 8000 });
      const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "you";
      await ctx.sendImage(
        Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer" })).data),
        `🤗 *${ctx.pushName}* pats *${target}* on the head!`
      );
    } catch {
      await ctx.reply(`🤗 *${ctx.pushName}* pats *${ctx.mentionedJids[0] ? "@" + ctx.mentionedJids[0].split("@")[0] : "you"}* gently!`);
    }
  },

  async highfive(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "everyone";
    await ctx.reply(`🙌 *${ctx.pushName}* high-fives *${target}*!`);
  },

  async clap(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : "everyone";
    await ctx.reply(`👏 *${ctx.pushName}* claps for *${target}*! 👏👏👏`);
  },

  async bully(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : ctx.pushName;
    const bullies = [
      `${target} you absolute legend of chaos 😂`,
      `${target} what even are you doing with your life lmao`,
      `${target} I've seen better AI than you 🤖`,
      `${target} your WiFi must be as slow as your brain 📶`,
      `${target} I'd roast you but my mom said I can't burn trash 🗑️`,
    ];
    await ctx.reply(`😈 ${pickRandom(bullies)}`);
  },

  async crush(ctx) {
    const target = ctx.mentionedJids[0] ? `@${ctx.mentionedJids[0].split("@")[0]}` : ctx.args.join(" ");
    if (!target) return ctx.reply("💝 Usage: *.crush @person* — sends them a secret admirer note!");
    await ctx.reply(`💝 *Secret Admirer Alert!*\n\n@${target} — someone in this chat has a crush on you! 🥰\n_Who could it be...? 👀_`);
  },

  async pet(ctx) {
    try {
      const apis = [
        "https://dog.ceo/api/breeds/image/random",
        "https://api.thecatapi.com/v1/images/search",
      ];
      const api = pickRandom(apis);
      const res = await axios.get(api, { timeout: 8000 });
      const url = api.includes("dog") ? res.data.message : res.data[0]?.url;
      if (!url) throw new Error("No image");
      const buf = Buffer.from((await axios.get(url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, api.includes("dog") ? "🐶 Cute doggo!" : "🐱 Cute kitty!");
    } catch {
      await ctx.reply("🐾 Could not fetch pet image right now. Try again!");
    }
  },

  async slots(ctx) {
    const symbols = ["🍒", "🍋", "🍊", "🍇", "🔔", "⭐", "💎", "7️⃣"];
    const s1 = pickRandom(symbols), s2 = pickRandom(symbols), s3 = pickRandom(symbols);
    const win = s1 === s2 && s2 === s3;
    const two = s1 === s2 || s2 === s3 || s1 === s3;
    await ctx.reply(
      `🎰 *SLOTS*\n\n| ${s1} | ${s2} | ${s3} |\n\n${win ? "🏆 *JACKPOT! You win big!*" : two ? "✨ *Two of a kind! Small win!*" : "😔 *No match. Better luck next time!*"}`
    );
  },
};
