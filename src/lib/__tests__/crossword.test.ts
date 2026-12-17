import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CROSSWORD_WORDS,
  generateCrosswordPuzzle,
  getCellSlotsMap,
  getSlotCells,
  MAX_CROSSWORD_WORDS,
  MIN_CROSSWORD_WORDS,
} from '../crossword';
import { getDictionaryData, isValidGuess } from '../dictionary';

function expectedBounds(count: number): { maxRows: number; maxCols: number; minDir: number } {
  if (count <= 7) return { maxRows: 10, maxCols: 11, minDir: 2 };
  if (count <= 10) return { maxRows: 11, maxCols: 13, minDir: 3 };
  if (count <= 13) return { maxRows: 13, maxCols: 15, minDir: 4 };
  return { maxRows: 14, maxCols: 17, minDir: 4 };
}

describe('crossword generator', () => {
  it('generates valid, varied 6-16 word interlocking puzzles for PT and EN', () => {
    const countsToTest = [MIN_CROSSWORD_WORDS, DEFAULT_CROSSWORD_WORDS, 12, MAX_CROSSWORD_WORDS];

    for (const lang of ['pt', 'en'] as const) {
      for (const targetCount of countsToTest) {
        const { maxRows, maxCols, minDir } = expectedBounds(targetCount);
        const layoutSignatures = new Set<string>();
        let interiorIntersectionCount = 0;

        for (let run = 0; run < 15; run++) {
          const puzzle = generateCrosswordPuzzle(lang, [], targetCount);
          expect(puzzle.slots.length).toBe(targetCount);
          expect(puzzle.gridRows).toBeLessThanOrEqual(maxRows);
          expect(puzzle.gridCols).toBeLessThanOrEqual(maxCols);

          const uniqueWords = new Set(puzzle.slots.map((s) => s.targetNormalized));
          expect(uniqueWords.size).toBe(puzzle.slots.length);

          const acrossCount = puzzle.slots.filter((s) => s.direction === 'across').length;
          const downCount = puzzle.slots.filter((s) => s.direction === 'down').length;
          expect(acrossCount).toBeGreaterThanOrEqual(minDir);
          expect(downCount).toBeGreaterThanOrEqual(minDir);

          const gridLetters = new Map<string, string>();
          for (const slot of puzzle.slots) {
            expect(isValidGuess(lang, slot.targetNormalized)).toBe(true);
            const cells = getSlotCells(slot);
            expect(cells).toHaveLength(5);

            cells.forEach((coord, idx) => {
              expect(coord.row).toBeGreaterThanOrEqual(0);
              expect(coord.row).toBeLessThan(puzzle.gridRows);
              expect(coord.col).toBeGreaterThanOrEqual(0);
              expect(coord.col).toBeLessThan(puzzle.gridCols);

              const key = `${coord.row},${coord.col}`;
              const char = slot.targetNormalized[idx];
              const existing = gridLetters.get(key);
              if (existing) {
                expect(existing).toBe(char);
              } else {
                gridLetters.set(key, char);
              }
            });
          }

          const cellMap = getCellSlotsMap(puzzle.slots);
          expect(cellMap.size).toBe(gridLetters.size);

          // Connectivity check via BFS over shared intersection cells
          const adjacency: number[][] = puzzle.slots.map(() => []);
          for (const refs of cellMap.values()) {
            if (refs.length === 2) {
              const [a, b] = refs;
              adjacency[a.slotIndex].push(b.slotIndex);
              adjacency[b.slotIndex].push(a.slotIndex);
              if (
                (a.charIndex >= 1 && a.charIndex <= 3) ||
                (b.charIndex >= 1 && b.charIndex <= 3)
              ) {
                interiorIntersectionCount += 1;
              }
            }
          }

          const visited = new Set<number>([0]);
          const queue = [0];
          while (queue.length > 0) {
            const current = queue.shift()!;
            for (const neighbor of adjacency[current]) {
              if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push(neighbor);
              }
            }
          }
          expect(visited.size).toBe(puzzle.slots.length);

          // Strict orthogonal run invariant
          const acrossStarts = new Set(
            puzzle.slots
              .filter((s) => s.direction === 'across')
              .map((s) => `${s.row},${s.col}`)
          );
          const downStarts = new Set(
            puzzle.slots
              .filter((s) => s.direction === 'down')
              .map((s) => `${s.row},${s.col}`)
          );

          let hRuns = 0;
          for (let r = 0; r < puzzle.gridRows; r++) {
            let c = 0;
            while (c < puzzle.gridCols) {
              if (gridLetters.has(`${r},${c}`)) {
                const startCol = c;
                while (c < puzzle.gridCols && gridLetters.has(`${r},${c}`)) c++;
                const len = c - startCol;
                if (len >= 2) {
                  expect(len).toBe(5);
                  expect(acrossStarts.has(`${r},${startCol}`)).toBe(true);
                  hRuns += 1;
                }
              } else {
                c += 1;
              }
            }
          }
          expect(hRuns).toBe(acrossStarts.size);

          let vRuns = 0;
          for (let c = 0; c < puzzle.gridCols; c++) {
            let r = 0;
            while (r < puzzle.gridRows) {
              if (gridLetters.has(`${r},${c}`)) {
                const startRow = r;
                while (r < puzzle.gridRows && gridLetters.has(`${r},${c}`)) r++;
                const len = r - startRow;
                if (len >= 2) {
                  expect(len).toBe(5);
                  expect(downStarts.has(`${startRow},${c}`)).toBe(true);
                  vRuns += 1;
                }
              } else {
                r += 1;
              }
            }
          }
          expect(vRuns).toBe(downStarts.size);

          const signature = puzzle.slots
            .map((s) => `${s.direction[0]}:${s.row},${s.col}`)
            .sort()
            .join('|');
          layoutSignatures.add(signature);
        }

        expect(layoutSignatures.size).toBeGreaterThanOrEqual(12);
        expect(interiorIntersectionCount).toBeGreaterThan(0);
      }
    }
  });

  it('recovers and resets usedAnswers when nearly the whole dictionary is marked seen', () => {
    for (const lang of ['pt', 'en'] as const) {
      const allNormalized = getDictionaryData(lang).answers.map((a) => a.normalized);
      const nearlyAll = allNormalized.slice(0, allNormalized.length - 5);

      const puzzle = generateCrosswordPuzzle(lang, nearlyAll, DEFAULT_CROSSWORD_WORDS);
      expect(puzzle.slots.length).toBe(DEFAULT_CROSSWORD_WORDS);
      expect(puzzle.usedAnswers).toEqual([]);
    }
  });
});
