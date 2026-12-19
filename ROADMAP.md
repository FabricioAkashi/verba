# VERBA Roadmap

A living overview of what has already shipped in **VERBA** and what is planned next.

**Live app:** https://verba-two-mu.vercel.app

## Shipped

### Infinite Mode
- [x] 5-letter word streak runs with up to 6 attempts per word.
- [x] Independent **Português (PT-BR)** and **English (EN)** dictionaries, streaks, records, and stats persisted in `localStorage`.
- [x] Termo-style input in Portuguese (`A-Z` without accents automatically reveals `ç`, `á`, `ã`, etc. on valid guesses).
- [x] Free tile editing via click, Left/Right arrows, or `Space`.
- [x] Dark (default) and Light themes, high-contrast colorblind mode, full physical and virtual keyboard support, and shareable results.

### Timed Mode
- [x] 120s countdown starting on the first action, scaling from 1 to 6 simultaneous boards across stages.
- [x] Escalating win bonuses (`+45s` on Stages 1–5; `+55s`+ starting at Stage 6) and `-20s` penalty on failed boards.
- [x] Floating time-delta notifications both next to the clock and directly over the solved or failed board (including mobile fallback).
- [x] Keyboard board switching (`Tab`, `1–6`) and post-run stage review modal.

### Crossword Mode
- [x] Procedural 5-letter interlocking crossword generator producing connected, non-square layouts.
- [x] Gradual difficulty selector (6 to 16 words) persisted in `localStorage`.
- [x] Hover/tap attempt history panel per word and automatic sharing across intersections.
- [x] Locked green letters enforced on subsequent attempts both within the same word and across intersecting words (with backspace skipping locked cells).

### Word Search Mode
- [x] Hidden 5-letter word grids across all 8 directions (horizontal, vertical, and diagonal, forward and backward).
- [x] Gradual difficulty selector (6 to 16 words) with dynamic grid sizing (`9×9` to `14×14`).
- [x] Click-and-drag auto-selection as soon as the dragged line covers a valid word, plus letter-by-letter and start-to-end clicking with hover line preview.
- [x] Stopwatch tracking, best-time records, and shareable summaries.

## Next Up (Near-Term)

- [ ] **Daily Challenge mode**: Date-seeded deterministic puzzles across modes with dedicated daily streaks.
- [ ] **Crossword UX polish**: Up/Down arrow navigation for vertical words, optional hint system, and per-difficulty statistics.
- [ ] **Word Search enhancements**: Per-difficulty best times, optional relaxed no-timer mode, and animated discovery polish.
- [ ] **Progress backup**: JSON export/import for `localStorage` statistics, active streaks, and user preferences.

## Future Exploration (Long-Term)

- [ ] **Shareable puzzle seed links**: Challenge friends on the exact same Crossword, Timed, or Word Search board via URL seed parameters.
- [ ] **Variable word lengths**: 4-, 6-, and 7-letter modes, plus mixed-length crosswords.
- [ ] **PWA / offline support**: Installable mobile web app with service-worker caching.
- [ ] **Audio, haptics & languages**: Optional sound effects and haptic feedback toggle, plus additional languages (e.g., Spanish).
