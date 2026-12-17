import {
  DEFAULT_CROSSWORD_WORDS,
  MAX_CROSSWORD_WORDS,
  MIN_CROSSWORD_WORDS,
} from './crossword';
import {
  DEFAULT_WORDSEARCH_WORDS,
  MAX_WORDSEARCH_WORDS,
  MIN_WORDSEARCH_WORDS,
} from './wordsearch';
import type {
  CrosswordLanguageStats,
  CrosswordRunState,
  CrosswordSlotState,
  Language,
  LanguageRunState,
  LanguageStats,
  PersistedCrosswordState,
  PersistedGameState,
  PersistedTimedStats,
  PersistedWordSearchState,
  SubmittedRow,
  TileState,
  TimedLanguageStats,
  UserPreferences,
  WordSearchLanguageStats,
  WordSearchRunState,
} from '../types/game';

const GAME_STORAGE_KEY = 'verba_state_v1';
const PREFS_STORAGE_KEY = 'verba_prefs_v1';
const TIMED_STATS_STORAGE_KEY = 'verba_timed_stats_v1';
const CROSSWORD_STORAGE_KEY = 'verba_crossword_v1';
const WORDSEARCH_STORAGE_KEY = 'verba_wordsearch_v1';

export function createEmptyStats(): LanguageStats {
  return {
    bestStreak: 0,
    totalSolved: 0,
    totalRunsEnded: 0,
    guessDistribution: [0, 0, 0, 0, 0, 0],
    lastSolvedAttempts: null,
  };
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return { theme: 'dark', highContrast: false };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      highContrast: Boolean(parsed.highContrast),
    };
  } catch {
    return { theme: 'dark', highContrast: false };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function isValidTileState(value: unknown): value is TileState {
  return value === 'correct' || value === 'present' || value === 'absent' || value === 'empty';
}

function isValidRow(value: unknown): value is SubmittedRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<SubmittedRow>;
  return (
    typeof row.guessNormalized === 'string' &&
    row.guessNormalized.length === 5 &&
    typeof row.displayWord === 'string' &&
    Array.isArray(row.states) &&
    row.states.length === 5 &&
    row.states.every(isValidTileState)
  );
}

function isValidRunState(value: unknown): value is LanguageRunState {
  if (!value || typeof value !== 'object') return false;
  const run = value as Partial<LanguageRunState>;
  return (
    typeof run.targetDisplay === 'string' &&
    typeof run.targetNormalized === 'string' &&
    run.targetNormalized.length === 5 &&
    Array.isArray(run.rows) &&
    run.rows.length <= 6 &&
    run.rows.every(isValidRow) &&
    Array.isArray(run.currentLetters) &&
    run.currentLetters.length === 5 &&
    run.currentLetters.every((c) => typeof c === 'string') &&
    typeof run.cursorIndex === 'number' &&
    run.cursorIndex >= 0 &&
    run.cursorIndex <= 4 &&
    (run.status === 'playing' || run.status === 'won' || run.status === 'lost') &&
    typeof run.currentStreak === 'number' &&
    run.currentStreak >= 0 &&
    Array.isArray(run.usedAnswers) &&
    typeof run.isNewRecord === 'boolean'
  );
}

function sanitizeStats(value: unknown): LanguageStats {
  if (!value || typeof value !== 'object') return createEmptyStats();
  const s = value as Partial<LanguageStats>;
  const dist =
    Array.isArray(s.guessDistribution) &&
    s.guessDistribution.length === 6 &&
    s.guessDistribution.every((n) => typeof n === 'number' && n >= 0)
      ? ([...s.guessDistribution] as LanguageStats['guessDistribution'])
      : ([0, 0, 0, 0, 0, 0] as LanguageStats['guessDistribution']);

  return {
    bestStreak: typeof s.bestStreak === 'number' && s.bestStreak >= 0 ? s.bestStreak : 0,
    totalSolved: typeof s.totalSolved === 'number' && s.totalSolved >= 0 ? s.totalSolved : 0,
    totalRunsEnded:
      typeof s.totalRunsEnded === 'number' && s.totalRunsEnded >= 0 ? s.totalRunsEnded : 0,
    guessDistribution: dist,
    lastSolvedAttempts:
      typeof s.lastSolvedAttempts === 'number' &&
      s.lastSolvedAttempts >= 1 &&
      s.lastSolvedAttempts <= 6
        ? s.lastSolvedAttempts
        : null,
  };
}

export function loadPersistedGameState(
  createFreshRun: (lang: Language) => LanguageRunState
): PersistedGameState {
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) {
      return {
        version: 1,
        activeLanguage: 'pt',
        runs: { pt: createFreshRun('pt'), en: createFreshRun('en') },
        stats: { pt: createEmptyStats(), en: createEmptyStats() },
      };
    }

    const parsed = JSON.parse(raw) as Partial<PersistedGameState>;
    if (parsed.version !== 1) {
      throw new Error('Unsupported state version');
    }

    const activeLanguage: Language = parsed.activeLanguage === 'en' ? 'en' : 'pt';
    const ptRun = isValidRunState(parsed.runs?.pt) ? parsed.runs.pt : createFreshRun('pt');
    const enRun = isValidRunState(parsed.runs?.en) ? parsed.runs.en : createFreshRun('en');

    return {
      version: 1,
      activeLanguage,
      runs: { pt: ptRun, en: enRun },
      stats: {
        pt: sanitizeStats(parsed.stats?.pt),
        en: sanitizeStats(parsed.stats?.en),
      },
    };
  } catch {
    return {
      version: 1,
      activeLanguage: 'pt',
      runs: { pt: createFreshRun('pt'), en: createFreshRun('en') },
      stats: { pt: createEmptyStats(), en: createEmptyStats() },
    };
  }
}

export function savePersistedGameState(state: PersistedGameState): void {
  try {
    window.localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createEmptyTimedStats(): TimedLanguageStats {
  return {
    bestWords: 0,
    bestStage: 0,
    totalWordsSolved: 0,
    totalRunsPlayed: 0,
  };
}

function sanitizeTimedStats(value: unknown): TimedLanguageStats {
  if (!value || typeof value !== 'object') return createEmptyTimedStats();
  const s = value as Partial<TimedLanguageStats>;
  return {
    bestWords: typeof s.bestWords === 'number' && s.bestWords >= 0 ? s.bestWords : 0,
    bestStage: typeof s.bestStage === 'number' && s.bestStage >= 0 ? s.bestStage : 0,
    totalWordsSolved:
      typeof s.totalWordsSolved === 'number' && s.totalWordsSolved >= 0 ? s.totalWordsSolved : 0,
    totalRunsPlayed:
      typeof s.totalRunsPlayed === 'number' && s.totalRunsPlayed >= 0 ? s.totalRunsPlayed : 0,
  };
}

export function loadTimedStats(): PersistedTimedStats {
  try {
    const raw = window.localStorage.getItem(TIMED_STATS_STORAGE_KEY);
    if (!raw) {
      return { pt: createEmptyTimedStats(), en: createEmptyTimedStats() };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedTimedStats>;
    return {
      pt: sanitizeTimedStats(parsed.pt),
      en: sanitizeTimedStats(parsed.en),
    };
  } catch {
    return { pt: createEmptyTimedStats(), en: createEmptyTimedStats() };
  }
}

export function saveTimedStats(stats: PersistedTimedStats): void {
  try {
    window.localStorage.setItem(TIMED_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createEmptyCrosswordStats(): CrosswordLanguageStats {
  return {
    bestStreak: 0,
    totalPuzzlesSolved: 0,
    totalWordsSolved: 0,
  };
}

function isValidCrosswordSlot(value: unknown): value is CrosswordSlotState {
  if (!value || typeof value !== 'object') return false;
  const s = value as Partial<CrosswordSlotState>;
  return (
    typeof s.id === 'number' &&
    typeof s.number === 'number' &&
    (s.direction === 'across' || s.direction === 'down') &&
    typeof s.row === 'number' &&
    typeof s.col === 'number' &&
    typeof s.targetDisplay === 'string' &&
    typeof s.targetNormalized === 'string' &&
    s.targetNormalized.length === 5 &&
    Array.isArray(s.rows) &&
    s.rows.length <= 6 &&
    s.rows.every(isValidRow) &&
    Array.isArray(s.currentLetters) &&
    s.currentLetters.length === 5 &&
    typeof s.cursorIndex === 'number' &&
    (s.status === 'playing' || s.status === 'won' || s.status === 'failed')
  );
}

function sanitizeWordCount(
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const rounded = Math.round(value);
  return Math.max(min, Math.min(max, rounded));
}

function isValidCrosswordRun(value: unknown): value is CrosswordRunState {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<CrosswordRunState>;
  return (
    typeof r.gridRows === 'number' &&
    r.gridRows >= 5 &&
    typeof r.gridCols === 'number' &&
    r.gridCols >= 5 &&
    Array.isArray(r.slots) &&
    r.slots.length >= MIN_CROSSWORD_WORDS &&
    r.slots.length <= MAX_CROSSWORD_WORDS &&
    r.slots.every(isValidCrosswordSlot) &&
    Boolean(r.lockedCells && typeof r.lockedCells === 'object') &&
    typeof r.selectedSlotIndex === 'number' &&
    r.selectedSlotIndex >= 0 &&
    r.selectedSlotIndex < r.slots.length &&
    (r.status === 'playing' || r.status === 'won' || r.status === 'lost') &&
    typeof r.currentStreak === 'number' &&
    Array.isArray(r.usedAnswers) &&
    typeof r.isNewRecord === 'boolean'
  );
}

function sanitizeCrosswordStats(value: unknown): CrosswordLanguageStats {
  if (!value || typeof value !== 'object') return createEmptyCrosswordStats();
  const s = value as Partial<CrosswordLanguageStats>;
  return {
    bestStreak: typeof s.bestStreak === 'number' && s.bestStreak >= 0 ? s.bestStreak : 0,
    totalPuzzlesSolved:
      typeof s.totalPuzzlesSolved === 'number' && s.totalPuzzlesSolved >= 0
        ? s.totalPuzzlesSolved
        : 0,
    totalWordsSolved:
      typeof s.totalWordsSolved === 'number' && s.totalWordsSolved >= 0 ? s.totalWordsSolved : 0,
  };
}

function extractValidStreak(value: unknown): number {
  if (!value || typeof value !== 'object') return 0;
  const streak = (value as Partial<CrosswordRunState>).currentStreak;
  return typeof streak === 'number' && Number.isFinite(streak) && streak >= 0 ? streak : 0;
}

export function loadCrosswordState(
  createFreshCrosswordRun: (
    lang: Language,
    currentStreak?: number,
    wordCount?: number
  ) => CrosswordRunState
): PersistedCrosswordState {
  const defaultState = (): PersistedCrosswordState => ({
    version: 1,
    wordCount: DEFAULT_CROSSWORD_WORDS,
    runs: {
      pt: createFreshCrosswordRun('pt', 0, DEFAULT_CROSSWORD_WORDS),
      en: createFreshCrosswordRun('en', 0, DEFAULT_CROSSWORD_WORDS),
    },
    stats: { pt: createEmptyCrosswordStats(), en: createEmptyCrosswordStats() },
  });

  try {
    const raw = window.localStorage.getItem(CROSSWORD_STORAGE_KEY);
    if (!raw) return defaultState();

    const parsed = JSON.parse(raw) as Partial<PersistedCrosswordState>;
    if (parsed.version !== 1) throw new Error('Invalid version');
    const wordCount = sanitizeWordCount(
      parsed.wordCount,
      MIN_CROSSWORD_WORDS,
      MAX_CROSSWORD_WORDS,
      DEFAULT_CROSSWORD_WORDS
    );
    const ptSaved = parsed.runs?.pt;
    const enSaved = parsed.runs?.en;
    return {
      version: 1,
      wordCount,
      runs: {
        pt: isValidCrosswordRun(ptSaved)
          ? ptSaved
          : createFreshCrosswordRun('pt', extractValidStreak(ptSaved), wordCount),
        en: isValidCrosswordRun(enSaved)
          ? enSaved
          : createFreshCrosswordRun('en', extractValidStreak(enSaved), wordCount),
      },
      stats: {
        pt: sanitizeCrosswordStats(parsed.stats?.pt),
        en: sanitizeCrosswordStats(parsed.stats?.en),
      },
    };
  } catch {
    return defaultState();
  }
}

export function saveCrosswordState(state: PersistedCrosswordState): void {
  try {
    window.localStorage.setItem(CROSSWORD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function createEmptyWordSearchStats(): WordSearchLanguageStats {
  return {
    bestStreak: 0,
    totalPuzzlesSolved: 0,
    totalWordsFound: 0,
    bestTimeMs: null,
  };
}

function isValidWordSearchRun(value: unknown): value is WordSearchRunState {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<WordSearchRunState>;
  return (
    typeof r.size === 'number' &&
    r.size >= 8 &&
    Array.isArray(r.grid) &&
    r.grid.length === r.size &&
    Array.isArray(r.words) &&
    r.words.length >= MIN_WORDSEARCH_WORDS &&
    r.words.length <= MAX_WORDSEARCH_WORDS &&
    (r.status === 'playing' || r.status === 'won') &&
    typeof r.elapsedMs === 'number' &&
    typeof r.started === 'boolean' &&
    typeof r.currentStreak === 'number' &&
    Array.isArray(r.usedAnswers) &&
    typeof r.isNewRecord === 'boolean'
  );
}

function sanitizeWordSearchStats(value: unknown): WordSearchLanguageStats {
  if (!value || typeof value !== 'object') return createEmptyWordSearchStats();
  const s = value as Partial<WordSearchLanguageStats>;
  return {
    bestStreak: typeof s.bestStreak === 'number' && s.bestStreak >= 0 ? s.bestStreak : 0,
    totalPuzzlesSolved:
      typeof s.totalPuzzlesSolved === 'number' && s.totalPuzzlesSolved >= 0
        ? s.totalPuzzlesSolved
        : 0,
    totalWordsFound:
      typeof s.totalWordsFound === 'number' && s.totalWordsFound >= 0 ? s.totalWordsFound : 0,
    bestTimeMs: typeof s.bestTimeMs === 'number' && s.bestTimeMs >= 0 ? s.bestTimeMs : null,
  };
}

export function loadWordSearchState(
  createFreshWordSearchRun: (
    lang: Language,
    currentStreak?: number,
    wordCount?: number
  ) => WordSearchRunState
): PersistedWordSearchState {
  const defaultState = (): PersistedWordSearchState => ({
    version: 1,
    wordCount: DEFAULT_WORDSEARCH_WORDS,
    runs: {
      pt: createFreshWordSearchRun('pt', 0, DEFAULT_WORDSEARCH_WORDS),
      en: createFreshWordSearchRun('en', 0, DEFAULT_WORDSEARCH_WORDS),
    },
    stats: { pt: createEmptyWordSearchStats(), en: createEmptyWordSearchStats() },
  });

  try {
    const raw = window.localStorage.getItem(WORDSEARCH_STORAGE_KEY);
    if (!raw) return defaultState();

    const parsed = JSON.parse(raw) as Partial<PersistedWordSearchState>;
    if (parsed.version !== 1) throw new Error('Invalid version');
    const wordCount = sanitizeWordCount(
      parsed.wordCount,
      MIN_WORDSEARCH_WORDS,
      MAX_WORDSEARCH_WORDS,
      DEFAULT_WORDSEARCH_WORDS
    );
    const ptSaved = parsed.runs?.pt;
    const enSaved = parsed.runs?.en;
    return {
      version: 1,
      wordCount,
      runs: {
        pt: isValidWordSearchRun(ptSaved)
          ? ptSaved
          : createFreshWordSearchRun('pt', extractValidStreak(ptSaved), wordCount),
        en: isValidWordSearchRun(enSaved)
          ? enSaved
          : createFreshWordSearchRun('en', extractValidStreak(enSaved), wordCount),
      },
      stats: {
        pt: sanitizeWordSearchStats(parsed.stats?.pt),
        en: sanitizeWordSearchStats(parsed.stats?.en),
      },
    };
  } catch {
    return defaultState();
  }
}

export function saveWordSearchState(state: PersistedWordSearchState): void {
  try {
    window.localStorage.setItem(WORDSEARCH_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}
