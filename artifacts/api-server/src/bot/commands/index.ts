import { downloadCommands } from "./downloads.js";
import { stickerCommands } from "./stickers.js";
import { memeCommands } from "./memes.js";
import { groupCommands } from "./group.js";
import { funCommands } from "./fun.js";
import { utilityCommands } from "./utility.js";
import { aiCommands } from "./ai.js";
import { mediaCommands } from "./media.js";
import { searchCommands } from "./search.js";
import { ownerCommands } from "./owner.js";
import { gameCommands } from "./games.js";
import { economyCommands } from "./economy.js";
import { animeCommands } from "./anime.js";
import { levelingCommands } from "./leveling.js";
import { socialCommands } from "./social.js";
import { adminCommands } from "./admin.js";
import { CommandContext } from "../handler.js";

export type CommandHandler = (ctx: CommandContext) => Promise<void>;

export const allCommands: Record<string, CommandHandler> = {
  ...downloadCommands,
  ...stickerCommands,
  ...memeCommands,
  ...groupCommands,
  ...funCommands,
  ...utilityCommands,
  ...aiCommands,
  ...mediaCommands,
  ...searchCommands,
  ...ownerCommands,
  ...gameCommands,
  ...economyCommands,
  ...animeCommands,
  ...levelingCommands,
  ...socialCommands,
  ...adminCommands,
};

export function getCommand(name: string): CommandHandler | undefined {
  return allCommands[name.toLowerCase()];
}

export function getTotalCommandCount(): number {
  return Object.keys(allCommands).length;
}
