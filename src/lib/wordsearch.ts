import type { GridCoord, Language, WordSearchPlacement } from '../types/game';
import { getDictionaryData, type WordEntry } from './dictionary';

export const MIN_WORDSEARCH_WORDS = 6;
export const DEFAULT_WORDSEARCH_WORDS = 8;
export const MAX_WORDSEARCH_WORDS = 16;

export const WORDSEARCH_SIZE = 10;
export const WORDSEARCH_WORD_COUNT = DEFAULT_WORDSEARCH_WORDS;

export function getWordSearchGridSize(wordCount: number): number {
  if (wordCount <= 6) return 9;
  if (wordCount <= 8) return 10;
  if (wordCount <= 10) return 11;
  if (wordCount <= 12) return 12;
  if (wordCount <= 14) return 13;
  return 14;
}

const DIRECTIONS: ReadonlyArray<{ dr: number; dc: number }> = [
  { dr: 0, dc: 1 },   // Right
  { dr: 1, dc: 0 },   // Down
  { dr: 1, dc: 1 },   // Down-right
  { dr: -1, dc: 1 },  // Up-right
  { dr: 0, dc: -1 },  // Left
  { dr: -1, dc: 0 },  // Up
  { dr: 1, dc: -1 },  // Down-left
  { dr: -1, dc: -1 }, // Up-left
];

const FILLER_BAG: Record<Language, string> = {
  pt: 'aaaaeeeeiiiioooouuussrrrnnnmmllttddccppbbvvggffhhjqxz',
  en: 'eeeeaaaiiiooonnnrrrtttlllsssdddcccmmppbbggffhhwwyykvjxqz',
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function canPlaceWord(
  grid: Array<Array<string | null>>,
  word: string,
  startRow: number,
  startCol: number,
  dr: number,
  dc: number
): boolean {
  const size = grid.length;
  for (let i = 0; i < word.length; i++) {
    const r = startRow + i * dr;
    const c = startCol + i * dc;
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    const existing = grid[r][c];
    if (existing !== null && existing !== word[i]) return false;
  }
  return true;
}

export interface GeneratedWordSearch {
  size: number;
  grid: string[][];
  words: WordSearchPlacement[];
  usedAnswers: string[];
}

export function generateWordSearchPuzzle(
  lang: Language,
  usedNormalized: string[],
  wordCount: number = WORDSEARCH_WORD_COUNT
): GeneratedWordSearch {
  const targetCount = Math.max(
    MIN_WORDSEARCH_WORDS,
    Math.min(MAX_WORDSEARCH_WORDS, Math.round(wordCount))
  );
  const size = getWordSearchGridSize(targetCount);

  const { answers } = getDictionaryData(lang);
  const usedSet = new Set(usedNormalized);
  const unseen = shuffleArray(answers.filter((entry) => !usedSet.has(entry.normalized)));
  const seen = shuffleArray(answers.filter((entry) => usedSet.has(entry.normalized)));
  const candidatePool: WordEntry[] = [...unseen, ...seen];

  const grid: Array<Array<string | null>> = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null)
  );
  const placed: WordSearchPlacement[] = [];
  const placedNorms = new Set<string>();

  // Prevent accidental substring collisions with words already placed
  const dirCycle = shuffleArray([...DIRECTIONS]);

  for (const candidate of candidatePool) {
    if (placed.length >= targetCount) break;
    if (placedNorms.has(candidate.normalized)) continue;

    // Encourage varied directions by rotating preferred direction list per word
    const offset = placed.length % dirCycle.length;
    const orderedDirs = [
      ...dirCycle.slice(offset),
      ...dirCycle.slice(0, offset),
    ];

    const positions: GridCoord[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        positions.push({ row: r, col: c });
      }
    }
    const shuffledPositions = shuffleArray(positions);

    let wasPlaced = false;
    for (const dir of orderedDirs) {
      if (wasPlaced) break;
      for (const pos of shuffledPositions) {
        if (canPlaceWord(grid, candidate.normalized, pos.row, pos.col, dir.dr, dir.dc)) {
          const cells: GridCoord[] = [];
          for (let i = 0; i < 5; i++) {
            const r = pos.row + i * dir.dr;
            const c = pos.col + i * dir.dc;
            grid[r][c] = candidate.normalized[i];
            cells.push({ row: r, col: c });
          }
          placed.push({
            id: `${candidate.normalized}-${placed.length}`,
            displayWord: candidate.display,
            normalizedWord: candidate.normalized,
            cells,
            found: false,
            colorIndex: placed.length,
          });
          placedNorms.add(candidate.normalized);
          wasPlaced = true;
          break;
        }
      }
    }
  }

  const bag = FILLER_BAG[lang];
  const finalGrid: string[][] = grid.map((row) =>
    row.map((cell) => {
      if (cell !== null) return cell;
      return bag[Math.floor(Math.random() * bag.length)];
    })
  );

  // Sort word list alphabetically for clean scanning
  const sortedWords = [...placed].sort((a, b) =>
    a.displayWord.localeCompare(b.displayWord, lang === 'pt' ? 'pt-BR' : 'en')
  );

  const nextUsed = [...usedNormalized, ...placed.map((w) => w.normalizedWord)];
  const poolReset = nextUsed.length >= answers.length - targetCount;

  return {
    size,
    grid: finalGrid,
    words: sortedWords,
    usedAnswers: poolReset ? [] : nextUsed,
  };
}

/**
 * Snaps an arbitrary (start, end) pair to the nearest straight line along
 * horizontal, vertical, or 45-degree diagonal axes within the 10x10 grid.
 */
export function getLineCells(
  start: GridCoord,
  end: GridCoord,
  size: number = WORDSEARCH_SIZE
): GridCoord[] {
  const dr = end.row - start.row;
  const dc = end.col - start.col;

  if (dr === 0 && dc === 0) {
    return [{ row: start.row, col: start.col }];
  }

  const absR = Math.abs(dr);
  const absC = Math.abs(dc);

  let stepR = 0;
  let stepC = 0;
  let length = 0;

  if (absR >= absC * 2) {
    // Vertical
    stepR = Math.sign(dr);
    stepC = 0;
    length = absR;
  } else if (absC >= absR * 2) {
    // Horizontal
    stepR = 0;
    stepC = Math.sign(dc);
    length = absC;
  } else {
    // 45-degree diagonal
    stepR = Math.sign(dr);
    stepC = Math.sign(dc);
    length = Math.max(absR, absC);
  }

  const cells: GridCoord[] = [];
  for (let i = 0; i <= length; i++) {
    const r = start.row + i * stepR;
    const c = start.col + i * stepC;
    if (r < 0 || r >= size || c < 0 || c >= size) break;
    cells.push({ row: r, col: c });
  }

  return cells;
}

export function findMatchingPlacement(
  words: WordSearchPlacement[],
  selectedCells: GridCoord[]
): WordSearchPlacement | null {
  if (selectedCells.length !== 5) return null;

  for (const word of words) {
    if (word.found) continue;
    const matchesForward = word.cells.every(
      (cell, idx) => cell.row === selectedCells[idx].row && cell.col === selectedCells[idx].col
    );
    if (matchesForward) return word;

    const matchesReverse = word.cells.every((cell, idx) => {
      const revIdx = selectedCells.length - 1 - idx;
      return cell.row === selectedCells[revIdx].row && cell.col === selectedCells[revIdx].col;
    });
    if (matchesReverse) return word;
  }

  return null;
}
