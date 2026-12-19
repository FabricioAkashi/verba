import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDictionaryData } from '../../lib/dictionary';
import {
  getStageBoardCount,
  getWordWinBonusMs,
  TIMED_FAIL_PENALTY_MS,
  TIMED_INITIAL_MS,
  TIMED_WIN_BONUS_MS,
  useTimedGame,
} from '../useTimedGame';

function typeWord(result: { current: ReturnType<typeof useTimedGame> }, word: string) {
  for (const ch of word) {
    act(() => {
      result.current.inputLetter(ch);
    });
  }
}

describe('useTimedGame', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T12:00:00Z'));
  });

  it('caps stage board count at 6 and increases word bonus from stage 6 onwards', () => {
    expect(getStageBoardCount(1)).toBe(1);
    expect(getStageBoardCount(2)).toBe(2);
    expect(getStageBoardCount(3)).toBe(3);
    expect(getStageBoardCount(4)).toBe(4);
    expect(getStageBoardCount(5)).toBe(5);
    expect(getStageBoardCount(6)).toBe(6);
    expect(getStageBoardCount(10)).toBe(6);

    expect(getWordWinBonusMs(1)).toBe(45_000);
    expect(getWordWinBonusMs(5)).toBe(45_000);
    expect(getWordWinBonusMs(6)).toBe(55_000);
    expect(getWordWinBonusMs(7)).toBe(60_000);
    expect(getWordWinBonusMs(8)).toBe(65_000);
  });

  it('starts in ready state at 120s, starts ticking on first letter, and ends on timeout', () => {
    const { result } = renderHook(() =>
      useTimedGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    expect(result.current.run.phase).toBe('ready');
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS);

    // Clock does not tick while ready
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS);

    // Typing first letter transitions to playing
    act(() => {
      result.current.inputLetter('c');
    });
    expect(result.current.run.phase).toBe('playing');

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS - 3000);

    // Advance past remaining time -> game_over by timeout
    act(() => {
      vi.advanceTimersByTime(TIMED_INITIAL_MS);
    });
    expect(result.current.run.phase).toBe('game_over');
    expect(result.current.run.lossReason).toBe('timeout');
    expect(result.current.run.timeRemainingMs).toBe(0);
    expect(result.current.run.wordsFailed).toBe(1);
    expect(result.current.activeStats.totalRunsPlayed).toBe(1);
  });

  it('adds +45s on word solve, pauses in stage_clear, and advances to 2 distinct boards in Stage 2', () => {
    const { result } = renderHook(() =>
      useTimedGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    const target = result.current.run.boards[0].targetNormalized;
    typeWord(result, target);
    act(() => {
      result.current.submitGuess();
    });

    expect(result.current.run.phase).toBe('stage_clear');
    expect(result.current.run.wordsSolved).toBe(1);
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS + TIMED_WIN_BONUS_MS);
    expect(result.current.deltaFeedback).toMatchObject({ deltaSeconds: 45, boardIndex: 0 });

    // Clock stays paused during stage_clear
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS + TIMED_WIN_BONUS_MS);

    // Advance to Stage 2 (delta clears immediately)
    act(() => {
      result.current.nextStage();
    });
    expect(result.current.deltaFeedback).toBeNull();
    expect(result.current.run.phase).toBe('playing');
    expect(result.current.run.stage).toBe(2);
    expect(result.current.run.completedStages).toHaveLength(1);
    expect(result.current.run.completedStages[0].stage).toBe(1);
    expect(result.current.run.completedStages[0].boards[0].status).toBe('won');
    expect(result.current.run.completedStages[0].boards[0].rows[0].guessNormalized).toBe(target);
    expect(result.current.run.boards).toHaveLength(2);
    expect(result.current.run.boards[0].targetNormalized).not.toBe(
      result.current.run.boards[1].targetNormalized
    );
  });

  it('handles partial board failure (-20s and auto-focus) and ends run if all boards in stage fail', () => {
    const { result } = renderHook(() =>
      useTimedGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    // Win Stage 1 -> Stage 2 (2 boards)
    typeWord(result, result.current.run.boards[0].targetNormalized);
    act(() => {
      result.current.submitGuess();
      vi.advanceTimersByTime(700);
    });
    act(() => {
      result.current.nextStage();
    });

    const board0Target = result.current.run.boards[0].targetNormalized;
    const board1Target = result.current.run.boards[1].targetNormalized;

    // Pick two valid guesses that are neither board0Target nor board1Target
    const enAnswers = getDictionaryData('en').answers.map((a) => a.normalized);
    const wrongGuess1 = enAnswers.find((w) => w !== board0Target && w !== board1Target)!;

    // Fail board 0 (6 wrong guesses)
    for (let i = 0; i < 6; i++) {
      typeWord(result, wrongGuess1);
      act(() => {
        result.current.submitGuess();
        if (i < 5) {
          vi.advanceTimersByTime(600);
        }
      });
    }

    expect(result.current.deltaFeedback).toMatchObject({ deltaSeconds: -20, boardIndex: 0 });
    act(() => {
      vi.advanceTimersByTime(600);
    });

    expect(result.current.run.boards[0].status).toBe('failed');
    expect(result.current.run.wordsFailed).toBe(1);
    expect(result.current.run.phase).toBe('playing');
    expect(result.current.run.focusedBoardIndex).toBe(1);
    expect(result.current.run.timeRemainingMs).toBeLessThan(
      TIMED_INITIAL_MS + TIMED_WIN_BONUS_MS - TIMED_FAIL_PENALTY_MS + 1000
    );

    // Keyboard states reflect board 1 (empty) rather than board 0 (which has 6 rows)
    expect(Object.keys(result.current.focusedKeyboardStates)).toHaveLength(0);

    // Fail board 1 too -> all_failed game_over
    for (let i = 0; i < 6; i++) {
      typeWord(result, wrongGuess1);
      act(() => {
        result.current.submitGuess();
        vi.advanceTimersByTime(600);
      });
    }

    expect(result.current.run.boards[1].status).toBe('failed');
    expect(result.current.run.wordsFailed).toBe(2);
    expect(result.current.run.phase).toBe('game_over');
    expect(result.current.run.lossReason).toBe('all_failed');
  });

  it('supports Tab and number keys 1-4 for switching boards and resets on mode/language change', () => {
    const { result, rerender } = renderHook(
      ({ enabled, lang }: { enabled: boolean; lang: 'pt' | 'en' }) =>
        useTimedGame({
          activeLanguage: lang,
          enabled,
          isModalOpen: false,
          highContrast: false,
        }),
      { initialProps: { enabled: true, lang: 'en' as 'pt' | 'en' } }
    );

    // Win Stage 1 to reach Stage 2 (2 boards)
    typeWord(result, result.current.run.boards[0].targetNormalized);
    act(() => {
      result.current.submitGuess();
      vi.advanceTimersByTime(700);
    });
    act(() => {
      result.current.nextStage();
    });

    expect(result.current.run.focusedBoardIndex).toBe(0);

    // Tab switches to board 1
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    });
    expect(result.current.run.focusedBoardIndex).toBe(1);

    // Key '1' switches back to board 0
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', cancelable: true }));
    });
    expect(result.current.run.focusedBoardIndex).toBe(0);

    // Switching language resets timed run cleanly
    rerender({ enabled: true, lang: 'pt' });
    expect(result.current.run.stage).toBe(1);
    expect(result.current.run.phase).toBe('ready');
    expect(result.current.run.timeRemainingMs).toBe(TIMED_INITIAL_MS);
  });

  it('awards +55s per solved word in stage 6 and supports keys 5 and 6 to switch boards', () => {
    const { result } = renderHook(() =>
      useTimedGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    // Clear Stages 1 through 5 to reach Stage 6 (6 simultaneous boards)
    for (let stage = 1; stage <= 5; stage++) {
      const boardCount = result.current.run.boards.length;
      for (let b = 0; b < boardCount; b++) {
        const target = result.current.run.boards[result.current.run.focusedBoardIndex].targetNormalized;
        typeWord(result, target);
        act(() => {
          result.current.submitGuess();
          vi.advanceTimersByTime(600);
        });
      }
      expect(result.current.run.phase).toBe('stage_clear');
      act(() => {
        result.current.nextStage();
      });
    }

    expect(result.current.run.stage).toBe(6);
    expect(result.current.run.boards).toHaveLength(6);

    // Switch focus using keys '5' and '6'
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '5', cancelable: true }));
    });
    expect(result.current.run.focusedBoardIndex).toBe(4);

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '6', cancelable: true }));
    });
    expect(result.current.run.focusedBoardIndex).toBe(5);

    // Solving a word on Stage 6 awards +55s
    const timeBefore = result.current.run.timeRemainingMs;
    const target6 = result.current.run.boards[5].targetNormalized;
    typeWord(result, target6);
    act(() => {
      result.current.submitGuess();
    });

    expect(result.current.run.timeRemainingMs).toBe(timeBefore + 55_000);
    expect(result.current.deltaFeedback).toMatchObject({ deltaSeconds: 55, boardIndex: 5 });
  });
});
