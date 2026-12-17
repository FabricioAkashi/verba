import type {
  CrosswordDirection,
  CrosswordSlotState,
  GridCoord,
  Language,
} from '../types/game';
import { getDictionaryData, type WordEntry } from './dictionary';

export const MIN_CROSSWORD_WORDS = 6;
export const DEFAULT_CROSSWORD_WORDS = 8;
export const MAX_CROSSWORD_WORDS = 16;

const MAX_INTERSECTIONS_PER_SLOT = 3;

function getGridBounds(targetCount: number): { maxRows: number; maxCols: number } {
  if (targetCount <= 7) return { maxRows: 10, maxCols: 11 };
  if (targetCount <= 10) return { maxRows: 11, maxCols: 13 };
  if (targetCount <= 13) return { maxRows: 13, maxCols: 15 };
  return { maxRows: 14, maxCols: 17 };
}

function getMinDirectionCount(targetCount: number): number {
  if (targetCount <= 7) return 2;
  if (targetCount <= 11) return 3;
  return 4;
}

interface PlacedSlot {
  direction: CrosswordDirection;
  row: number;
  col: number;
  entry: WordEntry;
}

interface WorkingCell {
  char: string;
  across: number | null;
  acrossPos: number;
  down: number | null;
  downPos: number;
}

interface PlacementConstraint {
  pos: number;
  ch: string;
  otherSlotIdx: number;
  otherPos: number;
}

interface CandidatePlacement {
  direction: CrosswordDirection;
  row: number;
  col: number;
  constraints: PlacementConstraint[];
  score: number;
}

interface ProceduralBuildResult {
  slots: PlacedSlot[];
  rows: number;
  cols: number;
  acrossCount: number;
  downCount: number;
  totalIntersections: number;
  interiorIntersections: number;
}

interface IndexedDictionary {
  all: WordEntry[];
  byPosChar: Map<string, WordEntry[]>[];
}

const INDEX_CACHE: Partial<Record<Language, IndexedDictionary>> = {};

function getIndexedDictionary(lang: Language): IndexedDictionary {
  const cached = INDEX_CACHE[lang];
  if (cached) return cached;

  const { answers } = getDictionaryData(lang);
  const byPosChar = Array.from({ length: 5 }, () => new Map<string, WordEntry[]>());

  for (const entry of answers) {
    for (let i = 0; i < 5; i++) {
      const ch = entry.normalized[i];
      let bucket = byPosChar[i].get(ch);
      if (!bucket) {
        bucket = [];
        byPosChar[i].set(ch, bucket);
      }
      bucket.push(entry);
    }
  }

  const built = { all: answers, byPosChar };
  INDEX_CACHE[lang] = built;
  return built;
}

function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getSlotCells(
  slot: Pick<CrosswordSlotState, 'direction' | 'row' | 'col'>
): GridCoord[] {
  const cells: GridCoord[] = [];
  for (let i = 0; i < 5; i++) {
    cells.push({
      row: slot.direction === 'across' ? slot.row : slot.row + i,
      col: slot.direction === 'across' ? slot.col + i : slot.col,
    });
  }
  return cells;
}

export interface CellSlotRef {
  slotIndex: number;
  charIndex: number;
}

export function getCellSlotsMap(
  slots: Array<Pick<CrosswordSlotState, 'direction' | 'row' | 'col'>>
): Map<string, CellSlotRef[]> {
  const map = new Map<string, CellSlotRef[]>();
  slots.forEach((slot, slotIndex) => {
    const cells = getSlotCells(slot);
    cells.forEach((cell, charIndex) => {
      const key = coordKey(cell.row, cell.col);
      const list = map.get(key) ?? [];
      list.push({ slotIndex, charIndex });
      map.set(key, list);
    });
  });
  return map;
}

function buildProceduralCrossword(
  dict: IndexedDictionary,
  preferUnseen: Set<string>,
  targetWordCount: number,
  maxRows: number,
  maxCols: number
): ProceduralBuildResult | null {
  const grid = new Map<string, WorkingCell>();
  const slots: PlacedSlot[] = [];
  const slotIntersections: number[] = [];
  const usedInPuzzle = new Set<string>();

  let minR = 0;
  let maxR = 0;
  let minC = 0;
  let maxC = 0;
  let acrossCount = 0;
  let downCount = 0;
  let totalIntersections = 0;
  let interiorIntersections = 0;

  const pickWord = (pool: WordEntry[]): WordEntry | null => {
    const unseen: WordEntry[] = [];
    const seen: WordEntry[] = [];

    for (const entry of pool) {
      if (usedInPuzzle.has(entry.normalized)) continue;
      if (preferUnseen.has(entry.normalized)) {
        seen.push(entry);
      } else {
        unseen.push(entry);
      }
    }

    const candidates = unseen.length > 0 ? unseen : seen;
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  };

  const placeSlot = (
    entry: WordEntry,
    direction: CrosswordDirection,
    row: number,
    col: number,
    constraints: PlacementConstraint[]
  ) => {
    const slotIdx = slots.length;
    slots.push({ direction, row, col, entry });
    slotIntersections.push(constraints.length);
    usedInPuzzle.add(entry.normalized);

    if (direction === 'across') {
      acrossCount += 1;
    } else {
      downCount += 1;
    }

    for (const cons of constraints) {
      slotIntersections[cons.otherSlotIdx] += 1;
      totalIntersections += 1;
      if (
        (cons.pos >= 1 && cons.pos <= 3) ||
        (cons.otherPos >= 1 && cons.otherPos <= 3)
      ) {
        interiorIntersections += 1;
      }
    }

    for (let i = 0; i < 5; i++) {
      const cr = direction === 'across' ? row : row + i;
      const cc = direction === 'across' ? col + i : col;
      const key = coordKey(cr, cc);
      const cell = grid.get(key) ?? {
        char: entry.normalized[i],
        across: null,
        acrossPos: -1,
        down: null,
        downPos: -1,
      };

      if (direction === 'across') {
        cell.across = slotIdx;
        cell.acrossPos = i;
      } else {
        cell.down = slotIdx;
        cell.downPos = i;
      }

      grid.set(key, cell);
      if (cr < minR) minR = cr;
      if (cr > maxR) maxR = cr;
      if (cc < minC) minC = cc;
      if (cc > maxC) maxC = cc;
    }
  };

  const seed = pickWord(dict.all);
  if (!seed) return null;
  placeSlot(seed, Math.random() < 0.5 ? 'across' : 'down', 0, 0, []);

  while (slots.length < targetWordCount) {
    const candidates = new Map<string, CandidatePlacement>();

    for (const [key, cell] of grid.entries()) {
      if (cell.across !== null && cell.down !== null) continue;
      const existingSlotIdx = cell.across !== null ? cell.across : cell.down;
      if (
        existingSlotIdx === null ||
        slotIntersections[existingSlotIdx] >= MAX_INTERSECTIONS_PER_SLOT
      ) {
        continue;
      }

      const [anchorRowStr, anchorColStr] = key.split(',');
      const anchorRow = Number(anchorRowStr);
      const anchorCol = Number(anchorColStr);
      const newDir: CrosswordDirection = cell.across !== null ? 'down' : 'across';

      for (let offset = 0; offset < 5; offset++) {
        const sr = newDir === 'across' ? anchorRow : anchorRow - offset;
        const sc = newDir === 'across' ? anchorCol - offset : anchorCol;
        const er = newDir === 'across' ? sr : sr + 4;
        const ec = newDir === 'across' ? sc + 4 : sc;

        const nextMinR = Math.min(minR, sr);
        const nextMaxR = Math.max(maxR, er);
        const nextMinC = Math.min(minC, sc);
        const nextMaxC = Math.max(maxC, ec);

        if (nextMaxR - nextMinR + 1 > maxRows || nextMaxC - nextMinC + 1 > maxCols) {
          continue;
        }

        const placementKey = `${newDir}:${sr}:${sc}`;
        if (candidates.has(placementKey)) continue;

        // Strict endcap rule: cells immediately before start and after end must be empty
        const beforeKey =
          newDir === 'across' ? coordKey(sr, sc - 1) : coordKey(sr - 1, sc);
        const afterKey =
          newDir === 'across' ? coordKey(sr, sc + 5) : coordKey(sr + 5, sc);
        if (grid.has(beforeKey) || grid.has(afterKey)) continue;

        let valid = true;
        const constraints: PlacementConstraint[] = [];

        for (let i = 0; i < 5; i++) {
          const cr = newDir === 'across' ? sr : sr + i;
          const cc = newDir === 'across' ? sc + i : sc;
          const existing = grid.get(coordKey(cr, cc));

          if (existing) {
            if (existing[newDir] !== null) {
              valid = false;
              break;
            }
            const otherIdx = newDir === 'across' ? existing.down : existing.across;
            const otherPos = newDir === 'across' ? existing.downPos : existing.acrossPos;
            if (
              otherIdx === null ||
              slotIntersections[otherIdx] >= MAX_INTERSECTIONS_PER_SLOT
            ) {
              valid = false;
              break;
            }
            constraints.push({
              pos: i,
              ch: existing.char,
              otherSlotIdx: otherIdx,
              otherPos,
            });
          } else {
            // Strict flanking rule: parallel adjacent cells along non-intersecting positions must be empty
            const flankA =
              newDir === 'across' ? coordKey(cr - 1, cc) : coordKey(cr, cc - 1);
            const flankB =
              newDir === 'across' ? coordKey(cr + 1, cc) : coordKey(cr, cc + 1);
            if (grid.has(flankA) || grid.has(flankB)) {
              valid = false;
              break;
            }
          }
        }

        if (
          !valid ||
          constraints.length === 0 ||
          constraints.length > MAX_INTERSECTIONS_PER_SLOT
        ) {
          continue;
        }

        let interiorHits = 0;
        let maxAnchorLoad = 0;
        for (const c of constraints) {
          if ((c.pos >= 1 && c.pos <= 3) || (c.otherPos >= 1 && c.otherPos <= 3)) {
            interiorHits += 1;
          }
          if (slotIntersections[c.otherSlotIdx] > maxAnchorLoad) {
            maxAnchorLoad = slotIntersections[c.otherSlotIdx];
          }
        }

        const dirBalanceBonus =
          (newDir === 'across' && acrossCount < downCount) ||
          (newDir === 'down' && downCount < acrossCount)
            ? 0.8
            : 0;

        const score =
          (constraints.length - 1) * 1.1 +
          interiorHits * 0.75 +
          dirBalanceBonus -
          maxAnchorLoad * 0.4 +
          Math.random() * 4.0;

        candidates.set(placementKey, {
          direction: newDir,
          row: sr,
          col: sc,
          constraints,
          score,
        });
      }
    }

    const ordered = Array.from(candidates.values()).sort((a, b) => b.score - a.score);
    let placed = false;

    for (const cand of ordered) {
      let smallestBucket: WordEntry[] | null = null;
      for (const c of cand.constraints) {
        const bucket = dict.byPosChar[c.pos].get(c.ch) ?? [];
        if (!smallestBucket || bucket.length < smallestBucket.length) {
          smallestBucket = bucket;
        }
      }

      if (!smallestBucket || smallestBucket.length === 0) continue;

      const matches = smallestBucket.filter(
        (entry) =>
          !usedInPuzzle.has(entry.normalized) &&
          cand.constraints.every((c) => entry.normalized[c.pos] === c.ch)
      );
      if (matches.length === 0) continue;

      const chosen = pickWord(matches);
      if (!chosen) continue;

      placeSlot(chosen, cand.direction, cand.row, cand.col, cand.constraints);
      placed = true;
      break;
    }

    if (!placed) break;
  }

  return {
    slots: slots.map((s) => ({
      ...s,
      row: s.row - minR,
      col: s.col - minC,
    })),
    rows: maxR - minR + 1,
    cols: maxC - minC + 1,
    acrossCount,
    downCount,
    totalIntersections,
    interiorIntersections,
  };
}

function assignClueNumbers(slots: Array<Pick<PlacedSlot, 'row' | 'col'>>): number[] {
  const uniqueStarts = Array.from(
    new Set(slots.map((s) => coordKey(s.row, s.col)))
  ).sort((a, b) => {
    const [ar, ac] = a.split(',').map(Number);
    const [br, bc] = b.split(',').map(Number);
    return ar !== br ? ar - br : ac - bc;
  });

  const numberMap = new Map<string, number>();
  uniqueStarts.forEach((key, idx) => numberMap.set(key, idx + 1));

  return slots.map((s) => numberMap.get(coordKey(s.row, s.col)) ?? 1);
}

export interface GeneratedCrossword {
  gridRows: number;
  gridCols: number;
  slots: CrosswordSlotState[];
  usedAnswers: string[];
}

function scoreBuildResult(res: ProceduralBuildResult, targetCount: number): number {
  const interiorRatio =
    res.totalIntersections > 0 ? res.interiorIntersections / res.totalIntersections : 0;
  const minDir = Math.min(res.acrossCount, res.downCount);
  const requiredDir = getMinDirectionCount(targetCount);
  const extraIntersections = Math.max(0, res.totalIntersections - (res.slots.length - 1));

  return (
    res.slots.length * 10 +
    (res.slots.length === targetCount ? 50 : 0) +
    (minDir >= requiredDir ? 12 : minDir * 3) +
    (interiorRatio >= 0.5 ? 10 : interiorRatio * 10) +
    Math.min(extraIntersections, 4) * 2.5 +
    Math.random() * 3.0
  );
}

export function generateCrosswordPuzzle(
  lang: Language,
  usedNormalized: string[],
  targetWordCount: number = DEFAULT_CROSSWORD_WORDS
): GeneratedCrossword {
  const dict = getIndexedDictionary(lang);
  const usedSet = new Set(usedNormalized);
  const requestedCount = Math.max(
    MIN_CROSSWORD_WORDS,
    Math.min(MAX_CROSSWORD_WORDS, Math.round(targetWordCount))
  );
  const { maxRows, maxCols } = getGridBounds(requestedCount);
  const requiredDir = getMinDirectionCount(requestedCount);

  let best: ProceduralBuildResult | null = null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = buildProceduralCrossword(
      dict,
      usedSet,
      requestedCount,
      maxRows,
      maxCols
    );
    if (!candidate) continue;
    const score = scoreBuildResult(candidate, requestedCount);
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  if (!best || best.slots.length < requestedCount) {
    const emptySeen = new Set<string>();
    for (let attempt = 0; attempt < 24; attempt++) {
      const candidate = buildProceduralCrossword(
        dict,
        emptySeen,
        requestedCount,
        maxRows,
        maxCols
      );
      if (!candidate) continue;
      const score = scoreBuildResult(candidate, requestedCount);
      if (!best || score > bestScore) {
        bestScore = score;
        best = candidate;
      }
      if (
        candidate.slots.length === requestedCount &&
        Math.min(candidate.acrossCount, candidate.downCount) >= requiredDir
      ) {
        break;
      }
    }
  }

  if (!best) {
    throw new Error(`Unable to generate crossword puzzle for language: ${lang}`);
  }

  const numbers = assignClueNumbers(best.slots);
  const slots: CrosswordSlotState[] = best.slots.map((placed, idx) => ({
    id: idx,
    number: numbers[idx],
    direction: placed.direction,
    row: placed.row,
    col: placed.col,
    targetDisplay: placed.entry.display,
    targetNormalized: placed.entry.normalized,
    rows: [],
    currentLetters: ['', '', '', '', ''],
    cursorIndex: 0,
    status: 'playing',
  }));

  // Sort slots cleanly by clue number, then across before down
  slots.sort((a, b) => {
    if (a.number !== b.number) return a.number - b.number;
    return a.direction === b.direction ? 0 : a.direction === 'across' ? -1 : 1;
  });
  slots.forEach((s, idx) => {
    s.id = idx;
  });

  const nextUsed = [
    ...usedNormalized,
    ...slots.map((s) => s.targetNormalized),
  ];
  const poolReset = nextUsed.length >= dict.all.length - 40;

  return {
    gridRows: best.rows,
    gridCols: best.cols,
    slots,
    usedAnswers: poolReset ? [] : nextUsed,
  };
}
