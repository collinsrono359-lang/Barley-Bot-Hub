# SlayerBot — WhatsApp Multi-Tool Bot

A full-featured WhatsApp bot with 220+ commands built on Baileys, covering downloads, stickers, memes, group management, economy, leveling, games, anime, AI tools, and more.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/bot/` — All bot code
- `artifacts/api-server/src/bot/commands/` — 220+ command handlers (15 files)
- `artifacts/api-server/src/bot/events/` — calls.ts, status.ts, group.ts
- `artifacts/api-server/src/bot/config.ts` — Bot config (prefix, owner, name)
- `artifacts/api-server/src/bot/store.ts` — In-memory + JSON persistence (users, economy, groups)
- `artifacts/api-server/src/bot/menu.ts` — Decorated .menu output
- `artifacts/api-server/data/` — Persistent JSON data (auto-created on first run)
- `artifacts/api-server/data/session/` — Baileys multi-file auth session

## Architecture decisions

- Bot runs alongside the Express server in the same process (not separate service)
- Baileys, yt-dlp deps are externalised from esbuild bundle to avoid native module issues
- All data persisted to JSON files in `data/` (no DB needed for bot features)
- XP is earned on every message; commands are lazy-loaded at startup
- Anti-link, welcome/goodbye, auto-view/like status, anti-call are all toggleable at runtime

## Product

**Commands (default prefix `.`):**
- 🎵 Downloads: .play, .video, .ytmp3, .ytmp4, .tiktok, .ig, .fb, .twitter, .soundcloud, .lyrics
- 🎭 Stickers: .sticker, .toimg, .take, .ttp, .attp, .circle, .emojimix, .stickerurl
- 😂 Memes: .meme, .drake, .changemymind, .twobuttons, .distractedbf, .caption, .demotivational
- 🖼️ Media: .blur, .enhance, .grayscale, .invert, .flip, .rotate, .resize, .compress, .watermark
- 👥 Groups: .add, .kick, .promote, .demote, .mute, .unmute, .link, .everyone, .antilink, .welcome
- 🎮 Games: .quiz, .guess, .hangman, .scramble, .math, .slots, .trivia, .typing
- 💰 Economy: .balance, .daily, .weekly, .work, .gamble, .rob, .transfer, .shop, .buy
- 🏮 Anime: .anime, .manga, .waifu, .neko, .animequote, .animegif, .topanime, .character
- 🔢 Leveling: .level, .leaderboard, .rank, .xp, .achievements
- 🧠 AI: .ask, .recipe, .poem, .story, .horoscope, .trivia, .nameinfo, .summarize
- 🔍 Search: .google, .movie, .github, .npm, .pokemon, .country, .food
- 🛠️ Utility: .weather, .calc, .translate, .define, .wiki, .qr, .ip, .currency, .shorten, .encode, .password
- 🎲 Fun: .joke, .dadjoke, .fact, .riddle, .dare, .truth, .8ball, .rps, .ship, .rate, .roast, .slots
- 👤 Social: .profile, .setbio, .rep, .marry, .divorce, .relationship
- 👑 Owner: .broadcast, .ban, .eval, .exec, .restart, .setprefix, .anticall, .viewstatus, .poststatus

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
