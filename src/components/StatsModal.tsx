import { useState } from 'react';
import { formatAverageGuesses, type Messages } from '../lib/i18n';
import type {
  CrosswordLanguageStats,
  CrosswordRunState,
  GameMode,
  Language,
  LanguageRunState,
  LanguageStats,
  PersistedTimedStats,
  TimedRunState,
  WordSearchLanguageStats,
  WordSearchRunState,
} from '../types/game';
import { ShareIcon } from './Icons';
import { Modal } from './Modal';
import { formatStopwatch } from './WordSearchView';

interface StatsModalProps {
  activeMode: GameMode;
  activeLanguage: Language;
  runs: Record<Language, LanguageRunState>;
  stats: Record<Language, LanguageStats>;
  timedRun: TimedRunState;
  timedStats: PersistedTimedStats;
  crosswordRuns: Record<Language, CrosswordRunState>;
  crosswordStats: Record<Language, CrosswordLanguageStats>;
  wordSearchRuns: Record<Language, WordSearchRunState>;
  wordSearchStats: Record<Language, WordSearchLanguageStats>;
  messages: Messages;
  onShareClassic: (lang: Language) => void;
  onShareTimed: () => void;
  onShareCrossword: (lang: Language) => void;
  onShareWordSearch: (lang: Language) => void;
  onClose: () => void;
}

const MODES: GameMode[] = ['classic', 'timed', 'crossword', 'wordsearch'];

export function StatsModal({
  activeMode,
  activeLanguage,
  runs,
  stats,
  timedRun,
  timedStats,
  crosswordRuns,
  crosswordStats,
  wordSearchRuns,
  wordSearchStats,
  messages,
  onShareClassic,
  onShareTimed,
  onShareCrossword,
  onShareWordSearch,
  onClose,
}: StatsModalProps) {
  const [tabMode, setTabMode] = useState<GameMode>(activeMode);
  const [tabLang, setTabLang] = useState<Language>(activeLanguage);
  const currentRun = runs[tabLang];
  const currentStats = stats[tabLang];
  const currentTimedStats = timedStats[tabLang];
  const currentCrosswordRun = crosswordRuns[tabLang];
  const currentCrosswordStats = crosswordStats[tabLang];
  const currentWordSearchRun = wordSearchRuns[tabLang];
  const currentWordSearchStats = wordSearchStats[tabLang];
  const maxBucket = Math.max(1, ...currentStats.guessDistribution);

  const getModeLabel = (m: GameMode): string => {
    if (m === 'classic') return messages.modeClassic;
    if (m === 'timed') return messages.modeTimed;
    if (m === 'crossword') return messages.modeCrossword;
    return messages.modeWordSearch;
  };

  return (
    <Modal title={messages.statsModalTitle} closeLabel={messages.closeAria} onClose={onClose}>
      <div className="modal-tabs modal-tabs--four" role="tablist" aria-label={messages.modeLabel}>
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={tabMode === m}
            className="modal-tab"
            onClick={() => setTabMode(m)}
          >
            {getModeLabel(m)}
          </button>
        ))}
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
      ) : null}

      {tabMode === 'timed' ? (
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
      ) : null}

      {tabMode === 'crossword' ? (
        <>
          <div className="stats-grid">
            <div className="stat-cell">
              <span className="stat-number">{currentCrosswordRun.currentStreak}</span>
              <span className="stat-label">{messages.currentStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentCrosswordStats.bestStreak}</span>
              <span className="stat-label">{messages.bestStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentCrosswordStats.totalPuzzlesSolved}</span>
              <span className="stat-label">{messages.crosswordPuzzlesStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentCrosswordStats.totalWordsSolved}</span>
              <span className="stat-label">{messages.crosswordWordsStat}</span>
            </div>
          </div>

          {currentCrosswordStats.totalPuzzlesSolved === 0 &&
          currentCrosswordStats.totalWordsSolved === 0 ? (
            <p className="empty-note">{messages.crosswordStatsEmpty}</p>
          ) : null}

          {currentCrosswordRun.slots.some((s) => s.rows.length > 0) ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onShareCrossword(tabLang)}
            >
              <ShareIcon />
              <span>{messages.shareButton}</span>
            </button>
          ) : null}
        </>
      ) : null}

      {tabMode === 'wordsearch' ? (
        <>
          <div className="stats-grid">
            <div className="stat-cell">
              <span className="stat-number">{currentWordSearchRun.currentStreak}</span>
              <span className="stat-label">{messages.currentStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentWordSearchStats.bestStreak}</span>
              <span className="stat-label">{messages.bestStreakStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">{currentWordSearchStats.totalPuzzlesSolved}</span>
              <span className="stat-label">{messages.wordSearchPuzzlesStat}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-number">
                {currentWordSearchStats.bestTimeMs === null
                  ? '--:--'
                  : formatStopwatch(currentWordSearchStats.bestTimeMs)}
              </span>
              <span className="stat-label">{messages.wordSearchBestTimeStat}</span>
            </div>
          </div>

          {currentWordSearchStats.totalPuzzlesSolved === 0 ? (
            <p className="empty-note">{messages.wordSearchStatsEmpty}</p>
          ) : null}

          {currentWordSearchRun.words.some((w) => w.found) ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onShareWordSearch(tabLang)}
            >
              <ShareIcon />
              <span>{messages.shareButton}</span>
            </button>
          ) : null}
        </>
      ) : null}
    </Modal>
  );
}
