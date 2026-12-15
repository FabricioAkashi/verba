import type {
  Language,
  LanguageRunState,
  LanguageStats,
  PersistedGameState,
  SubmittedRow,
  TileState,
  UserPreferences,
} from '../types/game';

const GAME_STORAGE_KEY = 'verba_state_v1';
const PREFS_STORAGE_KEY = 'verba_prefs_v1';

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
