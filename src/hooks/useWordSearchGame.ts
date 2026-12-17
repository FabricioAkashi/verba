import { useCallback, useEffect, useRef, useState } from 'react';
import { MESSAGES } from '../lib/i18n';
import { buildWordSearchShareText } from '../lib/share';
import {
  createEmptyWordSearchStats,
  loadWordSearchState,
  saveWordSearchState,
} from '../lib/storage';
import {
  DEFAULT_WORDSEARCH_WORDS,
  findMatchingPlacement,
  generateWordSearchPuzzle,
  getLineCells,
  MAX_WORDSEARCH_WORDS,
  MIN_WORDSEARCH_WORDS,
} from '../lib/wordsearch';
import type {
  GridCoord,
  Language,
  PersistedWordSearchState,
  WordSearchRunState,
} from '../types/game';

const TOAST_DURATION_MS = 1800;

export function createFreshWordSearchRun(
  lang: Language,
  currentStreak = 0,
  usedAnswers: string[] = [],
  wordCount: number = DEFAULT_WORDSEARCH_WORDS
): WordSearchRunState {
  const generated = generateWordSearchPuzzle(lang, usedAnswers, wordCount);
  return {
    size: generated.size,
    grid: generated.grid,
    words: generated.words,
    status: 'playing',
    elapsedMs: 0,
    started: false,
    currentStreak,
    usedAnswers: generated.usedAnswers,
    isNewRecord: false,
  };
}

interface UseWordSearchGameOptions {
  activeLanguage: Language;
  enabled: boolean;
  isModalOpen: boolean;
}

export function useWordSearchGame({
  activeLanguage,
  enabled,
  isModalOpen,
}: UseWordSearchGameOptions) {
  const [state, setState] = useState<PersistedWordSearchState>(() =>
    loadWordSearchState((lang, streak, wordCount) =>
      createFreshWordSearchRun(lang, streak, [], wordCount)
    )
  );
  const [selectedCells, setSelectedCells] = useState<GridCoord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const anchorCell = selectedCells[0] ?? null;

  const setAnchorCell = useCallback((coord: GridCoord | null) => {
    setSelectedCells(coord ? [coord] : []);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCells([]);
  }, []);

  const lastTickRef = useRef<number>(Date.now());
  const toastTimerRef = useRef<number | null>(null);

  const activeRun = state.runs[activeLanguage];
  const activeStats = state.stats[activeLanguage];
  const messages = MESSAGES[activeLanguage];

  useEffect(() => {
    saveWordSearchState(state);
  }, [state]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setSelectedCells([]);
    setToastMessage(null);
  }, [activeLanguage, enabled]);

  // Stopwatch ticks while active, started, playing, and no modal is open
  useEffect(() => {
    if (!enabled || isModalOpen || !activeRun.started || activeRun.status !== 'playing') {
      return;
    }

    lastTickRef.current = Date.now();
    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      if (delta <= 0) return;

      setState((prev) => {
        const run = prev.runs[activeLanguage];
        if (!run.started || run.status !== 'playing') return prev;
        return {
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...run,
              elapsedMs: run.elapsedMs + delta,
            },
          },
        };
      });
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [activeLanguage, activeRun.started, activeRun.status, enabled, isModalOpen]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, TOAST_DURATION_MS);
  }, []);

  const commitSelection = useCallback(
    (start: GridCoord, end: GridCoord): 'found' | 'miss' => {
      if (activeRun.status !== 'playing') return 'miss';

      const selectedCells = getLineCells(start, end, activeRun.size);
      const matched = findMatchingPlacement(activeRun.words, selectedCells);

      setState((prev) => {
        const run = prev.runs[activeLanguage];
        const stats = prev.stats[activeLanguage];
        if (run.status !== 'playing') return prev;

        const match = findMatchingPlacement(run.words, selectedCells);
        if (!match) {
          if (run.started) return prev;
          return {
            ...prev,
            runs: {
              ...prev.runs,
              [activeLanguage]: {
                ...run,
                started: true,
              },
            },
          };
        }

        const nextWords = run.words.map((w) =>
          w.id === match.id ? { ...w, found: true } : w
        );
        const allFound = nextWords.every((w) => w.found);

        let nextStreak = run.currentStreak;
        let nextIsNewRecord = false;
        let nextStats = {
          ...stats,
          totalWordsFound: stats.totalWordsFound + 1,
        };

        if (allFound) {
          nextStreak = run.currentStreak + 1;
          nextIsNewRecord = nextStreak > stats.bestStreak;
          nextStats = {
            ...nextStats,
            bestStreak: Math.max(stats.bestStreak, nextStreak),
            totalPuzzlesSolved: stats.totalPuzzlesSolved + 1,
            bestTimeMs:
              stats.bestTimeMs === null
                ? run.elapsedMs
                : Math.min(stats.bestTimeMs, run.elapsedMs),
          };
        }

        return {
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...run,
              words: nextWords,
              started: true,
              status: allFound ? ('won' as const) : ('playing' as const),
              currentStreak: nextStreak,
              isNewRecord: nextIsNewRecord,
            },
          },
          stats: {
            ...prev.stats,
            [activeLanguage]: nextStats,
          },
        };
      });

      setSelectedCells([]);
      return matched ? 'found' : 'miss';
    },
    [activeLanguage, activeRun.size, activeRun.status, activeRun.words]
  );

  const handleCellClick = useCallback(
    (coord: GridCoord) => {
      if (activeRun.status !== 'playing') return;

      if (!activeRun.started) {
        setState((prev) => ({
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...prev.runs[activeLanguage],
              started: true,
            },
          },
        }));
      }

      if (selectedCells.length === 0) {
        setSelectedCells([coord]);
        return;
      }

      if (selectedCells.length === 1) {
        const anchor = selectedCells[0];
        if (anchor.row === coord.row && anchor.col === coord.col) {
          setSelectedCells([]);
          return;
        }

        const lineCells = getLineCells(anchor, coord, activeRun.size);
        if (findMatchingPlacement(activeRun.words, lineCells)) {
          commitSelection(anchor, coord);
          return;
        }

        if (
          Math.abs(coord.row - anchor.row) <= 1 &&
          Math.abs(coord.col - anchor.col) <= 1
        ) {
          setSelectedCells([anchor, coord]);
          return;
        }

        setSelectedCells([]);
        return;
      }

      const first = selectedCells[0];
      const second = selectedCells[1];
      const last = selectedCells[selectedCells.length - 1];
      const stepR = Math.sign(second.row - first.row);
      const stepC = Math.sign(second.col - first.col);

      if (coord.row === last.row && coord.col === last.col) {
        setSelectedCells(selectedCells.slice(0, -1));
        return;
      }

      const existingIdx = selectedCells.findIndex(
        (c) => c.row === coord.row && c.col === coord.col
      );
      if (existingIdx !== -1) {
        setSelectedCells(selectedCells.slice(0, existingIdx + 1));
        return;
      }

      const dr = coord.row - first.row;
      const dc = coord.col - first.col;
      const dist = stepR !== 0 ? dr / stepR : dc / stepC;

      if (
        Number.isInteger(dist) &&
        dist >= selectedCells.length &&
        dist <= 4 &&
        first.row + dist * stepR === coord.row &&
        first.col + dist * stepC === coord.col
      ) {
        if (dist === 4) {
          commitSelection(first, coord);
          return;
        }
        const path = Array.from({ length: dist + 1 }, (_, i) => ({
          row: first.row + i * stepR,
          col: first.col + i * stepC,
        }));
        setSelectedCells(path);
        return;
      }

      setSelectedCells([]);
    },
    [
      activeLanguage,
      activeRun.size,
      activeRun.started,
      activeRun.status,
      activeRun.words,
      commitSelection,
      selectedCells,
    ]
  );

  const nextPuzzle = useCallback(() => {
    setSelectedCells([]);
    setState((prev) => {
      const run = prev.runs[activeLanguage];
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: createFreshWordSearchRun(
            activeLanguage,
            run.currentStreak,
            run.usedAnswers,
            prev.wordCount
          ),
        },
      };
    });
  }, [activeLanguage]);

  const setWordCount = useCallback(
    (nextCount: number) => {
      const clamped = Math.max(
        MIN_WORDSEARCH_WORDS,
        Math.min(MAX_WORDSEARCH_WORDS, Math.round(nextCount))
      );
      setSelectedCells([]);
      setState((prev) => {
        if (clamped === prev.wordCount) return prev;
        const activeCurrent = prev.runs[activeLanguage];
        const otherLang: Language = activeLanguage === 'pt' ? 'en' : 'pt';
        const otherCurrent = prev.runs[otherLang];

        return {
          ...prev,
          wordCount: clamped,
          runs: {
            ...prev.runs,
            [activeLanguage]: createFreshWordSearchRun(
              activeLanguage,
              activeCurrent.currentStreak,
              activeCurrent.usedAnswers,
              clamped
            ),
            [otherLang]: !otherCurrent.started
              ? createFreshWordSearchRun(
                  otherLang,
                  otherCurrent.currentStreak,
                  otherCurrent.usedAnswers,
                  clamped
                )
              : otherCurrent,
          },
        };
      });
    },
    [activeLanguage]
  );

  const resetWordSearchStats = useCallback((langToReset: Language) => {
    setSelectedCells([]);
    setState((prev) => ({
      ...prev,
      runs: {
        ...prev.runs,
        [langToReset]: createFreshWordSearchRun(langToReset, 0, [], prev.wordCount),
      },
      stats: {
        ...prev.stats,
        [langToReset]: createEmptyWordSearchStats(),
      },
    }));
  }, []);

  const shareWordSearchResult = useCallback(
    async (langToShare: Language = activeLanguage) => {
      const text = buildWordSearchShareText(langToShare, state.runs[langToShare]);
      try {
        await navigator.clipboard.writeText(text);
        showToast(messages.copiedResult);
      } catch {
        showToast(messages.copyFailed);
      }
    },
    [activeLanguage, messages.copiedResult, messages.copyFailed, showToast, state.runs]
  );

  return {
    state,
    wordCount: state.wordCount,
    activeRun,
    activeStats,
    selectedCells,
    anchorCell,
    toastMessage,
    setAnchorCell,
    clearSelection,
    commitSelection,
    handleCellClick,
    nextPuzzle,
    setWordCount,
    resetWordSearchStats,
    shareWordSearchResult,
  };
}
