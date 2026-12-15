import { useState } from 'react';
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
import { usePreferences } from './hooks/usePreferences';
import { useTimedGame } from './hooks/useTimedGame';
import { useWordGame } from './hooks/useWordGame';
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

  const isWideTimed = mode === 'timed' && timed.run.boards.length > 1;
  const activeToast = mode === 'classic' ? game.toastMessage : timed.toastMessage;

  const handleResetLanguage = (lang: Language) => {
    game.resetLanguageStats(lang);
    timed.resetTimedStats(lang);
  };

  return (
    <div className={`app-shell${isWideTimed ? ' app-shell--wide' : ''}`}>
      <Header
        mode={mode}
        language={game.activeLanguage}
        currentStreak={game.activeRun.currentStreak}
        bestStreak={game.activeStats.bestStreak}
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
          ) : (
            <>
              <TimedStageBoards
                boards={timed.run.boards}
                focusedBoardIndex={timed.run.focusedBoardIndex}
                revealingRows={timed.revealingRows}
                shakingBoard={timed.shakingBoard}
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
          )}
        </div>

        <Keyboard
          keyStates={mode === 'classic' ? game.keyboardStates : timed.focusedKeyboardStates}
          messages={game.messages}
          onLetter={mode === 'classic' ? game.inputLetter : timed.inputLetter}
          onBackspace={mode === 'classic' ? game.backspace : timed.backspace}
          onEnter={mode === 'classic' ? game.handlePrimaryAction : timed.handlePrimaryAction}
        />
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
          messages={game.messages}
          onShareClassic={(lang) => game.shareResult(lang)}
          onShareTimed={timed.shareTimedResult}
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
          messages={timed.messages}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}

export default App;
