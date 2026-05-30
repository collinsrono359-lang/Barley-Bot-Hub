/**
 * EDUCATIONAL PURPOSE ONLY
 * This bot is built for learning Baileys / WhatsApp API integration.
 * Do not use for spam, harassment, surveillance, or any illegal activity.
 */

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
  settings:       path.join(dataDir, "settings.json"),
  users:          path.join(dataDir, "users.json"),
  groups:         path.join(dataDir, "groups.json"),
  economy:        path.join(dataDir, "economy.json"),
  games:          path.join(dataDir, "games.json"),
  blocked:        path.join(dataDir, "blocked.json"),
  customReplies:  path.join(dataDir, "customReplies.json"),
  callLog:        path.join(dataDir, "callLog.json"),
  deletedMsgs:    path.join(dataDir, "deletedMessages.json"),
  viewOnceLog:    path.join(dataDir, "viewOnceLog.json"),
  warnCounts:     path.join(dataDir, "warnCounts.json"),
  scheduled:      path.join(dataDir, "scheduled.json"),
  msgStats:       path.join(dataDir, "msgStats.json"),
};

// ─── Settings ────────────────────────────────────────────────────────────────

export interface GroupSettings {
  antiLink: boolean;
  antiMedia: boolean;
  antiMediaTypes: string[];  // "image"|"video"|"document"|"sticker"|"audio"
  welcome: boolean;
  goodbye: boolean;
  welcomeMsg: string;
  goodbyeMsg: string;
  muted: boolean;
  warnLimit: number;         // kicks at this many warns (0 = disabled)
  saveViewOnce: boolean;     // auto-save view-once to owner DM
}

export interface BotSettings {
  prefix: string;
  autoViewStatus: boolean;
  autoLikeStatus: boolean;
  antiCall: boolean;
  autoReply: boolean;
  banned: string[];
  groupSettings: Record<string, GroupSettings>;
}

function defaultGroupSettings(): GroupSettings {
  return {
    antiLink: false,
    antiMedia: false,
    antiMediaTypes: ["image", "video", "document"],
    welcome: true,
    goodbye: true,
    welcomeMsg: "Welcome {name} to {group}! 🎉\n\nPlease read the group rules.",
    goodbyeMsg: "Goodbye {name}! We'll miss you 👋",
    muted: false,
    warnLimit: 3,
    saveViewOnce: false,
  };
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
  return { ...defaultGroupSettings(), ...(s.groupSettings[jid] || {}) };
}

export function saveGroupSettings(jid: string, gs: GroupSettings) {
  const s = getSettings();
  if (!s.groupSettings) s.groupSettings = {};
  s.groupSettings[jid] = gs;
  saveSettings(s);
}

// ─── Users / Leveling ────────────────────────────────────────────────────────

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

export function getUserCount(): number {
  return Object.keys(readJSON<Record<string, UserData>>(FILES.users, {})).length;
}

// ─── Economy ─────────────────────────────────────────────────────────────────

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

// ─── Custom Replies ──────────────────────────────────────────────────────────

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

// ─── Banned / Blocked ────────────────────────────────────────────────────────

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

// ─── Games ───────────────────────────────────────────────────────────────────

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

// ─── Call Log ────────────────────────────────────────────────────────────────

export function logCall(from: string, type: string) {
  const log = readJSON<Array<{ from: string; type: string; time: string }>>(FILES.callLog, []);
  log.unshift({ from, type, time: new Date().toISOString() });
  if (log.length > 50) log.splice(50);
  writeJSON(FILES.callLog, log);
}

export function getCallLog() {
  return readJSON<Array<{ from: string; type: string; time: string }>>(FILES.callLog, []);
}

// ─── Deleted Messages (show history of deleted messages) ─────────────────────

export interface DeletedMessage {
  id: string;
  from: string;
  sender: string;
  senderName: string;
  text: string;
  mediaType: string | null;
  timestamp: number;
  deletedAt: number;
}

export function logDeletedMessage(msg: DeletedMessage) {
  const log = readJSON<DeletedMessage[]>(FILES.deletedMsgs, []);
  log.unshift(msg);
  if (log.length > 200) log.splice(200);
  writeJSON(FILES.deletedMsgs, log);
}

export function getDeletedMessages(limit = 50): DeletedMessage[] {
  return readJSON<DeletedMessage[]>(FILES.deletedMsgs, []).slice(0, limit);
}

// ─── View-Once Log ───────────────────────────────────────────────────────────

export interface ViewOnceEntry {
  id: string;
  from: string;
  sender: string;
  senderName: string;
  mediaType: string;
  savedPath: string;
  timestamp: number;
}

export function logViewOnce(entry: ViewOnceEntry) {
  const log = readJSON<ViewOnceEntry[]>(FILES.viewOnceLog, []);
  log.unshift(entry);
  if (log.length > 100) log.splice(100);
  writeJSON(FILES.viewOnceLog, log);
}

export function getViewOnceLog(limit = 30): ViewOnceEntry[] {
  return readJSON<ViewOnceEntry[]>(FILES.viewOnceLog, []).slice(0, limit);
}

// ─── Warn System ─────────────────────────────────────────────────────────────

interface WarnEntry {
  count: number;
  reasons: string[];
  lastWarn: number;
}

export function getWarnCount(groupJid: string, userJid: string): WarnEntry {
  const w = readJSON<Record<string, Record<string, WarnEntry>>>(FILES.warnCounts, {});
  return w[groupJid]?.[userJid] || { count: 0, reasons: [], lastWarn: 0 };
}

export function addWarn(groupJid: string, userJid: string, reason: string): WarnEntry {
  const w = readJSON<Record<string, Record<string, WarnEntry>>>(FILES.warnCounts, {});
  if (!w[groupJid]) w[groupJid] = {};
  const entry = w[groupJid][userJid] || { count: 0, reasons: [], lastWarn: 0 };
  entry.count++;
  entry.reasons.push(reason);
  entry.lastWarn = Date.now();
  w[groupJid][userJid] = entry;
  writeJSON(FILES.warnCounts, w);
  return entry;
}

export function resetWarns(groupJid: string, userJid: string) {
  const w = readJSON<Record<string, Record<string, WarnEntry>>>(FILES.warnCounts, {});
  if (w[groupJid]) {
    delete w[groupJid][userJid];
    writeJSON(FILES.warnCounts, w);
  }
}

export function getGroupWarns(groupJid: string): Record<string, WarnEntry> {
  const w = readJSON<Record<string, Record<string, WarnEntry>>>(FILES.warnCounts, {});
  return w[groupJid] || {};
}

// ─── Scheduled Messages ───────────────────────────────────────────────────────

export interface ScheduledMessage {
  id: string;
  to: string;
  text: string;
  scheduledAt: number;  // unix ms
  createdAt: number;
  repeat: boolean;
  repeatInterval?: number; // ms
  status: "pending" | "sent" | "failed";
}

export function addScheduled(msg: Omit<ScheduledMessage, "id" | "createdAt" | "status">): ScheduledMessage {
  const list = readJSON<ScheduledMessage[]>(FILES.scheduled, []);
  const entry: ScheduledMessage = {
    ...msg,
    id: Math.random().toString(36).slice(2),
    createdAt: Date.now(),
    status: "pending",
  };
  list.push(entry);
  writeJSON(FILES.scheduled, list);
  return entry;
}

export function getScheduled(): ScheduledMessage[] {
  return readJSON<ScheduledMessage[]>(FILES.scheduled, []);
}

export function updateScheduledStatus(id: string, status: ScheduledMessage["status"]) {
  const list = readJSON<ScheduledMessage[]>(FILES.scheduled, []);
  const item = list.find(s => s.id === id);
  if (item) {
    item.status = status;
    writeJSON(FILES.scheduled, list);
  }
}

export function removeScheduled(id: string) {
  const list = readJSON<ScheduledMessage[]>(FILES.scheduled, []);
  writeJSON(FILES.scheduled, list.filter(s => s.id !== id));
}

// ─── Message Stats ────────────────────────────────────────────────────────────

interface MsgStats {
  total: number;
  commands: number;
  today: number;
  todayDate: string;
}

export function getMsgStats(): MsgStats {
  const today = new Date().toDateString();
  const s = readJSON<MsgStats>(FILES.msgStats, { total: 0, commands: 0, today: 0, todayDate: today });
  if (s.todayDate !== today) { s.today = 0; s.todayDate = today; }
  return s;
}

export function incrementMsgStat(isCommand = false) {
  const s = getMsgStats();
  s.total++;
  s.today++;
  if (isCommand) s.commands++;
  writeJSON(FILES.msgStats, s);
}

// ─── Group Rules ─────────────────────────────────────────────────────────────

const RULES_FILE = path.join(dataDir, "groupRules.json");

export function getGroupRules(groupJid: string): string | null {
  const rules = readJSON<Record<string, string>>(RULES_FILE, {});
  return rules[groupJid] || null;
}

export function setGroupRules(groupJid: string, rules: string) {
  const all = readJSON<Record<string, string>>(RULES_FILE, {});
  all[groupJid] = rules;
  writeJSON(RULES_FILE, all);
}

export function clearGroupRules(groupJid: string) {
  const all = readJSON<Record<string, string>>(RULES_FILE, {});
  delete all[groupJid];
  writeJSON(RULES_FILE, all);
}

// ─── formatNumber helper (re-exported for convenience) ───────────────────────

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}
