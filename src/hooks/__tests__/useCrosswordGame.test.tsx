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

  it('locks green letters found in a word and blocks conflicting letters in subsequent attempts', () => {
    const { result } = renderHook(() =>
      useCrosswordGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    const slot0 = result.current.activeRun.slots[0];
    const target = slot0.targetNormalized;
    const answers = getDictionaryData('en').answers.map((a) => a.normalized);

    // Find a word that matches at least one exact position (green) with target, and is not target itself
    const partialMatch = answers.find(
      (w) =>
        w !== target &&
        [0, 1, 2, 3, 4].some((i) => w[i] === target[i]) &&
        [0, 1, 2, 3, 4].some((i) => w[i] !== target[i])
    )!;
    const greenIdx = [0, 1, 2, 3, 4].find((i) => partialMatch[i] === target[i])!;
    const greenChar = target[greenIdx];
    const wrongChar = greenChar === 'a' ? 'e' : 'a';

    typeWord(result, partialMatch);
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });

    const slot0Cells = getSlotCells(slot0);
    const lockedKey = `${slot0Cells[greenIdx].row},${slot0Cells[greenIdx].col}`;
    expect(result.current.activeRun.lockedCells[lockedKey]?.char).toBe(greenChar);

    // Move cursor to the green locked position
    act(() => {
      result.current.selectCell(slot0Cells[greenIdx].row, slot0Cells[greenIdx].col);
    });
    expect(result.current.activeRun.slots[0].cursorIndex).toBe(greenIdx);

    // Attempting to type a conflicting letter is blocked and shows toast feedback
    act(() => {
      result.current.inputLetter(wrongChar);
    });
    expect(result.current.activeRun.slots[0].currentLetters[greenIdx]).toBe('');
    expect(result.current.toastMessage).toContain(greenChar.toUpperCase());
    expect(result.current.activeRun.lockedCells[lockedKey]?.char).toBe(greenChar);

    // Typing the exact locked green letter is accepted and advances the cursor
    act(() => {
      result.current.inputLetter(greenChar);
    });
    expect(result.current.activeRun.slots[0].currentLetters[greenIdx]).toBe(greenChar);

    // Typing another word that keeps all green letters at their positions succeeds
    const validFollowUp = answers.find((w) => {
      if (w === target || w === partialMatch) return false;
      for (let i = 0; i < 5; i++) {
        const locked =
          result.current.activeRun.lockedCells[`${slot0Cells[i].row},${slot0Cells[i].col}`];
        if (locked && w[i] !== locked.char) return false;
      }
      return true;
    })!;
    // Clear the single draft letter and move cursor back to index 0 without toggling an intersection
    act(() => {
      result.current.backspace();
    });
    for (let step = 0; step < 4; step++) {
      act(() => {
        result.current.moveCursor(-1);
      });
    }
    typeWord(result, validFollowUp);
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });
    expect(result.current.activeRun.slots[0].rows).toHaveLength(2);
  });

  it('skips locked cells on backspace without erasing the locked letter', () => {
    const { result } = renderHook(() =>
      useCrosswordGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
        highContrast: false,
      })
    );

    const slot0 = result.current.activeRun.slots[0];
    const target = slot0.targetNormalized;
    const answers = getDictionaryData('en').answers.map((a) => a.normalized);

    // Pick a word that matches position 1 (index 1) so index 0 and 2 are unlocked
    const matchPos1 = answers.find(
      (w) => w !== target && w[1] === target[1] && w[0] !== target[0] && w[2] !== target[2]
    )!;
    typeWord(result, matchPos1);
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });

    const slot0Cells = getSlotCells(slot0);
    const lockedKey = `${slot0Cells[1].row},${slot0Cells[1].col}`;
    const lockedChar = target[1];
    expect(result.current.activeRun.lockedCells[lockedKey]?.char).toBe(lockedChar);

    const fillerBefore = target[0] === 'z' ? 'x' : 'z';
    const fillerAfter = target[2] === 'z' ? 'x' : 'z';

    // Enter filler at index 0, skip locked index 1, enter filler at index 2
    act(() => {
      result.current.selectCell(slot0Cells[0].row, slot0Cells[0].col);
    });
    act(() => {
      result.current.inputLetter(fillerBefore);
    });
    act(() => {
      result.current.selectCell(slot0Cells[2].row, slot0Cells[2].col);
    });
    act(() => {
      result.current.inputLetter(fillerAfter);
    });
    expect(result.current.activeRun.slots[0].currentLetters[0]).toBe(fillerBefore);
    expect(result.current.activeRun.slots[0].currentLetters[2]).toBe(fillerAfter);

    // Backspace clears index 2, then jumps over locked index 1 to clear index 0
    act(() => {
      result.current.backspace();
    });
    expect(result.current.activeRun.slots[0].currentLetters[2]).toBe('');
    expect(result.current.activeRun.lockedCells[lockedKey]?.char).toBe(lockedChar);

    act(() => {
      result.current.backspace();
    });
    expect(result.current.activeRun.slots[0].currentLetters[0]).toBe('');
    expect(result.current.activeRun.slots[0].cursorIndex).toBe(0);
    expect(result.current.activeRun.lockedCells[lockedKey]?.char).toBe(lockedChar);
  });

  it('clears conflicting draft letters in intersecting slots when a crossing word locks a cell', () => {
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

    let crossingSlotIdx = -1;
    let crossingCharIdx = -1;
    for (let sIdx = 1; sIdx < result.current.activeRun.slots.length; sIdx++) {
      const otherCells = getSlotCells(result.current.activeRun.slots[sIdx]);
      for (let oi = 0; oi < 5; oi++) {
        if (slot0Cells.some((c) => c.row === otherCells[oi].row && c.col === otherCells[oi].col)) {
          crossingSlotIdx = sIdx;
          crossingCharIdx = oi;
          break;
        }
      }
      if (crossingSlotIdx !== -1) break;
    }

    expect(crossingSlotIdx).toBeGreaterThan(0);
    const crossingTarget = result.current.activeRun.slots[crossingSlotIdx].targetNormalized;
    const conflictingChar = crossingTarget[crossingCharIdx] === 'a' ? 'e' : 'a';

    // Put a conflicting draft letter on the crossing slot at the intersection cell
    act(() => {
      result.current.selectSlot(crossingSlotIdx);
    });
    for (let step = 0; step < crossingCharIdx; step++) {
      act(() => {
        result.current.moveCursor(1);
      });
    }
    act(() => {
      result.current.inputLetter(conflictingChar);
    });
    expect(result.current.activeRun.slots[crossingSlotIdx].currentLetters[crossingCharIdx]).toBe(
      conflictingChar
    );

    // Solve slot 0 to lock the intersection cell
    act(() => {
      result.current.selectSlot(0);
    });
    typeWord(result, slot0.targetNormalized);
    act(() => {
      result.current.handlePrimaryAction();
      vi.advanceTimersByTime(600);
    });

    // Conflicting draft on the intersecting slot is automatically cleared
    expect(result.current.activeRun.slots[crossingSlotIdx].currentLetters[crossingCharIdx]).toBe('');
  });
});
