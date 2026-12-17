import type { CSSProperties } from 'react';
import type { CellSlotRef } from '../lib/crossword';
import type { Messages } from '../lib/i18n';
import type {
  CrosswordLanguageStats,
  CrosswordRunState,
  CrosswordSlotState,
  GridCoord,
} from '../types/game';
import { ShareIcon } from './Icons';

interface CrosswordViewProps {
  run: CrosswordRunState;
  stats: CrosswordLanguageStats;
  inspectedSlots: CrosswordSlotState[];
  cellSlotsMap: Map<string, CellSlotRef[]>;
  hoveredCell: GridCoord | null;
  hoveredSlotIndex: number | null;
  shakingSlotIndex: number | null;
  isRevealing: boolean;
  messages: Messages;
  onSelectCell: (row: number, col: number) => void;
  onSelectSlot: (slotIndex: number) => void;
  onHoverCell: (coord: GridCoord | null) => void;
  onHoverSlot: (slotIndex: number | null) => void;
  onNextPuzzle: () => void;
  onNewRun: () => void;
  onShare: () => void;
}

export function CrosswordView({
  run,
  stats,
  inspectedSlots,
  cellSlotsMap,
  hoveredCell,
  hoveredSlotIndex,
  shakingSlotIndex,
  isRevealing,
  messages,
  onSelectCell,
  onSelectSlot,
  onHoverCell,
  onHoverSlot,
  onNextPuzzle,
  onNewRun,
  onShare,
}: CrosswordViewProps) {
  const hoveredSlotIndices = new Set<number>();
  if (hoveredSlotIndex !== null) {
    hoveredSlotIndices.add(hoveredSlotIndex);
  } else if (hoveredCell) {
    const refs = cellSlotsMap.get(`${hoveredCell.row},${hoveredCell.col}`) ?? [];
    for (const r of refs) hoveredSlotIndices.add(r.slotIndex);
  }

  const selectedSlot = run.slots[run.selectedSlotIndex];
  const unsolvedSlots = run.slots.filter((s) => s.status !== 'won');

  const gridStyle = {
    '--cw-rows': run.gridRows,
    '--cw-cols': run.gridCols,
  } as CSSProperties;

  return (
    <div className="crossword-layout">
      <div className="cw-grid-stage">
        <div
          className="cw-grid"
          style={gridStyle}
          role="grid"
          aria-label={messages.modeCrossword}
        >
          {Array.from({ length: run.gridRows }).map((_, rIdx) =>
            Array.from({ length: run.gridCols }).map((__, cIdx) => {
              const key = `${rIdx},${cIdx}`;
              const refs = cellSlotsMap.get(key);
              if (!refs || refs.length === 0) {
                return <div key={key} className="cw-void" aria-hidden="true" />;
              }

              const locked = run.lockedCells[key];
              const selectedRef = refs.find((r) => r.slotIndex === run.selectedSlotIndex);
              const isSelectedWord = Boolean(selectedRef);
              const isHoveredWord = refs.some((r) => hoveredSlotIndices.has(r.slotIndex));
              const isShaking =
                shakingSlotIndex !== null && refs.some((r) => r.slotIndex === shakingSlotIndex);
              const isCursor =
                Boolean(selectedRef) &&
                run.status === 'playing' &&
                selectedSlot?.status === 'playing' &&
                selectedRef?.charIndex === selectedSlot.cursorIndex;

              const startingSlotNums = Array.from(
                new Set(
                  refs
                    .filter((r) => r.charIndex === 0)
                    .map((r) => run.slots[r.slotIndex]?.number)
                    .filter((n): n is number => typeof n === 'number')
                )
              );

              const solvedRef = refs.find((r) => run.slots[r.slotIndex]?.status === 'won');
              const failedRef = refs.find((r) => run.slots[r.slotIndex]?.status === 'failed');
              const draftChar = selectedRef
                ? (selectedSlot?.currentLetters[selectedRef.charIndex] ?? '')
                : '';

              let displayChar = '';
              if (solvedRef) {
                displayChar =
                  run.slots[solvedRef.slotIndex].targetDisplay[solvedRef.charIndex] ?? '';
              } else if (failedRef) {
                displayChar =
                  run.slots[failedRef.slotIndex].targetDisplay[failedRef.charIndex] ?? '';
              } else if (run.status === 'lost') {
                const firstRef = refs[0];
                displayChar =
                  run.slots[firstRef.slotIndex].targetDisplay[firstRef.charIndex] ?? '';
              } else if (draftChar) {
                displayChar = draftChar;
              } else if (locked) {
                displayChar = locked.displayChar;
              }

              const showLockedGreen =
                Boolean(solvedRef) ||
                (Boolean(locked) && (!draftChar || draftChar === locked?.char));

              const classNames = ['cw-cell'];
              if (isSelectedWord) classNames.push('cw-cell--selected');
              if (isHoveredWord && !isSelectedWord) classNames.push('cw-cell--hovered');
              if (showLockedGreen) classNames.push('cw-cell--locked');
              if (failedRef || (run.status === 'lost' && !solvedRef && !locked)) {
                classNames.push('cw-cell--failed');
              }
              if (isCursor) classNames.push('cw-cell--cursor');
              if (isShaking) classNames.push('cw-cell--shake');

              return (
                <button
                  key={key}
                  type="button"
                  className={classNames.join(' ')}
                  data-cw-cell={key}
                  aria-label={`${rIdx + 1},${cIdx + 1}${displayChar ? ` ${displayChar}` : ''}`}
                  onMouseEnter={() => onHoverCell({ row: rIdx, col: cIdx })}
                  onMouseLeave={() => onHoverCell(null)}
                  onClick={() => onSelectCell(rIdx, cIdx)}
                >
                  {startingSlotNums.length > 0 ? (
                    <span className="cw-cell-num">{startingSlotNums[0]}</span>
                  ) : null}
                  <span className="cw-cell-char">{displayChar}</span>
                </button>
              );
            })
          )}
        </div>

        {(run.status === 'won' || run.status === 'lost') && !isRevealing ? (
          <div className="run-banner-backdrop">
            <section className="run-banner" aria-live="polite">
              <div className="run-banner-head">
                <h2 className="run-banner-title">
                  {run.status === 'won' ? messages.crosswordWinTitle : messages.crosswordLossTitle}
                </h2>
                {run.status === 'won' && run.isNewRecord ? (
                  <span className="record-tag">{messages.newRecordBadge}</span>
                ) : null}
              </div>

              <div className="run-banner-body">
                {run.status === 'lost' ? (
                  <div className="secret-reveal">
                    <span className="secret-label">{messages.missedWordsLabel}</span>
                    <div className="timed-missed-words">
                      {unsolvedSlots.map((slot) => (
                        <span key={slot.id} className="timed-missed-chip">
                          #{slot.number} {slot.targetDisplay}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="run-summary-stats">
                  <div className="run-summary-item">
                    <span className="run-summary-label">
                      {run.status === 'won' ? messages.streakLabel : messages.finalStreakLabel}
                    </span>
                    <span className="run-summary-value">{run.currentStreak}</span>
                  </div>
                  <div className="run-summary-item">
                    <span className="run-summary-label">{messages.bestStreakLabel}</span>
                    <span className="run-summary-value">{stats.bestStreak}</span>
                  </div>
                </div>
              </div>

              <div className="run-banner-actions">
                {run.status === 'won' ? (
                  <button type="button" className="btn btn-primary" onClick={onNextPuzzle}>
                    <span>{messages.crosswordNextButton}</span>
                    <span className="key-hint">{messages.enterHint}</span>
                  </button>
                ) : (
                  <>
                    <button type="button" className="btn btn-primary" onClick={onNewRun}>
                      {messages.newRunButton}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={onShare}>
                      <ShareIcon />
                      <span>{messages.shareButton}</span>
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>
        ) : null}
      </div>

      <aside className="cw-history-panel" aria-label={messages.crosswordHoverHint}>
        <div className="cw-slot-pills" role="tablist" aria-label={messages.crosswordProgressLabel}>
          {run.slots.map((slot, idx) => {
            const dirShort = slot.direction === 'across' ? 'H' : 'V';
            const isSelected = idx === run.selectedSlotIndex;
            const statusClass =
              slot.status === 'won'
                ? ' cw-slot-pill--won'
                : slot.status === 'failed'
                  ? ' cw-slot-pill--failed'
                  : '';

            return (
              <button
                key={slot.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`cw-slot-pill${isSelected ? ' cw-slot-pill--selected' : ''}${statusClass}`}
                onMouseEnter={() => onHoverSlot(idx)}
                onMouseLeave={() => onHoverSlot(null)}
                onClick={() => onSelectSlot(idx)}
              >
                <span>
                  #{slot.number}
                  {dirShort}
                </span>
                <span className="cw-slot-pill-tries">{slot.rows.length}/6</span>
              </button>
            );
          })}
        </div>

        <div className="cw-history-cards">
          {inspectedSlots.map((slot) => {
            const dirLabel =
              slot.direction === 'across' ? messages.crosswordAcross : messages.crosswordDown;
            return (
              <div key={slot.id} className="cw-history-card" data-testid={`cw-history-${slot.id}`}>
                <div className="cw-history-title">
                  {messages.crosswordAttemptsTitle(slot.number, dirLabel, slot.rows.length)}
                </div>
                {slot.rows.length === 0 ? (
                  <p className="cw-history-empty">
                    {messages.crosswordNoAttempts} {messages.crosswordHoverHint}.
                  </p>
                ) : (
                  <div className="cw-attempts-list">
                    {slot.rows.map((row, rIdx) => (
                      <div key={rIdx} className="cw-attempt-row">
                        {Array.from({ length: 5 }).map((_, cIdx) => {
                          const letter = row.displayWord[cIdx] ?? '';
                          const st = row.states[cIdx] ?? 'absent';
                          return (
                            <span key={cIdx} className={`cw-mini-tile tile--${st}`}>
                              {letter}
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
