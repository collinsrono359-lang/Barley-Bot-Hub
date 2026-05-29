import { createHash, randomBytes } from "crypto";
import { WAMessage, WASocket, proto } from "@whiskeysockets/baileys";

export function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function timeAgo(ms: number): string {
  const secs = Math.floor(ms / 1000);
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
}

export function formatUptime(ms: number): string {
  const secs = Math.floor(ms / 1000);
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

export function generatePassword(length = 16): string {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let pass = "";
  const bytes = randomBytes(length);
  for (let i = 0; i < length; i++) {
    pass += chars[bytes[i] % chars.length];
  }
  return pass;
}

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function toBase64(text: string): string {
  return Buffer.from(text).toString("base64");
}

export function fromBase64(b64: string): string {
  return Buffer.from(b64, "base64").toString("utf8");
}

export function generateUUID(): string {
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = b.toString("hex");
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join("-");
}

export function loremIpsum(words = 50): string {
  const lorem = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum".split(" ");
  const result: string[] = [];
  for (let i = 0; i < words; i++) result.push(lorem[i % lorem.length]);
  result[0] = result[0][0].toUpperCase() + result[0].slice(1);
  return result.join(" ") + ".";
}

export function toAsciiArt(text: string): string {
  const fig: Record<string, string[]> = {
    A: [" /\\\ "," /--\\ "],
    B: ["|_) ","_) "],
    C: [" /","_\\"],
    D: ["|\\\ ","|_/"],
    default: [text, ""]
  };
  // Simple ASCII art using slant
  return text.toUpperCase().split("").map(c => c).join("  ");
}

export function getBodyText(msg: WAMessage): string {
  const m = msg.message;
  if (!m) return "";
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    m.templateButtonReplyMessage?.selectedId ||
    ""
  );
}

export function getMentions(msg: WAMessage): string[] {
  const m = msg.message;
  if (!m) return [];
  return (
    m.extendedTextMessage?.contextInfo?.mentionedJid ||
    m.imageMessage?.contextInfo?.mentionedJid ||
    m.videoMessage?.contextInfo?.mentionedJid ||
    []
  );
}

export function getQuotedMsg(msg: WAMessage): WAMessage | null {
  const ctx = msg.message?.extendedTextMessage?.contextInfo ||
               msg.message?.imageMessage?.contextInfo ||
               msg.message?.videoMessage?.contextInfo ||
               msg.message?.stickerMessage?.contextInfo;
  if (!ctx?.quotedMessage) return null;
  return {
    key: {
      id: ctx.stanzaId,
      fromMe: ctx.participant === msg.key.participant,
      remoteJid: msg.key.remoteJid,
    },
    message: ctx.quotedMessage,
  } as WAMessage;
}

export function isUrl(text: string): boolean {
  try {
    new URL(text);
    return true;
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function progressBar(percent: number, len = 20): string {
  const filled = Math.round(percent / 100 * len);
  return "█".repeat(filled) + "░".repeat(len - filled);
}

export function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export async function getMediaBuffer(sock: WASocket, msg: WAMessage): Promise<Buffer | null> {
  const { downloadMediaMessage } = await import("@whiskeysockets/baileys");
  const m = msg.message;
  if (!m) return null;
  const hasMedia = m.imageMessage || m.videoMessage || m.audioMessage || m.stickerMessage || m.documentMessage;
  if (!hasMedia) return null;
  try {
    const buffer = await downloadMediaMessage(msg, "buffer", {}, { logger: undefined as any, reuploadRequest: sock.updateMediaMessage });
    return buffer as Buffer;
  } catch {
    return null;
  }
}
