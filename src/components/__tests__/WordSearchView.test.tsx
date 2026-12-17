import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../../lib/i18n';
import type { WordSearchLanguageStats, WordSearchRunState } from '../../types/game';
import { WordSearchView } from '../WordSearchView';

function buildTestRun(): WordSearchRunState {
  const size = 6;
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => 'x'));
  const wordLetters = ['t', 'e', 'r', 'm', 'o'];
  const cells = wordLetters.map((ch, idx) => {
    grid[1][idx] = ch;
    return { row: 1, col: idx };
  });

  return {
    size,
    grid,
    words: [
      {
        id: 'termo-0',
        displayWord: 'TERMO',
        normalizedWord: 'termo',
        cells,
        found: false,
        colorIndex: 0,
      },
    ],
    status: 'playing',
    elapsedMs: 0,
    started: false,
    currentStreak: 0,
    usedAnswers: [],
    isNewRecord: false,
  };
}

const EMPTY_STATS: WordSearchLanguageStats = {
  bestStreak: 0,
  totalPuzzlesSolved: 0,
  totalWordsFound: 0,
  bestTimeMs: null,
};

describe('WordSearchView', () => {
  const originalElementFromPoint = document.elementFromPoint;

  afterEach(() => {
    document.elementFromPoint = originalElementFromPoint;
  });

  it('auto-selects a word as soon as dragging covers its letters without requiring pointerUp', () => {
    const run = buildTestRun();
    const onCommitDrag = vi.fn(() => 'found' as const);
    const onCellClick = vi.fn();
    const onClearSelection = vi.fn();

    render(
      <WordSearchView
        run={run}
        stats={EMPTY_STATS}
        selectedCells={[]}
        messages={MESSAGES.pt}
        onCellClick={onCellClick}
        onCommitDrag={onCommitDrag}
        onClearSelection={onClearSelection}
        onNextPuzzle={vi.fn()}
        onShare={vi.fn()}
      />
    );

    const gridEl = screen.getByRole('grid');
    const getCell = (row: number, col: number) =>
      gridEl.querySelector<HTMLButtonElement>(`[data-ws-row="${row}"][data-ws-col="${col}"]`)!;

    const startBtn = getCell(1, 0);
    const endBtn = getCell(1, 4);

    // Mock elementFromPoint to return cell (1, 4) during pointerMove
    document.elementFromPoint = vi.fn(() => endBtn);

    fireEvent.pointerDown(startBtn, { button: 0, pointerType: 'mouse', pointerId: 1 });
    fireEvent.pointerMove(gridEl, { clientX: 200, clientY: 50, pointerId: 1 });

    expect(onCommitDrag).toHaveBeenCalledTimes(1);
    expect(onCommitDrag).toHaveBeenCalledWith({ row: 1, col: 0 }, { row: 1, col: 4 });
    expect(onCellClick).not.toHaveBeenCalled();
  });

  it('handles pointerDown safely even when releasePointerCapture throws and triggers onCellClick on tap', () => {
    const run = buildTestRun();
    const onCommitDrag = vi.fn(() => 'miss' as const);
    const onCellClick = vi.fn();

    render(
      <WordSearchView
        run={run}
        stats={EMPTY_STATS}
        selectedCells={[]}
        messages={MESSAGES.pt}
        onCellClick={onCellClick}
        onCommitDrag={onCommitDrag}
        onClearSelection={vi.fn()}
        onNextPuzzle={vi.fn()}
        onShare={vi.fn()}
      />
    );

    const gridEl = screen.getByRole('grid');
    const cellBtn = gridEl.querySelector<HTMLButtonElement>('[data-ws-row="1"][data-ws-col="2"]')!;
    cellBtn.hasPointerCapture = vi.fn(() => true);
    cellBtn.releasePointerCapture = vi.fn(() => {
      throw new DOMException('NotFoundError');
    });

    expect(() => {
      fireEvent.pointerDown(cellBtn, { button: 0, pointerType: 'mouse', pointerId: 7 });
      fireEvent.pointerUp(gridEl, { pointerId: 7 });
    }).not.toThrow();

    expect(onCellClick).toHaveBeenCalledTimes(1);
    expect(onCellClick).toHaveBeenCalledWith({ row: 1, col: 2 });
    expect(onCommitDrag).not.toHaveBeenCalled();
  });
});
