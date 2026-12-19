import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CROSSWORD_WORDS,
  generateCrosswordPuzzle,
  getCellSlotsMap,
  getSlotCells,
  MAX_CROSSWORD_WORDS,
  MIN_CROSSWORD_WORDS,
} from '../lib/crossword';
import { isValidGuess, resolveDisplayWord } from '../lib/dictionary';
import { evaluateGuess, mergeKeyboardStates } from '../lib/evaluate';
import { MESSAGES } from '../lib/i18n';
import { normalizeKeyInput } from '../lib/normalize';
import { buildCrosswordShareText } from '../lib/share';
import {
  createEmptyCrosswordStats,
  loadCrosswordState,
  saveCrosswordState,
} from '../lib/storage';
import type {
  CrosswordRunState,
  CrosswordSlotState,
  GridCoord,
  Language,
  PersistedCrosswordState,
  SubmittedRow,
} from '../types/game';

const EMPTY_LETTERS: [string, string, string, string, string] = ['', '', '', '', ''];
const TOAST_DURATION_MS = 2000;
const SHAKE_DURATION_MS = 420;
const REVEAL_DURATION_MS = 560;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getCellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function createFreshCrosswordRun(
  lang: Language,
  currentStreak = 0,
  usedAnswers: string[] = [],
  wordCount: number = DEFAULT_CROSSWORD_WORDS
): CrosswordRunState {
  const generated = generateCrosswordPuzzle(lang, usedAnswers, wordCount);
  return {
    gridRows: generated.gridRows,
    gridCols: generated.gridCols,
    slots: generated.slots,
    lockedCells: {},
    selectedSlotIndex: 0,
    status: 'playing',
    currentStreak,
    usedAnswers: generated.usedAnswers,
    isNewRecord: false,
  };
}

interface UseCrosswordGameOptions {
  activeLanguage: Language;
  enabled: boolean;
  isModalOpen: boolean;
  highContrast: boolean;
}

export function useCrosswordGame({
  activeLanguage,
  enabled,
  isModalOpen,
  highContrast,
}: UseCrosswordGameOptions) {
  const [state, setState] = useState<PersistedCrosswordState>(() =>
    loadCrosswordState((lang, streak, wordCount) =>
      createFreshCrosswordRun(lang, streak, [], wordCount)
    )
  );
  const [hoveredCell, setHoveredCell] = useState<GridCoord | null>(null);
  const [hoveredSlotIndex, setHoveredSlotIndex] = useState<number | null>(null);
  const [revealingSlotIndex, setRevealingSlotIndex] = useState<number | null>(null);
  const [shakingSlotIndex, setShakingSlotIndex] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const revealTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeRun = state.runs[activeLanguage];
  const activeStats = state.stats[activeLanguage];
  const messages = MESSAGES[activeLanguage];
  const selectedSlot = activeRun.slots[activeRun.selectedSlotIndex] ?? activeRun.slots[0];
  const isRevealing = revealingSlotIndex !== null;

  useEffect(() => {
    saveCrosswordState(state);
  }, [state]);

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

  useEffect(() => {
    setHoveredCell(null);
    setHoveredSlotIndex(null);
    setRevealingSlotIndex(null);
    setShakingSlotIndex(null);
    setToastMessage(null);
  }, [activeLanguage, enabled]);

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

  const triggerShake = useCallback((slotIndex: number) => {
    setShakingSlotIndex(slotIndex);
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    shakeTimerRef.current = window.setTimeout(() => {
      setShakingSlotIndex(null);
      shakeTimerRef.current = null;
    }, SHAKE_DURATION_MS);
  }, []);

  const cellSlotsMap = useMemo(() => getCellSlotsMap(activeRun.slots), [activeRun.slots]);

  const selectSlot = useCallback((slotIndex: number) => {
    setState((prev) => {
      const run = prev.runs[activeLanguage];
      if (!run.slots[slotIndex]) return prev;
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: {
            ...run,
            selectedSlotIndex: slotIndex,
          },
        },
      };
    });
  }, [activeLanguage]);

  const selectCell = useCallback(
    (row: number, col: number) => {
      const refs = cellSlotsMap.get(getCellKey(row, col));
      if (!refs || refs.length === 0) return;

      setState((prev) => {
        const run = prev.runs[activeLanguage];
        const currentRef = refs.find((r) => r.slotIndex === run.selectedSlotIndex);

        let targetRef = refs[0];
        if (refs.length > 1) {
          if (currentRef) {
            const currentSlot = run.slots[currentRef.slotIndex];
            const other = refs.find((r) => r.slotIndex !== run.selectedSlotIndex);
            const shouldToggle =
              currentSlot?.status !== 'playing' || currentSlot.cursorIndex === currentRef.charIndex;
            if (
              shouldToggle &&
              other &&
              (run.slots[other.slotIndex]?.status === 'playing' || run.status !== 'playing')
            ) {
              targetRef = other;
            } else {
              targetRef = currentRef;
            }
          } else {
            const playingRef = refs.find((r) => run.slots[r.slotIndex]?.status === 'playing');
            targetRef = playingRef ?? refs[0];
          }
        } else {
          targetRef = currentRef ?? refs[0];
        }

        const slot = run.slots[targetRef.slotIndex];
        if (!slot) return prev;

        const nextSlots = run.slots.map((s, idx) =>
          idx === targetRef.slotIndex ? { ...s, cursorIndex: targetRef.charIndex } : s
        );

        return {
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...run,
              selectedSlotIndex: targetRef.slotIndex,
              slots: nextSlots,
            },
          },
        };
      });
    },
    [activeLanguage, cellSlotsMap]
  );

  const cycleSlot = useCallback(
    (delta: 1 | -1) => {
      setState((prev) => {
        const run = prev.runs[activeLanguage];
        const count = run.slots.length;
        if (count <= 1) return prev;

        for (let step = 1; step <= count; step++) {
          const candidate = (run.selectedSlotIndex + delta * step + count) % count;
          if (run.slots[candidate]?.status === 'playing' || run.status !== 'playing') {
            return {
              ...prev,
              runs: {
                ...prev.runs,
                [activeLanguage]: {
                  ...run,
                  selectedSlotIndex: candidate,
                },
              },
            };
          }
        }
        return prev;
      });
    },
    [activeLanguage]
  );

  const moveCursor = useCallback(
    (delta: -1 | 1) => {
      if (activeRun.status !== 'playing' || isRevealing) return;
      setState((prev) => {
        const run = prev.runs[activeLanguage];
        const slot = run.slots[run.selectedSlotIndex];
        if (!slot || slot.status !== 'playing') return prev;

        const nextCursor = Math.max(0, Math.min(4, slot.cursorIndex + delta));
        if (nextCursor === slot.cursorIndex) return prev;

        const nextSlots = run.slots.map((s, idx) =>
          idx === run.selectedSlotIndex ? { ...s, cursorIndex: nextCursor } : s
        );
        return {
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...run,
              slots: nextSlots,
            },
          },
        };
      });
    },
    [activeLanguage, activeRun.status, isRevealing]
  );

  const inputLetter = useCallback(
    (rawLetter: string) => {
      if (activeRun.status !== 'playing' || isRevealing) return;
      const letter = normalizeKeyInput(rawLetter);
      if (!letter) return;

      const activeSlotIndex = activeRun.selectedSlotIndex;
      const activeSlot = activeRun.slots[activeSlotIndex];
      if (!activeSlot || activeSlot.status !== 'playing') return;

      const activeCells = getSlotCells(activeSlot);
      const lockedAtCursor =
        activeRun.lockedCells[
          getCellKey(activeCells[activeSlot.cursorIndex].row, activeCells[activeSlot.cursorIndex].col)
        ];
      if (lockedAtCursor && letter !== lockedAtCursor.char) {
        triggerShake(activeSlotIndex);
        showToast(
          messages.crosswordLockedLetter(lockedAtCursor.displayChar, activeSlot.cursorIndex + 1)
        );
        return;
      }

      setState((prev) => {
        const run = prev.runs[activeLanguage];
        const slot = run.slots[run.selectedSlotIndex];
        if (run.status !== 'playing' || !slot || slot.status !== 'playing') return prev;

        const cells = getSlotCells(slot);
        const currentLocked =
          run.lockedCells[getCellKey(cells[slot.cursorIndex].row, cells[slot.cursorIndex].col)];
        if (currentLocked && letter !== currentLocked.char) return prev;

        const nextLetters = [...slot.currentLetters] as [string, string, string, string, string];
        nextLetters[slot.cursorIndex] = letter;

        let nextCursor = slot.cursorIndex;
        let foundEmpty = false;
        for (let i = slot.cursorIndex + 1; i < 5; i++) {
          if (nextLetters[i] === '') {
            nextCursor = i;
            foundEmpty = true;
            break;
          }
        }
        if (!foundEmpty && slot.cursorIndex < 4) {
          nextCursor = slot.cursorIndex + 1;
        }

        const nextSlots = run.slots.map((s, idx) =>
          idx === run.selectedSlotIndex
            ? { ...s, currentLetters: nextLetters, cursorIndex: nextCursor }
            : s
        );

        return {
          ...prev,
          runs: {
            ...prev.runs,
            [activeLanguage]: {
              ...run,
              slots: nextSlots,
            },
          },
        };
      });
    },
    [
      activeLanguage,
      activeRun.lockedCells,
      activeRun.selectedSlotIndex,
      activeRun.slots,
      activeRun.status,
      isRevealing,
      messages,
      showToast,
      triggerShake,
    ]
  );

  const backspace = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;

    setState((prev) => {
      const run = prev.runs[activeLanguage];
      const slot = run.slots[run.selectedSlotIndex];
      if (run.status !== 'playing' || !slot || slot.status !== 'playing') return prev;

      const cells = getSlotCells(slot);
      const isLockedAt = (idx: number) =>
        Boolean(run.lockedCells[getCellKey(cells[idx].row, cells[idx].col)]);

      const nextLetters = [...slot.currentLetters] as [string, string, string, string, string];
      let nextCursor = slot.cursorIndex;
      let changed = false;

      if (!isLockedAt(nextCursor) && nextLetters[nextCursor] !== '') {
        nextLetters[nextCursor] = '';
        changed = true;
      } else {
        if (isLockedAt(nextCursor) && nextLetters[nextCursor] !== '') {
          nextLetters[nextCursor] = '';
          changed = true;
        }

        let prevUnlocked = -1;
        for (let i = nextCursor - 1; i >= 0; i--) {
          if (isLockedAt(i)) {
            if (nextLetters[i] !== '') {
              nextLetters[i] = '';
              changed = true;
            }
          } else {
            prevUnlocked = i;
            break;
          }
        }

        if (prevUnlocked >= 0) {
          nextCursor = prevUnlocked;
          nextLetters[nextCursor] = '';
          changed = true;
        }
      }

      if (!changed) return prev;

      const nextSlots = run.slots.map((s, idx) =>
        idx === run.selectedSlotIndex
          ? { ...s, currentLetters: nextLetters, cursorIndex: nextCursor }
          : s
      );

      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: {
            ...run,
            slots: nextSlots,
          },
        },
      };
    });
  }, [activeLanguage, activeRun.status, isRevealing]);

  const deleteAtCursor = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;
    setState((prev) => {
      const run = prev.runs[activeLanguage];
      const slot = run.slots[run.selectedSlotIndex];
      if (run.status !== 'playing' || !slot || slot.status !== 'playing') return prev;
      if (slot.currentLetters[slot.cursorIndex] === '') return prev;

      const nextLetters = [...slot.currentLetters] as [string, string, string, string, string];
      nextLetters[slot.cursorIndex] = '';
      const nextSlots = run.slots.map((s, idx) =>
        idx === run.selectedSlotIndex ? { ...s, currentLetters: nextLetters } : s
      );
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: {
            ...run,
            slots: nextSlots,
          },
        },
      };
    });
  }, [activeLanguage, activeRun.status, isRevealing]);

  const submitGuess = useCallback(() => {
    if (activeRun.status !== 'playing' || isRevealing) return;
    const slotIndex = activeRun.selectedSlotIndex;
    const slot = activeRun.slots[slotIndex];
    if (!slot || slot.status !== 'playing') return;

    const cells = getSlotCells(slot);
    const effectiveLetters = slot.currentLetters.map((ch, i) => {
      if (ch) return ch;
      const locked = activeRun.lockedCells[getCellKey(cells[i].row, cells[i].col)];
      return locked?.char ?? '';
    });

    if (effectiveLetters.some((ch) => ch === '')) {
      triggerShake(slotIndex);
      showToast(messages.notEnoughLetters);
      return;
    }

    for (let i = 0; i < 5; i++) {
      const locked = activeRun.lockedCells[getCellKey(cells[i].row, cells[i].col)];
      if (locked && effectiveLetters[i] !== locked.char) {
        triggerShake(slotIndex);
        showToast(messages.crosswordLockedLetter(locked.displayChar, i + 1));
        return;
      }
    }

    const guessNormalized = effectiveLetters.join('');
    if (!isValidGuess(activeLanguage, guessNormalized)) {
      triggerShake(slotIndex);
      showToast(messages.notInWordList);
      return;
    }

    const states = evaluateGuess(guessNormalized, slot.targetNormalized);
    const displayWord = resolveDisplayWord(
      activeLanguage,
      guessNormalized,
      slot.targetNormalized,
      slot.targetDisplay
    );
    const newRow: SubmittedRow = {
      guessNormalized,
      displayWord,
      states,
    };

    const isWin = states.every((s) => s === 'correct');
    const nextRows = [...slot.rows, newRow];
    const isFail = !isWin && nextRows.length >= 6;

    setState((prev) => {
      const run = prev.runs[activeLanguage];
      const stats = prev.stats[activeLanguage];
      const targetSlot = run.slots[slotIndex];
      if (!targetSlot) return prev;

      const nextLocked = { ...run.lockedCells };
      const targetCells = getSlotCells(targetSlot);
      for (let i = 0; i < 5; i++) {
        if (states[i] === 'correct') {
          const key = getCellKey(targetCells[i].row, targetCells[i].col);
          nextLocked[key] = {
            char: guessNormalized[i],
            displayChar: displayWord[i] ?? guessNormalized[i],
          };
        }
      }

      const nextSlots = run.slots.map((s, idx) => {
        if (idx === slotIndex) {
          const nextStatus = isWin
            ? ('won' as const)
            : isFail
              ? ('failed' as const)
              : ('playing' as const);
          return {
            ...s,
            rows: nextRows,
            currentLetters: [...EMPTY_LETTERS] as [string, string, string, string, string],
            cursorIndex: 0,
            status: nextStatus,
          };
        }

        if (s.status !== 'playing') return s;
        const otherCells = getSlotCells(s);
        let clearedAny = false;
        const sanitizedLetters = s.currentLetters.map((ch, i) => {
          const locked = nextLocked[getCellKey(otherCells[i].row, otherCells[i].col)];
          if (ch !== '' && locked && ch !== locked.char) {
            clearedAny = true;
            return '';
          }
          return ch;
        }) as [string, string, string, string, string];

        return clearedAny ? { ...s, currentLetters: sanitizedLetters } : s;
      });

      const allWon = nextSlots.every((s) => s.status === 'won');
      const nextPuzzleStatus = allWon ? ('won' as const) : isFail ? ('lost' as const) : ('playing' as const);

      let nextSelected = run.selectedSlotIndex;
      if (isWin && !allWon) {
        const nextAfter = nextSlots.findIndex(
          (s, idx) => idx > slotIndex && s.status === 'playing'
        );
        const nextAny =
          nextAfter !== -1 ? nextAfter : nextSlots.findIndex((s) => s.status === 'playing');
        if (nextAny !== -1) nextSelected = nextAny;
      }

      let nextStreak = run.currentStreak;
      let nextIsNewRecord = false;
      let nextStats = stats;

      if (isWin) {
        nextStats = {
          ...nextStats,
          totalWordsSolved: nextStats.totalWordsSolved + 1,
        };
      }

      if (allWon) {
        nextStreak = run.currentStreak + 1;
        nextIsNewRecord = nextStreak > stats.bestStreak;
        nextStats = {
          ...nextStats,
          bestStreak: Math.max(stats.bestStreak, nextStreak),
          totalPuzzlesSolved: nextStats.totalPuzzlesSolved + 1,
        };
      }

      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: {
            ...run,
            slots: nextSlots,
            lockedCells: nextLocked,
            selectedSlotIndex: nextSelected,
            status: nextPuzzleStatus,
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

    if (!prefersReducedMotion()) {
      setRevealingSlotIndex(slotIndex);
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
      }
      revealTimerRef.current = window.setTimeout(() => {
        setRevealingSlotIndex(null);
        revealTimerRef.current = null;
      }, REVEAL_DURATION_MS);
    }
  }, [
    activeLanguage,
    activeRun.lockedCells,
    activeRun.selectedSlotIndex,
    activeRun.slots,
    activeRun.status,
    isRevealing,
    messages,
    showToast,
    triggerShake,
  ]);

  const nextPuzzle = useCallback(() => {
    if (activeRun.status !== 'won' || isRevealing) return;
    setState((prev) => {
      const run = prev.runs[activeLanguage];
      return {
        ...prev,
        runs: {
          ...prev.runs,
          [activeLanguage]: createFreshCrosswordRun(
            activeLanguage,
            run.currentStreak,
            run.usedAnswers,
            prev.wordCount
          ),
        },
      };
    });
  }, [activeLanguage, activeRun.status, isRevealing]);

  const startNewRun = useCallback(() => {
    if (isRevealing) return;
    setState((prev) => ({
      ...prev,
      runs: {
        ...prev.runs,
        [activeLanguage]: createFreshCrosswordRun(activeLanguage, 0, [], prev.wordCount),
      },
    }));
  }, [activeLanguage, isRevealing]);

  const setWordCount = useCallback(
    (nextCount: number) => {
      if (isRevealing) return;
      const clamped = Math.max(
        MIN_CROSSWORD_WORDS,
        Math.min(MAX_CROSSWORD_WORDS, Math.round(nextCount))
      );

      setState((prev) => {
        if (clamped === prev.wordCount) return prev;
        const activeCurrent = prev.runs[activeLanguage];
        const canKeepStreak =
          activeCurrent.status === 'won' ||
          (activeCurrent.status === 'playing' &&
            activeCurrent.slots.every((s) => s.rows.length === 0));
        const nextStreak = canKeepStreak ? activeCurrent.currentStreak : 0;

        const otherLang: Language = activeLanguage === 'pt' ? 'en' : 'pt';
        const otherCurrent = prev.runs[otherLang];
        const otherUntouched =
          otherCurrent.status === 'playing' &&
          otherCurrent.slots.every((s) => s.rows.length === 0);

        return {
          ...prev,
          wordCount: clamped,
          runs: {
            ...prev.runs,
            [activeLanguage]: createFreshCrosswordRun(
              activeLanguage,
              nextStreak,
              activeCurrent.usedAnswers,
              clamped
            ),
            [otherLang]: otherUntouched
              ? createFreshCrosswordRun(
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
    [activeLanguage, isRevealing]
  );

  const handlePrimaryAction = useCallback(() => {
    if (isRevealing) return;
    if (activeRun.status === 'playing') {
      submitGuess();
    } else if (activeRun.status === 'won') {
      nextPuzzle();
    } else if (activeRun.status === 'lost') {
      startNewRun();
    }
  }, [activeRun.status, isRevealing, nextPuzzle, startNewRun, submitGuess]);

  const resetCrosswordStats = useCallback(
    (langToReset: Language) => {
      setState((prev) => ({
        ...prev,
        runs: {
          ...prev.runs,
          [langToReset]: createFreshCrosswordRun(langToReset, 0, [], prev.wordCount),
        },
        stats: {
          ...prev.stats,
          [langToReset]: createEmptyCrosswordStats(),
        },
      }));
    },
    []
  );

  const shareCrosswordResult = useCallback(
    async (langToShare: Language = activeLanguage) => {
      const text = buildCrosswordShareText(langToShare, state.runs[langToShare], highContrast);
      try {
        await navigator.clipboard.writeText(text);
        showToast(messages.copiedResult);
      } catch {
        showToast(messages.copyFailed);
      }
    },
    [activeLanguage, highContrast, messages.copiedResult, messages.copyFailed, showToast, state.runs]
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

      if (event.key === 'Tab') {
        event.preventDefault();
        cycleSlot(event.shiftKey ? -1 : 1);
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
        if (targetEl?.closest('header, .mode-nav, .mode-hud, .run-banner')) return;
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
    cycleSlot,
    deleteAtCursor,
    enabled,
    handlePrimaryAction,
    inputLetter,
    isModalOpen,
    moveCursor,
  ]);

  const keyboardStates = useMemo(() => {
    if (!selectedSlot) return {};
    const rows =
      revealingSlotIndex === activeRun.selectedSlotIndex
        ? selectedSlot.rows.slice(0, -1)
        : selectedSlot.rows;
    return mergeKeyboardStates(rows);
  }, [activeRun.selectedSlotIndex, revealingSlotIndex, selectedSlot]);

  // Slots inspected in the Attempt History panel (hovered cell/slot on desktop, else selected slot)
  const inspectedSlots = useMemo(() => {
    if (hoveredSlotIndex !== null && activeRun.slots[hoveredSlotIndex]) {
      return [activeRun.slots[hoveredSlotIndex]];
    }
    if (hoveredCell) {
      const refs = cellSlotsMap.get(getCellKey(hoveredCell.row, hoveredCell.col));
      if (refs && refs.length > 0) {
        const sortedRefs = [...refs].sort((a, b) =>
          a.slotIndex === activeRun.selectedSlotIndex
            ? -1
            : b.slotIndex === activeRun.selectedSlotIndex
              ? 1
              : a.slotIndex - b.slotIndex
        );
        return sortedRefs
          .map((r) => activeRun.slots[r.slotIndex])
          .filter((s): s is CrosswordSlotState => Boolean(s));
      }
    }
    return selectedSlot ? [selectedSlot] : [];
  }, [activeRun.selectedSlotIndex, activeRun.slots, cellSlotsMap, hoveredCell, hoveredSlotIndex, selectedSlot]);

  return {
    state,
    wordCount: state.wordCount,
    activeRun,
    activeStats,
    selectedSlot,
    inspectedSlots,
    cellSlotsMap,
    keyboardStates,
    hoveredCell,
    hoveredSlotIndex,
    revealingSlotIndex,
    shakingSlotIndex,
    isRevealing,
    toastMessage,
    setHoveredCell,
    setHoveredSlotIndex,
    selectSlot,
    selectCell,
    cycleSlot,
    moveCursor,
    inputLetter,
    backspace,
    nextPuzzle,
    startNewRun,
    setWordCount,
    handlePrimaryAction,
    resetCrosswordStats,
    shareCrosswordResult,
  };
}
