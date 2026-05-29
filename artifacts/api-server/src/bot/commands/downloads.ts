import axios from "axios";
import { CommandContext } from "../handler.js";
import { ytSearch, ytDownloadAudio, ytDownloadVideo, tiktokDownload, lyricsSearch } from "../utils/downloader.js";

export const downloadCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async play(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🎵 Usage: *.play [song name]*\nExample: *.play Blinding Lights*");
    await ctx.react("⏳");
    try {
      const video = await ytSearch(query);
      if (!video) return ctx.reply("❌ No results found for: " + query);
      await ctx.reply(
        `🎵 *Found: ${video.title}*\n` +
        `👤 ${video.author.name}\n` +
        `⏱️ ${video.timestamp}\n\n` +
        `📥 Downloading...`
      );
      const buffer = await ytDownloadAudio(video.url);
      await ctx.sock.sendMessage(ctx.from, {
        audio: buffer,
        mimetype: "audio/mpeg",
        fileName: `${video.title}.mp3`,
        ptt: false,
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Download failed: ${e.message}\n\nTry *.ytmp3 [youtube url]* instead.`);
    }
  },

  async video(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🎬 Usage: *.video [song/video name]*");
    await ctx.react("⏳");
    try {
      const result = await ytSearch(query);
      if (!result) return ctx.reply("❌ No results found.");
      // Check duration (max 5 min for video)
      const parts = result.timestamp.split(":").map(Number);
      const totalSecs = parts.length === 3 ? parts[0]*3600 + parts[1]*60 + parts[2] : parts[0]*60 + parts[1];
      if (totalSecs > 300) return ctx.reply(`❌ Video too long (${result.timestamp}). Max 5 minutes for video downloads.\n\nTry *.play* for audio instead.`);
      await ctx.reply(`🎬 *Found: ${result.title}*\n📥 Downloading video...`);
      const buffer = await ytDownloadVideo(result.url);
      await ctx.sock.sendMessage(ctx.from, {
        video: buffer,
        caption: `🎬 ${result.title}\n👤 ${result.author.name}`,
        mimetype: "video/mp4",
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Video download failed: ${e.message}\n\nUse *.play* for audio only.`);
    }
  },

  async ytmp3(ctx) {
    const url = ctx.args[0];
    if (!url || !url.includes("youtu")) return ctx.reply("🎵 Usage: *.ytmp3 [YouTube URL]*");
    await ctx.react("⏳");
    try {
      const ytdl = (await import("@distube/ytdl-core")).default;
      const info = await ytdl.getInfo(url);
      const title = info.videoDetails.title;
      await ctx.reply(`🎵 *${title}*\n📥 Converting to MP3...`);
      const buffer = await ytDownloadAudio(url);
      await ctx.sock.sendMessage(ctx.from, {
        audio: buffer,
        mimetype: "audio/mpeg",
        fileName: `${title}.mp3`,
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async ytmp4(ctx) {
    const url = ctx.args[0];
    if (!url || !url.includes("youtu")) return ctx.reply("🎬 Usage: *.ytmp4 [YouTube URL]*");
    await ctx.react("⏳");
    try {
      const ytdl = (await import("@distube/ytdl-core")).default;
      const info = await ytdl.getInfo(url);
      const title = info.videoDetails.title;
      const dur = parseInt(info.videoDetails.lengthSeconds);
      if (dur > 300) return ctx.reply(`❌ Video too long (${Math.floor(dur/60)}m). Max 5 minutes.`);
      await ctx.reply(`🎬 *${title}*\n📥 Downloading MP4...`);
      const buffer = await ytDownloadVideo(url);
      await ctx.sock.sendMessage(ctx.from, {
        video: buffer,
        caption: `🎬 ${title}`,
        mimetype: "video/mp4",
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Failed: ${e.message}`);
    }
  },

  async tiktok(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("🎵 Usage: *.tiktok [TikTok URL]*");
    await ctx.react("⏳");
    try {
      const { video, title } = await tiktokDownload(url);
      await ctx.sock.sendMessage(ctx.from, {
        video,
        caption: `🎵 ${title}`,
        mimetype: "video/mp4",
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ TikTok download failed: ${e.message}`);
    }
  },

  async ig(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("📸 Usage: *.ig [Instagram URL]*");
    await ctx.react("⏳");
    try {
      // Use a free Instagram downloader API
      const res = await axios.get(
        `https://instagram-post-video-downloader.p.rapidapi.com/instagram-post-video?url=${encodeURIComponent(url)}`,
        {
          headers: {
            "X-RapidAPI-Host": "instagram-post-video-downloader.p.rapidapi.com",
            "X-RapidAPI-Key": process.env["RAPIDAPI_KEY"] || "demo",
          },
          timeout: 15000,
        }
      );
      const videoUrl = res.data?.video_urls?.[0] || res.data?.url;
      if (!videoUrl) throw new Error("No video URL found");
      const buf = Buffer.from((await axios.get(videoUrl, { responseType: "arraybuffer", timeout: 20000 })).data);
      await ctx.sock.sendMessage(ctx.from, { video: buf, mimetype: "video/mp4", caption: "📸 Instagram download" }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Instagram download failed.\n\nNote: Set RAPIDAPI_KEY env var for this feature.\nError: ${e.message}`);
    }
  },

  async fb(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("📘 Usage: *.fb [Facebook video URL]*");
    await ctx.react("⏳");
    try {
      const res = await axios.get(
        `https://social-media-video-downloader.p.rapidapi.com/smvd/get/all?url=${encodeURIComponent(url)}`,
        {
          headers: {
            "X-RapidAPI-Key": process.env["RAPIDAPI_KEY"] || "demo",
            "X-RapidAPI-Host": "social-media-video-downloader.p.rapidapi.com",
          },
          timeout: 15000,
        }
      );
      const links = res.data?.links;
      const best = links?.find((l: any) => l.quality === "hd") || links?.[0];
      if (!best?.link) throw new Error("No download link");
      const buf = Buffer.from((await axios.get(best.link, { responseType: "arraybuffer", timeout: 20000 })).data);
      await ctx.sock.sendMessage(ctx.from, { video: buf, mimetype: "video/mp4", caption: "📘 Facebook video" }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Facebook download failed.\n\nNote: Set RAPIDAPI_KEY for this feature.\nError: ${e.message}`);
    }
  },

  async twitter(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("🐦 Usage: *.twitter [Tweet URL]*");
    await ctx.react("⏳");
    try {
      const res = await axios.get(
        `https://twitter-video-downloader6.p.rapidapi.com/api/tweet?url=${encodeURIComponent(url)}`,
        {
          headers: {
            "X-RapidAPI-Key": process.env["RAPIDAPI_KEY"] || "demo",
            "X-RapidAPI-Host": "twitter-video-downloader6.p.rapidapi.com",
          },
          timeout: 15000,
        }
      );
      const mp4 = res.data?.mp4 || res.data?.url;
      if (!mp4) throw new Error("No video found");
      const buf = Buffer.from((await axios.get(mp4, { responseType: "arraybuffer", timeout: 20000 })).data);
      await ctx.sock.sendMessage(ctx.from, { video: buf, mimetype: "video/mp4", caption: "🐦 Twitter video" }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Twitter download failed.\n\nNote: Set RAPIDAPI_KEY for this feature.\nError: ${e.message}`);
    }
  },

  async soundcloud(ctx) {
    const url = ctx.args[0];
    if (!url) return ctx.reply("🎶 Usage: *.soundcloud [SoundCloud URL]*");
    await ctx.react("⏳");
    try {
      const { soundcloudDownload } = await import("../utils/downloader.js");
      const { audio, title } = await soundcloudDownload(url);
      await ctx.sock.sendMessage(ctx.from, {
        audio,
        mimetype: "audio/mpeg",
        fileName: `${title}.mp3`,
      }, { quoted: ctx.msg });
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ SoundCloud download failed: ${e.message}`);
    }
  },

  async song(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🎵 Usage: *.song [song name]*");
    try {
      const result = await ytSearch(query);
      if (!result) return ctx.reply("❌ No results found.");
      await ctx.reply(
        `🎵 *Song Info*\n\n` +
        `📝 Title: *${result.title}*\n` +
        `👤 Artist: ${result.author.name}\n` +
        `⏱️ Duration: ${result.timestamp}\n` +
        `👁️ Views: ${result.views?.toLocaleString()}\n` +
        `🔗 ${result.url}\n\n` +
        `_Use .play to download this song_`
      );
    } catch {
      await ctx.reply("❌ Search failed.");
    }
  },

  async lyrics(ctx) {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("🎤 Usage: *.lyrics [song - artist]*\nExample: *.lyrics Blinding Lights - The Weeknd*");
    await ctx.react("⏳");
    try {
      const text = await lyricsSearch(query);
      const maxLen = 4000;
      if (text.length > maxLen) {
        await ctx.reply(`🎤 *Lyrics: ${query}*\n\n${text.slice(0, maxLen)}...\n\n_(truncated for length)_`);
      } else {
        await ctx.reply(`🎤 *Lyrics: ${query}*\n\n${text}`);
      }
      await ctx.react("✅");
    } catch (e: any) {
      await ctx.react("❌");
      await ctx.reply(`❌ Lyrics not found: ${e.message}`);
    }
  },
};
