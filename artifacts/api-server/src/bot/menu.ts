import { BOT_CONFIG } from "./config.js";

const B = BOT_CONFIG.name;
const P = BOT_CONFIG.prefix;

function box(title: string, lines: string[]): string {
  const width = 34;
  const top = `╔${"═".repeat(width)}╗`;
  const bot = `╚${"═".repeat(width)}╝`;
  const mid = `╠${"═".repeat(width)}╣`;
  const pad = (s: string) => {
    const visible = s.replace(/[\u0300-\u036f\uFE00-\uFE0F]/g, "");
    const len = [...visible].length;
    const right = Math.max(0, width - 2 - len);
    return `║ ${s}${" ".repeat(right)} ║`;
  };
  return [
    top,
    pad(`  ${title}`),
    mid,
    ...lines.map(pad),
    bot,
  ].join("\n");
}

export function mainMenu(): string {
  return box(`🤖 ${B} v${BOT_CONFIG.version}`, [
    ``,
    `  📥 ${P}menu dl      Downloads`,
    `  🎭 ${P}menu sticker  Stickers`,
    `  😂 ${P}menu meme     Memes`,
    `  👥 ${P}menu group    Group Tools`,
    `  📊 ${P}menu status   Status`,
    `  📞 ${P}menu calls    Calls`,
    `  🎮 ${P}menu fun      Fun & Games`,
    `  🔧 ${P}menu util     Utility`,
    `  🧠 ${P}menu ai       AI Tools`,
    `  🖼️  ${P}menu media    Media Edit`,
    `  🔍 ${P}menu search   Search`,
    `  🎰 ${P}menu econ     Economy`,
    `  📈 ${P}menu level    Leveling`,
    `  👤 ${P}menu social   Social`,
    `  🏮 ${P}menu anime    Anime`,
    `  🔐 ${P}menu owner    Owner`,
    ``,
    `  Type ${P}help <cmd> for details`,
    `  Prefix: ${P}  |  Cmds: 220+`,
  ]);
}

export function downloadMenu(): string {
  return box("📥 DOWNLOADS", [
    `${P}play [song]       Audio from YT`,
    `${P}video [song]      Video from YT`,
    `${P}ytmp3 [url]       YT URL → MP3`,
    `${P}ytmp4 [url]       YT URL → MP4`,
    `${P}tiktok [url]      TikTok dl`,
    `${P}ig [url]          Instagram dl`,
    `${P}fb [url]          Facebook dl`,
    `${P}twitter [url]     Twitter dl`,
    `${P}soundcloud [url]  SoundCloud dl`,
    `${P}song [title]      Song info`,
  ]);
}

export function stickerMenu(): string {
  return box("🎭 STICKERS", [
    `${P}sticker           Image → sticker`,
    `${P}toimg             Sticker → image`,
    `${P}take [name|pack]  Change sticker info`,
    `${P}stickerurl [url]  URL → sticker`,
    `${P}circle            Circular sticker`,
    `${P}ttp [text]        Text to sticker`,
    `${P}emojimix [e][e]   Mix two emojis`,
    `${P}attp [text]       Animated text sticker`,
  ]);
}

export function memeMenu(): string {
  return box("😂 MEMES", [
    `${P}meme              Random Reddit meme`,
    `${P}drake [t1|t2]     Drake meme`,
    `${P}changemymind [t]  Change my mind`,
    `${P}trump [text]      Trump tweet`,
    `${P}twobuttons [t|t]  Two buttons`,
    `${P}distractedbf      Distracted BF`,
    `${P}hotline [text]    Hotline bling`,
    `${P}balloon [text]    Balloon guy`,
    `${P}demotivational    Demotivational`,
    `${P}caption [text]    Caption image`,
    `${P}trapcard [text]   Trap card`,
    `${P}affect            This will affect…`,
  ]);
}

export function groupMenu(): string {
  return box("👥 GROUP MANAGEMENT", [
    `${P}add [number]      Add member`,
    `${P}kick @user        Remove member`,
    `${P}promote @user     Make admin`,
    `${P}demote @user      Remove admin`,
    `${P}mute / unmute     Restrict chat`,
    `${P}close / open      Lock group`,
    `${P}link / revoke     Invite link`,
    `${P}groupname [name]  Change name`,
    `${P}groupdesc [text]  Change description`,
    `${P}grouppic          Change icon`,
    `${P}everyone          Tag all`,
    `${P}listmembers       List members`,
    `${P}groupinfo         Group info`,
    `${P}admins            List admins`,
    `${P}antilink [on|off] Anti-link`,
    `${P}welcome [on|off]  Welcome msg`,
    `${P}setwelcome [msg]  Custom welcome`,
    `${P}kickall           Kick non-admins`,
    `${P}setrules [text]   Set group rules`,
    `${P}rules             View group rules`,
    `${P}clearrules        Clear group rules`,
  ]);
}

export function statusMenu(): string {
  return box("📊 STATUS", [
    `${P}viewstatus [on|off]  Auto-view status`,
    `${P}likestatus [on|off]  Auto-like status`,
    `${P}poststatus [text]    Post text status`,
    `${P}statuspic            Post image status`,
    `${P}clearstatus          Clear bot status`,
  ]);
}

export function callsMenu(): string {
  return box("📞 CALLS", [
    `${P}anticall [on|off]  Reject all calls`,
    `${P}calllog            View call log`,
    `${P}block [number]     Block number`,
    `${P}unblock [number]   Unblock number`,
    `${P}blocklist          View block list`,
  ]);
}

export function funMenu(): string {
  return box("🎮 FUN COMMANDS", [
    `${P}joke / dadjoke     Random joke`,
    `${P}fact               Random fact`,
    `${P}quote              Inspirational quote`,
    `${P}riddle             Riddle challenge`,
    `${P}dare / truth       Truth or dare`,
    `${P}8ball [question]   Magic 8 ball`,
    `${P}rps [r/p/s]        Rock Paper Scissors`,
    `${P}dice [sides]       Roll dice`,
    `${P}flip               Coin flip`,
    `${P}pick [a|b|c]       Random picker`,
    `${P}would [a|b]        Would you rather`,
    `${P}roast              Get roasted 🔥`,
    `${P}compliment         Get compliment`,
    `${P}ship @u1 @u2       Compatibility`,
    `${P}rate @user         Rate someone`,
    `${P}hug/kiss @user     Send GIF action`,
    `${P}pet                Cute animal pic`,
    `${P}poke/slap @user    Poke or slap`,
    `${P}punch @user        Virtual punch`,
    `${P}crush @user        Secret crush 🥰`,
  ]);
}

export function utilMenu(): string {
  return box("🔧 UTILITY", [
    `${P}weather [city]     Current weather`,
    `${P}calc [expr]        Calculator`,
    `${P}translate [l] [t]  Translate text`,
    `${P}define [word]      Dictionary`,
    `${P}wiki [topic]       Wikipedia`,
    `${P}time [timezone]    World time`,
    `${P}qr [text]          Generate QR code`,
    `${P}ocr                Extract text`,
    `${P}color [hex]        Color info`,
    `${P}ip [address]       IP lookup`,
    `${P}country [name]     Country info`,
    `${P}currency [a][f][t] Convert currency`,
    `${P}shorten [url]      URL shortener`,
    `${P}encode [text]      Base64 encode`,
    `${P}decode [text]      Base64 decode`,
    `${P}password [len]     Generate password`,
    `${P}uuid               Generate UUID`,
    `${P}lorem [words]      Lorem ipsum`,
    `${P}ascii [text]       ASCII art`,
    `${P}hash [text]        SHA256 hash`,
    `${P}ping               Bot latency`,
    `${P}uptime             Bot uptime`,
  ]);
}

export function aiMenu(): string {
  return box("🧠 AI TOOLS", [
    `${P}ask [question]     AI answer`,
    `${P}lyrics [song]      Song lyrics`,
    `${P}recipe [food]      Food recipe`,
    `${P}poem [topic]       Write a poem`,
    `${P}story [topic]      Short story`,
    `${P}horoscope [sign]   Horoscope`,
    `${P}nameinfo [name]    Name meaning`,
    `${P}agepredict [name]  Predict age`,
    `${P}genderpredict [n]  Predict gender`,
    `${P}summarize [text]   Summarize text`,
    `${P}trivia             Trivia question`,
  ]);
}

export function mediaMenu(): string {
  return box("🖼️  MEDIA EDITING", [
    `${P}blur               Blur image`,
    `${P}enhance            Sharpen image`,
    `${P}grayscale          Grayscale`,
    `${P}invert             Invert colors`,
    `${P}flip               Flip horizontal`,
    `${P}flop               Flip vertical`,
    `${P}rotate [deg]       Rotate image`,
    `${P}watermark [text]   Add watermark`,
    `${P}compress           Compress image`,
    `${P}resize [w] [h]     Resize image`,
    `${P}brightness [n]     Adjust brightness`,
    `${P}negative           Negative effect`,
  ]);
}

export function searchMenu(): string {
  return box("🔍 SEARCH", [
    `${P}google [query]     Google search`,
    `${P}image [query]      Image search`,
    `${P}news [topic]       Latest news`,
    `${P}movie [title]      Movie info`,
    `${P}anime [title]      Anime info`,
    `${P}manga [title]      Manga info`,
    `${P}github [user]      GitHub profile`,
    `${P}npm [package]      NPM package`,
    `${P}food [name]        Food nutrition`,
    `${P}pokemon [name]     Pokemon info`,
    `${P}country [name]     Country facts`,
    `${P}lyrics [song]      Song lyrics`,
  ]);
}

export function economyMenu(): string {
  return box("🎰 ECONOMY", [
    `${P}balance            Your wallet`,
    `${P}daily              Daily coins (24h)`,
    `${P}weekly             Weekly bonus`,
    `${P}work               Earn coins`,
    `${P}rob @user          Rob someone`,
    `${P}transfer @u [amt]  Send coins`,
    `${P}shop               Item shop`,
    `${P}buy [item]         Buy item`,
    `${P}inventory          Your items`,
    `${P}sell [item]        Sell item`,
    `${P}deposit [amt]      Deposit to bank`,
    `${P}withdraw [amt]     Withdraw`,
    `${P}bank               Bank balance`,
    `${P}richlist           Top 10 richest`,
    `${P}gamble [amt]       Gamble coins`,
  ]);
}

export function levelMenu(): string {
  return box("📈 LEVELING", [
    `${P}level              Your XP & level`,
    `${P}leaderboard        Top 10 users`,
    `${P}rank               Your rank`,
    `${P}xp                 XP breakdown`,
    `${P}achievements        Badges & trophies`,
    `${P}givexp @u [amt]    Give XP (owner)`,
    `${P}resetxp @user      Reset XP (owner)`,
  ]);
}

export function socialMenu(): string {
  return box("👤 SOCIAL", [
    `${P}profile            View your profile`,
    `${P}setbio [text]      Set profile bio`,
    `${P}rep @user          Give +1 rep`,
    `${P}marry @user        Propose marriage 💍`,
    `${P}divorce            End relationship`,
    `${P}relationship       Relationship status`,
    `${P}hug @user          Virtual hug`,
    `${P}kiss @user         Virtual kiss`,
    `${P}highfive @user     High five`,
    `${P}poke @user         Poke someone`,
    `${P}clap @user         Clap for them`,
    `${P}bully @user        Playful bully`,
  ]);
}

export function animeMenu(): string {
  return box("🏮 ANIME", [
    `${P}anime [title]      Anime info`,
    `${P}manga [title]      Manga info`,
    `${P}animequote         Random anime quote`,
    `${P}animefact          Anime fact`,
    `${P}waifu              Random waifu 🎀`,
    `${P}neko               Random neko`,
    `${P}husbando           Random husbando`,
    `${P}animegif [type]    Anime GIF`,
    `${P}topanime           Top 10 anime`,
    `${P}character [name]   Character info`,
  ]);
}

export function ownerMenu(): string {
  return box("🔐 OWNER COMMANDS", [
    `${P}broadcast [text]   Broadcast msg`,
    `${P}ban @user          Ban from bot`,
    `${P}unban @user        Unban user`,
    `${P}banlist            View ban list`,
    `${P}setprefix [p]      Change prefix`,
    `${P}setname [name]     Bot display name`,
    `${P}setbotbio [text]   Bot bio`,
    `${P}setpp              Change bot pic`,
    `${P}restart            Restart bot`,
    `${P}eval [code]        Run JS code`,
    `${P}exec [cmd]         Shell command`,
    `${P}setpresence [s]    Online status`,
    `${P}autoreply [on|off] Toggle auto-reply`,
    `${P}setreply [t|r]     Custom reply`,
    `${P}clearreplies       Clear replies`,
    `${P}joingroup [link]   Join group`,
    `${P}leavegroup [jid]   Leave group`,
    `${P}listgroups         All groups`,
    `${P}status             Bot status info`,
  ]);
}

export function getMenuByName(name: string): string {
  const map: Record<string, () => string> = {
    dl: downloadMenu, download: downloadMenu, downloads: downloadMenu,
    sticker: stickerMenu, stickers: stickerMenu,
    meme: memeMenu, memes: memeMenu,
    group: groupMenu, groups: groupMenu,
    status: statusMenu,
    call: callsMenu, calls: callsMenu,
    fun: funMenu,
    util: utilMenu, utility: utilMenu,
    ai: aiMenu,
    media: mediaMenu,
    search: searchMenu,
    econ: economyMenu, economy: economyMenu,
    level: levelMenu, leveling: levelMenu,
    social: socialMenu,
    anime: animeMenu,
    owner: ownerMenu,
  };
  return (map[name.toLowerCase()] || mainMenu)();
}
