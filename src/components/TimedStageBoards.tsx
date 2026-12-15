import type { Messages } from '../lib/i18n';
import type { TimedBoardState } from '../types/game';
import { GameBoard } from './GameBoard';

interface TimedStageBoardsProps {
  boards: TimedBoardState[];
  focusedBoardIndex: number;
  revealingRows: Record<number, number>;
  shakingBoard: { boardIndex: number; rowIndex: number } | null;
  messages: Messages;
  onFocusBoard: (index: number) => void;
  onSelectTile: (boardIndex: number, colIndex: number) => void;
}

const MINI_ROWS = [0, 1, 2, 3, 4, 5];
const MINI_COLS = [0, 1, 2, 3, 4];

export function TimedStageBoards({
  boards,
  focusedBoardIndex,
  revealingRows,
  shakingBoard,
  messages,
  onFocusBoard,
  onSelectTile,
}: TimedStageBoardsProps) {
  const isMulti = boards.length > 1;

  return (
    <div className="timed-stage-container">
      {isMulti ? (
        <div className="timed-mini-bar" role="tablist" aria-label={messages.switchBoardHint}>
          {boards.map((board, index) => {
            const isFocused = index === focusedBoardIndex;
            const statusClass =
              board.status === 'won'
                ? ' mini-board-btn--won'
                : board.status === 'failed'
                  ? ' mini-board-btn--failed'
                  : '';

            return (
              <button
                key={board.id}
                type="button"
                role="tab"
                aria-selected={isFocused}
                aria-label={messages.boardLabel(index + 1)}
                className={`mini-board-btn${isFocused ? ' mini-board-btn--focused' : ''}${statusClass}`}
                onClick={() => onFocusBoard(index)}
              >
                <span className="mini-board-index">#{index + 1}</span>
                <div className="mini-board-grid" aria-hidden="true">
                  {MINI_ROWS.map((rIdx) => {
                    const row = board.rows[rIdx];
                    return (
                      <div key={rIdx} className="mini-board-row">
                        {MINI_COLS.map((cIdx) => {
                          const cellState = row?.states[cIdx];
                          const cellClass = cellState ? ` mini-cell--${cellState}` : '';
                          return <span key={cIdx} className={`mini-cell${cellClass}`} />;
                        })}
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="timed-boards-grid" data-board-count={boards.length}>
        {boards.map((board, index) => {
          const isFocused = index === focusedBoardIndex;
          const cardStateClass =
            board.status === 'won'
              ? ' timed-board-card--won'
              : board.status === 'failed'
                ? ' timed-board-card--failed'
                : '';

          return (
            <div
              key={board.id}
              className={`timed-board-card${isFocused ? ' timed-board-card--focused' : ''}${cardStateClass}`}
              data-board-index={index}
              onMouseDown={() => {
                if (board.status === 'playing' && !isFocused) {
                  onFocusBoard(index);
                }
              }}
            >
              {isMulti || board.status === 'failed' ? (
                <button
                  type="button"
                  className="timed-board-head"
                  onClick={() => onFocusBoard(index)}
                  aria-pressed={isFocused}
                >
                  <span className="timed-board-label">{messages.boardLabel(index + 1)}</span>
                  {board.status === 'failed' ? (
                    <span className="timed-board-reveal">{board.targetDisplay}</span>
                  ) : board.status === 'won' ? (
                    <span className="timed-board-badge timed-board-badge--won">✓</span>
                  ) : isMulti && index === 0 ? (
                    <span className="timed-board-shortcut">{messages.switchBoardHint}</span>
                  ) : null}
                </button>
              ) : null}

              <div className="timed-board-body">
                <GameBoard
                  rows={board.rows}
                  currentLetters={board.currentLetters}
                  cursorIndex={board.cursorIndex}
                  status={board.status}
                  revealingRowIndex={revealingRows[index] ?? null}
                  shakingRowIndex={
                    shakingBoard && shakingBoard.boardIndex === index
                      ? shakingBoard.rowIndex
                      : null
                  }
                  bouncingRowIndex={null}
                  messages={messages}
                  onSelectTile={(col) => onSelectTile(index, col)}
                  compact={isMulti}
                  fastFlip
                  isFocused={isFocused}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
