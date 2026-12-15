import { useState } from 'react';
import { formatAverageGuesses, type Messages } from '../lib/i18n';
import type {
  GameMode,
  Language,
  LanguageRunState,
  LanguageStats,
  PersistedTimedStats,
  TimedRunState,
} from '../types/game';
import { ShareIcon } from './Icons';
import { Modal } from './Modal';

interface StatsModalProps {
  activeMode: GameMode;
  activeLanguage: Language;
  runs: Record<Language, LanguageRunState>;
  stats: Record<Language, LanguageStats>;
  timedRun: TimedRunState;
  timedStats: PersistedTimedStats;
  messages: Messages;
  onShareClassic: (lang: Language) => void;
  onShareTimed: () => void;
  onClose: () => void;
}

export function StatsModal({
  activeMode,
  activeLanguage,
  runs,
  stats,
  timedRun,
  timedStats,
  messages,
  onShareClassic,
  onShareTimed,
  onClose,
}: StatsModalProps) {
  const [tabMode, setTabMode] = useState<GameMode>(activeMode);
  const [tabLang, setTabLang] = useState<Language>(activeLanguage);
  const currentRun = runs[tabLang];
  const currentStats = stats[tabLang];
  const currentTimedStats = timedStats[tabLang];
  const maxBucket = Math.max(1, ...currentStats.guessDistribution);

  return (
    <Modal title={messages.statsModalTitle} closeLabel={messages.closeAria} onClose={onClose}>
      <div className="modal-tabs" role="tablist" aria-label={messages.modeLabel}>
        <button
          type="button"
          role="tab"
          aria-selected={tabMode === 'classic'}
          className="modal-tab"
          onClick={() => setTabMode('classic')}
        >
          {messages.modeClassic}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tabMode === 'timed'}
          className="modal-tab"
          onClick={() => setTabMode('timed')}
        >
          {messages.modeTimed}
        </button>
      </div>

      <div className="modal-tabs" role="tablist" aria-label={messages.languageLabel}>
        <button
          type="button"
          role="tab"
          aria-selected={tabLang === 'pt'}
          className="modal-tab"
          onClick={() => setTabLang('pt')}
        >
          {messages.tabPt}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tabLang === 'en'}
          className="modal-tab"
          onClick={() => setTabLang('en')}
        >
          {messages.tabEn}
        </button>
      </div>

      {tabMode === 'classic' ? (
        <>
          <div className="stats-grid">
            <div className="stat-cell">
              <span className="stat-number">{currentRun.currentStreak}</span>
              <span className="stat-label">{messages.currentStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentStats.bestStreak}</span>
              <span className="stat-label">{messages.bestStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentStats.totalSolved}</span>
              <span className="stat-label">{messages.totalSolvedStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{formatAverageGuesses(currentStats)}</span>
              <span className="stat-label">{messages.avgAttemptsStat}</span>
            </div>
          </div>

          <div>
            <h3 className="section-heading">{messages.distributionTitle}</h3>
            {currentStats.totalSolved === 0 ? (
              <p className="empty-note">{messages.distributionEmpty}</p>
            ) : (
              <div className="dist-list">
                {currentStats.guessDistribution.map((count, index) => {
                  const attemptNumber = index + 1;
                  const widthPercent =
                    count === 0 ? 8 : Math.max(12, Math.round((count / maxBucket) * 100));
                  const isHighlighted = currentStats.lastSolvedAttempts === attemptNumber;

                  return (
                    <div key={attemptNumber} className="dist-row">
                      <span className="dist-attempt">{attemptNumber}</span>
                      <div className="dist-bar-track">
                        <div
                          className={`dist-bar${isHighlighted ? ' dist-bar--highlight' : ''}`}
                          style={{ width: `${widthPercent}%` }}
                        >
                          {count}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {currentRun.rows.length > 0 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onShareClassic(tabLang)}
            >
              <ShareIcon />
              <span>{messages.shareButton}</span>
            </button>
          ) : null}
        </>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-cell">
              <span className="stat-number">{currentTimedStats.bestWords}</span>
              <span className="stat-label">{messages.bestWordsStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentTimedStats.bestStage}</span>
              <span className="stat-label">{messages.bestStageStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentTimedStats.totalWordsSolved}</span>
              <span className="stat-label">{messages.totalTimedWordsStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentTimedStats.totalRunsPlayed}</span>
              <span className="stat-label">{messages.timedRunsStat}</span>
            </div>
          </div>

          {currentTimedStats.totalRunsPlayed === 0 &&
          currentTimedStats.totalWordsSolved === 0 ? (
            <p className="empty-note">{messages.timedStatsEmpty}</p>
          ) : null}

          {activeMode === 'timed' &&
          tabLang === activeLanguage &&
          (timedRun.phase === 'game_over' || timedRun.wordsSolved > 0) ? (
            <button type="button" className="btn btn-primary" onClick={onShareTimed}>
              <ShareIcon />
              <span>{messages.shareButton}</span>
            </button>
          ) : null}
        </>
      )}
    </Modal>
  );
}
