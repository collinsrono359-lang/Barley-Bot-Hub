import axios from "axios";
import { CommandContext } from "../handler.js";
import { getMediaBuffer } from "../utils/helpers.js";

// ImgFlip meme templates (free, no auth needed for get_memes)
const MEME_IDS: Record<string, { id: string; name: string; boxes: number }> = {
  drake: { id: "181913649", name: "Drake Hotline Bling", boxes: 2 },
  changemymind: { id: "129242436", name: "Change My Mind", boxes: 1 },
  trump: { id: "91998305", name: "Trump Bill Signing", boxes: 1 },
  twobuttons: { id: "87743020", name: "Two Buttons", boxes: 2 },
  distractedbf: { id: "112126428", name: "Distracted Boyfriend", boxes: 3 },
  hotline: { id: "100777631", name: "Hotline Bling", boxes: 2 },
  balloon: { id: "101470", name: "Ancient Aliens", boxes: 1 },
  trapcard: { id: "119139145", name: "Blank Nut Button", boxes: 1 },
  affect: { id: "133531drift", name: "This Will Not Affect", boxes: 2 },
  demotivational: { id: "196652226", name: "Demotivational Poster", boxes: 2 },
};

async function generateImgflipMeme(templateId: string, texts: string[]): Promise<Buffer | null> {
  try {
    const params = new URLSearchParams({
      template_id: templateId,
      username: "imgflip_hubot",
      password: "imgflip_hubot",
    });
    texts.forEach((t, i) => params.append(`boxes[${i}][text]`, t));
    const res = await axios.post("https://api.imgflip.com/caption_image", params.toString(), {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 10000,
    });
    if (!res.data.success) return null;
    const imgRes = await axios.get(res.data.data.url, { responseType: "arraybuffer", timeout: 15000 });
    return Buffer.from(imgRes.data);
  } catch {
    return null;
  }
}

export const memeCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async meme(ctx) {
    await ctx.react("⏳");
    try {
      const res = await axios.get("https://meme-api.com/gimme", { timeout: 10000 });
      const { title, url } = res.data;
      const buf = Buffer.from((await axios.get(url, { responseType: "arraybuffer", timeout: 15000 })).data);
      await ctx.sendImage(buf, `😂 *${title}*`);
      await ctx.react("😂");
    } catch {
      await ctx.react("❌");
      await ctx.reply("❌ Could not fetch meme. Try again!");
    }
  },

  async drake(ctx) {
    const input = ctx.args.join(" ");
    const [top = "Bad option", bottom = "Good option"] = input.split("|").map(s => s.trim());
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("181913649", [top, bottom]);
    if (buf) {
      await ctx.sendImage(buf, `😂 Drake meme`);
      await ctx.react("😂");
    } else {
      await ctx.reply(`🐦 *Drake Meme*\n\n❌ ${top}\n✅ ${bottom}`);
    }
  },

  async changemymind(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🤔 Usage: *.changemymind [text]*\nExample: *.changemymind Pineapple on pizza is good*");
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("129242436", [text]);
    if (buf) {
      await ctx.sendImage(buf, `🤔 Change my mind`);
    } else {
      await ctx.reply(`🤔 *Change My Mind*\n\n"${text}"\n\n_Change my mind..._`);
    }
  },

  async trump(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🇺🇸 Usage: *.trump [text]*\nExample: *.trump I signed the best deal ever*");
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("91998305", [text]);
    if (buf) {
      await ctx.sendImage(buf, `🇺🇸 Trump signs`);
    } else {
      await ctx.reply(`🇺🇸 *Trump Signs*\n\n"${text}"`);
    }
  },

  async twobuttons(ctx) {
    const input = ctx.args.join(" ");
    const [opt1 = "Option 1", opt2 = "Option 2"] = input.split("|").map(s => s.trim());
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("87743020", [opt1, opt2]);
    if (buf) {
      await ctx.sendImage(buf, `😰 Two buttons meme`);
    } else {
      await ctx.reply(`😰 *Two Buttons*\n\n🔴 ${opt1}\n🔵 ${opt2}\n\nBOTH HANDS SWEATING 😅`);
    }
  },

  async distractedbf(ctx) {
    const input = ctx.args.join(" ");
    const parts = input.split("|").map(s => s.trim());
    const [girl1 = "New thing", girlfriend = "Current thing", bf = "Me"] = parts;
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("112126428", [girl1, girlfriend, bf]);
    if (buf) {
      await ctx.sendImage(buf, `😂 Distracted boyfriend meme`);
    } else {
      await ctx.reply(`😂 *Distracted Boyfriend*\n\n👀 Looks at: ${girl1}\n😠 Girlfriend: ${girlfriend}\n🧍 Him: ${bf}`);
    }
  },

  async hotline(ctx) {
    const input = ctx.args.join(" ");
    const [top = "When they text back", bottom = "When they don't"] = input.split("|").map(s => s.trim());
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("100777631", [top, bottom]);
    if (buf) {
      await ctx.sendImage(buf, `📱 Hotline bling meme`);
    } else {
      await ctx.reply(`📱 *Hotline Bling*\n\n✅ ${top}\n❌ ${bottom}`);
    }
  },

  async balloon(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🎈 Usage: *.balloon [claim]*");
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("101470", ["", text]);
    if (buf) {
      await ctx.sendImage(buf, `👽 *${text}*`);
    } else {
      await ctx.reply(`👽 *Ancient Aliens*\n\n"${text}"\n\n_Must have been aliens!_`);
    }
  },

  async demotivational(ctx) {
    const input = ctx.args.join(" ");
    const [title = "Life", text = "It happens"] = input.split("|").map(s => s.trim());
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("196652226", [title, text]);
    if (buf) {
      await ctx.sendImage(buf, `😔 Demotivational poster`);
    } else {
      await ctx.reply(`😔 *DEMOTIVATIONAL POSTER*\n\n${"═".repeat(20)}\n*${title.toUpperCase()}*\n\n_${text}_\n${"═".repeat(20)}`);
    }
  },

  async caption(ctx) {
    const text = ctx.args.join(" ");
    const msg = ctx.quoted || ctx.msg;
    if (!text || !msg.message?.imageMessage) {
      return ctx.reply("💬 Reply to an image with *.caption [text]*");
    }
    await ctx.react("⏳");
    try {
      const buf = await getMediaBuffer(ctx.sock, msg);
      if (!buf) return ctx.reply("❌ Could not download image.");
      const { addWatermark } = await import("../utils/imageProcessor.js");
      const result = await addWatermark(buf, text);
      await ctx.sendImage(result, text);
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async trapcard(ctx) {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("🃏 Usage: *.trapcard [text]*\nExample: *.trapcard You activated my trap card*");
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("119139145", [text]);
    if (buf) {
      await ctx.sendImage(buf, `🃏 *TRAP CARD ACTIVATED*`);
    } else {
      await ctx.reply(`🃏 *YOU ACTIVATED MY TRAP CARD!*\n\n"${text}"\n\n⚡ ${text.toUpperCase()} ACTIVATED!`);
    }
  },

  async affect(ctx) {
    const msg = ctx.quoted || ctx.msg;
    const hasImage = msg.message?.imageMessage;
    await ctx.react("⏳");
    const buf = await generateImgflipMeme("181913649", ["", "This will affect my baby"]);
    if (buf) {
      await ctx.sendImage(buf, `😤 This will affect my baby!`);
    } else {
      await ctx.reply(`😤 *This will affect my baby!*\n\n_(Attach an image for the full meme)_`);
    }
    await ctx.react("😂");
  },
};
