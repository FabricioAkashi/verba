import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSlotCells } from '../../lib/crossword';
import { getDictionaryData } from '../../lib/dictionary';
import { useCrosswordGame } from '../useCrosswordGame';

function typeWord(result: { current: ReturnType<typeof useCrosswordGame> }, word: string) {
  for (const ch of word) {
    act(() => {
      result.current.inputLetter(ch);
    });
  }
}

describe('useCrosswordGame', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  it('tracks hovered slot/cell for attempt inspection and shares green intersection letters', () => {
    const { result } = renderHook(() =>
      useCrosswordGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    const slot0 = result.current.activeRun.slots[0];
    const slot0Cells = getSlotCells(slot0);

    // Find a crossing slot that intersects slot 0
    let sharedCell: { row: number; col: number } | null = null;
    let crossingSlotIdx = -1;
    let crossingCharIdx = -1;

    for (let sIdx = 1; sIdx < result.current.activeRun.slots.length; sIdx++) {
      const otherCells = getSlotCells(result.current.activeRun.slots[sIdx]);
      for (let oi = 0; oi < 5; oi++) {
        if (slot0Cells.some((c) => c.row === otherCells[oi].row && c.col === otherCells[oi].col)) {
          sharedCell = otherCells[oi];
          crossingSlotIdx = sIdx;
          crossingCharIdx = oi;
          break;
        }
      }
      if (sharedCell) break;
    }

    expect(sharedCell).not.toBeNull();

    // Solving slot 0 locks all 5 cells including the shared intersection cell
    typeWord(result, slot0.targetNormalized);
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });

    const locked = result.current.activeRun.lockedCells[`${sharedCell!.row},${sharedCell!.col}`];
    expect(locked?.char).toBe(
      result.current.activeRun.slots[crossingSlotIdx].targetNormalized[crossingCharIdx]
    );

    // Hovering slot 0 shows slot 0's attempt history even though another slot is selected
    act(() => {
      result.current.setHoveredSlotIndex(0);
    });
    expect(result.current.inspectedSlots[0].id).toBe(slot0.id);
    expect(result.current.inspectedSlots[0].rows).toHaveLength(1);

    // Leaving the locked green intersection empty on the crossing slot auto-fills it on submit
    act(() => {
      result.current.setHoveredSlotIndex(null);
      result.current.selectSlot(crossingSlotIdx);
    });
    const crossingTarget = result.current.activeRun.slots[crossingSlotIdx].targetNormalized;
    for (let c = 0; c < 5; c++) {
      if (c === crossingCharIdx) {
        act(() => {
          result.current.moveCursor(1);
        });
      } else {
        act(() => {
          result.current.inputLetter(crossingTarget[c]);
        });
      }
    }
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });
    expect(result.current.activeRun.slots[crossingSlotIdx].status).toBe('won');
  });

  it('completes puzzle on solving all words and increments streak, or ends run after 6 wrong guesses', () => {
    const { result } = renderHook(() =>
      useCrosswordGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    const slotCount = result.current.activeRun.slots.length;
    for (let i = 0; i < slotCount; i++) {
      const currentIdx = result.current.activeRun.selectedSlotIndex;
      const currentSlot = result.current.activeRun.slots[currentIdx];
      typeWord(result, currentSlot.targetNormalized);
      act(() => {
        result.current.handlePrimaryAction();
        vi.advanceTimersByTime(600);
      });
    }

    expect(result.current.activeRun.status).toBe('won');
    expect(result.current.activeRun.currentStreak).toBe(1);
    expect(result.current.activeStats.bestStreak).toBe(1);
    expect(result.current.activeStats.totalPuzzlesSolved).toBe(1);

    // Advance to next crossword
    act(() => {
      result.current.nextPuzzle();
    });
    expect(result.current.activeRun.status).toBe('playing');
    expect(result.current.activeRun.currentStreak).toBe(1);

    // Failing 6 guesses on a word ends the crossword run
    const target0 = result.current.activeRun.slots[0].targetNormalized;
    const wrongGuess = getDictionaryData('en')
      .answers.map((a) => a.normalized)
      .find((w) => w !== target0)!;

    for (let g = 0; g < 6; g++) {
      typeWord(result, wrongGuess);
      act(() => {
        result.current.handlePrimaryAction();
        vi.advanceTimersByTime(600);
      });
    }

    expect(result.current.activeRun.status).toBe('lost');
    act(() => {
      result.current.startNewRun();
    });
    expect(result.current.activeRun.currentStreak).toBe(0);
    expect(result.current.activeStats.bestStreak).toBe(1);
  });

  it('adjusts crossword word count from 6 to 16, clamps bounds, and preserves streak on untouched puzzles', () => {
    const { result } = renderHook(() =>
      useCrosswordGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    expect(result.current.wordCount).toBe(8);
    expect(result.current.activeRun.slots).toHaveLength(8);

    // Solve all 8 words to earn streak 1
    for (let i = 0; i < 8; i++) {
      const idx = result.current.activeRun.selectedSlotIndex;
      typeWord(result, result.current.activeRun.slots[idx].targetNormalized);
      act(() => {
        result.current.handlePrimaryAction();
        vi.advanceTimersByTime(600);
      });
    }
    expect(result.current.activeRun.status).toBe('won');
    expect(result.current.activeRun.currentStreak).toBe(1);

    act(() => {
      result.current.nextPuzzle();
    });
    expect(result.current.activeRun.currentStreak).toBe(1);

    // Increase difficulty to max 16 on the untouched puzzle (streak preserved)
    act(() => {
      result.current.setWordCount(16);
    });
    expect(result.current.wordCount).toBe(16);
    expect(result.current.activeRun.slots).toHaveLength(16);
    expect(result.current.activeRun.currentStreak).toBe(1);

    // Clamps above max and below min
    act(() => {
      result.current.setWordCount(99);
    });
    expect(result.current.wordCount).toBe(16);

    act(() => {
      result.current.setWordCount(2);
    });
    expect(result.current.wordCount).toBe(6);
    expect(result.current.activeRun.slots).toHaveLength(6);
  });
});
