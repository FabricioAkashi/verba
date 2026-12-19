import { useState } from 'react';
import { CrosswordView } from './components/CrosswordView';
import { GameBoard } from './components/GameBoard';
import { Header } from './components/Header';
import { HelpModal } from './components/HelpModal';
import { Keyboard } from './components/Keyboard';
import { RunBanner } from './components/RunBanner';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { TimedBanner } from './components/TimedBanner';
import { TimedHUD } from './components/TimedHUD';
import { TimedRunReviewModal } from './components/TimedRunReviewModal';
import { TimedStageBoards } from './components/TimedStageBoards';
import { Toast } from './components/Toast';
import { formatStopwatch, WordSearchView } from './components/WordSearchView';
import { useCrosswordGame } from './hooks/useCrosswordGame';
import { usePreferences } from './hooks/usePreferences';
import { useTimedGame } from './hooks/useTimedGame';
import { useWordGame } from './hooks/useWordGame';
import { useWordSearchGame } from './hooks/useWordSearchGame';
import { MAX_CROSSWORD_WORDS, MIN_CROSSWORD_WORDS } from './lib/crossword';
import { MAX_WORDSEARCH_WORDS, MIN_WORDSEARCH_WORDS } from './lib/wordsearch';
import type { GameMode, Language } from './types/game';

type ActiveModal = 'help' | 'stats' | 'settings' | 'timed_review' | null;

export function App() {
  const [mode, setMode] = useState<GameMode>('classic');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const { preferences, toggleTheme, toggleHighContrast } = usePreferences();

  const game = useWordGame({
    isModalOpen: activeModal !== null,
    highContrast: preferences.highContrast,
    enabled: mode === 'classic',
  });

  const timed = useTimedGame({
    activeLanguage: game.activeLanguage,
    enabled: mode === 'timed',
    isModalOpen: activeModal !== null,
    highContrast: preferences.highContrast,
  });

  const crossword = useCrosswordGame({
    activeLanguage: game.activeLanguage,
    enabled: mode === 'crossword',
    isModalOpen: activeModal !== null,
    highContrast: preferences.highContrast,
  });

  const wordsearch = useWordSearchGame({
    activeLanguage: game.activeLanguage,
    enabled: mode === 'wordsearch',
    isModalOpen: activeModal !== null,
  });

  const isWideShell =
    (mode === 'timed' && timed.run.boards.length > 1) ||
    mode === 'crossword' ||
    mode === 'wordsearch';

  const activeToast =
    mode === 'classic'
      ? game.toastMessage
      : mode === 'timed'
        ? timed.toastMessage
        : mode === 'crossword'
          ? crossword.toastMessage
          : wordsearch.toastMessage;

  const handleResetLanguage = (lang: Language) => {
    game.resetLanguageStats(lang);
    timed.resetTimedStats(lang);
    crossword.resetCrosswordStats(lang);
    wordsearch.resetWordSearchStats(lang);
  };

  const crosswordSolvedCount = crossword.activeRun.slots.filter((s) => s.status === 'won').length;
  const wordSearchFoundCount = wordsearch.activeRun.words.filter((w) => w.found).length;

  return (
    <div className={`app-shell${isWideShell ? ' app-shell--wide' : ''}`}>
      <Header
        mode={mode}
        language={game.activeLanguage}
        messages={game.messages}
        onChangeMode={(nextMode) => {
          if (activeModal === 'timed_review') setActiveModal(null);
          setMode(nextMode);
        }}
        onChangeLanguage={(nextLang) => {
          if (activeModal === 'timed_review') setActiveModal(null);
          game.setActiveLanguage(nextLang);
        }}
        onOpenHelp={() => setActiveModal('help')}
        onOpenStats={() => setActiveModal('stats')}
        onOpenSettings={() => setActiveModal('settings')}
      />

      {mode === 'timed' ? (
        <TimedHUD
          timeRemainingMs={timed.run.timeRemainingMs}
          phase={timed.run.phase}
          stage={timed.run.stage}
          wordsSolved={timed.run.wordsSolved}
          wordsFailed={timed.run.wordsFailed}
          deltaFeedback={timed.deltaFeedback}
          messages={timed.messages}
        />
      ) : null}

      {mode === 'classic' ? (
        <div className="mode-hud">
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.streakLabel}</span>
            <span className="streak-value" data-testid="header-streak">
              {game.activeRun.currentStreak}
            </span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.bestLabel}</span>
            <span className="streak-value" data-testid="header-best">
              {game.activeStats.bestStreak}
            </span>
          </div>
        </div>
      ) : null}

      {mode === 'crossword' ? (
        <div className="mode-hud">
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.crosswordProgressLabel}</span>
            <span className="streak-value">
              {crosswordSolvedCount}/{crossword.activeRun.slots.length}
            </span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.streakLabel}</span>
            <span className="streak-value">{crossword.activeRun.currentStreak}</span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.bestLabel}</span>
            <span className="streak-value">{crossword.activeStats.bestStreak}</span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.difficultyLabel}</span>
            <div className="difficulty-stepper">
              <button
                type="button"
                className="difficulty-btn"
                aria-label={game.messages.decreaseDifficultyAria}
                disabled={
                  crossword.wordCount <= MIN_CROSSWORD_WORDS || crossword.isRevealing
                }
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  crossword.setWordCount(crossword.wordCount - 1);
                }}
              >
                −
              </button>
              <span className="difficulty-value">
                {game.messages.difficultyTierName(crossword.wordCount)} · {crossword.wordCount}
              </span>
              <button
                type="button"
                className="difficulty-btn"
                aria-label={game.messages.increaseDifficultyAria}
                disabled={
                  crossword.wordCount >= MAX_CROSSWORD_WORDS || crossword.isRevealing
                }
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  crossword.setWordCount(crossword.wordCount + 1);
                }}
              >
                +
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {mode === 'wordsearch' ? (
        <div className="mode-hud">
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.wordSearchFoundLabel}</span>
            <span className="streak-value">
              {wordSearchFoundCount}/{wordsearch.activeRun.words.length}
            </span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.wordSearchTimeLabel}</span>
            <span className="streak-value">{formatStopwatch(wordsearch.activeRun.elapsedMs)}</span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.streakLabel}</span>
            <span className="streak-value">{wordsearch.activeRun.currentStreak}</span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.bestLabel}</span>
            <span className="streak-value">{wordsearch.activeStats.bestStreak}</span>
          </div>
          <div className="mode-hud-item">
            <span className="streak-label">{game.messages.difficultyLabel}</span>
            <div className="difficulty-stepper">
              <button
                type="button"
                className="difficulty-btn"
                aria-label={game.messages.decreaseDifficultyAria}
                disabled={wordsearch.wordCount <= MIN_WORDSEARCH_WORDS}
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  wordsearch.setWordCount(wordsearch.wordCount - 1);
                }}
              >
                −
              </button>
              <span className="difficulty-value">
                {game.messages.difficultyTierName(wordsearch.wordCount)} · {wordsearch.wordCount}
              </span>
              <button
                type="button"
                className="difficulty-btn"
                aria-label={game.messages.increaseDifficultyAria}
                disabled={wordsearch.wordCount >= MAX_WORDSEARCH_WORDS}
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  wordsearch.setWordCount(wordsearch.wordCount + 1);
                }}
              >
                +
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="game-main">
        <Toast message={activeToast} />

        <div className="board-wrapper">
          {mode === 'classic' ? (
            <>
              <GameBoard
                rows={game.activeRun.rows}
                currentLetters={game.activeRun.currentLetters}
                cursorIndex={game.activeRun.cursorIndex}
                status={game.activeRun.status}
                revealingRowIndex={game.revealingRowIndex}
                shakingRowIndex={game.shakingRowIndex}
                bouncingRowIndex={game.bouncingRowIndex}
                messages={game.messages}
                onSelectTile={game.selectTile}
              />

              <RunBanner
                run={game.activeRun}
                stats={game.activeStats}
                isRevealing={game.isRevealing}
                messages={game.messages}
                onNextWord={game.nextWord}
                onNewRun={game.startNewRun}
                onShare={() => game.shareResult(game.activeLanguage)}
              />
            </>
          ) : null}

          {mode === 'timed' ? (
            <>
              <TimedStageBoards
                boards={timed.run.boards}
                focusedBoardIndex={timed.run.focusedBoardIndex}
                revealingRows={timed.revealingRows}
                shakingBoard={timed.shakingBoard}
                deltaFeedback={timed.deltaFeedback}
                messages={timed.messages}
                onFocusBoard={timed.focusBoard}
                onSelectTile={timed.selectTile}
              />

              <TimedBanner
                run={timed.run}
                isRevealing={timed.isAnyBoardRevealing}
                messages={timed.messages}
                onNextStage={timed.nextStage}
                onNewRun={() => {
                  setActiveModal(null);
                  timed.startNewTimedRun();
                }}
                onShare={timed.shareTimedResult}
                onViewResults={() => setActiveModal('timed_review')}
              />
            </>
          ) : null}

          {mode === 'crossword' ? (
            <CrosswordView
              run={crossword.activeRun}
              stats={crossword.activeStats}
              inspectedSlots={crossword.inspectedSlots}
              cellSlotsMap={crossword.cellSlotsMap}
              hoveredCell={crossword.hoveredCell}
              hoveredSlotIndex={crossword.hoveredSlotIndex}
              shakingSlotIndex={crossword.shakingSlotIndex}
              isRevealing={crossword.isRevealing}
              messages={game.messages}
              onSelectCell={crossword.selectCell}
              onSelectSlot={crossword.selectSlot}
              onHoverCell={crossword.setHoveredCell}
              onHoverSlot={crossword.setHoveredSlotIndex}
              onNextPuzzle={crossword.nextPuzzle}
              onNewRun={crossword.startNewRun}
              onShare={() => crossword.shareCrosswordResult(game.activeLanguage)}
            />
          ) : null}

          {mode === 'wordsearch' ? (
            <WordSearchView
              run={wordsearch.activeRun}
              stats={wordsearch.activeStats}
              selectedCells={wordsearch.selectedCells}
              messages={game.messages}
              onCellClick={wordsearch.handleCellClick}
              onCommitDrag={wordsearch.commitSelection}
              onClearSelection={wordsearch.clearSelection}
              onNextPuzzle={wordsearch.nextPuzzle}
              onShare={() => wordsearch.shareWordSearchResult(game.activeLanguage)}
            />
          ) : null}
        </div>

        {mode !== 'wordsearch' ? (
          <Keyboard
            keyStates={
              mode === 'classic'
                ? game.keyboardStates
                : mode === 'timed'
                  ? timed.focusedKeyboardStates
                  : crossword.keyboardStates
            }
            messages={game.messages}
            onLetter={
              mode === 'classic'
                ? game.inputLetter
                : mode === 'timed'
                  ? timed.inputLetter
                  : crossword.inputLetter
            }
            onBackspace={
              mode === 'classic'
                ? game.backspace
                : mode === 'timed'
                  ? timed.backspace
                  : crossword.backspace
            }
            onEnter={
              mode === 'classic'
                ? game.handlePrimaryAction
                : mode === 'timed'
                  ? timed.handlePrimaryAction
                  : crossword.handlePrimaryAction
            }
          />
        ) : null}
      </main>

      {activeModal === 'help' ? (
        <HelpModal messages={game.messages} onClose={() => setActiveModal(null)} />
      ) : null}

      {activeModal === 'stats' ? (
        <StatsModal
          activeMode={mode}
          activeLanguage={game.activeLanguage}
          runs={game.gameState.runs}
          stats={game.gameState.stats}
          timedRun={timed.run}
          timedStats={timed.timedStats}
          crosswordRuns={crossword.state.runs}
          crosswordStats={crossword.state.stats}
          wordSearchRuns={wordsearch.state.runs}
          wordSearchStats={wordsearch.state.stats}
          messages={game.messages}
          onShareClassic={(lang) => game.shareResult(lang)}
          onShareTimed={timed.shareTimedResult}
          onShareCrossword={(lang) => crossword.shareCrosswordResult(lang)}
          onShareWordSearch={(lang) => wordsearch.shareWordSearchResult(lang)}
          onClose={() => setActiveModal(null)}
        />
      ) : null}

      {activeModal === 'settings' ? (
        <SettingsModal
          activeLanguage={game.activeLanguage}
          preferences={preferences}
          messages={game.messages}
          onToggleTheme={toggleTheme}
          onToggleHighContrast={toggleHighContrast}
          onResetLanguage={handleResetLanguage}
          onClose={() => setActiveModal(null)}
        />
      ) : null}

      {activeModal === 'timed_review' ? (
        <TimedRunReviewModal
          run={timed.run}
          messages={game.messages}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}

export default App;
