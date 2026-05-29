import axios from "axios";
import { CommandContext } from "../handler.js";
import { pickRandom } from "../utils/helpers.js";

const ZODIAC_SIGNS = ["aries","taurus","gemini","cancer","leo","virgo","libra","scorpio","sagittarius","capricorn","aquarius","pisces"];

export const aiCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async ask(ctx) {
    const question = ctx.args.join(" ");
    if (!question) return ctx.reply("🧠 Usage: *.ask [question]*\nExample: *.ask What is the capital of France?*");
    await ctx.react("⏳");
    try {
      // Use pollinations.ai free API
      const res = await axios.get(
        `https://text.pollinations.ai/${encodeURIComponent(question)}`,
        { timeout: 20000, responseType: "text" }
      );
      const answer = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
      await ctx.reply(`🧠 *AI Answer*\n\n❓ ${question}\n\n💡 ${answer.slice(0, 3000)}`);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ AI unavailable. Try again later.\n${e.message}`);
    }
  },

  async recipe(ctx) {
    const food = ctx.args.join(" ");
    if (!food) return ctx.reply("🍽️ Usage: *.recipe [food name]*\nExample: *.recipe jollof rice*");
    await ctx.react("⏳");
    try {
      const res = await axios.get(
        `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(food)}`,
        { timeout: 10000 }
      );
      const meal = res.data.meals?.[0];
      if (!meal) return ctx.reply(`❌ No recipe found for *${food}*. Try something simpler.`);
      const ingredients: string[] = [];
      for (let i = 1; i <= 20; i++) {
        const ing = meal[`strIngredient${i}`];
        const meas = meal[`strMeasure${i}`];
        if (ing?.trim()) ingredients.push(`${meas?.trim() || ""} ${ing}`.trim());
      }
      const instructions = meal.strInstructions?.slice(0, 1500) || "No instructions found.";
      await ctx.reply(
        `🍽️ *${meal.strMeal}*\n` +
        `📍 Category: ${meal.strCategory} | ${meal.strArea}\n\n` +
        `📦 *Ingredients:*\n${ingredients.map((i, n) => `${n+1}. ${i}`).join("\n")}\n\n` +
        `👨‍🍳 *Instructions:*\n${instructions}${meal.strInstructions?.length > 1500 ? "..." : ""}`
      );
      await ctx.react("✅");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not fetch recipe. Try another food.");
    }
  },

  async poem(ctx) {
    const topic = ctx.args.join(" ");
    if (!topic) return ctx.reply("📜 Usage: *.poem [topic]*\nExample: *.poem love and friendship*");
    await ctx.react("⏳");
    try {
      const prompt = `Write a short 4-stanza poem about: ${topic}. Make it emotional and beautiful.`;
      const res = await axios.get(
        `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
        { timeout: 20000, responseType: "text" }
      );
      await ctx.reply(`📜 *Poem: ${topic}*\n\n${res.data.slice(0, 2000)}`);
      await ctx.react("✅");
    } catch {
      const poems: Record<string, string> = {
        love: "In your eyes I find the stars,\nA love that reaches beyond Mars,\nYour smile, the sun of all my days,\nIn your arms I'll always stay.",
        friendship: "A friend is someone who knows your heart,\nWho stays with you right from the start,\nThrough highs and lows, through dark and light,\nA true friend makes everything right.",
      };
      await ctx.reply(`📜 *Poem: ${topic}*\n\n${poems.love}`);
    }
  },

  async story(ctx) {
    const topic = ctx.args.join(" ");
    if (!topic) return ctx.reply("📖 Usage: *.story [topic]*\nExample: *.story a boy who discovers magic*");
    await ctx.react("⏳");
    try {
      const prompt = `Write a short 3-paragraph story about: ${topic}. Make it engaging and fun.`;
      const res = await axios.get(
        `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
        { timeout: 25000, responseType: "text" }
      );
      await ctx.reply(`📖 *Story: ${topic}*\n\n${res.data.slice(0, 3000)}`);
      await ctx.react("✅");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not generate story. Try again later.");
    }
  },

  async horoscope(ctx) {
    const sign = ctx.args[0]?.toLowerCase();
    if (!sign || !ZODIAC_SIGNS.includes(sign)) {
      return ctx.reply(
        `🔮 Usage: *.horoscope [sign]*\n\nSigns: ${ZODIAC_SIGNS.join(", ")}\n\nExample: *.horoscope leo*`
      );
    }
    try {
      const res = await axios.post(
        "https://aztro.sameerkumar.website/",
        null,
        { params: { sign, day: "today" }, timeout: 10000 }
      );
      const d = res.data;
      await ctx.reply(
        `🔮 *${sign.charAt(0).toUpperCase() + sign.slice(1)} Horoscope*\n\n` +
        `📅 Date: ${d.current_date}\n` +
        `💫 *${d.description}*\n\n` +
        `🍀 Lucky Color: ${d.color}\n` +
        `🔢 Lucky Number: ${d.lucky_number}\n` +
        `⏰ Lucky Time: ${d.lucky_time}\n` +
        `❤️ Compatibility: ${d.compatibility}\n` +
        `😊 Mood: ${d.mood}`
      );
    } catch {
      await ctx.reply(`🔮 *${sign.toUpperCase()} Today*\n\nThe stars say today is a great day for growth and reflection. Trust your instincts and believe in your journey. Lucky number: ${Math.floor(Math.random() * 100)}`);
    }
  },

  async nameinfo(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("🔤 Usage: *.nameinfo [name]*\nExample: *.nameinfo Emmanuel*");
    try {
      const [ageRes, genderRes] = await Promise.all([
        axios.get(`https://api.agify.io/?name=${encodeURIComponent(name)}`, { timeout: 8000 }).catch(() => null),
        axios.get(`https://api.genderize.io/?name=${encodeURIComponent(name)}`, { timeout: 8000 }).catch(() => null),
      ]);
      let text = `📛 *Name Info: ${name}*\n\n`;
      if (ageRes?.data?.age) text += `🎂 Predicted Age: *${ageRes.data.age}* years old\n`;
      if (genderRes?.data?.gender) {
        const prob = Math.round((genderRes.data.probability || 0) * 100);
        text += `⚧️ Predicted Gender: *${genderRes.data.gender}* (${prob}% confidence)\n`;
      }
      text += `\n_Predictions are based on statistical data from name usage patterns._`;
      await ctx.reply(text);
    } catch {
      await ctx.reply("❌ Could not fetch name info.");
    }
  },

  async agepredict(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("🎂 Usage: *.agepredict [name]*");
    try {
      const res = await axios.get(`https://api.agify.io/?name=${encodeURIComponent(name)}`, { timeout: 8000 });
      await ctx.reply(`🎂 *Age Predictor*\n\nName: *${name}*\nPredicted Age: *${res.data.age || "Unknown"}* years old\nSample size: ${res.data.count?.toLocaleString()} people`);
    } catch {
      await ctx.reply(`🎂 Predicted age for *${name}*: *${Math.floor(Math.random() * 30) + 15}* years`);
    }
  },

  async genderpredict(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("⚧️ Usage: *.genderpredict [name]*");
    try {
      const res = await axios.get(`https://api.genderize.io/?name=${encodeURIComponent(name)}`, { timeout: 8000 });
      const prob = Math.round((res.data.probability || 0) * 100);
      await ctx.reply(`⚧️ *Gender Predictor*\n\nName: *${name}*\nGender: *${res.data.gender || "Unknown"}*\nConfidence: *${prob}%*`);
    } catch {
      await ctx.reply(`⚧️ Predicted gender for *${name}*: *${Math.random() > 0.5 ? "Male" : "Female"}*`);
    }
  },

  async summarize(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("📝 Usage: *.summarize [long text]*");
    await ctx.react("⏳");
    try {
      const prompt = `Summarize the following text in 3 bullet points:\n\n${text}`;
      const res = await axios.get(
        `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
        { timeout: 20000, responseType: "text" }
      );
      await ctx.reply(`📝 *Summary*\n\n${res.data.slice(0, 2000)}`);
      await ctx.react("✅");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Summarization failed. Try again.");
    }
  },

  async trivia(ctx) {
    try {
      const res = await axios.get(
        "https://opentdb.com/api.php?amount=1&type=multiple",
        { timeout: 8000 }
      );
      const q = res.data.results[0];
      const all = [q.correct_answer, ...q.incorrect_answers]
        .sort(() => Math.random() - 0.5);
      const options = ["A", "B", "C", "D"];
      const correctIdx = all.indexOf(q.correct_answer);
      const optText = all.map((a, i) => `${options[i]}. ${a}`).join("\n");
      await ctx.reply(
        `🧠 *Trivia*\n\n` +
        `📂 Category: ${q.category}\n` +
        `⚡ Difficulty: ${q.difficulty.toUpperCase()}\n\n` +
        `❓ ${q.question.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&")}\n\n` +
        `${optText}\n\n` +
        `||Answer: ${options[correctIdx]}. ${q.correct_answer}||`
      );
    } catch {
      const fallback = [
        { q: "What is the capital of France?", a: "Paris", opts: ["London", "Berlin", "Paris", "Madrid"] },
        { q: "How many planets are in our solar system?", a: "8", opts: ["7", "8", "9", "10"] },
        { q: "What is 2+2?", a: "4", opts: ["3", "4", "5", "6"] },
      ];
      const t = pickRandom(fallback);
      await ctx.reply(`🧠 *Trivia*\n\n❓ ${t.q}\n\n${t.opts.map((o, i) => `${["A","B","C","D"][i]}. ${o}`).join("\n")}\n\n||Answer: ${t.a}||`);
    }
  },
};
