import fs from "fs";
import path from "path";
import { BOT_CONFIG } from "./config.js";

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readJSON<T>(file: string, def: T): T {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {}
  return def;
}

function writeJSON(file: string, data: unknown) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

const dataDir = BOT_CONFIG.dataDir;
ensureDir(dataDir);

const FILES = {
  settings: path.join(dataDir, "settings.json"),
  users: path.join(dataDir, "users.json"),
  groups: path.join(dataDir, "groups.json"),
  economy: path.join(dataDir, "economy.json"),
  games: path.join(dataDir, "games.json"),
  blocked: path.join(dataDir, "blocked.json"),
  customReplies: path.join(dataDir, "customReplies.json"),
  callLog: path.join(dataDir, "callLog.json"),
};

// Settings
interface BotSettings {
  prefix: string;
  autoViewStatus: boolean;
  autoLikeStatus: boolean;
  antiCall: boolean;
  autoReply: boolean;
  banned: string[];
  groupSettings: Record<string, GroupSettings>;
}

interface GroupSettings {
  antiLink: boolean;
  welcome: boolean;
  goodbye: boolean;
  welcomeMsg: string;
  goodbyeMsg: string;
  muted: boolean;
}

export function getSettings(): BotSettings {
  return readJSON(FILES.settings, {
    prefix: BOT_CONFIG.prefix,
    autoViewStatus: BOT_CONFIG.autoViewStatus,
    autoLikeStatus: BOT_CONFIG.autoLikeStatus,
    antiCall: BOT_CONFIG.antiCall,
    autoReply: BOT_CONFIG.autoReply,
    banned: [],
    groupSettings: {},
  });
}

export function saveSettings(s: BotSettings) {
  writeJSON(FILES.settings, s);
}

export function updateSetting<K extends keyof BotSettings>(key: K, value: BotSettings[K]) {
  const s = getSettings();
  s[key] = value;
  saveSettings(s);
}

export function getGroupSettings(jid: string): GroupSettings {
  const s = getSettings();
  return s.groupSettings[jid] || {
    antiLink: false, welcome: true, goodbye: true,
    welcomeMsg: "Welcome {name} to {group}! 🎉",
    goodbyeMsg: "Goodbye {name}! We'll miss you 👋",
    muted: false,
  };
}

export function saveGroupSettings(jid: string, gs: GroupSettings) {
  const s = getSettings();
  s.groupSettings[jid] = gs;
  saveSettings(s);
}

// Users (XP/leveling)
interface UserData {
  xp: number;
  level: number;
  name: string;
  bio: string;
  rep: number;
  marriedTo: string;
  badges: string[];
  lastDaily: number;
  lastWeekly: number;
  lastWork: number;
}

function defaultUser(name = "User"): UserData {
  return { xp: 0, level: 1, name, bio: "", rep: 0, marriedTo: "", badges: [], lastDaily: 0, lastWeekly: 0, lastWork: 0 };
}

export function getUser(jid: string): UserData {
  const users = readJSON<Record<string, UserData>>(FILES.users, {});
  return users[jid] || defaultUser();
}

export function saveUser(jid: string, data: UserData) {
  const users = readJSON<Record<string, UserData>>(FILES.users, {});
  users[jid] = data;
  writeJSON(FILES.users, users);
}

export function addXP(jid: string, name: string, amount: number): { leveled: boolean; newLevel: number } {
  const user = getUser(jid);
  user.name = name;
  user.xp += amount;
  const newLevel = Math.floor(0.1 * Math.sqrt(user.xp)) + 1;
  const leveled = newLevel > user.level;
  user.level = newLevel;
  saveUser(jid, user);
  return { leveled, newLevel };
}

export function getLeaderboard(limit = 10) {
  const users = readJSON<Record<string, UserData>>(FILES.users, {});
  return Object.entries(users)
    .sort(([, a], [, b]) => b.xp - a.xp)
    .slice(0, limit)
    .map(([jid, data], i) => ({ rank: i + 1, jid, ...data }));
}

// Economy
interface EconomyData {
  wallet: number;
  bank: number;
  inventory: string[];
}

function defaultEcon(): EconomyData {
  return { wallet: 0, bank: 0, inventory: [] };
}

export function getEconomy(jid: string): EconomyData {
  const econ = readJSON<Record<string, EconomyData>>(FILES.economy, {});
  return econ[jid] || defaultEcon();
}

export function saveEconomy(jid: string, data: EconomyData) {
  const econ = readJSON<Record<string, EconomyData>>(FILES.economy, {});
  econ[jid] = data;
  writeJSON(FILES.economy, econ);
}

export function getRichList(limit = 10) {
  const econ = readJSON<Record<string, EconomyData>>(FILES.economy, {});
  const users = readJSON<Record<string, UserData>>(FILES.users, {});
  return Object.entries(econ)
    .map(([jid, e]) => ({ jid, name: users[jid]?.name || "Unknown", total: e.wallet + e.bank }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

// Custom replies
export function getCustomReplies(): Record<string, string> {
  return readJSON(FILES.customReplies, {});
}

export function addCustomReply(trigger: string, response: string) {
  const r = getCustomReplies();
  r[trigger.toLowerCase()] = response;
  writeJSON(FILES.customReplies, r);
}

export function removeCustomReply(trigger: string) {
  const r = getCustomReplies();
  delete r[trigger.toLowerCase()];
  writeJSON(FILES.customReplies, r);
}

// Blocked users
export function getBanned(): string[] {
  return getSettings().banned;
}

export function banUser(jid: string) {
  const s = getSettings();
  if (!s.banned.includes(jid)) s.banned.push(jid);
  saveSettings(s);
}

export function unbanUser(jid: string) {
  const s = getSettings();
  s.banned = s.banned.filter(b => b !== jid);
  saveSettings(s);
}

// Games state
export function getGameState(jid: string): Record<string, unknown> {
  const g = readJSON<Record<string, Record<string, unknown>>>(FILES.games, {});
  return g[jid] || {};
}

export function saveGameState(jid: string, state: Record<string, unknown>) {
  const g = readJSON<Record<string, Record<string, unknown>>>(FILES.games, {});
  g[jid] = state;
  writeJSON(FILES.games, g);
}

export function clearGameState(jid: string) {
  const g = readJSON<Record<string, Record<string, unknown>>>(FILES.games, {});
  delete g[jid];
  writeJSON(FILES.games, g);
}

// Call log
export function logCall(from: string, type: string) {
  const log = readJSON<Array<{ from: string; type: string; time: string }>>(FILES.callLog, []);
  log.unshift({ from, type, time: new Date().toISOString() });
  if (log.length > 50) log.splice(50);
  writeJSON(FILES.callLog, log);
}

export function getCallLog() {
  return readJSON<Array<{ from: string; type: string; time: string }>>(FILES.callLog, []);
}
