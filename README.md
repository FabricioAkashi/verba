# VERBA

5-letter infinite streak word game inspired by Wordle and Termo, with independent **Português (PT-BR)** and **English (EN)** modes.

**Live app:** https://verba-two-mu.vercel.app

## Features

- **Infinite Streak Runs**: Solve 5-letter words in up to 6 guesses; each win increments your streak and advances to the next unseen word. Missing all 6 guesses ends the run.
- **Independent PT-BR & EN Modes**: Separate active boards, streaks, records, and statistics persisted in `localStorage`.
- **Termo-Style Input**: Type `A-Z` without accents in Portuguese; valid guesses automatically reveal proper accents (`ç`, `á`, `ã`, etc.).
- **Free Tile Editing**: Click any tile on the active row, use Left/Right arrows, or press `Space` to advance one slot.
- **Themes & Accessibility**: Dark (default) and Light themes, Colorblind high-contrast mode, full physical and virtual keyboard support.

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
