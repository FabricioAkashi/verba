import type { Language, LanguageRunState, TimedRunState } from '../types/game';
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
