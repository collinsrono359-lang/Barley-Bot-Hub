import axios from "axios";
import { CommandContext } from "../handler.js";
import { getMediaBuffer } from "../utils/helpers.js";
import {
  imageToSticker, circleSticker, stickerToImage,
  generateTextSticker, fetchImageBuffer
} from "../utils/imageProcessor.js";

export const stickerCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async sticker(ctx) {
    const msg = ctx.quoted || ctx.msg;
    const m = msg.message;
    const hasMedia = m?.imageMessage || m?.videoMessage || m?.stickerMessage;
    if (!hasMedia) return ctx.reply("🎭 Reply to an image or GIF with *.sticker* to convert it.");
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download media.");
      const sticker = await imageToSticker(buf);
      await ctx.sendSticker(sticker);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed to create sticker: ${e.message}`);
    }
  },

  async toimg(ctx) {
    const msg = ctx.quoted || ctx.msg;
    if (!msg.message?.stickerMessage) return ctx.reply("🖼️ Reply to a sticker with *.toimg* to convert it to an image.");
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download sticker.");
      const img = await stickerToImage(buf);
      await ctx.sendImage(img, "🖼️ Sticker converted to image!");
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async take(ctx) {
    const msg = ctx.quoted || ctx.msg;
    if (!msg.message?.stickerMessage) return ctx.reply("🎭 Reply to a sticker with *.take [name|pack]*\nExample: *.take MySticker|CoolPack*");
    const input = ctx.args.join(" ");
    const [stickerName = "Cool Sticker", packName = "SlayerBot"] = input.split("|").map(s => s.trim());
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download sticker.");
      // Re-send sticker (metadata injection not supported in this Baileys version)
      await ctx.sock.sendMessage(ctx.from, {
        sticker: buf,
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async stickerurl(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("🎭 Usage: *.stickerurl [image URL]*");
    await ctx.react("⏳");
    try {
      const buf = await fetchImageBuffer(url);
      const sticker = await imageToSticker(buf);
      await ctx.sendSticker(sticker);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async circle(ctx) {
    const msg = ctx.quoted || ctx.msg;
    const hasMedia = msg.message?.imageMessage || msg.message?.stickerMessage;
    if (!hasMedia) return ctx.reply("⭕ Reply to an image with *.circle* to make a circular sticker.");
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download media.");
      const sticker = await circleSticker(buf);
      await ctx.sendSticker(sticker);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async ttp(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("✏️ Usage: *.ttp [text]*\nExample: *.ttp Hello World*");
    await ctx.react("⏳");
    try {
      const sticker = await generateTextSticker(text.slice(0, 50));
      await ctx.sendSticker(sticker);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async attp(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("✨ Usage: *.attp [text]*\nExample: *.attp Hello*\n\n_Creates an animated text sticker_");
    await ctx.react("⏳");
    try {
      // Animated text sticker using a public API
      const url = `https://besmallapi.com/api/attp?text=${encodeURIComponent(text)}&font=1`;
      const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 }).catch(() => null);
      if (res?.data) {
        await ctx.sendSticker(Buffer.from(res.data));
        await ctx.react("✅");
      } else {
        // Fallback to regular text sticker
        const sticker = await generateTextSticker(text.slice(0, 30));
        await ctx.sendSticker(sticker);
        await ctx.react("✅");
      }
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async emojimix(ctx) {
    if (ctx.args.length < 2) return ctx.reply("😍 Usage: *.emojimix [emoji1] [emoji2]*\nExample: *.emojimix 😍 🔥*");
    const [e1, e2] = ctx.args;
    try {
      // Google Emoji Kitchen API
      const e1code = [...e1].map(c => c.codePointAt(0)?.toString(16)).join("-");
      const e2code = [...e2].map(c => c.codePointAt(0)?.toString(16)).join("-");
      const url = `https://www.gstatic.com/android/keyboard/emojikitchen/20201001/u${e1code}/u${e1code}_u${e2code}.png`;
      const buf = Buffer.from((await axios.get(url, { responseType: "arraybuffer", timeout: 10000 })).data);
      const sticker = await imageToSticker(buf);
      await ctx.sendSticker(sticker);
      await ctx.react("✅");
    } catch {
      await ctx.reply("❌ That emoji combination isn't available. Try common emojis like 😍🔥, 🐶🎉, etc.");
    }
  },
};
