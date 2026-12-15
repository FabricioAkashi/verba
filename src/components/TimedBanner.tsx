import { getStageBoardCount, getWordWinBonusMs } from '../hooks/useTimedGame';
import type { Messages } from '../lib/i18n';
import type { TimedRunState } from '../types/game';
import { ShareIcon } from './Icons';
import { formatClock } from './TimedHUD';

interface TimedBannerProps {
  run: TimedRunState;
  isRevealing: boolean;
  messages: Messages;
  onNextStage: () => void;
  onNewRun: () => void;
  onShare: () => void;
  onViewResults: () => void;
}

export function TimedBanner({
  run,
  isRevealing,
  messages,
  onNextStage,
  onNewRun,
  onShare,
  onViewResults,
}: TimedBannerProps) {
  if ((run.phase !== 'stage_clear' && run.phase !== 'game_over') || isRevealing) {
    return null;
  }

  const isStageClear = run.phase === 'stage_clear';
  const nextStageNum = run.stage + 1;
  const nextCount = getStageBoardCount(nextStageNum);
  const nextBonusSeconds = getWordWinBonusMs(nextStageNum) / 1000;
  const unsolvedBoards = run.boards.filter((b) => b.status !== 'won');

  return (
    <div className="run-banner-backdrop">
      <section className="run-banner" aria-live="polite">
        <div className="run-banner-head">
          <h2 className="run-banner-title">
            {isStageClear
              ? messages.stageClearTitle(run.stage)
              : run.lossReason === 'all_failed'
                ? messages.allFailedTitle
                : messages.timeoutTitle}
          </h2>
          {!isStageClear && run.isNewRecord ? (
            <span className="record-tag">{messages.newRecordBadge}</span>
          ) : null}
        </div>

        <div className="run-banner-body">
          {isStageClear ? (
            <div className="secret-reveal">
              <span className="secret-label">{messages.timeRemainingLabel}</span>
              <span className="secret-word">{formatClock(run.timeRemainingMs)}</span>
              <span className="timed-next-preview">
                {messages.nextStagePreview(nextStageNum, nextCount, nextBonusSeconds)}
              </span>
            </div>
          ) : (
            <div className="secret-reveal">
              <span className="secret-label">{messages.missedWordsLabel}</span>
              <div className="timed-missed-words">
                {unsolvedBoards.map((board) => (
                  <span key={board.id} className="timed-missed-chip">
                    {board.targetDisplay}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="run-summary-stats">
            <div className="run-summary-item">
              <span className="run-summary-label">{messages.wordsSolvedLabel}</span>
              <span className="run-summary-value">{run.wordsSolved}</span>
            </div>
            <div className="run-summary-item">
              <span className="run-summary-label">{messages.wordsFailedLabel}</span>
              <span className="run-summary-value">{run.wordsFailed}</span>
            </div>
            {!isStageClear ? (
              <div className="run-summary-item">
                <span className="run-summary-label">{messages.stageReachedLabel}</span>
                <span className="run-summary-value">{run.stage}</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="run-banner-actions">
          {isStageClear ? (
            <button type="button" className="btn btn-primary" onClick={onNextStage}>
              <span>{messages.nextStageButton}</span>
              <span className="key-hint">{messages.enterHint}</span>
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={onNewRun}>
                {messages.newRunButton}
              </button>
              <button type="button" className="btn btn-secondary" onClick={onViewResults}>
                {messages.viewResultsButton}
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
  );
}
