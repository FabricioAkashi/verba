import type { Messages } from '../lib/i18n';
import type { LanguageRunState, LanguageStats } from '../types/game';
import { ShareIcon } from './Icons';

interface RunBannerProps {
  run: LanguageRunState;
  stats: LanguageStats;
  isRevealing: boolean;
  messages: Messages;
  onNextWord: () => void;
  onNewRun: () => void;
  onShare: () => void;
}

export function RunBanner({
  run,
  stats,
  isRevealing,
  messages,
  onNextWord,
  onNewRun,
  onShare,
}: RunBannerProps) {
  if (run.status === 'playing' || isRevealing) {
    return null;
  }

  const isWin = run.status === 'won';

  return (
    <div className="run-banner-backdrop">
      <section className="run-banner" aria-live="polite">
        <div className="run-banner-head">
          <h2 className="run-banner-title">
            {isWin ? messages.winTitle : messages.lossTitle}
          </h2>
          {isWin && run.isNewRecord ? (
            <span className="record-tag">{messages.newRecordBadge}</span>
          ) : null}
        </div>

        <div className="run-banner-body">
          <div className="secret-reveal">
            <span className="secret-label">{messages.secretWordLabel}</span>
            <span className="secret-word" data-testid="banner-target-word">
              {run.targetDisplay}
            </span>
          </div>

          <div className="run-summary-stats">
            <div className="run-summary-item">
              <span className="run-summary-label">
                {isWin ? messages.streakLabel : messages.finalStreakLabel}
              </span>
              <span className="run-summary-value" data-testid="banner-streak">
                {run.currentStreak}
              </span>
            </div>
            <div className="run-summary-item">
              <span className="run-summary-label">{messages.bestStreakLabel}</span>
              <span className="run-summary-value">{stats.bestStreak}</span>
            </div>
          </div>
        </div>

        <div className="run-banner-actions">
          {isWin ? (
            <button type="button" className="btn btn-primary" onClick={onNextWord}>
              <span>{messages.nextWordButton}</span>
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
  );
}
