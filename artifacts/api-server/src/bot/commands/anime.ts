import axios from "axios";
import { CommandContext } from "../handler.js";
import { pickRandom } from "../utils/helpers.js";

const GIF_TYPES = ["hug", "kiss", "pat", "slap", "cry", "blush", "wave", "bite", "cuddle", "poke"];

export const animeCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async anime(ctx) {
    const title = ctx.args.join(" ");
    if (!title) return ctx.reply("🏮 Usage: *.anime [title]*\nExample: *.anime Naruto*");
    try {
      const res = await axios.get(
        `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(title)}&limit=1`,
        { timeout: 10000 }
      );
      const a = res.data.data?.[0];
      if (!a) return ctx.reply(`❌ Anime not found: *${title}*`);
      const img = a.images?.jpg?.large_image_url;
      let text = `🏮 *${a.title}*`;
      if (a.title_english && a.title_english !== a.title) text += ` (${a.title_english})`;
      text += `\n\n⭐ Score: ${a.score || "N/A"} | 📊 Rank: #${a.rank || "N/A"}\n`;
      text += `📁 Type: ${a.type} | 🎞️ Episodes: ${a.episodes || "?"}\n`;
      text += `📌 Status: ${a.status}\n`;
      text += `📅 Aired: ${a.aired?.string || "N/A"}\n`;
      text += `🎭 Genres: ${a.genres?.map((g: any) => g.name).join(", ") || "N/A"}\n\n`;
      text += `📋 ${a.synopsis?.slice(0, 500) || "No synopsis"}${a.synopsis?.length > 500 ? "..." : ""}`;
      if (img) {
        const buf = Buffer.from((await axios.get(img, { responseType: "arraybuffer", timeout: 10000 })).data);
        await ctx.sendImage(buf, text);
      } else {
        await ctx.reply(text);
      }
    } catch {
      await ctx.reply(`❌ Could not fetch anime info. Try again.`);
    }
  },

  async manga(ctx) {
    const title = ctx.args.join(" ");
    if (!title) return ctx.reply("📚 Usage: *.manga [title]*");
    try {
      const res = await axios.get(
        `https://api.jikan.moe/v4/manga?q=${encodeURIComponent(title)}&limit=1`,
        { timeout: 10000 }
      );
      const m = res.data.data?.[0];
      if (!m) return ctx.reply(`❌ Manga not found: *${title}*`);
      await ctx.reply(
        `📚 *${m.title}*\n\n` +
        `⭐ Score: ${m.score || "N/A"} | #${m.rank || "N/A"}\n` +
        `📖 Chapters: ${m.chapters || "?"} | Volumes: ${m.volumes || "?"}\n` +
        `📌 Status: ${m.status}\n` +
        `🎭 Genres: ${m.genres?.map((g: any) => g.name).join(", ") || "N/A"}\n\n` +
        `${m.synopsis?.slice(0, 600) || "No synopsis"}...`
      );
    } catch {
      await ctx.reply("❌ Could not fetch manga info.");
    }
  },

  async animequote(ctx) {
    try {
      const res = await axios.get("https://animechan.io/api/v1/quotes/random", { timeout: 8000 });
      const q = res.data.data;
      await ctx.reply(
        `🌸 *Anime Quote*\n\n` +
        `_"${q.content}"_\n\n` +
        `— *${q.character?.name || "Unknown"}*\n` +
        `📺 ${q.anime?.name || "Unknown"}`
      );
    } catch {
      const quotes = [
        { q: "Believe in yourself. Not in the you who believes in me. Not the me who believes in you. Believe in the you who believes in yourself.", c: "Kamina", a: "Gurren Lagann" },
        { q: "If you don't take risks, you can't create a future.", c: "Monkey D. Luffy", a: "One Piece" },
        { q: "Hard work is worthless for those that don't believe in themselves.", c: "Naruto Uzumaki", a: "Naruto" },
        { q: "You should never give up on life, no matter how you feel.", c: "Eren Yeager", a: "Attack on Titan" },
      ];
      const q = pickRandom(quotes);
      await ctx.reply(`🌸 *Anime Quote*\n\n_"${q.q}"_\n\n— *${q.c}*\n📺 ${q.a}`);
    }
  },

  async animefact(ctx) {
    const facts = [
      "🎌 The word 'anime' comes from the English word 'animation'. In Japan, it refers to ALL animation.",
      "🎌 Dragon Ball Z popularised the power level concept in anime culture.",
      "🎌 Hayao Miyazaki has stated he dislikes anime and manga culture, despite creating some of the greatest anime films.",
      "🎌 One Piece has over 1,000 episodes and has been running since 1999!",
      "🎌 The first anime ever created was Namakura Knife in 1917.",
      "🎌 Pokémon is the highest-grossing media franchise of all time, surpassing Hello Kitty and Star Wars.",
      "🎌 Naruto spent 7 years running, with 500 episodes.",
      "🎌 Attack on Titan's Hajime Isayama spent 11 years writing the story.",
      "🎌 Fullmetal Alchemist: Brotherhood has a 9.1 on IMDb — the highest-rated anime.",
      "🎌 'Kawaii' literally means 'lovable/cute' in Japanese.",
    ];
    await ctx.reply(pickRandom(facts));
  },

  async waifu(ctx) {
    await ctx.react("⏳");
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/waifu", { timeout: 8000 });
      const buf = Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, "🎀 *Random Waifu!*");
      await ctx.react("❤️");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not fetch waifu image.");
    }
  },

  async neko(ctx) {
    await ctx.react("⏳");
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/neko", { timeout: 8000 });
      const buf = Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, "🐱 *Random Neko!*");
      await ctx.react("😻");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not fetch neko image.");
    }
  },

  async husbando(ctx) {
    await ctx.react("⏳");
    try {
      const res = await axios.get("https://api.waifu.pics/sfw/husbando", { timeout: 8000 });
      const buf = Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, "💙 *Random Husbando!*");
      await ctx.react("💙");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not fetch husbando image.");
    }
  },

  async animegif(ctx) {
    const type = ctx.args[0]?.toLowerCase() || pickRandom(GIF_TYPES);
    const validType = GIF_TYPES.includes(type) ? type : pickRandom(GIF_TYPES);
    await ctx.react("⏳");
    try {
      const res = await axios.get(`https://api.waifu.pics/sfw/${validType}`, { timeout: 8000 });
      const buf = Buffer.from((await axios.get(res.data.url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, `🎭 *Anime ${validType}!*`);
      await ctx.react("✅");
    } catch {
      await ctx.react("❌");
      await ctx.reply(`❌ Could not fetch *${validType}* GIF.\n\nAvailable: ${GIF_TYPES.join(", ")}`);
    }
  },

  async topanime(ctx) {
    try {
      const res = await axios.get("https://api.jikan.moe/v4/top/anime?limit=10", { timeout: 10000 });
      const list = res.data.data;
      let text = `🏆 *TOP 10 ANIME*\n${"─".repeat(28)}\n\n`;
      list.forEach((a: any, i: number) => {
        text += `*${i+1}. ${a.title}*\n⭐ ${a.score || "N/A"} | ${a.type} | ${a.episodes || "?"} eps\n\n`;
      });
      await ctx.reply(text);
    } catch {
      await ctx.reply("❌ Could not fetch top anime list.");
    }
  },

  async character(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("👤 Usage: *.character [name]*\nExample: *.character Naruto*");
    try {
      const res = await axios.get(
        `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(name)}&limit=1`,
        { timeout: 10000 }
      );
      const c = res.data.data?.[0];
      if (!c) return ctx.reply(`❌ Character not found: *${name}*`);
      const img = c.images?.jpg?.image_url;
      let text = `👤 *${c.name}*`;
      if (c.name_kanji) text += ` (${c.name_kanji})`;
      text += `\n\n⭐ Favorites: ${c.favorites?.toLocaleString() || "N/A"}\n`;
      text += `📺 Anime: ${c.anime?.slice(0,3).map((a: any) => a.anime?.title).join(", ") || "N/A"}\n\n`;
      if (c.about) text += c.about.slice(0, 500);
      if (img) {
        const buf = Buffer.from((await axios.get(img, { responseType: "arraybuffer", timeout: 10000 })).data);
        await ctx.sendImage(buf, text);
      } else {
        await ctx.reply(text);
      }
    } catch {
      await ctx.reply("❌ Could not fetch character info.");
    }
  },
};
