import axios from "axios";
import { createWriteStream, mkdirSync, existsSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { randomBytes } from "crypto";

const TMP = join(tmpdir(), "slayer-bot");
if (!existsSync(TMP)) mkdirSync(TMP, { recursive: true });

export function tmpFile(ext: string): string {
  return join(TMP, `${randomBytes(8).toString("hex")}.${ext}`);
}

export async function downloadBuffer(url: string): Promise<Buffer> {
  const res = await axios.get<Buffer>(url, {
    responseType: "arraybuffer",
    timeout: 30000,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });
  return Buffer.from(res.data);
}

export async function ytSearch(query: string) {
  const yts = (await import("yt-search")).default;
  const result = await yts(query);
  return result.videos[0] || null;
}

export async function ytDownloadAudio(url: string): Promise<Buffer> {
  const ytdl = (await import("@distube/ytdl-core")).default;
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    const stream = ytdl(url, {
      filter: "audioonly",
      quality: "highestaudio",
      requestOptions: {
        headers: { "User-Agent": "Mozilla/5.0" },
      },
    });
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export async function ytDownloadVideo(url: string): Promise<Buffer> {
  const ytdl = (await import("@distube/ytdl-core")).default;
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    const stream = ytdl(url, {
      filter: (fmt) => fmt.container === "mp4" && !!fmt.audioCodec && !!fmt.videoCodec,
      quality: "highest",
    });
    stream.on("data", (chunk: Buffer) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

export async function tiktokDownload(url: string): Promise<{ video: Buffer; title: string }> {
  const res = await axios.get(
    `https://api.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`,
    { timeout: 20000 }
  );
  const data = res.data?.data;
  if (!data?.play) throw new Error("Could not fetch TikTok video");
  const video = await downloadBuffer(data.play);
  return { video, title: data.title || "TikTok video" };
}

export async function instagramDownload(url: string): Promise<Buffer> {
  const res = await axios.get(
    `https://snapinsta.app/api/ajaxSearch`,
    {
      method: "POST",
      data: new URLSearchParams({ q: url, t: "media", lang: "en" }),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 20000,
    }
  );
  // Fallback: try the instaloader API
  const apiRes = await axios.get(
    `https://instagram-downloader-api.p.rapidapi.com/download?url=${encodeURIComponent(url)}`,
    { headers: { "X-RapidAPI-Key": "demo" }, timeout: 15000 }
  ).catch(() => null);
  if (apiRes?.data?.url) return downloadBuffer(apiRes.data.url);
  throw new Error("Instagram download not available. Try .tiktok or .play for audio.");
}

export async function facebookDownload(url: string): Promise<Buffer> {
  const res = await axios.get(
    `https://facebook-reel-and-video-downloader.p.rapidapi.com/app/main.php?url=${encodeURIComponent(url)}`,
    { headers: { "X-RapidAPI-Key": "demo" }, timeout: 15000 }
  ).catch(() => null);
  if (res?.data?.links?.Download_HD) return downloadBuffer(res.data.links.Download_HD);
  throw new Error("Facebook download not available in demo mode.");
}

export async function soundcloudDownload(url: string): Promise<{ audio: Buffer; title: string }> {
  // Use the SoundCloud page to find the stream URL
  const pageRes = await axios.get(url, { timeout: 15000, headers: { "User-Agent": "Mozilla/5.0" } });
  const html = pageRes.data as string;
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const title = titleMatch ? titleMatch[1].replace(" | Free Listening on SoundCloud", "") : "Audio";
  // Try scraping from ndown
  const ndownRes = await axios.post(
    "https://ndown.app/api/soundcloud",
    { url },
    { timeout: 15000 }
  ).catch(() => null);
  if (ndownRes?.data?.url) {
    const audio = await downloadBuffer(ndownRes.data.url);
    return { audio, title };
  }
  throw new Error("SoundCloud download requires a supported downloader API.");
}

export async function twitterDownload(url: string): Promise<Buffer> {
  const res = await axios.get(
    `https://twitter-video-downloader6.p.rapidapi.com/api/tweet?url=${encodeURIComponent(url)}`,
    { headers: { "X-RapidAPI-Key": "demo" }, timeout: 15000 }
  ).catch(() => null);
  if (res?.data?.mp4) return downloadBuffer(res.data.mp4);
  throw new Error("Twitter download requires API access. Try .play for audio.");
}

export async function lyricsSearch(song: string, artist?: string): Promise<string> {
  const q = artist ? `${song} ${artist}` : song;
  const res = await axios.get(
    `https://lyrist.vercel.app/api/${encodeURIComponent(q)}`,
    { timeout: 10000 }
  ).catch(() => null);
  if (res?.data?.lyrics) return res.data.lyrics;
  // Fallback
  const parts = q.split(" - ");
  const title = encodeURIComponent(parts[0]);
  const art = encodeURIComponent(parts[1] || "");
  const res2 = await axios.get(
    `https://api.lyrics.ovh/v1/${art || "unknown"}/${title}`,
    { timeout: 10000 }
  ).catch(() => null);
  if (res2?.data?.lyrics) return res2.data.lyrics;
  throw new Error("Lyrics not found. Try: .lyrics Song Name - Artist");
}
