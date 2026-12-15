import type { KeyState, SubmittedRow, TileState } from '../types/game';

/**
 * Evaluates a normalized 5-letter guess against a normalized 5-letter target
 * using the standard two-pass Wordle/Termo duplicate-letter rule.
 */
export function evaluateGuess(guessNormalized: string, targetNormalized: string): TileState[] {
  const length = targetNormalized.length;
  const states: TileState[] = Array.from({ length }, () => 'absent');
  const remainingCounts: Record<string, number> = {};

  // First pass: mark exact matches and count remaining target characters
  for (let i = 0; i < length; i++) {
    const targetChar = targetNormalized[i];
    if (guessNormalized[i] === targetChar) {
      states[i] = 'correct';
    } else {
      remainingCounts[targetChar] = (remainingCounts[targetChar] ?? 0) + 1;
    }
  }

  // Second pass: mark misplaced matches up to remaining available count
  for (let i = 0; i < length; i++) {
    if (states[i] === 'correct') continue;
    const guessChar = guessNormalized[i];
    const available = remainingCounts[guessChar] ?? 0;
    if (available > 0) {
      states[i] = 'present';
      remainingCounts[guessChar] = available - 1;
    }
  }

  return states;
}

const KEY_PRIORITY: Record<KeyState, number> = {
  unused: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

/**
 * Computes the highest-priority state for each letter across submitted rows.
 * Priority: correct > present > absent > unused. Never downgrades a key.
 */
export function mergeKeyboardStates(rows: SubmittedRow[]): Record<string, KeyState> {
  const result: Record<string, KeyState> = {};

  for (const row of rows) {
    const letters = row.guessNormalized;
    for (let i = 0; i < letters.length; i++) {
      const char = letters[i];
      const tileState = row.states[i];
      if (!char || tileState === 'empty') continue;

      const currentState = result[char] ?? 'unused';
      if (KEY_PRIORITY[tileState] > KEY_PRIORITY[currentState]) {
        result[char] = tileState;
      }
    }
  }

  return result;
}
