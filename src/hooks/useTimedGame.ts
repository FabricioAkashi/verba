import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isValidGuess, pickNextAnswer, resolveDisplayWord } from '../lib/dictionary';
import { evaluateGuess, mergeKeyboardStates } from '../lib/evaluate';
import { MESSAGES } from '../lib/i18n';
import { normalizeKeyInput } from '../lib/normalize';
import { buildTimedShareText } from '../lib/share';
import { createEmptyTimedStats, loadTimedStats, saveTimedStats } from '../lib/storage';
import type {
  Language,
  PersistedTimedStats,
  SubmittedRow,
  TimedBoardState,
  TimedDeltaFeedback,
  TimedRunState,
} from '../types/game';

export const TIMED_INITIAL_MS = 120_000;
export const TIMED_WIN_BONUS_MS = 45_000;
export const TIMED_FAIL_PENALTY_MS = 20_000;
export const TIMED_REVEAL_MS = 560;

const SHAKE_DURATION_MS = 420;
const TOAST_DURATION_MS = 1800;
const DELTA_DURATION_MS = 1100;
const EMPTY_LETTERS: [string, string, string, string, string] = ['', '', '', '', ''];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getStageBoardCount(stage: number): number {
  return Math.min(6, Math.max(1, stage));
}

export function getWordWinBonusMs(stage: number): number {
  if (stage < 6) return TIMED_WIN_BONUS_MS;
  return (50 + (stage - 5) * 5) * 1000;
}

function createStageBoards(
  lang: Language,
  stage: number,
  initialUsedAnswers: string[]
): { boards: TimedBoardState[]; usedAnswers: string[] } {
  const count = getStageBoardCount(stage);
  const boards: TimedBoardState[] = [];
  let used = [...initialUsedAnswers];

  for (let i = 0; i < count; i++) {
    const picked = pickNextAnswer(lang, used);
    if (picked.poolReset) {
      used = [picked.normalized];
    } else {
      used.push(picked.normalized);
    }

    boards.push({
      id: `s${stage}-b${i}-${picked.normalized}`,
      targetDisplay: picked.display,
      targetNormalized: picked.normalized,
      rows: [],
      currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
      cursorIndex: 0,
      status: 'playing',
    });
  }

  return { boards, usedAnswers: used };
}

export function createFreshTimedRun(lang: Language): TimedRunState {
  const { boards, usedAnswers } = createStageBoards(lang, 1, []);
  return {
    stage: 1,
    boards,
    completedStages: [],
    focusedBoardIndex: 0,
    phase: 'ready',
    timeRemainingMs: TIMED_INITIAL_MS,
    wordsSolved: 0,
    wordsFailed: 0,
    stageWordsSolved: 0,
    usedAnswers,
    lossReason: null,
    isNewRecord: false,
  };
}

interface UseTimedGameOptions {
  activeLanguage: Language;
  enabled: boolean;
  isModalOpen: boolean;
  highContrast: boolean;
}

export function useTimedGame({
  activeLanguage,
  enabled,
  isModalOpen,
  highContrast,
}: UseTimedGameOptions) {
  const [timedStats, setTimedStats] = useState<PersistedTimedStats>(() => loadTimedStats());
  const [run, setRun] = useState<TimedRunState>(() => createFreshTimedRun(activeLanguage));
  const [revealingRows, setRevealingRows] = useState<Record<number, number>>({});
  const [shakingBoard, setShakingBoard] = useState<{
    boardIndex: number;
    rowIndex: number;
  } | null>(null);
  const [deltaFeedback, setDeltaFeedback] = useState<TimedDeltaFeedback | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const revealTimersRef = useRef<Record<number, number>>({});
  const shakeTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const deltaTimerRef = useRef<number | null>(null);
  const deltaIdRef = useRef(0);
  const lastTickRef = useRef<number>(Date.now());
  const recordedGameOverRef = useRef(false);
  const timedStatsRef = useRef(timedStats);
  timedStatsRef.current = timedStats;

  const messages = MESSAGES[activeLanguage];
  const activeStats = timedStats[activeLanguage];

  useEffect(() => {
    saveTimedStats(timedStats);
  }, [timedStats]);

  const clearAllTimers = useCallback(() => {
    for (const timerId of Object.values(revealTimersRef.current)) {
      window.clearTimeout(timerId);
    }
    revealTimersRef.current = {};

    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (deltaTimerRef.current !== null) {
      window.clearTimeout(deltaTimerRef.current);
      deltaTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Reset in-memory timed run when mode is disabled or language switches (anti-pause)
  useEffect(() => {
    clearAllTimers();
    setRevealingRows({});
    setShakingBoard(null);
    setDeltaFeedback(null);
    setToastMessage(null);
    setRun(createFreshTimedRun(activeLanguage));
  }, [activeLanguage, enabled, clearAllTimers]);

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

  const triggerShake = useCallback((boardIndex: number, rowIndex: number) => {
    setShakingBoard({ boardIndex, rowIndex });
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => {
      setShakingBoard(null);
      shakeTimerRef.current = null;
    }, SHAKE_DURATION_MS);
  }, []);

  const triggerDelta = useCallback((deltaSeconds: number, boardIndex: number) => {
    deltaIdRef.current += 1;
    setDeltaFeedback({ id: deltaIdRef.current, deltaSeconds, boardIndex });
    if (deltaTimerRef.current !== null) {
      window.clearTimeout(deltaTimerRef.current);
    }
    deltaTimerRef.current = window.setTimeout(() => {
      setDeltaFeedback(null);
      deltaTimerRef.current = null;
    }, DELTA_DURATION_MS);
  }, []);

  const recordRunEnded = useCallback(
    (lang: Language, stageReached: number, wordsSolved: number) => {
      setTimedStats((prev) => {
        const s = prev[lang];
        return {
          ...prev,
          [lang]: {
            ...s,
            bestWords: Math.max(s.bestWords, wordsSolved),
            bestStage: Math.max(s.bestStage, stageReached),
            totalRunsPlayed: s.totalRunsPlayed + 1,
          },
        };
      });
    },
    []
  );

  // Record run ended once when transitioning into game_over (timeout or all_failed)
  useEffect(() => {
    if (run.phase === 'game_over') {
      if (!recordedGameOverRef.current) {
        recordedGameOverRef.current = true;
        recordRunEnded(activeLanguage, run.stage, run.wordsSolved);
      }
    } else {
      recordedGameOverRef.current = false;
    }
  }, [activeLanguage, recordRunEnded, run.phase, run.stage, run.wordsSolved]);

  // Wall-clock countdown interval (runs when active & playing; does NOT pause on modals)
  useEffect(() => {
    if (!enabled || run.phase !== 'playing') return;

    lastTickRef.current = Date.now();

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const elapsed = now - lastTickRef.current;
      lastTickRef.current = now;
      if (elapsed <= 0) return;

      setRun((prev) => {
        if (prev.phase !== 'playing') return prev;
        const nextTimeMs = Math.max(0, prev.timeRemainingMs - elapsed);
        if (nextTimeMs <= 0) {
          const unfinishedCount = prev.boards.filter((b) => b.status === 'playing').length;
          return {
            ...prev,
            timeRemainingMs: 0,
            wordsFailed: prev.wordsFailed + unfinishedCount,
            phase: 'game_over',
            lossReason: 'timeout',
          };
        }
        return {
          ...prev,
          timeRemainingMs: nextTimeMs,
        };
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [enabled, run.phase]);

  const focusBoard = useCallback((index: number) => {
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const target = prev.boards[index];
      if (!target) return prev;
      return {
        ...prev,
        phase: prev.phase === 'ready' ? 'playing' : prev.phase,
        focusedBoardIndex: index,
      };
    });
  }, []);

  const cycleBoard = useCallback((delta: 1 | -1) => {
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const count = prev.boards.length;
      if (count <= 1) return prev;

      for (let step = 1; step <= count; step++) {
        const candidate = (prev.focusedBoardIndex + delta * step + count) % count;
        if (prev.boards[candidate]?.status === 'playing') {
          return {
            ...prev,
            phase: prev.phase === 'ready' ? 'playing' : prev.phase,
            focusedBoardIndex: candidate,
          };
        }
      }
      return prev;
    });
  }, []);

  const selectTile = useCallback((boardIndex: number, colIndex: number) => {
    const clampedCol = Math.max(0, Math.min(4, colIndex));
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const target = prev.boards[boardIndex];
      if (!target || target.status !== 'playing') return prev;

      const nextBoards = prev.boards.map((board, idx) =>
        idx === boardIndex ? { ...board, cursorIndex: clampedCol } : board
      );

      return {
        ...prev,
        phase: prev.phase === 'ready' ? 'playing' : prev.phase,
        focusedBoardIndex: boardIndex,
        boards: nextBoards,
      };
    });
  }, []);

  const moveCursor = useCallback((delta: -1 | 1) => {
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const board = prev.boards[prev.focusedBoardIndex];
      if (!board || board.status !== 'playing') return prev;

      const nextCursor = Math.max(0, Math.min(4, board.cursorIndex + delta));
      if (nextCursor === board.cursorIndex) return prev;

      const nextBoards = prev.boards.map((b, idx) =>
        idx === prev.focusedBoardIndex ? { ...b, cursorIndex: nextCursor } : b
      );
      return { ...prev, boards: nextBoards };
    });
  }, []);

  const inputLetter = useCallback((rawLetter: string) => {
    const letter = normalizeKeyInput(rawLetter);
    if (!letter) return;

    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const board = prev.boards[prev.focusedBoardIndex];
      if (!board || board.status !== 'playing') return prev;

      const nextLetters = [...board.currentLetters] as [string, string, string, string, string];
      nextLetters[board.cursorIndex] = letter;

      let nextCursor = board.cursorIndex;
      let foundEmpty = false;
      for (let i = board.cursorIndex + 1; i < 5; i++) {
        if (nextLetters[i] === '') {
          nextCursor = i;
          foundEmpty = true;
          break;
        }
      }
      if (!foundEmpty && board.cursorIndex < 4) {
        nextCursor = board.cursorIndex + 1;
      }

      const nextBoards = prev.boards.map((b, idx) =>
        idx === prev.focusedBoardIndex
          ? { ...b, currentLetters: nextLetters, cursorIndex: nextCursor }
          : b
      );

      return {
        ...prev,
        phase: prev.phase === 'ready' ? 'playing' : prev.phase,
        boards: nextBoards,
      };
    });
  }, []);

  const backspace = useCallback(() => {
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const board = prev.boards[prev.focusedBoardIndex];
      if (!board || board.status !== 'playing') return prev;

      const nextLetters = [...board.currentLetters] as [string, string, string, string, string];
      let nextCursor = board.cursorIndex;

      if (nextLetters[nextCursor] !== '') {
        nextLetters[nextCursor] = '';
      } else if (nextCursor > 0) {
        nextCursor -= 1;
        nextLetters[nextCursor] = '';
      } else {
        return prev;
      }

      const nextBoards = prev.boards.map((b, idx) =>
        idx === prev.focusedBoardIndex
          ? { ...b, currentLetters: nextLetters, cursorIndex: nextCursor }
          : b
      );
      return { ...prev, boards: nextBoards };
    });
  }, []);

  const deleteAtCursor = useCallback(() => {
    setRun((prev) => {
      if (prev.phase !== 'ready' && prev.phase !== 'playing') return prev;
      const board = prev.boards[prev.focusedBoardIndex];
      if (!board || board.status !== 'playing') return prev;
      if (board.currentLetters[board.cursorIndex] === '') return prev;

      const nextLetters = [...board.currentLetters] as [string, string, string, string, string];
      nextLetters[board.cursorIndex] = '';

      const nextBoards = prev.boards.map((b, idx) =>
        idx === prev.focusedBoardIndex ? { ...b, currentLetters: nextLetters } : b
      );
      return { ...prev, boards: nextBoards };
    });
  }, []);

  const submitGuess = useCallback(() => {
    const boardIndex = run.focusedBoardIndex;
    const board = run.boards[boardIndex];
    if (run.phase !== 'ready' && run.phase !== 'playing') return;
    if (!board || board.status !== 'playing') return;
    if (revealingRows[boardIndex] !== undefined) return;

    const currentRowIndex = board.rows.length;
    if (board.currentLetters.some((ch) => ch === '')) {
      triggerShake(boardIndex, currentRowIndex);
      showToast(messages.notEnoughLetters);
      return;
    }

    const guessNormalized = board.currentLetters.join('');
    if (!isValidGuess(activeLanguage, guessNormalized)) {
      triggerShake(boardIndex, currentRowIndex);
      showToast(messages.notInWordList);
      return;
    }

    const states = evaluateGuess(guessNormalized, board.targetNormalized);
    const displayWord = resolveDisplayWord(
      activeLanguage,
      guessNormalized,
      board.targetNormalized,
      board.targetDisplay
    );
    const newRow: SubmittedRow = {
      guessNormalized,
      displayWord,
      states,
    };

    const isWin = states.every((s) => s === 'correct');
    const nextRows = [...board.rows, newRow];
    const isFail = !isWin && nextRows.length >= 6;

    const nextBoards = run.boards.map((b, idx) => {
      if (idx !== boardIndex) return b;
      return {
        ...b,
        rows: nextRows,
        currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
        cursorIndex: 0,
        status: isWin ? ('won' as const) : isFail ? ('failed' as const) : ('playing' as const),
      };
    });

    // Find next active playing board if current board finished
    let nextFocused = run.focusedBoardIndex;
    if (isWin || isFail) {
      const nextPlayingAfter = nextBoards.findIndex(
        (b, idx) => idx > boardIndex && b.status === 'playing'
      );
      const nextPlayingAny =
        nextPlayingAfter !== -1
          ? nextPlayingAfter
          : nextBoards.findIndex((b) => b.status === 'playing');
      if (nextPlayingAny !== -1) {
        nextFocused = nextPlayingAny;
      }
    }

    const anyPlayingLeft = nextBoards.some((b) => b.status === 'playing');
    const nextWordsSolved = isWin ? run.wordsSolved + 1 : run.wordsSolved;
    let nextWordsFailed = isFail ? run.wordsFailed + 1 : run.wordsFailed;
    const nextStageWordsSolved = isWin ? run.stageWordsSolved + 1 : run.stageWordsSolved;

    let nextTimeMs = run.timeRemainingMs;
    if (isWin) {
      const winBonusMs = getWordWinBonusMs(run.stage);
      nextTimeMs += winBonusMs;
      triggerDelta(winBonusMs / 1000, boardIndex);
    } else if (isFail) {
      nextTimeMs = Math.max(0, nextTimeMs - TIMED_FAIL_PENALTY_MS);
      triggerDelta(-(TIMED_FAIL_PENALTY_MS / 1000), boardIndex);
    }

    let nextPhase: TimedRunState['phase'] = 'playing';
    let nextLossReason: TimedRunState['lossReason'] = null;

    if (isFail && nextTimeMs <= 0) {
      nextPhase = 'game_over';
      nextLossReason = 'timeout';
      nextWordsFailed += nextBoards.filter((b) => b.status === 'playing').length;
    } else if (!anyPlayingLeft) {
      if (nextStageWordsSolved === 0) {
        nextPhase = 'game_over';
        nextLossReason = 'all_failed';
      } else {
        nextPhase = 'stage_clear';
      }
    }

    const currentLangStats = timedStatsRef.current[activeLanguage];
    const nextIsNewRecord =
      run.isNewRecord || (isWin && nextWordsSolved > currentLangStats.bestWords);

    setRun((prev) => ({
      ...prev,
      boards: nextBoards,
      focusedBoardIndex: nextFocused,
      phase: nextPhase,
      timeRemainingMs: nextTimeMs,
      wordsSolved: nextWordsSolved,
      wordsFailed: nextWordsFailed,
      stageWordsSolved: nextStageWordsSolved,
      lossReason: nextLossReason,
      isNewRecord: nextIsNewRecord,
    }));

    if (isWin) {
      setTimedStats((prev) => {
        const s = prev[activeLanguage];
        return {
          ...prev,
          [activeLanguage]: {
            ...s,
            bestWords: Math.max(s.bestWords, nextWordsSolved),
            bestStage: Math.max(s.bestStage, run.stage),
            totalWordsSolved: s.totalWordsSolved + 1,
          },
        };
      });
    }

    if (!prefersReducedMotion()) {
      setRevealingRows((prev) => ({ ...prev, [boardIndex]: currentRowIndex }));
      if (revealTimersRef.current[boardIndex] !== undefined) {
        window.clearTimeout(revealTimersRef.current[boardIndex]);
      }
      revealTimersRef.current[boardIndex] = window.setTimeout(() => {
        setRevealingRows((prev) => {
          const next = { ...prev };
          delete next[boardIndex];
          return next;
        });
        delete revealTimersRef.current[boardIndex];
      }, TIMED_REVEAL_MS);
    }
  }, [
    activeLanguage,
    messages.notEnoughLetters,
    messages.notInWordList,
    revealingRows,
    run,
    showToast,
    triggerDelta,
    triggerShake,
  ]);

  const nextStage = useCallback(() => {
    if (run.phase !== 'stage_clear') return;
    if (Object.keys(revealingRows).length > 0) return;

    const nextStageNumber = run.stage + 1;
    const { boards, usedAnswers } = createStageBoards(
      activeLanguage,
      nextStageNumber,
      run.usedAnswers
    );

    if (deltaTimerRef.current !== null) {
      window.clearTimeout(deltaTimerRef.current);
      deltaTimerRef.current = null;
    }
    setDeltaFeedback(null);

    setRun((prev) => ({
      ...prev,
      stage: nextStageNumber,
      completedStages: [
        ...prev.completedStages,
        { stage: prev.stage, boards: prev.boards },
      ],
      boards,
      focusedBoardIndex: 0,
      phase: 'playing',
      stageWordsSolved: 0,
      usedAnswers,
    }));
  }, [activeLanguage, revealingRows, run.phase, run.stage, run.usedAnswers]);

  const startNewTimedRun = useCallback(() => {
    clearAllTimers();
    setRevealingRows({});
    setShakingBoard(null);
    setDeltaFeedback(null);
    setToastMessage(null);
    setRun(createFreshTimedRun(activeLanguage));
  }, [activeLanguage, clearAllTimers]);

  const handlePrimaryAction = useCallback(() => {
    if (run.phase === 'ready' || run.phase === 'playing') {
      submitGuess();
    } else if (run.phase === 'stage_clear') {
      nextStage();
    } else if (run.phase === 'game_over') {
      startNewTimedRun();
    }
  }, [nextStage, run.phase, startNewTimedRun, submitGuess]);

  const resetTimedStats = useCallback(
    (langToReset: Language = activeLanguage) => {
      setTimedStats((prev) => ({
        ...prev,
        [langToReset]: createEmptyTimedStats(),
      }));
      if (langToReset === activeLanguage) {
        startNewTimedRun();
      }
    },
    [activeLanguage, startNewTimedRun]
  );

  const shareTimedResult = useCallback(async () => {
    const text = buildTimedShareText(activeLanguage, run, highContrast);
    try {
      await navigator.clipboard.writeText(text);
      showToast(messages.copiedResult);
    } catch {
      showToast(messages.copyFailed);
    }
  }, [activeLanguage, highContrast, messages.copiedResult, messages.copyFailed, run, showToast]);

  // Physical keyboard support for Timed Mode
  useEffect(() => {
    if (!enabled || isModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === 'Enter') {
        event.preventDefault();
        handlePrimaryAction();
        return;
      }

      if (event.key === 'Tab') {
        if (
          run.boards.length > 1 &&
          (run.phase === 'ready' || run.phase === 'playing')
        ) {
          event.preventDefault();
          cycleBoard(event.shiftKey ? -1 : 1);
        }
        return;
      }

      if (
        event.key >= '1' &&
        event.key <= '6' &&
        run.boards.length > 1 &&
        (run.phase === 'ready' || run.phase === 'playing')
      ) {
        const idx = Number(event.key) - 1;
        if (run.boards[idx]?.status === 'playing') {
          event.preventDefault();
          focusBoard(idx);
        }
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
        if (targetEl?.closest('header, .run-banner, .timed-hud')) return;
        if (run.phase === 'ready' || run.phase === 'playing') {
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
    backspace,
    cycleBoard,
    deleteAtCursor,
    enabled,
    focusBoard,
    handlePrimaryAction,
    inputLetter,
    isModalOpen,
    moveCursor,
    run.boards,
    run.phase,
  ]);

  const focusedKeyboardStates = useMemo(() => {
    const board = run.boards[run.focusedBoardIndex];
    if (!board) return {};
    const revealingIdx = revealingRows[run.focusedBoardIndex];
    const committedRows =
      revealingIdx === undefined ? board.rows : board.rows.slice(0, revealingIdx);
    return mergeKeyboardStates(committedRows);
  }, [revealingRows, run.boards, run.focusedBoardIndex]);

  const isAnyBoardRevealing = Object.keys(revealingRows).length > 0;

  return {
    run,
    timedStats,
    activeStats,
    messages,
    focusedKeyboardStates,
    revealingRows,
    shakingBoard,
    deltaFeedback,
    toastMessage,
    isAnyBoardRevealing,
    focusBoard,
    cycleBoard,
    selectTile,
    moveCursor,
    inputLetter,
    backspace,
    submitGuess,
    nextStage,
    startNewTimedRun,
    handlePrimaryAction,
    resetTimedStats,
    shareTimedResult,
  };
}
