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

export type GameMode = 'classic' | 'timed';

export type TimedBoardStatus = 'playing' | 'won' | 'failed';

export interface TimedBoardState {
  id: string;
  targetDisplay: string;
  targetNormalized: string;
  rows: SubmittedRow[];
  currentLetters: [string, string, string, string, string];
  cursorIndex: number;
  status: TimedBoardStatus;
}

export type TimedPhase = 'ready' | 'playing' | 'stage_clear' | 'game_over';

export type TimedLossReason = 'timeout' | 'all_failed' | null;

export interface TimedDeltaFeedback {
  id: number;
  deltaSeconds: number;
}

export interface TimedStageRecord {
  stage: number;
  boards: TimedBoardState[];
}

export interface TimedRunState {
  stage: number;
  boards: TimedBoardState[];
  completedStages: TimedStageRecord[];
  focusedBoardIndex: number;
  phase: TimedPhase;
  timeRemainingMs: number;
  wordsSolved: number;
  wordsFailed: number;
  stageWordsSolved: number;
  usedAnswers: string[];
  lossReason: TimedLossReason;
  isNewRecord: boolean;
}

export interface TimedLanguageStats {
  bestWords: number;
  bestStage: number;
  totalWordsSolved: number;
  totalRunsPlayed: number;
}

export type PersistedTimedStats = Record<Language, TimedLanguageStats>;
