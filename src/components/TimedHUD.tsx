import type { Messages } from '../lib/i18n';
import type { TimedDeltaFeedback, TimedPhase } from '../types/game';

interface TimedHUDProps {
  timeRemainingMs: number;
  phase: TimedPhase;
  stage: number;
  wordsSolved: number;
  wordsFailed: number;
  deltaFeedback: TimedDeltaFeedback | null;
  messages: Messages;
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function TimedHUD({
  timeRemainingMs,
  phase,
  stage,
  wordsSolved,
  wordsFailed,
  deltaFeedback,
  messages,
}: TimedHUDProps) {
  const isLow = timeRemainingMs > 0 && timeRemainingMs <= 20_000;

  return (
    <div className="timed-hud">
      <div className="timed-clock-group">
        <span
          className={`timed-clock${isLow ? ' timed-clock--low' : ''}`}
          aria-label={messages.clockAria}
          data-testid="timed-clock"
        >
          {formatClock(timeRemainingMs)}
        </span>

        {deltaFeedback ? (
          <span
            key={deltaFeedback.id}
            className={`timed-delta${
              deltaFeedback.deltaSeconds >= 0 ? ' timed-delta--plus' : ' timed-delta--minus'
            }`}
          >
            {deltaFeedback.deltaSeconds >= 0
              ? `+${deltaFeedback.deltaSeconds}s`
              : `${deltaFeedback.deltaSeconds}s`}
          </span>
        ) : null}

        {phase === 'ready' ? (
          <span className="timed-ready-hint">{messages.readyHint}</span>
        ) : null}
      </div>

      <div className="timed-metrics">
        <div className="timed-metric">
          <span className="streak-label">{messages.stageLabel}</span>
          <span className="streak-value" data-testid="timed-stage">
            {stage}
          </span>
        </div>
        <div className="timed-metric">
          <span className="streak-label">{messages.solvedLabel}</span>
          <span className="streak-value" data-testid="timed-solved">
            {wordsSolved}
          </span>
        </div>
        <div className="timed-metric">
          <span className="streak-label">{messages.failedLabel}</span>
          <span className="streak-value" data-testid="timed-failed">
            {wordsFailed}
          </span>
        </div>
      </div>
    </div>
  );
}
