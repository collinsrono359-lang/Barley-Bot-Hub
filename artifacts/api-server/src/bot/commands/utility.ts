import axios from "axios";
import { CommandContext } from "../handler.js";
import { generatePassword, sha256, toBase64, fromBase64, generateUUID, loremIpsum, formatUptime } from "../utils/helpers.js";
import { evaluate } from "mathjs";

export const utilityCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async weather(ctx) {
    const city = ctx.args.join(" ");
    if (!city) return ctx.reply("🌤️ Usage: *.weather [city]*\nExample: *.weather Lagos*");
    try {
      const res = await axios.get(
        `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
        { timeout: 10000 }
      );
      const d = res.data.current_condition[0];
      const area = res.data.nearest_area[0];
      const areaName = area.areaName[0]?.value || city;
      const country = area.country[0]?.value || "";
      const temp = d.temp_C;
      const feels = d.FeelsLikeC;
      const desc = d.weatherDesc[0]?.value || "N/A";
      const humidity = d.humidity;
      const wind = d.windspeedKmph;
      const visibility = d.visibility;
      await ctx.reply(
        `🌍 *Weather — ${areaName}, ${country}*\n\n` +
        `🌡️ Temperature: *${temp}°C* (Feels like ${feels}°C)\n` +
        `📋 Condition: *${desc}*\n` +
        `💧 Humidity: *${humidity}%*\n` +
        `💨 Wind: *${wind} km/h*\n` +
        `👁️ Visibility: *${visibility} km*`
      );
    } catch {
      await ctx.reply(`❌ Could not fetch weather for *${city}*. Check the city name.`);
    }
  },

  async calc(ctx) {
    const expr = ctx.args.join(" ");
    if (!expr) return ctx.reply("🧮 Usage: *.calc [expression]*\nExamples:\n*.calc 2+2*\n*.calc sqrt(144)*\n*.calc sin(pi/2)*");
    try {
      const result = evaluate(expr);
      await ctx.reply(`🧮 *Calculator*\n\n📝 ${expr}\n━━━━━━━━━━\n✅ = *${result}*`);
    } catch (e: any) {
      await ctx.reply(`❌ Invalid expression: ${e.message}`);
    }
  },

  async translate(ctx) {
    if (ctx.args.length < 2) return ctx.reply("🌐 Usage: *.translate [lang] [text]*\nExample: *.translate es Hello World*");
    const lang = ctx.args[0];
    const text = ctx.args.slice(1).join(" ");
    try {
      const res = await axios.get(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${lang}`,
        { timeout: 10000 }
      );
      const translated = res.data.responseData?.translatedText;
      if (!translated) throw new Error("Translation failed");
      await ctx.reply(`🌐 *Translation*\n\n📝 Original (en): ${text}\n🗣️ ${lang.toUpperCase()}: *${translated}*`);
    } catch {
      await ctx.reply("❌ Translation failed. Use ISO lang codes like: es, fr, de, ar, sw, zu, yo");
    }
  },

  async define(ctx) {
    const word = ctx.args.join(" ");
    if (!word) return ctx.reply("📖 Usage: *.define [word]*");
    try {
      const res = await axios.get(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
        { timeout: 10000 }
      );
      const entry = res.data[0];
      const meaning = entry.meanings[0];
      const def = meaning.definitions[0];
      let text = `📖 *${entry.word}* _(${meaning.partOfSpeech})_\n\n`;
      if (entry.phonetics?.[0]?.text) text += `🔊 *Pronunciation:* ${entry.phonetics[0].text}\n\n`;
      text += `📋 *Definition:* ${def.definition}\n`;
      if (def.example) text += `💬 *Example:* _"${def.example}"_\n`;
      if (def.synonyms?.length) text += `🔁 *Synonyms:* ${def.synonyms.slice(0, 5).join(", ")}`;
      await ctx.reply(text);
    } catch {
      await ctx.reply(`❌ No definition found for *${word}*.`);
    }
  },

  async wiki(ctx) {
    const topic = ctx.args.join(" ");
    if (!topic) return ctx.reply("📚 Usage: *.wiki [topic]*");
    try {
      const res = await axios.get(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic)}`,
        { timeout: 10000 }
      );
      const d = res.data;
      if (d.type === "disambiguation") {
        return ctx.reply(`📚 *${d.title}*\n\n${d.extract}\n\nBe more specific!`);
      }
      const text = `📚 *${d.title}*\n\n${d.extract?.slice(0, 800)}${d.extract?.length > 800 ? "..." : ""}\n\n🔗 ${d.content_urls?.desktop?.page || ""}`;
      await ctx.reply(text);
    } catch {
      await ctx.reply(`❌ No Wikipedia article found for *${topic}*.`);
    }
  },

  async time(ctx) {
    const tz = ctx.args.join(" ") || "UTC";
    try {
      const now = new Date().toLocaleString("en-US", { timeZone: tz, dateStyle: "full", timeStyle: "long" });
      await ctx.reply(`🕐 *World Time*\n\n📍 Timezone: *${tz}*\n⏰ Time: *${now}*`);
    } catch {
      await ctx.reply(`❌ Invalid timezone. Examples: *Africa/Lagos*, *America/New_York*, *Asia/Tokyo*, *Europe/London*, *UTC*`);
    }
  },

  async qr(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("📱 Usage: *.qr [text or URL]*");
    try {
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(text)}&color=000000&bgcolor=ffffff&margin=10`;
      const buf = Buffer.from((await axios.get(url, { responseType: "arraybuffer", timeout: 10000 })).data);
      await ctx.sendImage(buf, `📱 *QR Code*\n\nData: ${text}`);
    } catch {
      await ctx.reply("❌ Could not generate QR code.");
    }
  },

  async ocr(ctx) {
    if (!ctx.quoted) return ctx.reply("📝 Reply to an image with *.ocr* to extract text.");
    await ctx.reply("📝 *OCR*\n\n_OCR requires an API key (OCR.space). This feature extracts text from images when configured._\n\nTo enable: Set env var OCR_API_KEY");
  },

  async color(ctx) {
    let hex = ctx.args[0]?.replace("#", "") || "";
    if (!hex || !/^[0-9a-fA-F]{3,6}$/.test(hex)) {
      return ctx.reply("🎨 Usage: *.color [hex]*\nExample: *.color ff5733*");
    }
    if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
    const r = parseInt(hex.slice(0,2), 16);
    const g = parseInt(hex.slice(2,4), 16);
    const b = parseInt(hex.slice(4,6), 16);
    const hsl = rgbToHsl(r, g, b);
    try {
      const { generateColorCard } = await import("../utils/imageProcessor.js");
      const img = await generateColorCard(hex);
      await ctx.sendImage(img,
        `🎨 *Color Info*\n\n` +
        `HEX: #${hex.toUpperCase()}\n` +
        `RGB: rgb(${r}, ${g}, ${b})\n` +
        `HSL: hsl(${hsl[0]}°, ${hsl[1]}%, ${hsl[2]}%)`
      );
    } catch {
      await ctx.reply(
        `🎨 *Color: #${hex.toUpperCase()}*\n\nRGB: (${r}, ${g}, ${b})\nHSL: (${hsl[0]}°, ${hsl[1]}%, ${hsl[2]}%)`
      );
    }
  },

  async ip(ctx) {
    const ip = ctx.args[0];
    if (!ip) return ctx.reply("🌐 Usage: *.ip [address]*\nExample: *.ip 8.8.8.8*");
    try {
      const res = await axios.get(`https://ipapi.co/${ip}/json/`, { timeout: 10000 });
      const d = res.data;
      if (d.error) throw new Error(d.reason);
      await ctx.reply(
        `🌐 *IP Lookup: ${ip}*\n\n` +
        `🏳️ Country: ${d.country_name} (${d.country_code})\n` +
        `🏙️ City: ${d.city || "N/A"}\n` +
        `🗺️ Region: ${d.region || "N/A"}\n` +
        `📡 ISP: ${d.org || "N/A"}\n` +
        `🌍 Timezone: ${d.timezone || "N/A"}\n` +
        `📍 Lat/Lon: ${d.latitude}, ${d.longitude}`
      );
    } catch {
      await ctx.reply(`❌ Could not look up IP: ${ip}`);
    }
  },

  async country(ctx) {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("🌍 Usage: *.country [name]*");
    try {
      const res = await axios.get(`https://restcountries.com/v3.1/name/${encodeURIComponent(name)}`, { timeout: 10000 });
      const c = res.data[0];
      const capital = c.capital?.[0] || "N/A";
      const pop = c.population?.toLocaleString() || "N/A";
      const currency = Object.values(c.currencies || {})[0] as any;
      const lang = Object.values(c.languages || {}).join(", ");
      await ctx.reply(
        `🌍 *${c.name.common}* (${c.name.official})\n\n` +
        `🏛️ Capital: ${capital}\n` +
        `👥 Population: ${pop}\n` +
        `🌐 Region: ${c.region} > ${c.subregion}\n` +
        `💰 Currency: ${currency?.name} (${currency?.symbol})\n` +
        `🗣️ Languages: ${lang}\n` +
        `🏳️ Flag: ${c.flag}`
      );
    } catch {
      await ctx.reply(`❌ Country not found: ${name}`);
    }
  },

  async currency(ctx) {
    if (ctx.args.length < 3) return ctx.reply("💱 Usage: *.currency [amount] [FROM] [TO]*\nExample: *.currency 100 USD NGN*");
    const [amtStr, from, to] = ctx.args;
    const amount = parseFloat(amtStr);
    if (isNaN(amount)) return ctx.reply("❌ Invalid amount.");
    try {
      const res = await axios.get(`https://open.er-api.com/v6/latest/${from.toUpperCase()}`, { timeout: 10000 });
      const rate = res.data.rates[to.toUpperCase()];
      if (!rate) return ctx.reply(`❌ Unknown currency code: ${to}`);
      const result = (amount * rate).toFixed(2);
      await ctx.reply(
        `💱 *Currency Conversion*\n\n` +
        `${amount} ${from.toUpperCase()} = *${result} ${to.toUpperCase()}*\n` +
        `Rate: 1 ${from.toUpperCase()} = ${rate} ${to.toUpperCase()}`
      );
    } catch {
      await ctx.reply("❌ Currency conversion failed. Check currency codes (USD, EUR, NGN, GHS, KES, etc.)");
    }
  },

  async shorten(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("🔗 Usage: *.shorten [url]*");
    try {
      const res = await axios.get(
        `https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`,
        { timeout: 10000 }
      );
      if (!res.data.shorturl) throw new Error("Failed");
      await ctx.reply(`🔗 *URL Shortener*\n\nOriginal: ${url}\nShort: *${res.data.shorturl}*`);
    } catch {
      await ctx.reply("❌ Could not shorten that URL. Make sure it's valid.");
    }
  },

  async encode(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🔐 Usage: *.encode [text]*");
    await ctx.reply(`🔐 *Base64 Encode*\n\n📝 Input: ${text}\n📦 Encoded: \`${toBase64(text)}\``);
  },

  async decode(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🔓 Usage: *.decode [base64]*");
    try {
      const decoded = fromBase64(text);
      await ctx.reply(`🔓 *Base64 Decode*\n\n📦 Input: ${text}\n📝 Decoded: *${decoded}*`);
    } catch {
      await ctx.reply("❌ Invalid Base64 string.");
    }
  },

  async password(ctx) {
    const len = parseInt(ctx.args[0]) || 16;
    const clamped = Math.min(128, Math.max(6, len));
    const pass = generatePassword(clamped);
    await ctx.reply(`🔑 *Password Generator*\n\nLength: ${clamped}\nPassword: \`${pass}\`\n\n⚠️ _Store this safely. Don't share it!_`);
  },

  async uuid(ctx) {
    const id = generateUUID();
    await ctx.reply(`🆔 *UUID v4*\n\n\`${id}\``);
  },

  async lorem(ctx) {
    const words = parseInt(ctx.args[0]) || 50;
    const text = loremIpsum(Math.min(200, Math.max(10, words)));
    await ctx.reply(`📝 *Lorem Ipsum (${words} words)*\n\n${text}`);
  },

  async ascii(ctx) {
    const text = ctx.args.join(" ").toUpperCase();
    if (!text) return ctx.reply("✏️ Usage: *.ascii [text]*");
    // Simple block letters
    const artText = text.split("").join(" ⬛ ");
    await ctx.reply(`✏️ *ASCII Art*\n\n\`\`\`\n${text}\n${artText}\n\`\`\``);
  },

  async hash(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🔏 Usage: *.hash [text]*");
    const hash = sha256(text);
    await ctx.reply(`🔏 *SHA256 Hash*\n\n📝 Input: ${text}\n#️⃣ Hash: \`${hash}\``);
  },

  async ping(ctx) {
    const start = Date.now();
    await ctx.reply("🏓 Pinging...");
    const latency = Date.now() - start;
    await ctx.reply(`🏓 *Pong!*\n\n⚡ Latency: *${latency}ms*\n🤖 Bot is online and running!`);
  },

  async uptime(ctx) {
    const up = formatUptime(process.uptime() * 1000);
    const mem = process.memoryUsage();
    await ctx.reply(
      `⏱️ *Bot Status*\n\n` +
      `🟢 Status: Online\n` +
      `⏰ Uptime: *${up}*\n` +
      `🧠 Memory: ${Math.round(mem.heapUsed / 1024 / 1024)}MB / ${Math.round(mem.heapTotal / 1024 / 1024)}MB\n` +
      `📦 Node.js: ${process.version}`
    );
  },
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
