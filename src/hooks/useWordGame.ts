import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isValidGuess, pickNextAnswer, resolveDisplayWord } from '../lib/dictionary';
import { evaluateGuess, mergeKeyboardStates } from '../lib/evaluate';
import { MESSAGES } from '../lib/i18n';
import { normalizeKeyInput } from '../lib/normalize';
import { buildShareText } from '../lib/share';
import {
  createEmptyStats,
  loadPersistedGameState,
  savePersistedGameState,
} from '../lib/storage';
import type {
  GuessDistribution,
  Language,
  LanguageRunState,
  PersistedGameState,
  SubmittedRow,
} from '../types/game';

const EMPTY_LETTERS: [string, string, string, string, string] = ['', '', '', '', ''];
const REVEAL_DURATION_MS = 1520;
const SHAKE_DURATION_MS = 450;
const TOAST_DURATION_MS = 2000;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createFreshRun(lang: Language, excludeNormalized?: string): LanguageRunState {
  const picked = pickNextAnswer(lang, [], excludeNormalized);
  return {
    targetDisplay: picked.display,
    targetNormalized: picked.normalized,
    rows: [],
    currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
    cursorIndex: 0,
    status: 'playing',
    currentStreak: 0,
    usedAnswers: [],
    isNewRecord: false,
  };
}

interface UseWordGameOptions {
  isModalOpen: boolean;
  highContrast: boolean;
  enabled?: boolean;
}

export function useWordGame({
  isModalOpen,
  highContrast,
  enabled = true,
}: UseWordGameOptions) {
  const [gameState, setGameState] = useState<PersistedGameState>(() =>
    loadPersistedGameState((lang) => createFreshRun(lang))
  );
  const [revealingRowIndex, setRevealingRowIndex] = useState<number | null>(null);
  const [shakingRowIndex, setShakingRowIndex] = useState<number | null>(null);
  const [bouncingRowIndex, setBouncingRowIndex] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const revealTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeLanguage = gameState.activeLanguage;
  const activeRun = gameState.runs[activeLanguage];
  const activeStats = gameState.stats[activeLanguage];
  const messages = MESSAGES[activeLanguage];
  const isRevealing = revealingRowIndex !== null;

  useEffect(() => {
    savePersistedGameState(gameState);
  }, [gameState]);

  useEffect(() => {
    document.documentElement.lang = activeLanguage === 'pt' ? 'pt-BR' : 'en';
  }, [activeLanguage]);

  const clearTimers = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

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

  const triggerShake = useCallback((rowIndex: number) => {
    setShakingRowIndex(rowIndex);
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => {
      setShakingRowIndex(null);
      shakeTimerRef.current = null;
    }, SHAKE_DURATION_MS);
  }, []);

  const setActiveLanguage = useCallback(
    (lang: Language) => {
      if (lang === activeLanguage) return;
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      setRevealingRowIndex(null);
      setShakingRowIndex(null);
      setBouncingRowIndex(null);
      setToastMessage(null);
      setGameState((prev) => ({
        ...prev,
        activeLanguage: lang,
      }));
    },
    [activeLanguage]
  );

  const selectTile = useCallback(
    (index: number) => {
      if (activeRun.status !== 'playing' || isRevealing) return;
      const clamped = Math.max(0, Math.min(4, index));
      setGameState((prev) => ({
        ...prev,
        runs: {
          ...prev.runs,
          [prev.activeLanguage]: {
            ...prev.runs[prev.activeLanguage],
            cursorIndex: clamped,
          },
        },
      }));
    },
    [activeRun.status, isRevealing]
  );

  const moveCursor = useCallback(
    (delta: -1 | 1) => {
      if (activeRun.status !== 'playing' || isRevealing) return;
      setGameState((prev) => {
        const run = prev.runs[prev.activeLanguage];
        const nextIndex = Math.max(0, Math.min(4, run.cursorIndex + delta));
        if (nextIndex === run.cursorIndex) return prev;
        return {
          ...prev,
          runs: {
            ...prev.runs,
            [prev.activeLanguage]: {
              ...run,
              cursorIndex: nextIndex,
            },
          },
        };
      });
    },
    [activeRun.status, isRevealing]
  );

  const inputLetter = useCallback(
    (rawLetter: string) => {
      if (activeRun.status !== 'playing' || isRevealing) return;
      const letter = normalizeKeyInput(rawLetter);
      if (!letter) return;

      setGameState((prev) => {
        const lang = prev.activeLanguage;
        const run = prev.runs[lang];
        if (run.status !== 'playing') return prev;

        const nextLetters = [...run.currentLetters] as [string, string, string, string, string];
        nextLetters[run.cursorIndex] = letter;

        // Advance cursor to next empty slot to the right, or step right by 1
        let nextCursor = run.cursorIndex;
        let foundEmpty = false;
        for (let i = run.cursorIndex + 1; i < 5; i++) {
          if (nextLetters[i] === '') {
            nextCursor = i;
            foundEmpty = true;
            break;
          }
        }
        if (!foundEmpty && run.cursorIndex < 4) {
          nextCursor = run.cursorIndex + 1;
        }

        return {
          ...prev,
          runs: {
            ...prev.runs,
            [lang]: {
              ...run,
              currentLetters: nextLetters,
              cursorIndex: nextCursor,
            },
          },
        };
      });
    },
    [activeRun.status, isRevealing]
  );

  const backspace = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;

    setGameState((prev) => {
      const lang = prev.activeLanguage;
      const run = prev.runs[lang];
      if (run.status !== 'playing') return prev;

      const nextLetters = [...run.currentLetters] as [string, string, string, string, string];
      let nextCursor = run.cursorIndex;

      if (nextLetters[nextCursor] !== '') {
        nextLetters[nextCursor] = '';
      } else if (nextCursor > 0) {
        nextCursor -= 1;
        nextLetters[nextCursor] = '';
      } else {
        return prev;
      }

      return {
        ...prev,
        runs: {
          ...prev.runs,
          [lang]: {
            ...run,
            currentLetters: nextLetters,
            cursorIndex: nextCursor,
          },
        },
      };
    });
  }, [activeRun.status, isRevealing]);

  const deleteAtCursor = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;

    setGameState((prev) => {
      const lang = prev.activeLanguage;
      const run = prev.runs[lang];
      if (run.status !== 'playing' || run.currentLetters[run.cursorIndex] === '') {
        return prev;
      }
      const nextLetters = [...run.currentLetters] as [string, string, string, string, string];
      nextLetters[run.cursorIndex] = '';
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [lang]: {
            ...run,
            currentLetters: nextLetters,
          },
        },
      };
    });
  }, [activeRun.status, isRevealing]);

  const submitGuess = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;

    const currentRowIndex = activeRun.rows.length;
    if (activeRun.currentLetters.some((ch) => ch === '')) {
      triggerShake(currentRowIndex);
      showToast(messages.notEnoughLetters);
      return;
    }

    const guessNormalized = activeRun.currentLetters.join('');
    if (!isValidGuess(activeLanguage, guessNormalized)) {
      triggerShake(currentRowIndex);
      showToast(messages.notInWordList);
      return;
    }

    const states = evaluateGuess(guessNormalized, activeRun.targetNormalized);
    const displayWord = resolveDisplayWord(
      activeLanguage,
      guessNormalized,
      activeRun.targetNormalized,
      activeRun.targetDisplay
    );
    const newRow: SubmittedRow = {
      guessNormalized,
      displayWord,
      states,
    };

    const isWin = states.every((s) => s === 'correct');
    const nextRows = [...activeRun.rows, newRow];
    const isLoss = !isWin && nextRows.length >= 6;

    setGameState((prev) => {
      const lang = prev.activeLanguage;
      const run = prev.runs[lang];
      const stats = prev.stats[lang];

      let nextStatus = run.status;
      let nextStreak = run.currentStreak;
      let nextIsNewRecord = false;
      let nextStats = stats;

      if (isWin) {
        nextStatus = 'won';
        nextStreak = run.currentStreak + 1;
        nextIsNewRecord = nextStreak > stats.bestStreak;
        const nextDist = [...stats.guessDistribution] as GuessDistribution;
        nextDist[currentRowIndex] += 1;
        nextStats = {
          ...stats,
          bestStreak: Math.max(stats.bestStreak, nextStreak),
          totalSolved: stats.totalSolved + 1,
          guessDistribution: nextDist,
          lastSolvedAttempts: currentRowIndex + 1,
        };
      } else if (isLoss) {
        nextStatus = 'lost';
        nextStats = {
          ...stats,
          totalRunsEnded: stats.totalRunsEnded + 1,
        };
      }

      return {
        ...prev,
        runs: {
          ...prev.runs,
          [lang]: {
            ...run,
            rows: nextRows,
            currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
            cursorIndex: 0,
            status: nextStatus,
            currentStreak: nextStreak,
            isNewRecord: nextIsNewRecord,
          },
        },
        stats: {
          ...prev.stats,
          [lang]: nextStats,
        },
      };
    });

    if (prefersReducedMotion()) {
      setRevealingRowIndex(null);
      if (isWin) {
        setBouncingRowIndex(currentRowIndex);
      }
      return;
    }

    setRevealingRowIndex(currentRowIndex);
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
    }
    revealTimerRef.current = window.setTimeout(() => {
      setRevealingRowIndex(null);
      revealTimerRef.current = null;
      if (isWin) {
        setBouncingRowIndex(currentRowIndex);
      }
    }, REVEAL_DURATION_MS);
  }, [activeLanguage, activeRun, isRevealing, messages, showToast, triggerShake]);

  const nextWord = useCallback(() => {
    if (activeRun.status !== 'won' || isRevealing) return;
    setBouncingRowIndex(null);

    setGameState((prev) => {
      const lang = prev.activeLanguage;
      const run = prev.runs[lang];
      const nextUsed = [...run.usedAnswers, run.targetNormalized];
      const picked = pickNextAnswer(lang, nextUsed, run.targetNormalized);

      return {
        ...prev,
        runs: {
          ...prev.runs,
          [lang]: {
            ...run,
            targetDisplay: picked.display,
            targetNormalized: picked.normalized,
            rows: [],
            currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
            cursorIndex: 0,
            status: 'playing',
            usedAnswers: picked.poolReset ? [] : nextUsed,
            isNewRecord: false,
          },
        },
      };
    });
  }, [activeRun.status, isRevealing]);

  const startNewRun = useCallback(() => {
    if (isRevealing) return;
    setBouncingRowIndex(null);

    setGameState((prev) => {
      const lang = prev.activeLanguage;
      const run = prev.runs[lang];
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [lang]: createFreshRun(lang, run.targetNormalized),
        },
      };
    });
  }, [isRevealing]);

  const handlePrimaryAction = useCallback(() => {
    if (isRevealing) return;
    if (activeRun.status === 'playing') {
      submitGuess();
    } else if (activeRun.status === 'won') {
      nextWord();
    } else if (activeRun.status === 'lost') {
      startNewRun();
    }
  }, [activeRun.status, isRevealing, nextWord, startNewRun, submitGuess]);

  const resetLanguageStats = useCallback(
    (langToReset: Language = activeLanguage) => {
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      setRevealingRowIndex(null);
      setBouncingRowIndex(null);
      setGameState((prev) => {
        const currentTarget = prev.runs[langToReset].targetNormalized;
        return {
          ...prev,
          runs: {
            ...prev.runs,
            [langToReset]: createFreshRun(langToReset, currentTarget),
          },
          stats: {
            ...prev.stats,
            [langToReset]: createEmptyStats(),
          },
        };
      });
      showToast(MESSAGES[activeLanguage].resetSuccessToast);
    },
    [activeLanguage, showToast]
  );

  const shareResult = useCallback(
    async (langToShare: Language = activeLanguage) => {
      const run = gameState.runs[langToShare];
      const text = buildShareText(langToShare, run, highContrast);
      try {
        await navigator.clipboard.writeText(text);
        showToast(messages.copiedResult);
      } catch {
        showToast(messages.copyFailed);
      }
    },
    [activeLanguage, gameState.runs, highContrast, messages, showToast]
  );

  // Physical keyboard support
  useEffect(() => {
    if (!enabled || isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === 'Enter') {
        event.preventDefault();
        handlePrimaryAction();
        return;
      }

      if (event.key === 'Backspace') {
        event.preventDefault();
        backspace();
        return;
      }

      if (event.key === 'Delete') {
        event.preventDefault();
        deleteAtCursor();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        moveCursor(-1);
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        moveCursor(1);
        return;
      }

      if (event.key === ' ') {
        const targetEl = event.target instanceof Element ? event.target : null;
        if (targetEl?.closest('header, .run-banner')) return;
        if (activeRun.status === 'playing') {
          event.preventDefault();
          moveCursor(1);
        }
        return;
      }

      const letter = normalizeKeyInput(event.key);
      if (letter) {
        event.preventDefault();
        inputLetter(letter);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeRun.status,
    backspace,
    deleteAtCursor,
    enabled,
    handlePrimaryAction,
    inputLetter,
    isModalOpen,
    moveCursor,
  ]);

  const keyboardStates = useMemo(() => {
    const committedRows =
      revealingRowIndex === null
        ? activeRun.rows
        : activeRun.rows.slice(0, revealingRowIndex);
    return mergeKeyboardStates(committedRows);
  }, [activeRun.rows, revealingRowIndex]);

  return {
    gameState,
    activeLanguage,
    activeRun,
    activeStats,
    messages,
    keyboardStates,
    revealingRowIndex,
    shakingRowIndex,
    bouncingRowIndex,
    isRevealing,
    toastMessage,
    setActiveLanguage,
    selectTile,
    moveCursor,
    inputLetter,
    backspace,
    submitGuess,
    nextWord,
    startNewRun,
    handlePrimaryAction,
    resetLanguageStats,
    shareResult,
  };
}
