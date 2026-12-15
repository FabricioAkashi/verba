export type Language = 'pt' | 'en';

export type TileState = 'correct' | 'present' | 'absent' | 'empty';

export type KeyState = 'correct' | 'present' | 'absent' | 'unused';

export type RoundStatus = 'playing' | 'won' | 'lost';

export interface SubmittedRow {
  guessNormalized: string;
  displayWord: string;
  states: TileState[];
}

export type GuessDistribution = [number, number, number, number, number, number];

export interface LanguageStats {
  bestStreak: number;
  totalSolved: number;
  totalRunsEnded: number;
  guessDistribution: GuessDistribution;
  lastSolvedAttempts: number | null;
}

export interface LanguageRunState {
  targetDisplay: string;
  targetNormalized: string;
  rows: SubmittedRow[];
  currentLetters: [string, string, string, string, string];
  cursorIndex: number;
  status: RoundStatus;
  currentStreak: number;
  usedAnswers: string[];
  isNewRecord: boolean;
}

export interface PersistedGameState {
  version: 1;
  activeLanguage: Language;
  runs: Record<Language, LanguageRunState>;
  stats: Record<Language, LanguageStats>;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  highContrast: boolean;
}
