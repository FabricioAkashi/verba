import { describe, expect, it } from 'vitest';
import {
  getDictionaryData,
  isValidGuess,
  pickNextAnswer,
  resolveDisplayWord,
} from '../dictionary';
import { normalizeWord } from '../normalize';

describe('dictionary', () => {
  it('loads substantial Portuguese and English 5-letter dictionaries', () => {
    const pt = getDictionaryData('pt');
    const en = getDictionaryData('en');

    expect(pt.answers.length).toBeGreaterThanOrEqual(1500);
    expect(pt.allowedMap.size).toBeGreaterThanOrEqual(10000);
    expect(en.answers.length).toBeGreaterThanOrEqual(2000);
    expect(en.allowedMap.size).toBeGreaterThanOrEqual(10000);

    for (const entry of pt.answers) {
      expect(normalizeWord(entry.display)).toMatch(/^[a-z]{5}$/);
    }
    for (const entry of en.answers) {
      expect(entry.display).toMatch(/^[a-z]{5}$/);
    }
  });

  it('validates unaccented Portuguese guesses and preserves accents on display', () => {
    expect(isValidGuess('pt', 'aviao')).toBe(true);
    expect(isValidGuess('pt', 'licao')).toBe(true);
    expect(isValidGuess('pt', 'zzzzz')).toBe(false);

    expect(resolveDisplayWord('pt', 'aviao', 'termo', 'termo')).toBe('avião');
    // Homograph resolution prioritizes targetDisplay when normalized guess matches target
    expect(resolveDisplayWord('pt', 'sabia', 'sabia', 'sabiá')).toBe('sabiá');
  });

  it('avoids repeating used answers and reshuffles cleanly when exhausted', () => {
    const pt = getDictionaryData('pt');
    const allButOne = pt.answers.slice(1).map((a) => a.normalized);
    const remaining = pt.answers[0];

    const pickedLast = pickNextAnswer('pt', allButOne);
    expect(pickedLast.normalized).toBe(remaining.normalized);
    expect(pickedLast.poolReset).toBe(false);

    // When all answers are used, pool resets and excludes the last word
    const allUsed = pt.answers.map((a) => a.normalized);
    const pickedReset = pickNextAnswer('pt', allUsed, remaining.normalized);
    expect(pickedReset.poolReset).toBe(true);
    expect(pickedReset.normalized).not.toBe(remaining.normalized);
  });
});
