import axios from "axios";
import { CommandContext } from "../handler.js";
import { pickRandom, shuffleArray } from "../utils/helpers.js";
import { getGameState, saveGameState, clearGameState } from "../store.js";

const WORD_LIST = ["apple","bridge","castle","dragon","empire","forest","garden","harbor","island","jungle","kitchen","library","mirror","notebook","orange","palace","queen","river","silver","tower","umbrella","valley","winter","yellow","zebra","banana","coffee","dolphin","eclipse","flower"];

export const gameCommands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async quiz(ctx) {
    try {
      const res = await axios.get("https://opentdb.com/api.php?amount=1&type=multiple", { timeout: 8000 });
      const q = res.data.results[0];
      const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
      const all = shuffleArray([q.correct_answer, ...q.incorrect_answers]);
      const letters = ["A", "B", "C", "D"];
      const correctIdx = all.indexOf(q.correct_answer);
      const opts = all.map((a, i) => `${letters[i]}. ${decode(a)}`).join("\n");
      const state = { answer: letters[correctIdx], full: q.correct_answer };
      saveGameState(ctx.from + "_quiz_" + ctx.sender, state);
      await ctx.reply(
        `🧠 *Quiz*\n\n❓ ${decode(q.question)}\n\n${opts}\n\n_Reply with A, B, C, or D!\nAnswer reveals in 30 seconds..._`
      );
      setTimeout(async () => {
        const current = getGameState(ctx.from + "_quiz_" + ctx.sender);
        if (current?.answer) {
          clearGameState(ctx.from + "_quiz_" + ctx.sender);
          await ctx.reply(`⏰ *Time's up!*\nCorrect answer: *${current.answer}. ${current.full}*`);
        }
      }, 30000);
    } catch {
      await ctx.reply("❌ Could not fetch quiz. Try again!");
    }
  },

  async guess(ctx) {
    const existing = getGameState(ctx.from + "_guess_" + ctx.sender);
    if (existing?.number) {
      const guess = parseInt(ctx.args[0]);
      if (!guess) return ctx.reply(`🎯 You have an active game! Guess a number between 1-100\nAttempts left: *${existing.attempts}*`);
      const num = existing.number as number;
      const attempts = (existing.attempts as number) - 1;
      if (guess === num) {
        clearGameState(ctx.from + "_guess_" + ctx.sender);
        return ctx.reply(`🎉 *CORRECT!* The number was *${num}*!\nYou got it in ${10 - attempts} attempt(s)! 🏆`);
      }
      if (attempts <= 0) {
        clearGameState(ctx.from + "_guess_" + ctx.sender);
        return ctx.reply(`😔 *Game Over!* The number was *${num}*.\nBetter luck next time!`);
      }
      saveGameState(ctx.from + "_guess_" + ctx.sender, { number: num, attempts });
      return ctx.reply(`${guess < num ? "📈 Too Low!" : "📉 Too High!"}\nAttempts left: *${attempts}*`);
    }
    const number = Math.floor(Math.random() * 100) + 1;
    saveGameState(ctx.from + "_guess_" + ctx.sender, { number, attempts: 10 });
    await ctx.reply(`🎯 *Number Guessing Game!*\n\nI'm thinking of a number between *1 and 100*.\nYou have *10* attempts.\n\n_Use .guess [number] to guess!_`);
  },

  async hangman(ctx) {
    const existing = getGameState(ctx.from + "_hm_" + ctx.sender);
    if (existing?.word) {
      const letter = ctx.args[0]?.toLowerCase();
      if (!letter || letter.length !== 1) {
        return ctx.reply(`🎮 *Hangman*\n\nWord: ${existing.display}\nWrong: ${(existing.wrong as string[]).join(", ") || "none"}\nLives: ${"❤️".repeat(existing.lives as number)}\n\nGuess a letter: *.hangman [letter]*`);
      }
      const word = existing.word as string;
      const guessed = existing.guessed as string[];
      const wrong = existing.wrong as string[];
      const lives = existing.lives as number;
      if (guessed.includes(letter) || wrong.includes(letter)) return ctx.reply("❌ You already guessed that letter!");
      if (word.includes(letter)) {
        const newGuessed = [...guessed, letter];
        const display = word.split("").map(c => newGuessed.includes(c) ? c : "_").join(" ");
        if (!display.includes("_")) {
          clearGameState(ctx.from + "_hm_" + ctx.sender);
          return ctx.reply(`🎉 *YOU WIN!*\nThe word was: *${word}* 🏆`);
        }
        saveGameState(ctx.from + "_hm_" + ctx.sender, { word, guessed: newGuessed, wrong, lives, display });
        await ctx.reply(`✅ Correct!\n\nWord: ${display}\nLives: ${"❤️".repeat(lives)}`);
      } else {
        const newWrong = [...wrong, letter];
        const newLives = lives - 1;
        if (newLives <= 0) {
          clearGameState(ctx.from + "_hm_" + ctx.sender);
          return ctx.reply(`💀 *GAME OVER!*\nThe word was: *${word}*`);
        }
        const display = word.split("").map(c => guessed.includes(c) ? c : "_").join(" ");
        saveGameState(ctx.from + "_hm_" + ctx.sender, { word, guessed, wrong: newWrong, lives: newLives, display });
        await ctx.reply(`❌ Wrong!\n\nWord: ${display}\nWrong letters: ${newWrong.join(", ")}\nLives: ${"❤️".repeat(newLives)}`);
      }
      return;
    }
    const word = pickRandom(WORD_LIST);
    const display = "_ ".repeat(word.length).trim();
    saveGameState(ctx.from + "_hm_" + ctx.sender, { word, guessed: [], wrong: [], lives: 6, display });
    await ctx.reply(`🎮 *Hangman!*\n\nWord: ${display}\nLives: ❤️❤️❤️❤️❤️❤️\n\n_Guess a letter: .hangman [letter]_`);
  },

  async scramble(ctx) {
    const existing = getGameState(ctx.from + "_scr_" + ctx.sender);
    if (existing?.word) {
      const answer = ctx.args.join("").toLowerCase();
      if (answer === existing.word) {
        clearGameState(ctx.from + "_scr_" + ctx.sender);
        return ctx.reply(`🎉 *CORRECT!* The word was *${existing.word}*! 🏆`);
      }
      return ctx.reply(`❌ Nope! Try again. Scrambled: *${existing.scrambled}*`);
    }
    const word = pickRandom(WORD_LIST);
    const scrambled = shuffleArray(word.split("")).join("");
    saveGameState(ctx.from + "_scr_" + ctx.sender, { word, scrambled });
    setTimeout(async () => {
      const s = getGameState(ctx.from + "_scr_" + ctx.sender);
      if (s?.word) {
        clearGameState(ctx.from + "_scr_" + ctx.sender);
        await ctx.reply(`⏰ *Time's up!* The word was: *${s.word}*`);
      }
    }, 45000);
    await ctx.reply(`🔤 *Word Scramble!*\n\nUnscramble: *${scrambled.toUpperCase()}*\n\nType the answer in 45 seconds!\nExample: *.scramble [answer]*`);
  },

  async math(ctx) {
    const ops = ["+", "-", "*"];
    const op = pickRandom(ops);
    let a: number, b: number, answer: number;
    if (op === "*") { a = Math.floor(Math.random() * 12) + 1; b = Math.floor(Math.random() * 12) + 1; }
    else { a = Math.floor(Math.random() * 100) + 1; b = Math.floor(Math.random() * 100) + 1; }
    if (op === "+") answer = a + b;
    else if (op === "-") { if (a < b) [a, b] = [b, a]; answer = a - b; }
    else answer = a * b;
    saveGameState(ctx.from + "_math_" + ctx.sender, { answer });
    setTimeout(async () => {
      const s = getGameState(ctx.from + "_math_" + ctx.sender);
      if (s?.answer !== undefined) {
        clearGameState(ctx.from + "_math_" + ctx.sender);
        await ctx.reply(`⏰ Time's up! Answer: *${s.answer}*`);
      }
    }, 20000);
    await ctx.reply(`🧮 *Quick Math!*\n\n*${a} ${op} ${b} = ?*\n\nAnswer in 20 seconds!\n_Type just the number_`);
  },

  async ttt(ctx) {
    await ctx.reply(
      `❌⭕ *Tic-Tac-Toe*\n\n` +
      `_Interactive Tic-Tac-Toe coming soon!_\n\n` +
      `For now, play using reactions:\n` +
      `1️⃣2️⃣3️⃣\n4️⃣5️⃣6️⃣\n7️⃣8️⃣9️⃣\n\n` +
      `_Tag an opponent with .ttt @user and take turns numbering your moves!_`
    );
  },

  async typing(ctx) {
    const sentences = [
      "The quick brown fox jumps over the lazy dog",
      "Pack my box with five dozen liquor jugs",
      "How vexingly quick daft zebras jump",
      "The five boxing wizards jump quickly",
      "Sphinx of black quartz judge my vow",
    ];
    const sentence = pickRandom(sentences);
    saveGameState(ctx.from + "_type_" + ctx.sender, { sentence, start: Date.now() });
    await ctx.reply(
      `⌨️ *Typing Speed Test!*\n\nType this sentence as fast as you can:\n\n` +
      `_"${sentence}"_\n\n` +
      `Use *.typecheck [your text]* when done!`
    );
  },

  async typecheck(ctx) {
    const state = getGameState(ctx.from + "_type_" + ctx.sender);
    if (!state?.sentence) return ctx.reply("❌ Start a typing test with *.typing* first!");
    const typed = ctx.args.join(" ");
    const original = state.sentence as string;
    const elapsed = (Date.now() - (state.start as number)) / 1000;
    const words = original.split(" ").length;
    const wpm = Math.round(words / (elapsed / 60));
    const correct = typed.trim().toLowerCase() === original.toLowerCase();
    clearGameState(ctx.from + "_type_" + ctx.sender);
    await ctx.reply(
      `⌨️ *Typing Result*\n\n` +
      `${correct ? "✅ Perfect!" : "⚠️ Errors found"}\n` +
      `⏱️ Time: ${elapsed.toFixed(1)}s\n` +
      `🚀 Speed: *${wpm} WPM*\n` +
      `${wpm > 60 ? "🔥 Excellent!" : wpm > 40 ? "👍 Good!" : wpm > 20 ? "📈 Keep practicing!" : "🐌 Slow but steady!"}`
    );
  },
};
