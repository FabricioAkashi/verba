import type { Language, LanguageRunState } from '../types/game';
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
