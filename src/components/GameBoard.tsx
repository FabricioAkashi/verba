import type { CSSProperties } from 'react';
import type { Messages } from '../lib/i18n';
import type { RoundStatus, SubmittedRow, TimedBoardStatus } from '../types/game';

interface GameBoardProps {
  rows: SubmittedRow[];
  currentLetters: [string, string, string, string, string];
  cursorIndex: number;
  status: RoundStatus | TimedBoardStatus;
  revealingRowIndex: number | null;
  shakingRowIndex: number | null;
  bouncingRowIndex: number | null;
  messages: Messages;
  onSelectTile: (index: number) => void;
  compact?: boolean;
  fastFlip?: boolean;
  isFocused?: boolean;
}

const ROW_INDICES = [0, 1, 2, 3, 4, 5];
const COL_INDICES = [0, 1, 2, 3, 4];

export function GameBoard({
  rows,
  currentLetters,
  cursorIndex,
  status,
  revealingRowIndex,
  shakingRowIndex,
  bouncingRowIndex,
  messages,
  onSelectTile,
  compact = false,
  fastFlip = false,
  isFocused = true,
}: GameBoardProps) {
  const activeRowIndex = rows.length;
  const gridClass = compact ? 'board-grid board-grid--compact' : 'board-grid';
  const flipClass = fastFlip ? ' tile--flip-fast' : ' tile--flip';

  return (
    <div className={gridClass} role="region" aria-label="Game board">
      {ROW_INDICES.map((rowIndex) => {
        const submittedRow = rows[rowIndex];
        const isActiveRow = status === 'playing' && rowIndex === activeRowIndex;
        const isShaking = shakingRowIndex === rowIndex;
        const isRevealingRow = revealingRowIndex === rowIndex;
        const isBouncingRow = bouncingRowIndex === rowIndex;

        return (
          <div
            key={rowIndex}
            className={`board-row${isShaking ? ' board-row--shake' : ''}`}
            data-row-index={rowIndex}
          >
            {COL_INDICES.map((colIndex) => {
              const colStyle = { '--col-index': colIndex } as CSSProperties;

              if (submittedRow) {
                const letter = submittedRow.displayWord[colIndex] ?? '';
                const state = submittedRow.states[colIndex] ?? 'absent';
                const animClass = isRevealingRow
                  ? flipClass
                  : isBouncingRow
                    ? ' tile--bounce'
                    : '';

                return (
                  <div
                    key={colIndex}
                    className={`tile tile--${state}${animClass}`}
                    style={colStyle}
                    data-state={state}
                  >
                    {letter}
                  </div>
                );
              }

              if (isActiveRow) {
                const letter = currentLetters[colIndex] ?? '';
                const isCursor = isFocused && colIndex === cursorIndex;
                const filledClass = letter ? ' tile--filled' : '';
                const cursorClass = isCursor ? ' tile--cursor' : '';

                return (
                  <button
                    key={colIndex}
                    type="button"
                    className={`tile tile--interactive${filledClass}${cursorClass}`}
                    aria-label={messages.tileAria(colIndex, letter)}
                    aria-current={isCursor ? 'step' : undefined}
                    data-active-col={colIndex}
                    onClick={() => onSelectTile(colIndex)}
                  >
                    {letter}
                  </button>
                );
              }

              return <div key={colIndex} className="tile" aria-hidden="true" />;
            })}
          </div>
        );
      })}
    </div>
  );
}
