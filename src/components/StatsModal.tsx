import { useState } from 'react';
import { formatAverageGuesses, type Messages } from '../lib/i18n';
import type { Language, LanguageRunState, LanguageStats } from '../types/game';
import { ShareIcon } from './Icons';
import { Modal } from './Modal';

interface StatsModalProps {
  activeLanguage: Language;
  runs: Record<Language, LanguageRunState>;
  stats: Record<Language, LanguageStats>;
  messages: Messages;
  onShare: (lang: Language) => void;
  onClose: () => void;
}

export function StatsModal({
  activeLanguage,
  runs,
  stats,
  messages,
  onShare,
  onClose,
}: StatsModalProps) {
  const [tabLang, setTabLang] = useState<Language>(activeLanguage);
  const currentRun = runs[tabLang];
  const currentStats = stats[tabLang];
  const maxBucket = Math.max(1, ...currentStats.guessDistribution);

  return (
    <Modal title={messages.statsModalTitle} closeLabel={messages.closeAria} onClose={onClose}>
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
        <button type="button" className="btn btn-primary" onClick={() => onShare(tabLang)}>
          <ShareIcon />
          <span>{messages.shareButton}</span>
        </button>
      ) : null}
    </Modal>
  );
}
