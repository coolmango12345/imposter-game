# Imposter Party Game

A pass-and-play party game for one phone and 3 to 12 players. Everyone secretly sees the same word except the imposter, who has to bluff. Give clues, vote, and find the liar.

**Play it:** https://coolmango12345.github.io/imposter-game/

## How to play

1. Add the players' names, choose how many imposters, the word pack and which categories to use, then tap Start.
2. Pass the phone around. Each player taps to see their card privately, then hides it and passes on.
   - Crew players see the secret word.
   - Imposters see a blank card (with the category as a hint, if that option is on), or a similar decoy word in Undercover mode.
3. Starting with the player the game picks, everyone says one short clue about the word. Crew want to prove they know it without making it obvious; imposters try to blend in.
4. Vote on who the imposter is. The player with the most votes is out and their role is revealed. Ties go to a tiebreak vote.
5. A caught imposter gets one guess at the secret word. A correct guess steals the round.
6. Keep playing clue rounds until all imposters are out (crew win) or imposters equal or outnumber the crew (imposters win).

**Scoring:** crew win: +1 each, +2 if still in. Imposters win: +2 each, +3 if still in. Stolen round: +3 for the guesser, +2 for other imposters.

## Changing the words

All words live in **`words.txt`**. The main copy of the list is kept in a Claude Doc ("Imposter Game Word List"); asking Claude to sync it updates this file. You can also edit it straight on GitHub, from a computer or the phone app:

1. Open `words.txt` and tap the pencil (Edit) button.
2. Make your changes. The format is:
   ```
   [Category Name]
   Secret word | Decoy word
   Another word | Its decoy
   ```
   - A `[Name]` line starts a category. Imposters see that name as their hint.
   - The decoy is the similar word imposters get in Undercover mode. It is optional.
   - Lines starting with `#` are notes and are ignored.
   - Aim for at least 6 words per category.
   - A `[Pack: Name]` line starts a separate word pack, such as `[Pack: Telugu Movies]`. Everything above the first pack line is the default General pack. The group switches packs on the setup screen. Words placed right under a pack line go in a category with the pack's name; to add more, just add lines there.
3. Tap **Commit changes**. The live game updates itself in about a minute.

If the game does not update, open the **Actions** tab. A red cross means the build failed; click it to see the reason.

## Building it yourself (optional)

You only need this to work on the game's code on a computer. Requires [Node.js](https://nodejs.org) 18 or newer.

```sh
npm install        # once, to download the tools
npm run build      # builds dist/index.html, the whole game in one file
npm run preview    # builds, then serves it at a local address to try in a browser
```

`dist/index.html` is completely self-contained, so you can also open it directly or send it to someone.

## Project layout

| Path | What it is |
| --- | --- |
| `words.txt` | The word list. Edit this. |
| `src/App.jsx` | The game itself (React). |
| `src/input.css`, `tailwind.config.js` | Styles (Tailwind CSS). |
| `scripts/words-build.js` | Turns `words.txt` into `src/words.js` during the build. |
| `scripts/build.js` | Builds everything into `dist/index.html`. |
| `.github/workflows/deploy.yml` | Rebuilds and publishes the game to GitHub Pages on every change. |

## Undoing a change

Every change is saved in the history, so nothing is ever lost.

1. Open `words.txt` on GitHub and click **History**. Each entry is one saved change.
2. Open the version you want to go back to and copy its text (the **Raw** button shows it plain).
3. Edit `words.txt`, paste the old text over the current text, and commit. The game republishes automatically.

For code changes, the same history is under **Commits** on the repository page, and `git revert <commit>` undoes a commit from a computer.
