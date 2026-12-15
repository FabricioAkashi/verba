import type { Messages } from '../lib/i18n';
import type { TimedBoardState, TimedRunState, TimedStageRecord } from '../types/game';
import { Modal } from './Modal';

interface TimedRunReviewModalProps {
  run: TimedRunState;
  messages: Messages;
  onClose: () => void;
}

const REVIEW_ROWS = [0, 1, 2, 3, 4, 5];
const REVIEW_COLS = [0, 1, 2, 3, 4];

function getBoardOutcome(board: TimedBoardState, messages: Messages) {
  if (board.status === 'won') {
    return { label: messages.reviewStatusWon, variant: 'won' as const };
  }
  if (board.status === 'failed') {
    return { label: messages.reviewStatusFailed, variant: 'failed' as const };
  }
  return { label: messages.reviewStatusTimeout, variant: 'timeout' as const };
}

export function TimedRunReviewModal({
  run,
  messages,
  onClose,
}: TimedRunReviewModalProps) {
  const allStages: TimedStageRecord[] = [
    ...run.completedStages,
    { stage: run.stage, boards: run.boards },
  ];

  return (
    <Modal
      title={messages.reviewModalTitle}
      closeLabel={messages.closeAria}
      onClose={onClose}
      wide
    >
      <div className="review-summary">
        <div className="stat-cell">
          <span className="stat-number">{run.wordsSolved}</span>
          <span className="stat-label">{messages.wordsSolvedLabel}</span>
        </div>
        <div className="stat-cell">
          <span className="stat-number">{run.wordsFailed}</span>
          <span className="stat-label">{messages.wordsFailedLabel}</span>
        </div>
        <div className="stat-cell">
          <span className="stat-number">{run.stage}</span>
          <span className="stat-label">{messages.stageReachedLabel}</span>
        </div>
      </div>

      <div className="review-stages-list">
        {allStages.map((stageRecord) => (
          <section key={stageRecord.stage} className="review-stage">
            <h3 className="section-heading">{messages.reviewStageHeading(stageRecord.stage)}</h3>
            <div className="review-boards-grid">
              {stageRecord.boards.map((board, index) => {
                const outcome = getBoardOutcome(board, messages);
                return (
                  <article key={board.id} className="review-board-card">
                    <div className="review-board-head">
                      <span className="review-board-word">
                        #{index + 1} · {board.targetDisplay}
                      </span>
                      <span className={`review-status-pill review-status-pill--${outcome.variant}`}>
                        {outcome.label}
                      </span>
                    </div>

                    <div className="review-grid" aria-label={board.targetDisplay}>
                      {REVIEW_ROWS.map((rIdx) => {
                        const row = board.rows[rIdx];
                        return (
                          <div key={rIdx} className="review-row">
                            {REVIEW_COLS.map((cIdx) => {
                              const letter = row ? (row.displayWord[cIdx] ?? '') : '';
                              const state = row ? row.states[cIdx] : 'empty';
                              const stateClass =
                                state && state !== 'empty' ? ` tile--${state}` : '';

                              return (
                                <span key={cIdx} className={`review-tile${stateClass}`}>
                                  {letter}
                                </span>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
