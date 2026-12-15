import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWordGame } from '../useWordGame';

function typeWord(result: { current: ReturnType<typeof useWordGame> }, word: string) {
  for (const ch of word) {
    act(() => {
      result.current.inputLetter(ch);
    });
  }
}

describe('useWordGame', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  it('supports Termo-style tile selection, overwriting, and Backspace', () => {
    const { result } = renderHook(() =>
      useWordGame({ isModalOpen: false, highContrast: false })
    );

    typeWord(result, 'ter');
    expect(result.current.activeRun.currentLetters).toEqual(['t', 'e', 'r', '', '']);
    expect(result.current.activeRun.cursorIndex).toBe(3);

    // Click tile 1 ('e') and overwrite it with 'a'
    act(() => {
      result.current.selectTile(1);
    });
    expect(result.current.activeRun.cursorIndex).toBe(1);

    act(() => {
      result.current.inputLetter('a');
    });
    expect(result.current.activeRun.currentLetters).toEqual(['t', 'a', 'r', '', '']);
    // Advances to next empty slot (index 3)
    expect(result.current.activeRun.cursorIndex).toBe(3);

    // Backspace on empty slot 3 steps back to 2 and clears 'r'
    act(() => {
      result.current.backspace();
    });
    expect(result.current.activeRun.currentLetters).toEqual(['t', 'a', '', '', '']);
    expect(result.current.activeRun.cursorIndex).toBe(2);
  });

  it('reveals accented Portuguese display word and increments streak on win', () => {
    window.localStorage.setItem(
      'verba_state_v1',
      JSON.stringify({
        version: 1,
        activeLanguage: 'pt',
        runs: {
          pt: {
            targetDisplay: 'avião',
            targetNormalized: 'aviao',
            rows: [],
            currentLetters: ['', '', '', '', ''],
            cursorIndex: 0,
            status: 'playing',
            currentStreak: 2,
            usedAnswers: ['termo', 'festa'],
            isNewRecord: false,
          },
          en: {
            targetDisplay: 'crane',
            targetNormalized: 'crane',
            rows: [],
            currentLetters: ['', '', '', '', ''],
            cursorIndex: 0,
            status: 'playing',
            currentStreak: 5,
            usedAnswers: [],
            isNewRecord: false,
          },
        },
        stats: {
          pt: {
            bestStreak: 2,
            totalSolved: 2,
            totalRunsEnded: 0,
            guessDistribution: [0, 2, 0, 0, 0, 0],
            lastSolvedAttempts: 2,
          },
          en: {
            bestStreak: 5,
            totalSolved: 5,
            totalRunsEnded: 0,
            guessDistribution: [0, 0, 5, 0, 0, 0],
            lastSolvedAttempts: 3,
          },
        },
      })
    );

    const { result } = renderHook(() =>
      useWordGame({ isModalOpen: false, highContrast: false })
    );

    typeWord(result, 'aviao');
    act(() => {
      result.current.submitGuess();
    });

    expect(result.current.activeRun.rows[0].displayWord).toBe('avião');
    expect(result.current.activeRun.status).toBe('won');
    expect(result.current.activeRun.currentStreak).toBe(3);
    expect(result.current.activeRun.isNewRecord).toBe(true);
    expect(result.current.activeStats.bestStreak).toBe(3);

    // Wait for reveal timer
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(result.current.isRevealing).toBe(false);

    // Advance to next word in PT run
    act(() => {
      result.current.nextWord();
    });
    expect(result.current.activeRun.status).toBe('playing');
    expect(result.current.activeRun.rows).toHaveLength(0);
    expect(result.current.activeRun.currentStreak).toBe(3);
    expect(result.current.activeRun.usedAnswers).toContain('aviao');
    expect(result.current.activeRun.targetNormalized).not.toBe('aviao');
  });

  it('preserves independent runs and streaks when switching between PT and EN', () => {
    const { result } = renderHook(() =>
      useWordGame({ isModalOpen: false, highContrast: false })
    );

    typeWord(result, 'termo');
    act(() => {
      result.current.submitGuess();
      vi.advanceTimersByTime(1600);
    });
    expect(result.current.activeRun.rows).toHaveLength(1);

    // Switch to EN
    act(() => {
      result.current.setActiveLanguage('en');
    });
    expect(result.current.activeLanguage).toBe('en');
    expect(result.current.activeRun.rows).toHaveLength(0);

    typeWord(result, 'crane');
    act(() => {
      result.current.submitGuess();
      vi.advanceTimersByTime(1600);
    });
    expect(result.current.activeRun.rows).toHaveLength(1);
    expect(result.current.activeRun.rows[0].displayWord).toBe('crane');

    // Switch back to PT and verify PT row was preserved
    act(() => {
      result.current.setActiveLanguage('pt');
    });
    expect(result.current.activeRun.rows).toHaveLength(1);
    expect(result.current.activeRun.rows[0].guessNormalized).toBe('termo');
  });

  it('ends run on 6th wrong guess and resets streak on startNewRun while preserving bestStreak', () => {
    window.localStorage.setItem(
      'verba_state_v1',
      JSON.stringify({
        version: 1,
        activeLanguage: 'en',
        runs: {
          pt: {
            targetDisplay: 'termo',
            targetNormalized: 'termo',
            rows: [],
            currentLetters: ['', '', '', '', ''],
            cursorIndex: 0,
            status: 'playing',
            currentStreak: 0,
            usedAnswers: [],
            isNewRecord: false,
          },
          en: {
            targetDisplay: 'apple',
            targetNormalized: 'apple',
            rows: [],
            currentLetters: ['', '', '', '', ''],
            cursorIndex: 0,
            status: 'playing',
            currentStreak: 4,
            usedAnswers: ['crane'],
            isNewRecord: false,
          },
        },
        stats: {
          pt: {
            bestStreak: 0,
            totalSolved: 0,
            totalRunsEnded: 0,
            guessDistribution: [0, 0, 0, 0, 0, 0],
            lastSolvedAttempts: null,
          },
          en: {
            bestStreak: 4,
            totalSolved: 4,
            totalRunsEnded: 0,
            guessDistribution: [0, 1, 2, 1, 0, 0],
            lastSolvedAttempts: 3,
          },
        },
      })
    );

    const { result } = renderHook(() =>
      useWordGame({ isModalOpen: false, highContrast: false })
    );

    for (let i = 0; i < 6; i++) {
      typeWord(result, 'crane');
      act(() => {
        result.current.submitGuess();
        vi.advanceTimersByTime(1600);
      });
    }

    expect(result.current.activeRun.status).toBe('lost');
    expect(result.current.activeRun.currentStreak).toBe(4);
    expect(result.current.activeStats.bestStreak).toBe(4);
    expect(result.current.activeStats.totalRunsEnded).toBe(1);

    act(() => {
      result.current.startNewRun();
    });
    expect(result.current.activeRun.status).toBe('playing');
    expect(result.current.activeRun.currentStreak).toBe(0);
    expect(result.current.activeRun.rows).toHaveLength(0);
    expect(result.current.activeStats.bestStreak).toBe(4);
    expect(result.current.activeRun.targetNormalized).not.toBe('apple');
  });

  it('advances cursor by one slot on Spacebar without altering letters or hijacking header buttons', () => {
    const { result } = renderHook(() =>
      useWordGame({ isModalOpen: false, highContrast: false })
    );

    expect(result.current.activeRun.cursorIndex).toBe(0);

    // Spacebar advances from 0 -> 1 -> 2 -> 3 -> 4 and clamps at 4
    for (const expected of [1, 2, 3, 4, 4]) {
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }));
      });
      expect(result.current.activeRun.cursorIndex).toBe(expected);
    }

    expect(result.current.activeRun.currentLetters).toEqual(['', '', '', '', '']);

    // Typing at index 4 places the letter there; Spacebar from index 0 skips over without clearing
    act(() => {
      result.current.selectTile(0);
    });
    act(() => {
      result.current.inputLetter('a');
    });
    expect(result.current.activeRun.cursorIndex).toBe(1);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', cancelable: true }));
    });
    expect(result.current.activeRun.cursorIndex).toBe(2);
    expect(result.current.activeRun.currentLetters).toEqual(['a', '', '', '', '']);

    // Spacebar originating from inside <header> should not hijack header controls
    const header = document.createElement('header');
    const btn = document.createElement('button');
    header.appendChild(btn);
    document.body.appendChild(header);

    act(() => {
      btn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    });
    expect(result.current.activeRun.cursorIndex).toBe(2);
    header.remove();
  });
});
