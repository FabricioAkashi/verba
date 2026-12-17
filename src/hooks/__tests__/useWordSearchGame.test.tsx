import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useWordSearchGame } from '../useWordSearchGame';

describe('useWordSearchGame', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('finds words via drag or 2-click selection, completes puzzle, and preserves PT/EN states separately', () => {
    const { result, rerender } = renderHook(
      ({ lang }: { lang: 'pt' | 'en' }) =>
        useWordSearchGame({
          activeLanguage: lang,
          enabled: true,
          isModalOpen: false,
        }),
      { initialProps: { lang: 'pt' as 'pt' | 'en' } }
    );

    const words = result.current.activeRun.words;
    expect(words).toHaveLength(8);

    // Find first word via 2-click selection (end -> start reverse also works)
    const first = words[0];
    act(() => {
      result.current.handleCellClick(first.cells[4]);
    });
    expect(result.current.anchorCell).toEqual(first.cells[4]);
    expect(result.current.selectedCells).toEqual([first.cells[4]]);

    act(() => {
      result.current.handleCellClick(first.cells[0]);
    });
    expect(result.current.anchorCell).toBeNull();
    expect(result.current.selectedCells).toEqual([]);
    expect(result.current.activeRun.words[0].found).toBe(true);

    // Switch to EN and verify EN starts clean at 0/8
    rerender({ lang: 'en' });
    expect(result.current.activeRun.words.every((w) => !w.found)).toBe(true);

    // Switch back to PT and finish remaining 7 words via drag commit
    rerender({ lang: 'pt' });
    expect(result.current.activeRun.words[0].found).toBe(true);

    for (let i = 1; i < result.current.activeRun.words.length; i++) {
      const w = result.current.activeRun.words[i];
      act(() => {
        result.current.commitSelection(w.cells[0], w.cells[4]);
      });
    }

    expect(result.current.activeRun.status).toBe('won');
    expect(result.current.activeRun.currentStreak).toBe(1);
    expect(result.current.activeStats.totalPuzzlesSolved).toBe(1);
    expect(result.current.activeStats.totalWordsFound).toBe(8);
  });

  it('supports letter-by-letter clicking (forward and reverse) and stepping back', () => {
    const { result } = renderHook(() =>
      useWordSearchGame({
        activeLanguage: 'en',
        enabled: true,
        isModalOpen: false,
      })
    );

    const target = result.current.activeRun.words[0];

    // Step through letters 0 -> 1 -> 2, then step back by clicking letter 2 again
    act(() => {
      result.current.handleCellClick(target.cells[0]);
    });
    expect(result.current.selectedCells).toEqual([target.cells[0]]);

    act(() => {
      result.current.handleCellClick(target.cells[1]);
    });
    expect(result.current.selectedCells).toEqual([target.cells[0], target.cells[1]]);

    act(() => {
      result.current.handleCellClick(target.cells[2]);
    });
    expect(result.current.selectedCells).toEqual([
      target.cells[0],
      target.cells[1],
      target.cells[2],
    ]);

    act(() => {
      result.current.handleCellClick(target.cells[2]);
    });
    expect(result.current.selectedCells).toEqual([target.cells[0], target.cells[1]]);

    // Finish clicking letters 2 -> 3 -> 4
    act(() => {
      result.current.handleCellClick(target.cells[2]);
    });
    act(() => {
      result.current.handleCellClick(target.cells[3]);
    });
    act(() => {
      result.current.handleCellClick(target.cells[4]);
    });

    expect(result.current.selectedCells).toEqual([]);
    expect(result.current.activeRun.words[0].found).toBe(true);

    // Also works letter-by-letter in reverse on another word
    const second = result.current.activeRun.words[1];
    for (let i = 4; i >= 0; i--) {
      act(() => {
        result.current.handleCellClick(second.cells[i]);
      });
    }
    expect(result.current.selectedCells).toEqual([]);
    expect(result.current.activeRun.words[1].found).toBe(true);
  });

  it('scales word count and grid size via setWordCount from 6 to 16', () => {
    const { result } = renderHook(() =>
      useWordSearchGame({
        activeLanguage: 'pt',
        enabled: true,
        isModalOpen: false,
      })
    );

    expect(result.current.wordCount).toBe(8);
    expect(result.current.activeRun.size).toBe(10);

    act(() => {
      result.current.setWordCount(6);
    });
    expect(result.current.wordCount).toBe(6);
    expect(result.current.activeRun.words).toHaveLength(6);
    expect(result.current.activeRun.size).toBe(9);

    act(() => {
      result.current.setWordCount(16);
    });
    expect(result.current.wordCount).toBe(16);
    expect(result.current.activeRun.words).toHaveLength(16);
    expect(result.current.activeRun.size).toBe(14);
  });
});
