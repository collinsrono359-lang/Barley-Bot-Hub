import axios from "axios";
import { CommandContext } from "../handler.js";

export const searchCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async google(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🔍 Usage: *.google [query]*");
    try {
      const res = await axios.get(
        `https://ddg-api.hvass.uk/search?query=${encodeURIComponent(query)}&limit=3`,
        { timeout: 10000 }
      );
      if (!res.data?.results?.length) throw new Error("No results");
      const results = res.data.results.slice(0, 3);
      let text = `🔍 *Google: ${query}*\n\n`;
      results.forEach((r: any, i: number) => {
        text += `*${i+1}. ${r.title}*\n${r.description?.slice(0,120) || ""}\n🔗 ${r.url}\n\n`;
      });
      await ctx.reply(text);
    } catch {
      await ctx.reply(`🔍 *Search: ${query}*\n\n_No results from API. Try: https://www.google.com/search?q=${encodeURIComponent(query)}_`);
    }
  },

  async image(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🖼️ Usage: *.image [query]*");
    await ctx.react("⏳");
    try {
      // Use Unsplash for free images
      const res = await axios.get(
        `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1`,
        {
          headers: { Authorization: `Client-ID ${process.env["UNSPLASH_KEY"] || "demo"}` },
          timeout: 10000,
        }
      );
      const photo = res.data.results[0];
      if (!photo) throw new Error("No images");
      const buf = Buffer.from((await axios.get(photo.urls.regular, { responseType: "arraybuffer", timeout: 15000 })).data);
      await ctx.sendImage(buf, `🖼️ *${query}*\n📸 Photo by ${photo.user.name}`);
      await ctx.react("✅");
    } catch {
      // Fallback: Picsum random image
      try {
        const buf = Buffer.from((await axios.get(`https://picsum.photos/800/600`, { responseType: "arraybuffer", timeout: 10000 })).data);
        await ctx.sendImage(buf, `🖼️ *Image search result for: ${query}*\n_Set UNSPLASH_KEY for real image search_`);
        await ctx.react("✅");
      } catch {
        await ctx.react("❌");
        await ctx.reply("❌ Image search unavailable. Set UNSPLASH_KEY env var.");
      }
    }
  },

  async news(ctx) {
    const topic = ctx.args.join(" ") || "world";
    try {
      const res = await axios.get(
        `https://gnews.io/api/v4/search?q=${encodeURIComponent(topic)}&lang=en&max=3&token=${process.env["GNEWS_KEY"] || "demo"}`,
        { timeout: 10000 }
      );
      const articles = res.data.articles;
      if (!articles?.length) throw new Error("No articles");
      let text = `📰 *News: ${topic}*\n\n`;
      articles.forEach((a: any, i: number) => {
        text += `*${i+1}. ${a.title}*\n${a.description?.slice(0,100) || ""}\n🗞️ ${a.source.name}\n🔗 ${a.url}\n\n`;
      });
      await ctx.reply(text);
    } catch {
      await ctx.reply(`📰 *News Search*\n\nSet GNEWS_KEY env var for live news.\n\nFor now, search on Google News:\nhttps://news.google.com/search?q=${encodeURIComponent(topic)}`);
    }
  },

  async movie(ctx) {
    const title = ctx.args.join(" ");
    if (!title) return ctx.reply("🎬 Usage: *.movie [title]*");
    try {
      const res = await axios.get(
        `https://www.omdbapi.com/?t=${encodeURIComponent(title)}&apikey=${process.env["OMDB_KEY"] || "trilogy"}`,
        { timeout: 10000 }
      );
      const m = res.data;
      if (m.Response === "False") return ctx.reply(`❌ Movie not found: *${title}*`);
      await ctx.reply(
        `🎬 *${m.Title}* (${m.Year})\n\n` +
        `⭐ Rating: ${m.imdbRating}/10 (${m.imdbVotes} votes)\n` +
        `📁 Genre: ${m.Genre}\n` +
        `🎭 Director: ${m.Director}\n` +
        `👥 Cast: ${m.Actors}\n` +
        `⏱️ Runtime: ${m.Runtime}\n` +
        `🌍 Country: ${m.Country}\n\n` +
        `📋 *Plot:*\n${m.Plot}\n\n` +
        `🏆 Awards: ${m.Awards}`
      );
    } catch {
      await ctx.reply(`❌ Movie info unavailable. Set OMDB_KEY env var.\nFree key at: omdbapi.com`);
    }
  },

  async github(ctx) {
    const username = ctx.args[0];
    if (!username) return ctx.reply("🐙 Usage: *.github [username]*");
    try {
      const [userRes, repoRes] = await Promise.all([
        axios.get(`https://api.github.com/users/${username}`, { timeout: 10000 }),
        axios.get(`https://api.github.com/users/${username}/repos?sort=stars&per_page=3`, { timeout: 10000 }),
      ]);
      const u = userRes.data;
      const repos = repoRes.data;
      let text = `🐙 *GitHub: ${u.login}*\n\n`;
      text += `📛 Name: ${u.name || "N/A"}\n`;
      text += `📋 Bio: ${u.bio || "None"}\n`;
      text += `🏢 Company: ${u.company || "N/A"}\n`;
      text += `📍 Location: ${u.location || "N/A"}\n`;
      text += `👥 Followers: ${u.followers} | Following: ${u.following}\n`;
      text += `📦 Public Repos: ${u.public_repos}\n`;
      text += `🔗 ${u.html_url}\n\n`;
      if (repos.length) {
        text += `⭐ *Top Repos:*\n`;
        repos.forEach((r: any) => { text += `• ${r.name} (${r.stargazers_count}⭐)\n`; });
      }
      await ctx.reply(text);
    } catch {
      await ctx.reply(`❌ GitHub user not found: *${username}*`);
    }
  },

  async npm(ctx) {
    const pkg = ctx.args[0];
    if (!pkg) return ctx.reply("📦 Usage: *.npm [package-name]*");
    try {
      const res = await axios.get(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`, { timeout: 10000 });
      const d = res.data;
      const latest = d["dist-tags"]?.latest || "N/A";
      const info = d.versions?.[latest] || {};
      await ctx.reply(
        `📦 *NPM: ${d.name}*\n\n` +
        `📝 Description: ${d.description || "N/A"}\n` +
        `🏷️ Latest: v${latest}\n` +
        `📄 License: ${info.license || d.license || "N/A"}\n` +
        `🔗 ${d.homepage || `https://npmjs.com/package/${pkg}`}\n` +
        `📅 Updated: ${new Date(d.time?.modified || "").toLocaleDateString()}`
      );
    } catch {
      await ctx.reply(`❌ Package not found: *${pkg}*`);
    }
  },

  async food(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("🍎 Usage: *.food [food name]*");
    try {
      const res = await axios.get(
        `https://api.edamam.com/api/food-database/v2/parser?ingr=${encodeURIComponent(name)}&app_id=demo&app_key=demo`,
        { timeout: 10000 }
      ).catch(() => null);
      // Fallback to FoodData Central
      const res2 = await axios.get(
        `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(name)}&pageSize=1&api_key=DEMO_KEY`,
        { timeout: 10000 }
      );
      const food = res2.data.foods?.[0];
      if (!food) return ctx.reply(`❌ Food not found: *${name}*`);
      const nutrients = food.foodNutrients?.slice(0, 5);
      let text = `🍎 *${food.description}*\n\n`;
      text += `📦 Brand: ${food.brandOwner || "Generic"}\n`;
      text += `📋 Category: ${food.foodCategory || "N/A"}\n\n`;
      if (nutrients?.length) {
        text += `🔬 *Nutrition (per 100g):*\n`;
        nutrients.forEach((n: any) => {
          text += `• ${n.nutrientName}: ${n.value?.toFixed(1)} ${n.unitName}\n`;
        });
      }
      await ctx.reply(text);
    } catch {
      await ctx.reply(`❌ Food info unavailable. Try the USDA food database.`);
    }
  },

  async pokemon(ctx) {
    const nameOrId = ctx.args[0]?.toLowerCase();
    if (!nameOrId) return ctx.reply("🎮 Usage: *.pokemon [name or id]*\nExample: *.pokemon pikachu*");
    try {
      const res = await axios.get(`https://pokeapi.co/api/v2/pokemon/${nameOrId}`, { timeout: 10000 });
      const p = res.data;
      const types = p.types.map((t: any) => t.type.name).join(", ");
      const abilities = p.abilities.map((a: any) => a.ability.name).join(", ");
      const stats = p.stats.map((s: any) => `${s.stat.name}: ${s.base_stat}`).join(" | ");
      const spriteUrl = p.sprites.front_default;
      if (spriteUrl) {
        const buf = Buffer.from((await axios.get(spriteUrl, { responseType: "arraybuffer" })).data);
        await ctx.sendImage(buf,
          `🎮 *#${p.id} ${p.name.toUpperCase()}*\n\n` +
          `⚡ Types: ${types}\n` +
          `🏃 Abilities: ${abilities}\n` +
          `📏 Height: ${p.height / 10}m | Weight: ${p.weight / 10}kg\n` +
          `📊 Stats: ${stats}`
        );
      } else {
        await ctx.reply(`🎮 *#${p.id} ${p.name.toUpperCase()}*\n\nTypes: ${types}\nAbilities: ${abilities}`);
      }
    } catch {
      await ctx.reply(`❌ Pokemon not found: *${nameOrId}*`);
    }
  },
};
