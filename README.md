# VERBA

5-letter word game suite inspired by Wordle and Termo, with independent **Português (PT-BR)** and **English (EN)** modes.

**Live app:** https://verba-two-mu.vercel.app

## Game Modes & Features

- **Infinite Mode**: Solve 5-letter words in up to 6 guesses; each win increments your streak and advances to the next unseen word. Missing all 6 guesses ends the run.
- **Timed Mode**: Race a 120s clock across escalating stages of 1–6 simultaneous boards, with `+45s` (`+55s`+ from Stage 6) bonuses, `-20s` failure penalties, floating time-delta badges near the clock and each board, and a post-run stage review modal.
- **Crossword Mode**: Procedural 5-letter interlocking crosswords with a gradual difficulty selector (6–16 words), hover/tap attempt history, and locked green letters enforced across subsequent attempts and intersections.
- **Word Search Mode**: Find 5-letter words in 8 directions with a gradual difficulty selector (6–16 words on dynamic `9×9`–`14×14` grids), click-and-drag auto-selection, and letter-by-letter or start-to-end clicking.
- **Independent PT-BR & EN Modes**: Separate active boards, streaks, records, and statistics persisted in `localStorage`.
- **Termo-Style Input**: Type `A-Z` without accents in Portuguese; valid guesses automatically reveal proper accents (`ç`, `á`, `ã`, etc.).
- **Free Tile Editing**: Click any tile on the active row, use Left/Right arrows, or press `Space` to advance one slot.
- **Themes & Accessibility**: Dark (default) and Light themes, Colorblind high-contrast mode, full physical and virtual keyboard support.

## Roadmap

See [ROADMAP.md](./ROADMAP.md) for shipped milestones, near-term improvements, and long-term ideas.

## Stack

- React 19 + TypeScript + Vite
- Vitest + Testing Library

## Scripts

```bash
npm install
npm run dev         # Start local dev server
npm run test        # Run Vitest unit & integration tests
npm run build       # Type-check and build production bundle
npm run build:dict  # Regenerate PT-BR & EN word lists in src/data/
```
