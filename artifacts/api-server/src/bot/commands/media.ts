import { CommandContext } from "../handler.js";
import { getMediaBuffer } from "../utils/helpers.js";
import {
  blurImage, grayscaleImage, invertImage, flipImage, flopImage,
  rotateImage, resizeImage, compressImage, brightnessImage,
  sharpenImage, addWatermark
} from "../utils/imageProcessor.js";

async function getImage(ctx: CommandContext): Promise<Buffer | null> {
  const msg = ctx.quoted || ctx.msg;
  if (!msg.message?.imageMessage && !msg.message?.stickerMessage) {
    await ctx.reply("🖼️ Reply to an image or send an image with this command.");
    return null;
  }
  const buf = await getMediaBuffer(ctx.sock, msg);
  if (!buf) { await ctx.reply("❌ Could not download media."); return null; }
  return buf;
}

export const mediaCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async blur(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const sigma = parseInt(ctx.args[0]) || 5;
    const result = await blurImage(buf, Math.min(20, Math.max(1, sigma))).catch(() => null);
    if (!result) return ctx.reply("❌ Failed to process image.");
    await ctx.sendImage(result, "🌫️ *Blurred!*");
    await ctx.react("✅");
  },

  async enhance(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await sharpenImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed to process image.");
    await ctx.sendImage(result, "✨ *Enhanced & Sharpened!*");
    await ctx.react("✅");
  },

  async grayscale(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await grayscaleImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, "⬛ *Grayscale applied!*");
    await ctx.react("✅");
  },

  async invert(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await invertImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, "🔄 *Colors inverted!*");
    await ctx.react("✅");
  },

  async flip(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await flipImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, "↔️ *Flipped horizontally!*");
    await ctx.react("✅");
  },

  async flop(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await flopImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, "↕️ *Flipped vertically!*");
    await ctx.react("✅");
  },

  async rotate(ctx) {
    const degrees = parseInt(ctx.args[0]) || 90;
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await rotateImage(buf, degrees).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, `🔄 *Rotated ${degrees}°!*`);
    await ctx.react("✅");
  },

  async resize(ctx) {
    const [w, h] = ctx.args.map(Number);
    if (!w || !h) return ctx.reply("📐 Usage: *.resize [width] [height]*\nExample: *.resize 512 512*");
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await resizeImage(buf, Math.min(2000, w), Math.min(2000, h)).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, `📐 *Resized to ${w}x${h}!*`);
    await ctx.react("✅");
  },

  async compress(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await compressImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    const saving = Math.round((1 - result.length / buf.length) * 100);
    await ctx.sendImage(result, `🗜️ *Compressed! Saved ~${Math.max(0, saving)}%*`);
    await ctx.react("✅");
  },

  async watermark(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("💧 Usage: *.watermark [text]*\nReply to image with this command.");
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await addWatermark(buf, text).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, `💧 *Watermark added!*`);
    await ctx.react("✅");
  },

  async brightness(ctx) {
    const level = parseFloat(ctx.args[0]) || 1.5;
    const clamped = Math.min(3, Math.max(0.1, level));
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await brightnessImage(buf, clamped).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, `☀️ *Brightness set to ${clamped}x!*`);
    await ctx.react("✅");
  },

  async negative(ctx) {
    const buf = await getImage(ctx);
    if (!buf) return;
    await ctx.react("⏳");
    const result = await invertImage(buf).catch(() => null);
    if (!result) return ctx.reply("❌ Failed.");
    await ctx.sendImage(result, `🎞️ *Negative effect applied!*`);
    await ctx.react("✅");
  },
};
