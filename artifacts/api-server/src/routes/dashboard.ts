/**
 * Dashboard API routes + HTML dashboard
 * Serves the bot web interface at /api/dashboard
 * EDUCATIONAL PURPOSE ONLY
 */

import { Router } from "express";
import { botState, pushSSE } from "../bot/state.js";
import {
  getSettings, updateSetting, getMsgStats,
  getDeletedMessages, getViewOnceLog, getLeaderboard,
  getUserCount, getScheduled, getCustomReplies, getBanned,
} from "../bot/store.js";
import { BOT_CONFIG } from "../bot/config.js";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const router = Router();

// ── Dashboard HTML ────────────────────────────────────────────────────────────
router.get("/dashboard", (_req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.send(getDashboardHTML());
});

// ── SSE stream for real-time updates ─────────────────────────────────────────
router.get("/dashboard/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.flushHeaders();

  botState.sseClients.add(res as any);

  // Send current state immediately
  const data = JSON.stringify({
    connected: botState.connected,
    phone: botState.phoneNumber,
    name: botState.userName,
    qr: botState.qrCode,
    uptime: Math.round((Date.now() - botState.startedAt) / 1000),
  });
  res.write(`event: init\ndata: ${data}\n\n`);

  req.on("close", () => { botState.sseClients.delete(res as any); });
});

// ── Bot status ────────────────────────────────────────────────────────────────
router.get("/dashboard/status", (_req, res) => {
  const stats = getMsgStats();
  res.json({
    connected: botState.connected,
    phone: botState.phoneNumber || "",
    name: botState.userName || "",
    connectedAt: botState.connectedAt ?? null,
    uptime: Math.round((Date.now() - botState.startedAt) / 1000),
    groupCount: botState.groupCount,
    userCount: getUserCount(),
    ...stats,
    botName: BOT_CONFIG.name,
    version: BOT_CONFIG.version,
    prefix: getSettings().prefix,
    qrCode: botState.qrCode || "",
  });
});

// ── Settings ──────────────────────────────────────────────────────────────────
router.get("/dashboard/settings", (_req, res) => {
  const s = getSettings();
  res.json({
    prefix: s.prefix,
    autoViewStatus: s.autoViewStatus,
    autoLikeStatus: s.autoLikeStatus,
    antiCall: s.antiCall,
    autoReply: s.autoReply,
    bannedCount: s.banned.length,
  });
});

router.post("/dashboard/settings", (req, res) => {
  const { key, value } = req.body as { key: string; value: unknown };
  const allowed = ["prefix", "autoViewStatus", "autoLikeStatus", "antiCall", "autoReply"];
  if (!allowed.includes(key)) { res.status(400).json({ error: "Invalid setting key" }); return; }
  updateSetting(key as any, value as any);
  pushSSE("settings_updated", { key, value });
  res.json({ ok: true });
});

// ── Deleted messages ──────────────────────────────────────────────────────────
router.get("/dashboard/deleted", (_req, res) => {
  res.json(getDeletedMessages(50));
});

// ── View-once log ─────────────────────────────────────────────────────────────
router.get("/dashboard/viewonce", (_req, res) => {
  res.json(getViewOnceLog(30));
});

// ── Leaderboard ───────────────────────────────────────────────────────────────
router.get("/dashboard/leaderboard", (_req, res) => {
  res.json(getLeaderboard(20));
});

// ── Scheduled messages ────────────────────────────────────────────────────────
router.get("/dashboard/scheduled", (_req, res) => {
  res.json(getScheduled());
});

// ── Auto-replies ──────────────────────────────────────────────────────────────
router.get("/dashboard/replies", (_req, res) => {
  res.json(getCustomReplies());
});

// ── Send message from dashboard ───────────────────────────────────────────────
router.post("/dashboard/send", async (req, res) => {
  const { to, text } = req.body as { to: string; text: string };
  if (!to || !text) { res.status(400).json({ error: "Missing to or text" }); return; }
  if (!botState.sock || !botState.connected) { res.status(503).json({ error: "Bot not connected" }); return; }
  try {
    const jid = to.endsWith("@s.whatsapp.net") || to.endsWith("@g.us") ? to : `${to.replace(/[^0-9]/g, "")}@s.whatsapp.net`;
    await botState.sock.sendMessage(jid, { text });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Groups list ───────────────────────────────────────────────────────────────
router.get("/dashboard/groups", async (_req, res) => {
  if (!botState.sock || !botState.connected) { res.json([]); return; }
  try {
    const groups = await botState.sock.groupFetchAllParticipating();
    const list = Object.values(groups).map((g) => ({
      id: g.id,
      name: g.subject,
      members: g.participants.length,
      admins: g.participants.filter(p => p.admin).length,
    }));
    res.json(list);
  } catch {
    res.json([]);
  }
});

// ── Pairing code request ──────────────────────────────────────────────────────
router.post("/dashboard/pair", async (req, res) => {
  const { phone } = req.body as { phone: string };
  if (!phone) { res.status(400).json({ error: "Phone number required" }); return; }
  if (!botState.sock) { res.status(503).json({ error: "Bot not initialized" }); return; }
  if (botState.connected) { res.json({ ok: true, message: "Already connected" }); return; }
  try {
    const code = await botState.sock.requestPairingCode(phone.replace(/[^0-9]/g, ""));
    res.json({ ok: true, code });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Restart bot ───────────────────────────────────────────────────────────────
router.post("/dashboard/restart", (_req, res) => {
  res.json({ ok: true, message: "Restarting..." });
  setTimeout(() => process.exit(0), 500);
});

// ── HTML dashboard ────────────────────────────────────────────────────────────
function getDashboardHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SlayerBot Dashboard</title>
<style>
  /* Educational Purpose Only — SlayerBot Dashboard */
  :root {
    --bg: #0d1117; --card: #161b22; --border: #30363d;
    --text: #e6edf3; --muted: #8b949e; --green: #3fb950;
    --red: #f85149; --blue: #58a6ff; --yellow: #d29922;
    --purple: #bc8cff; --orange: #ffa657;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; min-height: 100vh; }
  .header { background: linear-gradient(135deg, #1a2a4a 0%, #0d1117 100%); border-bottom: 1px solid var(--border); padding: 16px 24px; display: flex; align-items: center; gap: 12px; }
  .header h1 { font-size: 20px; font-weight: 700; color: var(--blue); }
  .header .badge { background: #1f2d3d; border: 1px solid var(--border); border-radius: 12px; padding: 4px 12px; font-size: 12px; color: var(--muted); }
  .status-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--red); animation: pulse 2s infinite; flex-shrink: 0; }
  .status-dot.online { background: var(--green); }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
  .main { display: grid; grid-template-columns: 300px 1fr; gap: 0; min-height: calc(100vh - 57px); }
  .sidebar { background: var(--card); border-right: 1px solid var(--border); padding: 20px; display: flex; flex-direction: column; gap: 8px; }
  .sidebar a { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 8px; color: var(--text); text-decoration: none; font-size: 14px; cursor: pointer; transition: background .15s; }
  .sidebar a:hover, .sidebar a.active { background: #1f2d3d; color: var(--blue); }
  .sidebar a span.icon { font-size: 18px; width: 24px; text-align: center; }
  .content { padding: 24px; overflow-y: auto; }
  .page { display: none; }
  .page.active { display: block; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 20px; }
  .card h3 { font-size: 13px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 8px; }
  .stat-num { font-size: 32px; font-weight: 700; color: var(--blue); }
  .stat-sub { font-size: 12px; color: var(--muted); margin-top: 4px; }
  h2 { font-size: 18px; font-weight: 600; margin-bottom: 16px; }
  .section { margin-bottom: 28px; }
  .tag { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
  .tag.green { background: #1a3a1a; color: var(--green); }
  .tag.red { background: #3a1a1a; color: var(--red); }
  .tag.blue { background: #1a2a3a; color: var(--blue); }
  .tag.yellow { background: #3a2a1a; color: var(--yellow); }
  /* QR section */
  .qr-wrap { text-align: center; padding: 32px; }
  .qr-wrap img { width: 240px; height: 240px; border-radius: 12px; border: 2px solid var(--border); background: #fff; padding: 8px; }
  .qr-placeholder { width: 240px; height: 240px; border-radius: 12px; border: 2px dashed var(--border); display: inline-flex; align-items: center; justify-content: center; font-size: 14px; color: var(--muted); flex-direction: column; gap: 12px; }
  .qr-placeholder .big { font-size: 48px; }
  .steps { list-style: none; text-align: left; max-width: 360px; margin: 0 auto 24px; }
  .steps li { display: flex; gap: 10px; align-items: flex-start; padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
  .steps li .num { background: var(--blue); color: #000; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; margin-top: 1px; }
  .phone-form { display: flex; gap: 8px; max-width: 360px; margin: 0 auto; }
  .phone-form input { flex: 1; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; color: var(--text); font-size: 14px; outline: none; }
  .phone-form input:focus { border-color: var(--blue); }
  .btn { background: var(--blue); color: #000; border: none; border-radius: 8px; padding: 10px 20px; font-size: 14px; font-weight: 600; cursor: pointer; transition: opacity .15s; }
  .btn:hover { opacity: .85; }
  .btn.danger { background: var(--red); color: #fff; }
  .btn.ghost { background: var(--card); color: var(--text); border: 1px solid var(--border); }
  .pairing-code { font-size: 40px; font-weight: 900; letter-spacing: 8px; color: var(--green); background: var(--bg); border: 2px solid var(--green); border-radius: 12px; padding: 20px 32px; font-family: monospace; }
  /* Toggle */
  .toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid var(--border); }
  .toggle-row:last-child { border-bottom: none; }
  .toggle-label { font-size: 14px; }
  .toggle-desc { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .toggle { position: relative; width: 44px; height: 24px; flex-shrink: 0; }
  .toggle input { opacity: 0; width: 0; height: 0; }
  .toggle-slider { position: absolute; inset: 0; background: #333; border-radius: 12px; cursor: pointer; transition: .2s; }
  .toggle-slider:before { content: ''; position: absolute; width: 18px; height: 18px; left: 3px; top: 3px; background: #fff; border-radius: 50%; transition: .2s; }
  input:checked + .toggle-slider { background: var(--green); }
  input:checked + .toggle-slider:before { transform: translateX(20px); }
  /* Table */
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; padding: 10px 14px; color: var(--muted); font-weight: 600; border-bottom: 1px solid var(--border); text-transform: uppercase; font-size: 11px; letter-spacing: .5px; }
  td { padding: 10px 14px; border-bottom: 1px solid #1c2128; }
  tr:last-child td { border-bottom: none; }
  tr:hover td { background: #1a2030; }
  .empty { text-align: center; color: var(--muted); padding: 40px; font-size: 14px; }
  /* Notice */
  .notice { background: #1a2030; border: 1px solid var(--blue); border-radius: 10px; padding: 16px 20px; margin-bottom: 24px; font-size: 13px; line-height: 1.6; color: var(--muted); }
  .notice strong { color: var(--blue); }
  /* Send form */
  .send-form { display: flex; flex-direction: column; gap: 10px; max-width: 500px; }
  .send-form input, .send-form textarea { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; color: var(--text); font-size: 14px; outline: none; font-family: inherit; }
  .send-form input:focus, .send-form textarea:focus { border-color: var(--blue); }
  .toast { position: fixed; bottom: 20px; right: 20px; background: var(--green); color: #000; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; opacity: 0; transition: opacity .3s; pointer-events: none; }
  .toast.show { opacity: 1; }
  @media(max-width:768px){.main{grid-template-columns:1fr}.sidebar{flex-direction:row;overflow-x:auto;padding:10px}.grid4{grid-template-columns:1fr 1fr}.sidebar a span.label{display:none}}
</style>
</head>
<body>

<div class="header">
  <div class="status-dot" id="statusDot"></div>
  <h1>🤖 SlayerBot Dashboard</h1>
  <span class="badge" id="statusBadge">Connecting...</span>
  <span class="badge" id="phoneBadge" style="margin-left:auto;"></span>
</div>

<div class="main">
  <nav class="sidebar">
    <a class="active" onclick="showPage('connect')" id="nav-connect">
      <span class="icon">🔌</span><span class="label">Connect</span>
    </a>
    <a onclick="showPage('overview')" id="nav-overview">
      <span class="icon">📊</span><span class="label">Overview</span>
    </a>
    <a onclick="showPage('settings')" id="nav-settings">
      <span class="icon">⚙️</span><span class="label">Settings</span>
    </a>
    <a onclick="showPage('groups')" id="nav-groups">
      <span class="icon">👥</span><span class="label">Groups</span>
    </a>
    <a onclick="showPage('deleted')" id="nav-deleted">
      <span class="icon">🗑️</span><span class="label">Deleted Msgs</span>
    </a>
    <a onclick="showPage('viewonce')" id="nav-viewonce">
      <span class="icon">👁️</span><span class="label">View-Once</span>
    </a>
    <a onclick="showPage('scheduled')" id="nav-scheduled">
      <span class="icon">⏰</span><span class="label">Scheduled</span>
    </a>
    <a onclick="showPage('send')" id="nav-send">
      <span class="icon">💬</span><span class="label">Send Message</span>
    </a>
    <a onclick="showPage('leaderboard')" id="nav-leaderboard">
      <span class="icon">🏆</span><span class="label">Leaderboard</span>
    </a>
    <a onclick="showPage('commands')" id="nav-commands">
      <span class="icon">📋</span><span class="label">Commands</span>
    </a>
  </nav>

  <div class="content">

    <!-- ── NOTICE ── -->
    <div class="notice">
      <strong>⚠️ Educational Purpose Only</strong> — This bot is built for learning how WhatsApp Web APIs work using the open-source Baileys library. Use responsibly and in accordance with WhatsApp's Terms of Service. The owner is solely responsible for how this bot is used. Do not use for spam, harassment, surveillance, phishing, or any illegal activity.
    </div>

    <!-- ─── CONNECT ─────────────────────────────────────────────────────── -->
    <div class="page active" id="page-connect">
      <h2>Connect WhatsApp</h2>
      <div class="card">
        <div class="qr-wrap" id="qrSection">
          <div class="qr-placeholder" id="qrPlaceholder">
            <span class="big">📱</span>
            <span id="qrStatus">Waiting for QR code...</span>
          </div>
          <img id="qrImg" style="display:none;" alt="QR Code">
          <div id="pairingCodeDisplay" style="display:none; margin:16px 0;">
            <div style="color:var(--muted);font-size:13px;margin-bottom:12px;">Enter this code in WhatsApp → Linked Devices → Link a Device</div>
            <div class="pairing-code" id="pairingCodeText">––––</div>
          </div>
        </div>
        <div id="connectedInfo" style="display:none; text-align:center; padding:24px 0;">
          <div style="font-size:48px;">✅</div>
          <div style="font-size:20px;font-weight:700;color:var(--green);margin:12px 0;">Bot Connected!</div>
          <div style="color:var(--muted);font-size:14px;" id="connInfo"></div>
        </div>
        <div style="text-align:center;margin:16px 0;">
          <ul class="steps" id="connectSteps">
            <li><span class="num">1</span>Open WhatsApp on your phone</li>
            <li><span class="num">2</span>Tap Menu (⋮) → Linked Devices</li>
            <li><span class="num">3</span>Tap "Link a Device" then scan the QR above</li>
            <li><span class="num">4</span><b>OR</b> enter your phone number below for a pairing code</li>
          </ul>
          <div class="phone-form" id="pairForm">
            <input type="tel" id="pairPhone" placeholder="Phone number (e.g. 2348012345678)" />
            <button class="btn" onclick="requestPairingCode()">Get Code</button>
          </div>
          <div style="margin-top:12px;">
            <button class="btn ghost" onclick="location.reload()">🔄 Refresh Status</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ─── OVERVIEW ────────────────────────────────────────────────────── -->
    <div class="page" id="page-overview">
      <h2>Overview</h2>
      <div class="grid4">
        <div class="card"><h3>Messages Today</h3><div class="stat-num" id="statToday">—</div><div class="stat-sub">Total: <span id="statTotal">—</span></div></div>
        <div class="card"><h3>Commands Run</h3><div class="stat-num" id="statCmds">—</div><div class="stat-sub">Total processed</div></div>
        <div class="card"><h3>Users</h3><div class="stat-num" id="statUsers">—</div><div class="stat-sub">Registered users</div></div>
        <div class="card"><h3>Uptime</h3><div class="stat-num" id="statUptime">—</div><div class="stat-sub">Bot running time</div></div>
      </div>
      <div class="grid2">
        <div class="card">
          <h3>Quick Info</h3>
          <table>
            <tr><td>Bot Name</td><td id="infoBotName">—</td></tr>
            <tr><td>Version</td><td id="infoBotVer">—</td></tr>
            <tr><td>Prefix</td><td id="infoPrefix">—</td></tr>
            <tr><td>Groups</td><td id="infoGroups">—</td></tr>
            <tr><td>Connected Since</td><td id="infoSince">—</td></tr>
          </table>
        </div>
        <div class="card">
          <h3>Quick Actions</h3>
          <div style="display:flex;flex-direction:column;gap:10px;padding-top:8px;">
            <button class="btn" onclick="showPage('send')">💬 Send a Message</button>
            <button class="btn ghost" onclick="loadOverview()">🔄 Refresh Stats</button>
            <button class="btn danger" onclick="restartBot()">🔄 Restart Bot</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ─── SETTINGS ────────────────────────────────────────────────────── -->
    <div class="page" id="page-settings">
      <h2>Bot Settings</h2>
      <div class="card">
        <div class="toggle-row">
          <div><div class="toggle-label">👁️ Auto-View Status</div><div class="toggle-desc">Automatically view everyone's WhatsApp status</div></div>
          <label class="toggle"><input type="checkbox" id="tog-autoViewStatus" onchange="toggleSetting('autoViewStatus',this.checked)"><span class="toggle-slider"></span></label>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">❤️ Auto-Like Status</div><div class="toggle-desc">Automatically react ❤️ to all status updates</div></div>
          <label class="toggle"><input type="checkbox" id="tog-autoLikeStatus" onchange="toggleSetting('autoLikeStatus',this.checked)"><span class="toggle-slider"></span></label>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">📵 Anti-Call</div><div class="toggle-desc">Reject all incoming WhatsApp calls automatically</div></div>
          <label class="toggle"><input type="checkbox" id="tog-antiCall" onchange="toggleSetting('antiCall',this.checked)"><span class="toggle-slider"></span></label>
        </div>
        <div class="toggle-row">
          <div><div class="toggle-label">💬 Auto-Reply</div><div class="toggle-desc">Respond to custom trigger words automatically</div></div>
          <label class="toggle"><input type="checkbox" id="tog-autoReply" onchange="toggleSetting('autoReply',this.checked)"><span class="toggle-slider"></span></label>
        </div>
      </div>
      <div class="card" style="margin-top:16px;">
        <h3 style="margin-bottom:12px;">Command Prefix</h3>
        <div style="display:flex;gap:8px;">
          <input id="prefixInput" style="background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:8px 12px;color:var(--text);font-size:16px;width:80px;text-align:center;" maxlength="3">
          <button class="btn" onclick="savePrefix()">Save</button>
        </div>
      </div>
    </div>

    <!-- ─── GROUPS ───────────────────────────────────────────────────────── -->
    <div class="page" id="page-groups">
      <h2>Groups <button class="btn ghost" style="font-size:12px;padding:6px 12px;" onclick="loadGroups()">🔄 Refresh</button></h2>
      <div class="card">
        <table id="groupsTable">
          <thead><tr><th>Group Name</th><th>Members</th><th>Admins</th><th>ID</th></tr></thead>
          <tbody id="groupsBody"><tr><td colspan="4" class="empty">Loading...</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- ─── DELETED MESSAGES ─────────────────────────────────────────────── -->
    <div class="page" id="page-deleted">
      <h2>Deleted Messages <button class="btn ghost" style="font-size:12px;padding:6px 12px;" onclick="loadDeleted()">🔄 Refresh</button></h2>
      <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">Messages that were deleted are logged here automatically. This is for moderation purposes only.</p>
      <div class="card">
        <table id="deletedTable">
          <thead><tr><th>Sender</th><th>Message</th><th>Type</th><th>From</th><th>Deleted</th></tr></thead>
          <tbody id="deletedBody"><tr><td colspan="5" class="empty">No deleted messages yet</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- ─── VIEW-ONCE ─────────────────────────────────────────────────────── -->
    <div class="page" id="page-viewonce">
      <h2>View-Once Log <button class="btn ghost" style="font-size:12px;padding:6px 12px;" onclick="loadViewOnce()">🔄 Refresh</button></h2>
      <p style="color:var(--muted);font-size:13px;margin-bottom:16px;">View-once media received by the bot is logged here. Enable per-group with <code style="background:#1a2030;padding:2px 6px;border-radius:4px;">.saveviewonce on</code></p>
      <div class="card">
        <table id="viewOnceTable">
          <thead><tr><th>Sender</th><th>Type</th><th>From</th><th>Time</th></tr></thead>
          <tbody id="viewOnceBody"><tr><td colspan="4" class="empty">No view-once media saved yet</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- ─── SCHEDULED ─────────────────────────────────────────────────────── -->
    <div class="page" id="page-scheduled">
      <h2>Scheduled Messages <button class="btn ghost" style="font-size:12px;padding:6px 12px;" onclick="loadScheduled()">🔄 Refresh</button></h2>
      <div class="card">
        <table id="schedTable">
          <thead><tr><th>ID</th><th>To</th><th>Message</th><th>Scheduled For</th><th>Status</th></tr></thead>
          <tbody id="schedBody"><tr><td colspan="5" class="empty">No scheduled messages</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- ─── SEND MESSAGE ─────────────────────────────────────────────────── -->
    <div class="page" id="page-send">
      <h2>Send Message</h2>
      <div class="card">
        <div class="send-form">
          <label style="font-size:13px;color:var(--muted);">Recipient (JID or phone number)</label>
          <input id="sendTo" placeholder="e.g. 2348012345678 or 1200@g.us">
          <label style="font-size:13px;color:var(--muted);">Message</label>
          <textarea id="sendText" rows="4" placeholder="Type your message here..."></textarea>
          <button class="btn" onclick="sendMsg()">📤 Send Message</button>
          <div id="sendResult" style="font-size:13px;color:var(--muted);"></div>
        </div>
      </div>
    </div>

    <!-- ─── LEADERBOARD ──────────────────────────────────────────────────── -->
    <div class="page" id="page-leaderboard">
      <h2>XP Leaderboard</h2>
      <div class="card">
        <table id="lbTable">
          <thead><tr><th>#</th><th>User</th><th>Level</th><th>XP</th><th>Rep</th></tr></thead>
          <tbody id="lbBody"><tr><td colspan="5" class="empty">No users yet</td></tr></tbody>
        </table>
      </div>
    </div>

    <!-- ─── COMMANDS ─────────────────────────────────────────────────────── -->
    <div class="page" id="page-commands">
      <h2>Command Reference</h2>
      <div id="cmdGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;"></div>
    </div>

  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const BASE = window.location.pathname.replace('/dashboard','');
const API = BASE + '';

function showToast(msg, color='#3fb950') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.style.background = color;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
  document.getElementById('page-' + name)?.classList.add('active');
  document.getElementById('nav-' + name)?.classList.add('active');
  if (name === 'overview') loadOverview();
  if (name === 'groups') loadGroups();
  if (name === 'deleted') loadDeleted();
  if (name === 'viewonce') loadViewOnce();
  if (name === 'scheduled') loadScheduled();
  if (name === 'leaderboard') loadLeaderboard();
  if (name === 'settings') loadSettings();
  if (name === 'commands') loadCommands();
}

// ── SSE ──────────────────────────────────────────────────────────────────────
const evtSource = new EventSource('/api/dashboard/events');
evtSource.addEventListener('init', e => applyStatus(JSON.parse(e.data)));
evtSource.addEventListener('qr', e => showQR(JSON.parse(e.data).qr));
evtSource.addEventListener('connected', e => {
  const d = JSON.parse(e.data);
  setConnected(d.phone, d.name);
});
evtSource.addEventListener('pairing_code', e => {
  const { code } = JSON.parse(e.data);
  document.getElementById('pairingCodeText').textContent = code;
  document.getElementById('pairingCodeDisplay').style.display = 'block';
  document.getElementById('qrPlaceholder').style.display = 'none';
  document.getElementById('qrImg').style.display = 'none';
});
evtSource.addEventListener('deleted_message', e => {
  const d = JSON.parse(e.data);
  prependDeletedRow(d);
  showToast('🗑️ New deleted message logged');
});
evtSource.onerror = () => updateHeaderStatus(false);

function applyStatus(d) {
  if (d.connected) setConnected(d.phone, d.name);
  else if (d.qr) showQR(d.qr);
}

function showQR(base64) {
  document.getElementById('qrImg').src = base64;
  document.getElementById('qrImg').style.display = 'inline-block';
  document.getElementById('qrPlaceholder').style.display = 'none';
  document.getElementById('pairingCodeDisplay').style.display = 'none';
  document.getElementById('connectedInfo').style.display = 'none';
  document.getElementById('connectSteps').style.display = 'block';
  document.getElementById('pairForm').style.display = 'flex';
  updateHeaderStatus(false);
}

function setConnected(phone, name) {
  document.getElementById('connectedInfo').style.display = 'block';
  document.getElementById('qrImg').style.display = 'none';
  document.getElementById('qrPlaceholder').style.display = 'none';
  document.getElementById('pairingCodeDisplay').style.display = 'none';
  document.getElementById('connectSteps').style.display = 'none';
  document.getElementById('pairForm').style.display = 'none';
  document.getElementById('connInfo').textContent = '+' + phone + (name ? ' • ' + name : '');
  updateHeaderStatus(true, phone, name);
}

function updateHeaderStatus(online, phone='', name='') {
  const dot = document.getElementById('statusDot');
  const badge = document.getElementById('statusBadge');
  const ph = document.getElementById('phoneBadge');
  dot.className = 'status-dot' + (online ? ' online' : '');
  badge.textContent = online ? 'Online' : 'Offline';
  ph.textContent = online && phone ? '+' + phone : '';
}

// ── Pairing code ─────────────────────────────────────────────────────────────
async function requestPairingCode() {
  const phone = document.getElementById('pairPhone').value.trim();
  if (!phone) return showToast('Enter a phone number', '#f85149');
  const res = await fetch('/api/dashboard/pair', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone})});
  const data = await res.json();
  if (data.code) {
    document.getElementById('pairingCodeText').textContent = data.code;
    document.getElementById('pairingCodeDisplay').style.display = 'block';
    document.getElementById('qrImg').style.display = 'none';
    document.getElementById('qrPlaceholder').style.display = 'none';
    showToast('✅ Pairing code: ' + data.code);
  } else if (data.message) {
    showToast(data.message);
  } else {
    showToast('❌ ' + (data.error || 'Failed'), '#f85149');
  }
}

// ── Overview ──────────────────────────────────────────────────────────────────
async function loadOverview() {
  const r = await fetch('/api/dashboard/status');
  const d = await r.json();
  document.getElementById('statToday').textContent = d.today ?? '—';
  document.getElementById('statTotal').textContent = d.total ?? '—';
  document.getElementById('statCmds').textContent = d.commands ?? '—';
  document.getElementById('statUsers').textContent = d.userCount ?? '—';
  const u = d.uptime || 0;
  const h = Math.floor(u/3600), m = Math.floor((u%3600)/60), s = u%60;
  document.getElementById('statUptime').textContent = h+'h '+m+'m '+s+'s';
  document.getElementById('infoBotName').textContent = d.botName || '—';
  document.getElementById('infoBotVer').textContent = d.version || '—';
  document.getElementById('infoPrefix').textContent = d.prefix || '.';
  document.getElementById('infoGroups').textContent = d.groupCount ?? '—';
  document.getElementById('infoSince').textContent = d.connectedAt ? new Date(d.connectedAt).toLocaleString() : 'Not connected';
}

// ── Settings ─────────────────────────────────────────────────────────────────
async function loadSettings() {
  const r = await fetch('/api/dashboard/settings');
  const d = await r.json();
  ['autoViewStatus','autoLikeStatus','antiCall','autoReply'].forEach(k => {
    const el = document.getElementById('tog-' + k);
    if (el) el.checked = d[k];
  });
  const pi = document.getElementById('prefixInput');
  if (pi) pi.value = d.prefix || '.';
}

async function toggleSetting(key, val) {
  await fetch('/api/dashboard/settings', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,value:val})});
  showToast('✅ ' + key + ' ' + (val ? 'enabled' : 'disabled'));
}

async function savePrefix() {
  const prefix = document.getElementById('prefixInput').value.trim();
  if (!prefix) return;
  await fetch('/api/dashboard/settings', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:'prefix',value:prefix})});
  showToast('✅ Prefix changed to: ' + prefix);
}

// ── Groups ────────────────────────────────────────────────────────────────────
async function loadGroups() {
  const r = await fetch('/api/dashboard/groups');
  const list = await r.json();
  const tbody = document.getElementById('groupsBody');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="4" class="empty">No groups (bot not connected or no groups joined)</td></tr>'; return; }
  tbody.innerHTML = list.map(g => \`<tr><td>\${g.name}</td><td>\${g.members}</td><td>\${g.admins}</td><td style="font-size:11px;color:var(--muted)">\${g.id}</td></tr>\`).join('');
}

// ── Deleted messages ──────────────────────────────────────────────────────────
async function loadDeleted() {
  const r = await fetch('/api/dashboard/deleted');
  const list = await r.json();
  const tbody = document.getElementById('deletedBody');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" class="empty">No deleted messages logged yet</td></tr>'; return; }
  tbody.innerHTML = list.map(m => \`<tr>
    <td>\${m.senderName}<br><span style="font-size:11px;color:var(--muted)">+\${m.sender?.split('@')[0]}</span></td>
    <td>\${escHtml(m.text?.slice(0,80) + (m.text?.length>80?'...':''))}</td>
    <td>\${m.mediaType ? '<span class="tag blue">'+m.mediaType+'</span>' : '<span class="tag">text</span>'}</td>
    <td style="font-size:11px;color:var(--muted)">\${m.from?.endsWith('@g.us')?'Group':'DM'}</td>
    <td style="font-size:11px;color:var(--muted)">\${timeAgo(m.deletedAt)}</td>
  </tr>\`).join('');
}

function prependDeletedRow(m) {
  const tbody = document.getElementById('deletedBody');
  if (!tbody) return;
  const emptyRow = tbody.querySelector('.empty');
  if (emptyRow) tbody.innerHTML = '';
  tbody.insertAdjacentHTML('afterbegin', \`<tr>
    <td>\${m.senderName}</td>
    <td>\${escHtml(m.text?.slice(0,80))}</td>
    <td>\${m.mediaType ? '<span class="tag blue">'+m.mediaType+'</span>' : '<span class="tag">text</span>'}</td>
    <td style="font-size:11px;color:var(--muted)">\${m.from?.endsWith('@g.us')?'Group':'DM'}</td>
    <td style="font-size:11px;color:var(--muted)">just now</td>
  </tr>\`);
}

// ── View-once ─────────────────────────────────────────────────────────────────
async function loadViewOnce() {
  const r = await fetch('/api/dashboard/viewonce');
  const list = await r.json();
  const tbody = document.getElementById('viewOnceBody');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="4" class="empty">No view-once media saved yet</td></tr>'; return; }
  tbody.innerHTML = list.map(e => \`<tr>
    <td>\${e.senderName}<br><span style="font-size:11px;color:var(--muted)">+\${e.sender?.split('@')[0]}</span></td>
    <td><span class="tag blue">\${e.mediaType}</span></td>
    <td style="font-size:11px;color:var(--muted)">\${e.from?.endsWith('@g.us')?'Group':'DM'}</td>
    <td style="font-size:11px;color:var(--muted)">\${new Date(e.timestamp).toLocaleString()}</td>
  </tr>\`).join('');
}

// ── Scheduled ─────────────────────────────────────────────────────────────────
async function loadScheduled() {
  const r = await fetch('/api/dashboard/scheduled');
  const list = await r.json();
  const tbody = document.getElementById('schedBody');
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" class="empty">No scheduled messages</td></tr>'; return; }
  tbody.innerHTML = list.map(s => \`<tr>
    <td style="font-size:11px;font-family:monospace">\${s.id}</td>
    <td style="font-size:11px">\${s.to}</td>
    <td>\${escHtml(s.text?.slice(0,60))}</td>
    <td style="font-size:12px">\${new Date(s.scheduledAt).toLocaleString()}</td>
    <td><span class="tag \${s.status==='sent'?'green':s.status==='failed'?'red':'blue'}">\${s.status}</span></td>
  </tr>\`).join('');
}

// ── Leaderboard ───────────────────────────────────────────────────────────────
async function loadLeaderboard() {
  const r = await fetch('/api/dashboard/leaderboard');
  const list = await r.json();
  const tbody = document.getElementById('lbBody');
  const medals = ['🥇','🥈','🥉'];
  if (!list.length) { tbody.innerHTML = '<tr><td colspan="5" class="empty">No users yet</td></tr>'; return; }
  tbody.innerHTML = list.map((u,i) => \`<tr>
    <td>\${medals[i]||('#'+(i+1))}</td>
    <td>\${escHtml(u.name||'Unknown')}</td>
    <td>\${u.level}</td>
    <td>\${u.xp?.toLocaleString()}</td>
    <td>\${u.rep||0}</td>
  </tr>\`).join('');
}

// ── Commands ──────────────────────────────────────────────────────────────────
function loadCommands() {
  const cats = [
    { name:'🎵 Downloads', cmds:['.play','.video','.ytmp3','.ytmp4','.tiktok','.ig','.fb','.twitter','.soundcloud','.lyrics','.song'] },
    { name:'🎭 Stickers', cmds:['.sticker','.toimg','.take','.ttp','.attp','.circle','.emojimix','.stickerurl'] },
    { name:'😂 Memes', cmds:['.meme','.drake','.changemymind','.twobuttons','.distractedbf','.caption','.demotivational','.trapcard','.trump'] },
    { name:'🖼️ Media', cmds:['.blur','.enhance','.grayscale','.invert','.flip','.flop','.rotate','.resize','.compress','.watermark','.brightness','.negative'] },
    { name:'👥 Group Mgmt', cmds:['.add','.kick','.promote','.demote','.mute','.unmute','.link','.revoke','.everyone','.listmembers','.groupinfo','.admins','.groupname','.groupdesc','.grouppic','.antilink','.antimedia','.welcome','.goodbye','.setwelcome','.kickall'] },
    { name:'🛡️ Protection', cmds:['.warn','.warnings','.resetwarn','.warnlist','.setwarnlimit','.antilink','.antimedia','.saveviewonce'] },
    { name:'🎮 Games', cmds:['.quiz','.guess','.hangman','.scramble','.math','.slots','.trivia','.typing','.typecheck'] },
    { name:'💰 Economy', cmds:['.balance','.daily','.weekly','.work','.gamble','.rob','.transfer','.shop','.buy','.sell','.deposit','.withdraw','.bank','.richlist'] },
    { name:'🏮 Anime', cmds:['.anime','.manga','.waifu','.neko','.husbando','.animequote','.animefact','.animegif','.topanime','.character'] },
    { name:'🔢 Leveling', cmds:['.level','.leaderboard','.rank','.xp','.achievements','.givexp','.resetxp'] },
    { name:'🧠 AI Tools', cmds:['.ask','.recipe','.poem','.story','.horoscope','.trivia','.nameinfo','.agepredict','.genderpredict','.summarize'] },
    { name:'🔍 Search', cmds:['.google','.movie','.github','.npm','.pokemon','.country','.food','.image','.news'] },
    { name:'🛠️ Utility', cmds:['.weather','.calc','.translate','.define','.wiki','.qr','.ip','.currency','.shorten','.encode','.decode','.password','.uuid','.lorem','.hash','.ping','.uptime','.color'] },
    { name:'🎲 Fun', cmds:['.joke','.dadjoke','.fact','.riddle','.dare','.truth','.8ball','.rps','.dice','.flip','.pick','.would','.roast','.compliment','.ship','.rate','.hug','.kiss','.slap','.pat','.slots','.pet'] },
    { name:'👤 Social', cmds:['.profile','.setbio','.rep','.marry','.divorce','.relationship'] },
    { name:'⏰ Scheduling', cmds:['.schedule','.unschedule','.schedlist','.broadcastall','.massdm'] },
    { name:'🗑️ History', cmds:['.deleted','.viewoncelog'] },
    { name:'👑 Owner', cmds:['.ban','.unban','.banlist','.setprefix','.setname','.setbotbio','.setpp','.restart','.eval','.exec','.setpresence','.autoreply','.setreply','.clearreplies','.listreplies','.joingroup','.leavegroup','.listgroups','.botstatus','.viewstatus','.likestatus','.anticall','.calllog','.block','.unblock','.blocklist','.poststatus','.statuspic','.broadcast'] },
  ];
  const grid = document.getElementById('cmdGrid');
  grid.innerHTML = cats.map(c => \`
    <div class="card">
      <h3 style="margin-bottom:10px;">\${c.name}</h3>
      <div style="display:flex;flex-wrap:wrap;gap:4px;">
        \${c.cmds.map(cmd=>\`<span style="background:#1a2030;border-radius:4px;padding:2px 6px;font-size:11px;font-family:monospace;color:var(--blue)">\${cmd}</span>\`).join('')}
      </div>
    </div>
  \`).join('');
}

// ── Send message ──────────────────────────────────────────────────────────────
async function sendMsg() {
  const to = document.getElementById('sendTo').value.trim();
  const text = document.getElementById('sendText').value.trim();
  if (!to || !text) return showToast('Fill in both fields', '#f85149');
  const res = await fetch('/api/dashboard/send', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to,text})});
  const d = await res.json();
  if (d.ok) {
    showToast('✅ Message sent!');
    document.getElementById('sendText').value = '';
    document.getElementById('sendResult').textContent = '✅ Sent at ' + new Date().toLocaleTimeString();
  } else {
    showToast('❌ ' + (d.error || 'Failed'), '#f85149');
  }
}

// ── Restart bot ───────────────────────────────────────────────────────────────
async function restartBot() {
  if (!confirm('Restart the bot? It will reconnect automatically.')) return;
  await fetch('/api/dashboard/restart', {method:'POST'});
  showToast('🔄 Restarting...');
  setTimeout(() => location.reload(), 4000);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escHtml(s) {
  if (!s) return '';
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function timeAgo(ts) {
  const sec = Math.round((Date.now()-ts)/1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return Math.floor(sec/60)+'m ago';
  if (sec < 86400) return Math.floor(sec/3600)+'h ago';
  return Math.floor(sec/86400)+'d ago';
}

// Init
loadOverview();
loadSettings();
</script>
</body>
</html>`;
}

export default router;
