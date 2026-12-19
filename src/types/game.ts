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

export type GameMode = 'classic' | 'timed' | 'crossword' | 'wordsearch';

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
  boardIndex: number;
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

export type CrosswordDirection = 'across' | 'down';

export interface CrosswordSlotState {
  id: number;
  number: number;
  direction: CrosswordDirection;
  row: number;
  col: number;
  targetDisplay: string;
  targetNormalized: string;
  rows: SubmittedRow[];
  currentLetters: [string, string, string, string, string];
  cursorIndex: number;
  status: 'playing' | 'won' | 'failed';
}

export interface CrosswordLockedCell {
  char: string;
  displayChar: string;
}

export interface CrosswordRunState {
  gridRows: number;
  gridCols: number;
  slots: CrosswordSlotState[];
  lockedCells: Record<string, CrosswordLockedCell>;
  selectedSlotIndex: number;
  status: RoundStatus;
  currentStreak: number;
  usedAnswers: string[];
  isNewRecord: boolean;
}

export interface CrosswordLanguageStats {
  bestStreak: number;
  totalPuzzlesSolved: number;
  totalWordsSolved: number;
}

export interface PersistedCrosswordState {
  version: 1;
  wordCount: number;
  runs: Record<Language, CrosswordRunState>;
  stats: Record<Language, CrosswordLanguageStats>;
}

export interface GridCoord {
  row: number;
  col: number;
}

export interface WordSearchPlacement {
  id: string;
  displayWord: string;
  normalizedWord: string;
  cells: GridCoord[];
  found: boolean;
  colorIndex: number;
}

export interface WordSearchRunState {
  size: number;
  grid: string[][];
  words: WordSearchPlacement[];
  status: 'playing' | 'won';
  elapsedMs: number;
  started: boolean;
  currentStreak: number;
  usedAnswers: string[];
  isNewRecord: boolean;
}

export interface WordSearchLanguageStats {
  bestStreak: number;
  totalPuzzlesSolved: number;
  totalWordsFound: number;
  bestTimeMs: number | null;
}

export interface PersistedWordSearchState {
  version: 1;
  wordCount: number;
  runs: Record<Language, WordSearchRunState>;
  stats: Record<Language, WordSearchLanguageStats>;
}
