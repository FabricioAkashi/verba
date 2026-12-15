import { describe, expect, it } from 'vitest';
import { evaluateGuess, mergeKeyboardStates } from '../evaluate';

describe('evaluateGuess', () => {
  it('marks exact matches, misplaced letters, and absent letters', () => {
    expect(evaluateGuess('termo', 'termo')).toEqual([
      'correct',
      'correct',
      'correct',
      'correct',
      'correct',
    ]);
    expect(evaluateGuess('crane', 'crate')).toEqual([
      'correct',
      'correct',
      'correct',
      'absent',
      'correct',
    ]);
  });

  it('handles duplicate letters in guess when target has fewer occurrences', () => {
    // Target has one 'a' at index 4; guess has two 'a's
    expect(evaluateGuess('alala', 'porta')).toEqual([
      'absent',
      'absent',
      'absent',
      'absent',
      'correct',
    ]);

    // Target has one 'o' at index 1; guess has two 'o's at 1 and 2
    expect(evaluateGuess('roost', 'world')).toEqual([
      'present',
      'correct',
      'absent',
      'absent',
      'absent',
    ]);
  });

  it('handles duplicate letters in guess when target has multiple occurrences', () => {
    expect(evaluateGuess('eerie', 'teeth')).toEqual([
      'present',
      'correct',
      'absent',
      'absent',
      'absent',
    ]);
  });
});

describe('mergeKeyboardStates', () => {
  it('keeps highest priority state and never downgrades', () => {
    const merged = mergeKeyboardStates([
      {
        guessNormalized: 'arroz',
        displayWord: 'arroz',
        states: ['present', 'absent', 'correct', 'absent', 'absent'],
      },
      {
        guessNormalized: 'termo',
        displayWord: 'termo',
        states: ['absent', 'correct', 'correct', 'absent', 'correct'],
      },
    ]);

    expect(merged.a).toBe('present');
    expect(merged.r).toBe('correct');
    expect(merged.e).toBe('correct');
    expect(merged.o).toBe('correct');
    expect(merged.z).toBe('absent');
  });
});
