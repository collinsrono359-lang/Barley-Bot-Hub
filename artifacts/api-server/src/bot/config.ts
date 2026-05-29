import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BOT_CONFIG = {
  name: "𝗦𝗟𝗔𝗬𝗘𝗥-𝗠𝗗",
  version: "3.0.0",
  prefix: ".",
  ownerNumber: process.env["OWNER_NUMBER"] || "0000000000",
  ownerName: process.env["OWNER_NAME"] || "Owner",
  sessionDir: path.resolve(__dirname, "../../../../data/session"),
  dataDir: path.resolve(__dirname, "../../../../data"),
  packName: "𝗦𝗟𝗔𝗬𝗘𝗥-𝗠𝗗",
  packAuthor: "SlayerBot",
  website: "https://github.com",
  autoViewStatus: true,
  autoLikeStatus: false,
  antiCall: false,
  autoReply: true,
  maxRetries: 5,
};

export const BOTNAME = BOT_CONFIG.name;
export const PREFIX = BOT_CONFIG.prefix;
export const OWNER = BOT_CONFIG.ownerNumber + "@s.whatsapp.net";
