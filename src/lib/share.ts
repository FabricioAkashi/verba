import type {
  CrosswordRunState,
  Language,
  LanguageRunState,
  TimedRunState,
  WordSearchRunState,
} from '../types/game';
import { getShareLanguageLabel } from './i18n';

export function buildShareText(
  lang: Language,
  run: LanguageRunState,
  highContrast: boolean
): string {
  const correctSquare = highContrast ? '🟧' : '🟩';
  const presentSquare = highContrast ? '🟦' : '🟨';
  const absentSquare = '⬛';

  const attempts = run.status === 'won' ? `${run.rows.length}/6` : 'X/6';
  const header = `VERBA (${getShareLanguageLabel(lang)}) · Streak ${run.currentStreak} · ${attempts}`;

  const grid = run.rows
    .map((row) =>
      row.states
        .map((state) => {
          if (state === 'correct') return correctSquare;
          if (state === 'present') return presentSquare;
          return absentSquare;
        })
        .join('')
    )
    .join('\n');

  return grid ? `${header}\n\n${grid}` : header;
}

export function buildTimedShareText(
  lang: Language,
  run: TimedRunState,
  highContrast: boolean
): string {
  const solvedSquare = highContrast ? '🟧' : '🟩';
  const failedSquare = '🟥';
  const pendingSquare = '⬜';

  const modeTitle = lang === 'pt' ? 'VERBA TEMPO' : 'VERBA TIMED';
  const stageLabel = lang === 'pt' ? `Fase ${run.stage}` : `Stage ${run.stage}`;
  const scoreSummary =
    lang === 'pt'
      ? `${run.wordsSolved} acertadas · ${run.wordsFailed} erradas`
      : `${run.wordsSolved} solved · ${run.wordsFailed} missed`;

  const boardSummary = run.boards
    .map((board) => {
      if (board.status === 'won') return solvedSquare;
      if (board.status === 'failed') return failedSquare;
      return pendingSquare;
    })
    .join('');

  return `${modeTitle} (${getShareLanguageLabel(lang)}) · ${stageLabel} · ${scoreSummary}\n${boardSummary}`;
}

export function buildCrosswordShareText(
  lang: Language,
  run: CrosswordRunState,
  highContrast: boolean
): string {
  const solvedSquare = highContrast ? '🟧' : '🟩';
  const failedSquare = '🟥';
  const pendingSquare = '⬜';

  const modeTitle = lang === 'pt' ? 'VERBA CRUZADAS' : 'VERBA CROSSWORD';
  const solvedCount = run.slots.filter((s) => s.status === 'won').length;
  const slotsSummary = run.slots
    .map((slot) => {
      if (slot.status === 'won') return solvedSquare;
      if (slot.status === 'failed') return failedSquare;
      return pendingSquare;
    })
    .join('');

  return `${modeTitle} (${getShareLanguageLabel(lang)}) · Streak ${run.currentStreak} · ${solvedCount}/${run.slots.length}\n${slotsSummary}`;
}

export function buildWordSearchShareText(lang: Language, run: WordSearchRunState): string {
  const modeTitle = lang === 'pt' ? 'VERBA CAÇA-PALAVRAS' : 'VERBA WORD SEARCH';
  const foundCount = run.words.filter((w) => w.found).length;
  const totalSeconds = Math.floor(run.elapsedMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const timeText = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return `${modeTitle} (${getShareLanguageLabel(lang)}) · ${foundCount}/${run.words.length} · ${timeText} · Streak ${run.currentStreak}`;
}
