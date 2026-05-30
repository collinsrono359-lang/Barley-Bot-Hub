import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetBotStatus,
  useGetDashboardSettings,
  useGetDashboardGroups,
  useUpdateDashboardSetting,
  useDashboardSend,
  useGetDashboardLeaderboard,
  useGetDashboardDeleted,
  useGetDashboardViewOnce,
  useGetDashboardScheduled,
  useRequestPairingCode,
  useRestartBot,
  getGetBotStatusQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Activity, Shield, Users, MessageSquare, Zap, LogOut, Terminal,
  Image as ImageIcon, Send, RefreshCw, Smartphone, Clock, QrCode,
  Hash, BookOpen, Search, Power, ChevronRight,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { format } from "date-fns";

// ─── Full command catalogue ────────────────────────────────────────────────────

type Category = {
  icon: string;
  label: string;
  color: string;
  commands: { cmd: string; desc: string }[];
};

const COMMAND_CATEGORIES: Category[] = [
  {
    icon: "⬇️", label: "Downloads", color: "text-chart-1",
    commands: [
      { cmd: ".play [song]", desc: "Stream audio from YouTube" },
      { cmd: ".video [song]", desc: "Stream video from YouTube" },
      { cmd: ".ytmp3 [url]", desc: "YouTube URL → MP3" },
      { cmd: ".ytmp4 [url]", desc: "YouTube URL → MP4" },
      { cmd: ".tiktok [url]", desc: "Download TikTok video" },
      { cmd: ".ig [url]", desc: "Download Instagram media" },
      { cmd: ".fb [url]", desc: "Download Facebook video" },
      { cmd: ".twitter [url]", desc: "Download Twitter/X media" },
      { cmd: ".soundcloud [url]", desc: "Download SoundCloud audio" },
      { cmd: ".song [title]", desc: "Song information" },
    ],
  },
  {
    icon: "🎭", label: "Stickers", color: "text-chart-2",
    commands: [
      { cmd: ".sticker", desc: "Image/video → sticker" },
      { cmd: ".toimg", desc: "Sticker → image" },
      { cmd: ".take [name|pack]", desc: "Change sticker metadata" },
      { cmd: ".stickerurl [url]", desc: "URL → sticker" },
      { cmd: ".circle", desc: "Circular sticker" },
      { cmd: ".ttp [text]", desc: "Text to sticker" },
      { cmd: ".attp [text]", desc: "Animated text sticker" },
      { cmd: ".emojimix [e1][e2]", desc: "Mix two emojis" },
    ],
  },
  {
    icon: "😂", label: "Memes", color: "text-chart-3",
    commands: [
      { cmd: ".meme", desc: "Random Reddit meme" },
      { cmd: ".drake [top|bot]", desc: "Drake meme" },
      { cmd: ".changemymind [t]", desc: "Change my mind meme" },
      { cmd: ".trump [text]", desc: "Trump tweet meme" },
      { cmd: ".twobuttons [t|t]", desc: "Two buttons meme" },
      { cmd: ".distractedbf", desc: "Distracted boyfriend meme" },
      { cmd: ".hotline [text]", desc: "Hotline bling meme" },
      { cmd: ".balloon [text]", desc: "Balloon guy meme" },
      { cmd: ".demotivational", desc: "Demotivational poster" },
      { cmd: ".caption [text]", desc: "Caption an image" },
      { cmd: ".trapcard [text]", desc: "Trap card meme" },
      { cmd: ".affect", desc: "This will affect meme" },
    ],
  },
  {
    icon: "👥", label: "Group Tools", color: "text-primary",
    commands: [
      { cmd: ".add [number]", desc: "Add member to group" },
      { cmd: ".kick @user", desc: "Remove member" },
      { cmd: ".promote @user", desc: "Make member an admin" },
      { cmd: ".demote @user", desc: "Remove admin role" },
      { cmd: ".mute / .unmute", desc: "Restrict/unrestrict chat" },
      { cmd: ".close / .open", desc: "Lock/unlock group" },
      { cmd: ".link / .revoke", desc: "Get/reset invite link" },
      { cmd: ".groupname [name]", desc: "Change group name" },
      { cmd: ".groupdesc [text]", desc: "Change group description" },
      { cmd: ".grouppic", desc: "Change group icon" },
      { cmd: ".everyone", desc: "Tag all members" },
      { cmd: ".listmembers", desc: "List all members" },
      { cmd: ".groupinfo", desc: "Group info & stats" },
      { cmd: ".admins", desc: "List group admins" },
      { cmd: ".antilink [on|off]", desc: "Remove links from non-admins" },
      { cmd: ".welcome [on|off]", desc: "Toggle welcome messages" },
      { cmd: ".setwelcome [msg]", desc: "Custom welcome message ({name}, {group})" },
      { cmd: ".kickall", desc: "Kick all non-admins" },
      { cmd: ".setrules [text]", desc: "Set group rules (auto-shown on join)" },
      { cmd: ".rules", desc: "View current group rules" },
      { cmd: ".clearrules", desc: "Clear group rules" },
    ],
  },
  {
    icon: "🖼️", label: "Media Edit", color: "text-secondary",
    commands: [
      { cmd: ".blur", desc: "Blur image" },
      { cmd: ".enhance", desc: "Sharpen/enhance image" },
      { cmd: ".grayscale", desc: "Convert to grayscale" },
      { cmd: ".invert", desc: "Invert colors" },
      { cmd: ".flip", desc: "Flip horizontal" },
      { cmd: ".flop", desc: "Flip vertical" },
      { cmd: ".rotate [deg]", desc: "Rotate image by degrees" },
      { cmd: ".watermark [text]", desc: "Add text watermark" },
      { cmd: ".compress", desc: "Compress image" },
      { cmd: ".resize [w] [h]", desc: "Resize image dimensions" },
      { cmd: ".brightness [n]", desc: "Adjust brightness" },
      { cmd: ".negative", desc: "Negative color effect" },
    ],
  },
  {
    icon: "🎮", label: "Fun & Games", color: "text-chart-4",
    commands: [
      { cmd: ".joke / .dadjoke", desc: "Random joke" },
      { cmd: ".fact", desc: "Random interesting fact" },
      { cmd: ".quote", desc: "Inspirational quote" },
      { cmd: ".riddle", desc: "Riddle challenge" },
      { cmd: ".dare / .truth", desc: "Truth or dare" },
      { cmd: ".8ball [question]", desc: "Magic 8-ball answer" },
      { cmd: ".rps [r/p/s]", desc: "Rock paper scissors" },
      { cmd: ".dice [sides]", desc: "Roll a dice" },
      { cmd: ".flip", desc: "Coin flip" },
      { cmd: ".pick [a|b|c]", desc: "Random picker" },
      { cmd: ".would [a|b]", desc: "Would you rather" },
      { cmd: ".roast", desc: "Get playfully roasted" },
      { cmd: ".compliment", desc: "Get a compliment" },
      { cmd: ".ship @u1 @u2", desc: "Ship compatibility %" },
      { cmd: ".rate @user", desc: "Rate someone 0-100" },
      { cmd: ".hug / .kiss @user", desc: "Send GIF action" },
      { cmd: ".pet", desc: "Cute animal picture" },
      { cmd: ".poke / .slap @user", desc: "Poke or slap" },
      { cmd: ".punch @user", desc: "Virtual punch" },
      { cmd: ".crush @user", desc: "Secret crush reveal" },
    ],
  },
  {
    icon: "🔧", label: "Utility", color: "text-accent",
    commands: [
      { cmd: ".weather [city]", desc: "Current weather" },
      { cmd: ".calc [expr]", desc: "Calculator (supports math)" },
      { cmd: ".translate [lang] [text]", desc: "Translate text" },
      { cmd: ".define [word]", desc: "Dictionary definition" },
      { cmd: ".wiki [topic]", desc: "Wikipedia summary" },
      { cmd: ".time [timezone]", desc: "World time lookup" },
      { cmd: ".qr [text]", desc: "Generate QR code" },
      { cmd: ".ocr", desc: "Extract text from image" },
      { cmd: ".color [hex]", desc: "Color info & palette" },
      { cmd: ".ip [address]", desc: "IP address lookup" },
      { cmd: ".country [name]", desc: "Country information" },
      { cmd: ".currency [amt] [from] [to]", desc: "Currency converter" },
      { cmd: ".shorten [url]", desc: "URL shortener" },
      { cmd: ".encode [text]", desc: "Base64 encode" },
      { cmd: ".decode [text]", desc: "Base64 decode" },
      { cmd: ".password [len]", desc: "Generate secure password" },
      { cmd: ".uuid", desc: "Generate UUID" },
      { cmd: ".lorem [words]", desc: "Lorem ipsum text" },
      { cmd: ".ascii [text]", desc: "ASCII art" },
      { cmd: ".hash [text]", desc: "SHA256 hash" },
      { cmd: ".ping", desc: "Bot latency check" },
      { cmd: ".uptime", desc: "Bot uptime info" },
    ],
  },
  {
    icon: "🧠", label: "AI Tools", color: "text-chart-5",
    commands: [
      { cmd: ".ask [question]", desc: "AI-powered answer" },
      { cmd: ".lyrics [song]", desc: "Song lyrics" },
      { cmd: ".recipe [food]", desc: "Recipe for any dish" },
      { cmd: ".poem [topic]", desc: "Write a poem" },
      { cmd: ".story [topic]", desc: "Generate short story" },
      { cmd: ".horoscope [sign]", desc: "Today's horoscope" },
      { cmd: ".nameinfo [name]", desc: "Name meaning & origin" },
      { cmd: ".agepredict [name]", desc: "Predict age from name" },
      { cmd: ".genderpredict [name]", desc: "Predict gender from name" },
      { cmd: ".summarize [text]", desc: "Summarize long text" },
      { cmd: ".trivia", desc: "Random trivia question" },
    ],
  },
  {
    icon: "🔍", label: "Search", color: "text-primary",
    commands: [
      { cmd: ".google [query]", desc: "Google search results" },
      { cmd: ".image [query]", desc: "Image search" },
      { cmd: ".news [topic]", desc: "Latest news headlines" },
      { cmd: ".movie [title]", desc: "Movie details & ratings" },
      { cmd: ".anime [title]", desc: "Anime information" },
      { cmd: ".manga [title]", desc: "Manga information" },
      { cmd: ".github [user]", desc: "GitHub profile stats" },
      { cmd: ".npm [package]", desc: "NPM package info" },
      { cmd: ".food [name]", desc: "Food nutrition facts" },
      { cmd: ".pokemon [name]", desc: "Pokémon data" },
      { cmd: ".country [name]", desc: "Country facts" },
    ],
  },
  {
    icon: "🎰", label: "Economy", color: "text-chart-2",
    commands: [
      { cmd: ".balance", desc: "Your wallet balance" },
      { cmd: ".daily", desc: "Daily coins (24h cooldown)" },
      { cmd: ".weekly", desc: "Weekly bonus coins" },
      { cmd: ".work", desc: "Earn coins by working" },
      { cmd: ".rob @user", desc: "Attempt to rob someone" },
      { cmd: ".transfer @user [amt]", desc: "Send coins to user" },
      { cmd: ".shop", desc: "View item shop" },
      { cmd: ".buy [item]", desc: "Buy item from shop" },
      { cmd: ".inventory", desc: "Your item inventory" },
      { cmd: ".sell [item]", desc: "Sell an item" },
      { cmd: ".deposit [amt]", desc: "Deposit to bank" },
      { cmd: ".withdraw [amt]", desc: "Withdraw from bank" },
      { cmd: ".bank", desc: "Bank balance" },
      { cmd: ".richlist", desc: "Top 10 richest users" },
      { cmd: ".gamble [amt]", desc: "Gamble your coins" },
    ],
  },
  {
    icon: "📈", label: "Leveling", color: "text-chart-3",
    commands: [
      { cmd: ".level", desc: "Your XP and level" },
      { cmd: ".leaderboard", desc: "Top 10 users by XP" },
      { cmd: ".rank", desc: "Your global rank" },
      { cmd: ".xp", desc: "Detailed XP breakdown" },
      { cmd: ".achievements", desc: "Your badges & trophies" },
      { cmd: ".givexp @user [amt]", desc: "Give XP (owner only)" },
      { cmd: ".resetxp @user", desc: "Reset user XP (owner only)" },
    ],
  },
  {
    icon: "👤", label: "Social", color: "text-secondary",
    commands: [
      { cmd: ".profile", desc: "View your profile card" },
      { cmd: ".setbio [text]", desc: "Set your profile bio" },
      { cmd: ".rep @user", desc: "Give +1 reputation" },
      { cmd: ".marry @user", desc: "Propose marriage" },
      { cmd: ".divorce", desc: "End relationship" },
      { cmd: ".relationship", desc: "View relationship status" },
      { cmd: ".hug @user", desc: "Virtual hug GIF" },
      { cmd: ".kiss @user", desc: "Virtual kiss GIF" },
      { cmd: ".highfive @user", desc: "High five GIF" },
      { cmd: ".poke @user", desc: "Poke someone" },
      { cmd: ".clap @user", desc: "Clap for them" },
      { cmd: ".bully @user", desc: "Playful bully action" },
    ],
  },
  {
    icon: "🏮", label: "Anime", color: "text-chart-4",
    commands: [
      { cmd: ".anime [title]", desc: "Anime info & synopsis" },
      { cmd: ".manga [title]", desc: "Manga info & synopsis" },
      { cmd: ".animequote", desc: "Random anime quote" },
      { cmd: ".animefact", desc: "Random anime fact" },
      { cmd: ".waifu", desc: "Random waifu image" },
      { cmd: ".neko", desc: "Random neko image" },
      { cmd: ".husbando", desc: "Random husbando image" },
      { cmd: ".animegif [type]", desc: "Anime reaction GIF" },
      { cmd: ".topanime", desc: "Top 10 anime list" },
      { cmd: ".character [name]", desc: "Anime character info" },
    ],
  },
  {
    icon: "📊", label: "Status", color: "text-chart-1",
    commands: [
      { cmd: ".viewstatus [on|off]", desc: "Auto-view contact statuses" },
      { cmd: ".likestatus [on|off]", desc: "Auto-like contact statuses" },
      { cmd: ".poststatus [text]", desc: "Post a text status" },
      { cmd: ".statuspic", desc: "Post an image status" },
      { cmd: ".clearstatus", desc: "Clear bot status" },
    ],
  },
  {
    icon: "📞", label: "Calls", color: "text-destructive",
    commands: [
      { cmd: ".anticall [on|off]", desc: "Auto-reject all incoming calls" },
      { cmd: ".calllog", desc: "View call history log" },
      { cmd: ".block [number]", desc: "Block a number" },
      { cmd: ".unblock [number]", desc: "Unblock a number" },
      { cmd: ".blocklist", desc: "View blocked numbers" },
    ],
  },
  {
    icon: "🔐", label: "Owner", color: "text-destructive",
    commands: [
      { cmd: ".broadcast [text]", desc: "Broadcast to all groups" },
      { cmd: ".ban @user", desc: "Ban user from bot" },
      { cmd: ".unban @user", desc: "Unban user" },
      { cmd: ".banlist", desc: "View ban list" },
      { cmd: ".setprefix [p]", desc: "Change command prefix" },
      { cmd: ".setname [name]", desc: "Change bot display name" },
      { cmd: ".setbotbio [text]", desc: "Update bot bio" },
      { cmd: ".setpp", desc: "Change bot profile picture" },
      { cmd: ".restart", desc: "Restart the bot" },
      { cmd: ".eval [code]", desc: "Run JavaScript code" },
      { cmd: ".exec [cmd]", desc: "Run shell command" },
      { cmd: ".setpresence [s]", desc: "Set online status" },
      { cmd: ".autoreply [on|off]", desc: "Toggle global auto-reply" },
      { cmd: ".setreply [trigger|reply]", desc: "Add custom auto-reply" },
      { cmd: ".clearreplies", desc: "Remove all custom replies" },
      { cmd: ".joingroup [link]", desc: "Join a group via invite" },
      { cmd: ".leavegroup [jid]", desc: "Leave a group" },
      { cmd: ".listgroups", desc: "List all active groups" },
      { cmd: ".status", desc: "Bot status overview" },
    ],
  },
];

// ─── Commands tab ─────────────────────────────────────────────────────────────

function CommandsTab({ prefix }: { prefix: string }) {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const query = search.toLowerCase().trim();
  const filtered = COMMAND_CATEGORIES.map(cat => ({
    ...cat,
    commands: cat.commands.filter(c =>
      !query ||
      c.cmd.toLowerCase().includes(query) ||
      c.desc.toLowerCase().includes(query)
    ),
  })).filter(cat => !activeCategory || cat.label === activeCategory)
     .filter(cat => cat.commands.length > 0);

  const total = COMMAND_CATEGORIES.reduce((a, c) => a + c.commands.length, 0);

  return (
    <div className="space-y-6">
      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search commands..."
            className="pl-9 font-mono"
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
          <Hash className="w-4 h-4" />
          <span>{total} commands</span>
          <span className="px-2 py-0.5 rounded bg-primary/20 text-primary">prefix: {prefix}</span>
        </div>
      </div>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${!activeCategory ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground hover:border-primary/50'}`}
        >
          All
        </button>
        {COMMAND_CATEGORIES.map(cat => (
          <button
            key={cat.label}
            onClick={() => setActiveCategory(activeCategory === cat.label ? null : cat.label)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${activeCategory === cat.label ? 'bg-primary text-primary-foreground' : 'bg-card border border-border text-muted-foreground hover:border-primary/50'}`}
          >
            {cat.icon} {cat.label}
          </button>
        ))}
      </div>

      {/* Command grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map(cat => (
          <div key={cat.label} className="bg-card border border-card-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-background/40 flex items-center gap-2">
              <span className="text-lg">{cat.icon}</span>
              <span className={`font-bold text-sm ${cat.color}`}>{cat.label}</span>
              <span className="ml-auto text-xs font-mono text-muted-foreground">{cat.commands.length} cmds</span>
            </div>
            <div className="p-2 space-y-1">
              {cat.commands.map(c => (
                <div key={c.cmd} className="flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-background/60 transition-colors group">
                  <code className="text-xs font-mono text-primary shrink-0 pt-0.5">{c.cmd}</code>
                  <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="text-xs text-muted-foreground">{c.desc}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-2 text-center py-16 text-muted-foreground">
            No commands match your search
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Phone pairing section ────────────────────────────────────────────────────

function ConnectScreen({ qrCode, statusLoading }: { qrCode: string; statusLoading: boolean }) {
  const [mode, setMode] = useState<"qr" | "phone">("qr");
  const [phone, setPhone] = useState("");
  const [pairingCode, setPairingCode] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const requestPairing = useRequestPairingCode();

  const handlePair = () => {
    const clean = phone.replace(/[^0-9]/g, "");
    if (clean.length < 7) { return; }
    requestPairing.mutate(
      { data: { phone: clean } },
      {
        onSuccess: (res) => {
          if (res.code) {
            setPairingCode(res.code);
          } else if (res.message) {
            setPairingCode(res.message);
          }
          queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() });
        },
        onError: () => toast.error("Failed to get pairing code — make sure bot is initialized"),
      }
    );
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="bg-card border border-card-border p-8 rounded-2xl shadow-xl text-center space-y-6">
        <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
          <Smartphone className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">Bot Offline</h2>
          <p className="text-muted-foreground text-sm mt-1">Connect via QR code or phone number</p>
        </div>

        {/* Mode toggle */}
        <div className="flex bg-background rounded-xl p-1 gap-1">
          <button
            onClick={() => setMode("qr")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === "qr" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
          >
            <QrCode className="w-4 h-4" />
            Scan QR
          </button>
          <button
            onClick={() => setMode("phone")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === "phone" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
          >
            <Hash className="w-4 h-4" />
            Phone Number
          </button>
        </div>

        {mode === "qr" ? (
          <div>
            {statusLoading || !qrCode ? (
              <div className="w-64 h-64 border-2 border-dashed border-border rounded-xl flex items-center justify-center mx-auto text-muted-foreground">
                <RefreshCw className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <div className="bg-white p-4 rounded-xl inline-block mx-auto shadow-lg">
                <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64" />
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-3">
              Open WhatsApp → Linked Devices → Link a Device → scan this QR
            </p>
          </div>
        ) : (
          <div className="space-y-4 text-left">
            {!pairingCode ? (
              <>
                <div>
                  <Label className="text-sm">Phone Number (with country code)</Label>
                  <Input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="e.g. 2348012345678"
                    className="mt-1 font-mono text-center tracking-widest"
                  />
                  <p className="text-xs text-muted-foreground mt-1">No +, no spaces — digits only</p>
                </div>
                <Button
                  onClick={handlePair}
                  disabled={phone.replace(/[^0-9]/g, "").length < 7 || requestPairing.isPending}
                  className="w-full"
                >
                  {requestPairing.isPending ? (
                    <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Requesting code...</>
                  ) : (
                    "Get Pairing Code"
                  )}
                </Button>
              </>
            ) : (
              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">Enter this code in WhatsApp</p>
                <div className="bg-background border-2 border-primary/50 rounded-xl p-4">
                  <p className="text-3xl font-mono font-bold tracking-[0.3em] text-primary">{pairingCode}</p>
                </div>
                <p className="text-xs text-muted-foreground">WhatsApp → Linked Devices → Link with phone number</p>
                <Button variant="outline" size="sm" onClick={() => { setPairingCode(null); setPhone(""); }}>
                  Try again
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-card border border-card-border rounded-xl p-4 text-sm text-muted-foreground space-y-2">
        <p className="font-medium text-foreground flex items-center gap-2"><BookOpen className="w-4 h-4" /> Connection Guide</p>
        <ol className="space-y-1 list-decimal list-inside text-xs">
          <li>Open WhatsApp on your phone</li>
          <li>Go to <strong>Settings → Linked Devices</strong></li>
          <li>Tap <strong>Link a Device</strong></li>
          <li>
            {mode === "qr"
              ? "Point your camera at the QR code above"
              : "Tap 'Link with phone number' and enter the code above"}
          </li>
          <li>Dashboard will auto-refresh when connected</li>
        </ol>
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [sendTo, setSendTo] = useState("");
  const [sendText, setSendText] = useState("");
  const queryClient = useQueryClient();

  const { data: status, isLoading: statusLoading } = useGetBotStatus({
    query: { refetchInterval: 5000 }
  });

  const { data: settings } = useGetDashboardSettings();
  const { data: groups } = useGetDashboardGroups();
  const { data: leaderboard } = useGetDashboardLeaderboard();
  const { data: deletedMsgs } = useGetDashboardDeleted();
  const { data: viewOnceMsgs } = useGetDashboardViewOnce();
  const { data: scheduledMsgs } = useGetDashboardScheduled();

  const updateSetting = useUpdateDashboardSetting();
  const sendMessage = useDashboardSend();
  const restartBot = useRestartBot();

  const handleToggle = (key: string, value: boolean) => {
    updateSetting.mutate(
      { data: { key, value } },
      { onSuccess: () => toast.success(`${key} updated`) }
    );
  };

  const handleSend = () => {
    if (!sendTo || !sendText) return;
    sendMessage.mutate(
      { data: { to: sendTo, text: sendText } },
      {
        onSuccess: () => { toast.success("Message dispatched"); setSendText(""); },
        onError: () => toast.error("Failed to send — bot may be offline"),
      }
    );
  };

  const handleRestart = () => {
    restartBot.mutate(undefined, {
      onSuccess: () => {
        toast.success("Bot restarting...");
        setTimeout(() => queryClient.invalidateQueries({ queryKey: getGetBotStatusQueryKey() }), 5000);
      },
      onError: () => toast.error("Restart failed"),
    });
  };

  if (statusLoading || !status) {
    return (
      <div className="min-h-screen bg-background text-foreground p-8 flex flex-col gap-6">
        <div className="h-16 flex items-center justify-between">
          <Skeleton className="w-48 h-8" />
          <Skeleton className="w-32 h-10" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${status.connected ? "bg-primary shadow-[0_0_10px_var(--color-primary)]" : "bg-destructive shadow-[0_0_10px_var(--color-destructive)]"} animate-pulse`} />
            <h1 className="text-xl font-bold tracking-tight">
              SlayerBot
              <span className="text-muted-foreground text-sm font-mono ml-2">{status.version}</span>
            </h1>
            <Badge variant="outline" className={`text-xs font-mono ml-1 ${status.connected ? "border-primary/40 text-primary" : "border-destructive/40 text-destructive"}`}>
              {status.connected ? "ONLINE" : "OFFLINE"}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-mono text-muted-foreground hidden sm:block">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={handleRestart} disabled={restartBot.isPending} className="border-border hover:bg-muted">
              <Power className="w-4 h-4 mr-1" /> Restart
            </Button>
            <Button variant="outline" size="sm" onClick={logout} className="border-border hover:bg-destructive hover:text-destructive-foreground">
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {!status.connected ? (
          <ConnectScreen qrCode={status.qrCode} statusLoading={statusLoading} />
        ) : (
          <div className="space-y-8">
            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Messages Today", value: status.today.toLocaleString(), sub: `Total: ${status.total.toLocaleString()}`, icon: <Activity className="w-14 h-14" />, color: "text-primary" },
                { label: "Active Groups", value: status.groupCount, sub: `${status.userCount.toLocaleString()} tracked users`, icon: <Users className="w-14 h-14" />, color: "text-secondary" },
                { label: "Commands Run", value: status.commands.toLocaleString(), sub: `Prefix: ${status.prefix}`, icon: <Terminal className="w-14 h-14" />, color: "text-accent" },
                { label: "Uptime", value: `${(status.uptime / 3600).toFixed(1)}h`, sub: status.phone, icon: <Zap className="w-14 h-14" />, color: "text-chart-4" },
              ].map(stat => (
                <div key={stat.label} className="bg-card border border-card-border p-5 rounded-xl relative overflow-hidden group">
                  <div className={`absolute top-0 right-0 p-3 opacity-[0.07] group-hover:opacity-[0.13] transition-opacity ${stat.color}`}>
                    {stat.icon}
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
                  <p className={`text-2xl font-mono font-bold ${stat.color}`}>{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1 truncate">{stat.sub}</p>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="bg-card border border-border h-12 w-full justify-start overflow-x-auto rounded-xl gap-1 p-1">
                {[
                  { value: "overview", label: "Overview" },
                  { value: "commands", label: "Commands" },
                  { value: "settings", label: "Config" },
                  { value: "groups", label: "Groups" },
                  { value: "logs", label: "Logs" },
                  { value: "scheduled", label: "Scheduled" },
                ].map(tab => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg h-9 text-sm shrink-0"
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {/* Overview */}
              <TabsContent value="overview" className="space-y-6 mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-card border border-card-border rounded-xl p-6">
                    <h3 className="text-base font-bold mb-4 flex items-center gap-2"><Send className="w-4 h-4 text-primary" /> Direct Dispatch</h3>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-xs text-muted-foreground">Target Number (country code + number)</Label>
                        <Input value={sendTo} onChange={e => setSendTo(e.target.value)} placeholder="2348012345678" className="mt-1 font-mono" />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Message</Label>
                        <Input value={sendText} onChange={e => setSendText(e.target.value)} placeholder="Enter message..." className="mt-1" />
                      </div>
                      <Button onClick={handleSend} disabled={!sendTo || !sendText || sendMessage.isPending} className="w-full">
                        {sendMessage.isPending ? <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : "Send Message"}
                      </Button>
                    </div>
                  </div>

                  <div className="bg-card border border-card-border rounded-xl p-6">
                    <h3 className="text-base font-bold mb-4 flex items-center gap-2"><Activity className="w-4 h-4 text-secondary" /> Top Users</h3>
                    <div className="space-y-2">
                      {leaderboard?.slice(0, 5).map(entry => (
                        <div key={entry.jid} className="flex items-center justify-between p-3 bg-background rounded-lg border border-border">
                          <div className="flex items-center gap-3">
                            <span className="font-bold font-mono text-xs text-muted-foreground w-5">#{entry.rank}</span>
                            <span className="font-medium text-sm truncate max-w-[130px]">{entry.name}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs font-mono">
                            <span className="text-secondary">Lvl {entry.level}</span>
                            <span className="text-muted-foreground">{entry.xp.toLocaleString()} XP</span>
                          </div>
                        </div>
                      ))}
                      {(!leaderboard || leaderboard.length === 0) && (
                        <p className="text-center text-muted-foreground text-sm py-8">No users yet</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bot info card */}
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="text-base font-bold mb-4 flex items-center gap-2"><Smartphone className="w-4 h-4 text-accent" /> Bot Info</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {[
                      { label: "Name", value: status.botName },
                      { label: "Version", value: status.version },
                      { label: "Phone", value: status.phone || "—" },
                      { label: "Prefix", value: status.prefix },
                    ].map(item => (
                      <div key={item.label} className="p-3 bg-background rounded-lg border border-border">
                        <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                        <p className="font-mono font-medium truncate">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* Commands reference */}
              <TabsContent value="commands" className="mt-6">
                <CommandsTab prefix={status.prefix || "."} />
              </TabsContent>

              {/* Configuration */}
              <TabsContent value="settings" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl p-6">
                  <h3 className="text-base font-bold mb-6 flex items-center gap-2"><Shield className="w-4 h-4 text-primary" /> Security & Automation</h3>
                  {settings ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: "antiCall", label: "Anti-Call Protocol", desc: "Auto-reject incoming voice/video calls", value: settings.antiCall },
                        { key: "autoViewStatus", label: "Auto-Read Status", desc: "Auto-view contact statuses", value: settings.autoViewStatus },
                        { key: "autoLikeStatus", label: "Auto-Like Status", desc: "Auto-react to contact statuses", value: settings.autoLikeStatus },
                        { key: "autoReply", label: "Global Auto-Reply", desc: "AI responses when tagged", value: settings.autoReply },
                      ].map(item => (
                        <div key={item.key} className="flex items-center justify-between p-4 bg-background rounded-lg border border-border">
                          <div className="pr-4">
                            <Label className="text-sm font-medium">{item.label}</Label>
                            <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                          </div>
                          <Switch checked={item.value} onCheckedChange={v => handleToggle(item.key, v)} />
                        </div>
                      ))}
                    </div>
                  ) : <Skeleton className="h-64" />}
                  <div className="mt-4 p-3 bg-background rounded-lg border border-border flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium">Banned Users</p>
                      <p className="text-xs text-muted-foreground">Users blocked from all bot commands</p>
                    </div>
                    <Badge variant="outline" className="font-mono">{settings?.bannedCount ?? 0} banned</Badge>
                  </div>
                </div>
              </TabsContent>

              {/* Groups */}
              <TabsContent value="groups" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-border bg-background/40 flex items-center justify-between">
                    <h3 className="text-sm font-bold flex items-center gap-2"><Users className="w-4 h-4 text-secondary" /> Active Groups</h3>
                    <Badge variant="outline" className="font-mono">{groups?.length ?? 0} groups</Badge>
                  </div>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground">Name</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground w-24 text-right">Members</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground w-24 text-right">Admins</th>
                        <th className="px-4 py-3 text-xs font-medium text-muted-foreground w-36 hidden sm:table-cell">Group ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groups?.map(group => (
                        <tr key={group.id} className="border-b border-border/50 hover:bg-background/50 transition-colors">
                          <td className="px-4 py-3 font-medium text-sm">{group.name}</td>
                          <td className="px-4 py-3 font-mono text-sm text-right">{group.members}</td>
                          <td className="px-4 py-3 font-mono text-sm text-right">{group.admins}</td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground truncate max-w-[130px] hidden sm:table-cell">{group.id.split("@")[0]}</td>
                        </tr>
                      ))}
                      {(!groups || groups.length === 0) && (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground text-sm">
                            No groups — add the bot to WhatsApp groups to see them here
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              {/* Logs */}
              <TabsContent value="logs" className="mt-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-card border border-card-border rounded-xl overflow-hidden flex flex-col h-[520px]">
                    <div className="px-4 py-3 border-b border-border bg-background/40 shrink-0 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-destructive" />
                      <span className="font-bold text-sm text-destructive">Anti-Delete Log</span>
                      <Badge variant="outline" className="ml-auto text-xs font-mono">{deletedMsgs?.length ?? 0}</Badge>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {deletedMsgs?.length ? deletedMsgs.map(msg => (
                        <div key={msg.id} className="p-3 bg-background rounded-lg border-l-2 border-l-destructive border border-destructive/10">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-xs">{msg.senderName}</span>
                            <span className="text-xs font-mono text-muted-foreground">{format(msg.deletedAt, "HH:mm:ss")}</span>
                          </div>
                          <p className="text-xs text-muted-foreground break-words">{msg.text || `[${msg.mediaType}]`}</p>
                        </div>
                      )) : <p className="text-center text-muted-foreground text-sm py-12">No deleted messages intercepted</p>}
                    </div>
                  </div>

                  <div className="bg-card border border-card-border rounded-xl overflow-hidden flex flex-col h-[520px]">
                    <div className="px-4 py-3 border-b border-border bg-background/40 shrink-0 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-secondary" />
                      <span className="font-bold text-sm text-secondary">Anti-ViewOnce Log</span>
                      <Badge variant="outline" className="ml-auto text-xs font-mono">{viewOnceMsgs?.length ?? 0}</Badge>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                      {viewOnceMsgs?.length ? viewOnceMsgs.map(msg => (
                        <div key={msg.id} className="p-3 bg-background rounded-lg border-l-2 border-l-secondary border border-secondary/10">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-xs">{msg.senderName}</span>
                            <span className="text-xs font-mono text-muted-foreground">{format(msg.timestamp, "HH:mm:ss")}</span>
                          </div>
                          <span className="text-xs font-mono text-secondary">{msg.mediaType}</span>
                        </div>
                      )) : <p className="text-center text-muted-foreground text-sm py-12">No view-once media intercepted</p>}
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Scheduled */}
              <TabsContent value="scheduled" className="mt-6">
                <div className="bg-card border border-card-border rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-border bg-background/40 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-chart-4" />
                    <span className="font-bold text-sm text-chart-4">Scheduled Messages</span>
                    <Badge variant="outline" className="ml-auto font-mono text-xs">{scheduledMsgs?.filter(m => m.status === "pending").length ?? 0} pending</Badge>
                  </div>
                  <div className="p-4 space-y-3">
                    {scheduledMsgs?.length ? scheduledMsgs.map(msg => (
                      <div key={msg.id} className="p-4 bg-background rounded-lg border border-border flex flex-col sm:flex-row gap-3 justify-between">
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-primary truncate">{msg.to}</span>
                            <Badge
                              variant="outline"
                              className={`text-xs shrink-0 ${msg.status === "pending" ? "border-chart-4/50 text-chart-4" : msg.status === "sent" ? "border-primary/50 text-primary" : "border-destructive/50 text-destructive"}`}
                            >
                              {msg.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground break-words">{msg.text}</p>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground shrink-0 self-end sm:self-center">
                          {format(msg.scheduledAt, "MMM d HH:mm")}
                        </div>
                      </div>
                    )) : <p className="text-center text-muted-foreground text-sm py-12">No scheduled messages</p>}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>
    </div>
  );
}
