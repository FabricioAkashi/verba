import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WORDSEARCH_WORDS,
  findMatchingPlacement,
  generateWordSearchPuzzle,
  getLineCells,
  getWordSearchGridSize,
  MAX_WORDSEARCH_WORDS,
  MIN_WORDSEARCH_WORDS,
  WORDSEARCH_SIZE,
  WORDSEARCH_WORD_COUNT,
} from '../wordsearch';

describe('wordsearch generator and line matching', () => {
  it('generates 10x10 grids containing 8 distinct words at exact coordinates for PT and EN', () => {
    for (const lang of ['pt', 'en'] as const) {
      for (let run = 0; run < 20; run++) {
        const puzzle = generateWordSearchPuzzle(lang, []);
        expect(puzzle.size).toBe(WORDSEARCH_SIZE);
        expect(puzzle.grid).toHaveLength(WORDSEARCH_SIZE);
        expect(puzzle.words).toHaveLength(WORDSEARCH_WORD_COUNT);

        const uniqueNorms = new Set(puzzle.words.map((w) => w.normalizedWord));
        expect(uniqueNorms.size).toBe(WORDSEARCH_WORD_COUNT);

        for (const row of puzzle.grid) {
          expect(row).toHaveLength(WORDSEARCH_SIZE);
          for (const ch of row) {
            expect(ch).toMatch(/^[a-z]$/);
          }
        }

        for (const word of puzzle.words) {
          expect(word.cells).toHaveLength(5);
          const extracted = word.cells.map((c) => puzzle.grid[c.row][c.col]).join('');
          expect(extracted).toBe(word.normalizedWord);
        }
      }
    }
  });

  it('snaps straight lines in horizontal, vertical, and diagonal axes and matches forward or reverse', () => {
    expect(getLineCells({ row: 2, col: 1 }, { row: 2, col: 5 })).toEqual([
      { row: 2, col: 1 },
      { row: 2, col: 2 },
      { row: 2, col: 3 },
      { row: 2, col: 4 },
      { row: 2, col: 5 },
    ]);

    expect(getLineCells({ row: 1, col: 3 }, { row: 5, col: 3 })).toEqual([
      { row: 1, col: 3 },
      { row: 2, col: 3 },
      { row: 3, col: 3 },
      { row: 4, col: 3 },
      { row: 5, col: 3 },
    ]);

    const diag = getLineCells({ row: 0, col: 0 }, { row: 4, col: 4 });
    expect(diag).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
      { row: 2, col: 2 },
      { row: 3, col: 3 },
      { row: 4, col: 4 },
    ]);

    const puzzle = generateWordSearchPuzzle('en', []);
    const target = puzzle.words[0];
    const forward = getLineCells(target.cells[0], target.cells[4]);
    expect(findMatchingPlacement(puzzle.words, forward)?.id).toBe(target.id);

    const reverse = getLineCells(target.cells[4], target.cells[0]);
    expect(findMatchingPlacement(puzzle.words, reverse)?.id).toBe(target.id);
  });

  it('supports graduated difficulty word counts from 6 to 16 with dynamic grid sizes', () => {
    const cases = [
      { count: MIN_WORDSEARCH_WORDS, expectedSize: 9 },
      { count: DEFAULT_WORDSEARCH_WORDS, expectedSize: 10 },
      { count: 12, expectedSize: 12 },
      { count: MAX_WORDSEARCH_WORDS, expectedSize: 14 },
    ];

    for (const { count, expectedSize } of cases) {
      expect(getWordSearchGridSize(count)).toBe(expectedSize);
      for (const lang of ['pt', 'en'] as const) {
        const puzzle = generateWordSearchPuzzle(lang, [], count);
        expect(puzzle.size).toBe(expectedSize);
        expect(puzzle.grid).toHaveLength(expectedSize);
        expect(puzzle.words).toHaveLength(count);
        for (const word of puzzle.words) {
          const extracted = word.cells.map((c) => puzzle.grid[c.row][c.col]).join('');
          expect(extracted).toBe(word.normalizedWord);
        }
      }
    }
  });
});
