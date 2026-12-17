import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import type { Messages } from '../lib/i18n';
import { findMatchingPlacement, getLineCells } from '../lib/wordsearch';
import type {
  GridCoord,
  WordSearchLanguageStats,
  WordSearchRunState,
} from '../types/game';
import { ShareIcon } from './Icons';

interface WordSearchViewProps {
  run: WordSearchRunState;
  stats: WordSearchLanguageStats;
  selectedCells: GridCoord[];
  messages: Messages;
  onCellClick: (coord: GridCoord) => void;
  onCommitDrag: (start: GridCoord, end: GridCoord) => 'found' | 'miss';
  onClearSelection: () => void;
  onNextPuzzle: () => void;
  onShare: () => void;
}

export function formatStopwatch(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function readCoordFromPoint(clientX: number, clientY: number): GridCoord | null {
  if (typeof document.elementFromPoint !== 'function') return null;
  const el = document.elementFromPoint(clientX, clientY);
  const cellBtn = el?.closest<HTMLElement>('[data-ws-row][data-ws-col]');
  if (!cellBtn) return null;
  const row = Number(cellBtn.dataset.wsRow);
  const col = Number(cellBtn.dataset.wsCol);
  if (Number.isNaN(row) || Number.isNaN(col)) return null;
  return { row, col };
}

export function WordSearchView({
  run,
  stats,
  selectedCells,
  messages,
  onCellClick,
  onCommitDrag,
  onClearSelection,
  onNextPuzzle,
  onShare,
}: WordSearchViewProps) {
  const [dragStart, setDragStart] = useState<GridCoord | null>(null);
  const [dragEnd, setDragEnd] = useState<GridCoord | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<GridCoord | null>(null);

  const dragStartRef = useRef<GridCoord | null>(null);
  const dragEndRef = useRef<GridCoord | null>(null);
  const didDragMoveRef = useRef(false);

  const anchorCell = selectedCells[0] ?? null;

  const resetDragState = useCallback(() => {
    dragStartRef.current = null;
    dragEndRef.current = null;
    didDragMoveRef.current = false;
    setDragStart(null);
    setDragEnd(null);
    setIsDragging(false);
  }, []);

  const handleDragMove = useCallback(
    (clientX: number, clientY: number) => {
      const start = dragStartRef.current;
      if (!start) return;

      const coord = readCoordFromPoint(clientX, clientY);
      if (!coord) return;

      if (coord.row !== start.row || coord.col !== start.col) {
        if (!didDragMoveRef.current) {
          didDragMoveRef.current = true;
          setIsDragging(true);
          if (selectedCells.length > 0) {
            onClearSelection();
          }
        }
      }

      dragEndRef.current = coord;
      setDragEnd(coord);

      if (didDragMoveRef.current) {
        const line = getLineCells(start, coord, run.size);
        if (findMatchingPlacement(run.words, line)) {
          resetDragState();
          onCommitDrag(start, coord);
        }
      }
    },
    [onClearSelection, onCommitDrag, resetDragState, run.size, run.words, selectedCells.length]
  );

  const handleDragEnd = useCallback(() => {
    const start = dragStartRef.current;
    if (!start) return;

    const end = dragEndRef.current ?? start;
    const dragged = didDragMoveRef.current;
    resetDragState();

    if (dragged) {
      onCommitDrag(start, end);
    } else {
      onCellClick(start);
    }
  }, [onCellClick, onCommitDrag, resetDragState]);

  useEffect(() => {
    if (dragStart === null) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      handleDragMove(e.clientX, e.clientY);
    };
    const onWindowPointerUp = () => {
      handleDragEnd();
    };
    const onWindowPointerCancel = () => {
      resetDragState();
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerUp);
    window.addEventListener('pointercancel', onWindowPointerCancel);

    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      window.removeEventListener('pointercancel', onWindowPointerCancel);
    };
  }, [dragStart, handleDragEnd, handleDragMove, resetDragState]);

  const previewKeys = new Set<string>();
  if (isDragging && dragStart && dragEnd) {
    for (const c of getLineCells(dragStart, dragEnd, run.size)) {
      previewKeys.add(`${c.row},${c.col}`);
    }
  } else if (!isDragging && selectedCells.length > 0) {
    for (const c of selectedCells) {
      previewKeys.add(`${c.row},${c.col}`);
    }
  }

  const hoverPreviewKeys = new Set<string>();
  if (!isDragging && selectedCells.length > 0 && hoveredCell) {
    let candidateCells: GridCoord[] = [];
    if (selectedCells.length === 1) {
      candidateCells = getLineCells(selectedCells[0], hoveredCell, run.size);
    } else {
      const first = selectedCells[0];
      const second = selectedCells[1];
      const stepR = Math.sign(second.row - first.row);
      const stepC = Math.sign(second.col - first.col);
      const dr = hoveredCell.row - first.row;
      const dc = hoveredCell.col - first.col;
      const dist = stepR !== 0 ? dr / stepR : dc / stepC;

      if (
        Number.isInteger(dist) &&
        dist >= selectedCells.length &&
        dist <= 4 &&
        first.row + dist * stepR === hoveredCell.row &&
        first.col + dist * stepC === hoveredCell.col
      ) {
        candidateCells = Array.from({ length: dist + 1 }, (_, i) => ({
          row: first.row + i * stepR,
          col: first.col + i * stepC,
        }));
      }
    }

    for (const c of candidateCells) {
      const k = `${c.row},${c.col}`;
      if (!previewKeys.has(k)) {
        hoverPreviewKeys.add(k);
      }
    }
  }

  const foundCellMap = new Map<string, number>();
  for (const word of run.words) {
    if (!word.found) continue;
    for (const c of word.cells) {
      const k = `${c.row},${c.col}`;
      if (!foundCellMap.has(k)) {
        foundCellMap.set(k, word.colorIndex);
      }
    }
  }

  const gridStyle = {
    '--ws-size': run.size,
  } as CSSProperties;

  return (
    <div className="wordsearch-layout">
      <div className="ws-grid-stage">
        <div
          className="ws-grid"
          style={gridStyle}
          role="grid"
          aria-label={messages.modeWordSearch}
          onMouseLeave={() => setHoveredCell(null)}
          onPointerMove={(e) => handleDragMove(e.clientX, e.clientY)}
          onPointerUp={handleDragEnd}
          onPointerCancel={resetDragState}
        >
          {run.grid.map((rowArr, rIdx) =>
            rowArr.map((letter, cIdx) => {
              const key = `${rIdx},${cIdx}`;
              const foundColor = foundCellMap.get(key);
              const isPreview = previewKeys.has(key);
              const isHoverPreview = hoverPreviewKeys.has(key);
              const isAnchor =
                !isDragging &&
                anchorCell !== null &&
                anchorCell.row === rIdx &&
                anchorCell.col === cIdx;

              const classes = ['ws-cell'];
              if (foundColor !== undefined) {
                classes.push('ws-cell--found', `ws-color-${foundColor % 16}`);
              }
              if (isPreview) classes.push('ws-cell--preview');
              if (isHoverPreview) classes.push('ws-cell--hover-preview');
              if (isAnchor) classes.push('ws-cell--anchor');

              return (
                <button
                  key={key}
                  type="button"
                  className={classes.join(' ')}
                  data-ws-row={rIdx}
                  data-ws-col={cIdx}
                  aria-label={`${letter.toUpperCase()} (${rIdx + 1},${cIdx + 1})`}
                  onMouseEnter={() => setHoveredCell({ row: rIdx, col: cIdx })}
                  onPointerDown={(e) => {
                    if (run.status !== 'playing') return;
                    if (e.pointerType === 'mouse' && e.button !== 0) return;
                    try {
                      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // Ignore synthetic or unsupported pointer capture errors
                    }
                    const startCoord = { row: rIdx, col: cIdx };
                    didDragMoveRef.current = false;
                    dragStartRef.current = startCoord;
                    dragEndRef.current = startCoord;
                    setIsDragging(false);
                    setDragStart(startCoord);
                    setDragEnd(startCoord);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onCellClick({ row: rIdx, col: cIdx });
                    }
                  }}
                >
                  {letter}
                </button>
              );
            })
          )}
        </div>

        {run.status === 'won' ? (
          <div className="run-banner-backdrop">
            <section className="run-banner" aria-live="polite">
              <div className="run-banner-head">
                <h2 className="run-banner-title">{messages.wordSearchWinTitle}</h2>
                {run.isNewRecord ? (
                  <span className="record-tag">{messages.newRecordBadge}</span>
                ) : null}
              </div>

              <div className="run-banner-body">
                <div className="run-summary-stats">
                  <div className="run-summary-item">
                    <span className="run-summary-label">{messages.wordSearchTimeLabel}</span>
                    <span className="run-summary-value">{formatStopwatch(run.elapsedMs)}</span>
                  </div>
                  <div className="run-summary-item">
                    <span className="run-summary-label">{messages.streakLabel}</span>
                    <span className="run-summary-value">{run.currentStreak}</span>
                  </div>
                  <div className="run-summary-item">
                    <span className="run-summary-label">{messages.bestStreakLabel}</span>
                    <span className="run-summary-value">{stats.bestStreak}</span>
                  </div>
                </div>
              </div>

              <div className="run-banner-actions">
                <button type="button" className="btn btn-primary" onClick={onNextPuzzle}>
                  {messages.wordSearchNextButton}
                </button>
                <button type="button" className="btn btn-secondary" onClick={onShare}>
                  <ShareIcon />
                  <span>{messages.shareButton}</span>
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </div>

      <aside className="ws-word-bank" aria-label={messages.wordSearchFoundLabel}>
        <div className="ws-bank-hint">{messages.wordSearchHint}</div>
        <div className="ws-word-list">
          {run.words.map((word) => (
            <div
              key={word.id}
              className={`ws-word-chip${word.found ? ` ws-word-chip--found ws-color-${word.colorIndex % 16}` : ''}`}
            >
              <span>{word.displayWord}</span>
              {word.found ? <span aria-hidden="true">✓</span> : null}
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}
