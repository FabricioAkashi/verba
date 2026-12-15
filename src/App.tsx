import { useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { Header } from './components/Header';
import { HelpModal } from './components/HelpModal';
import { Keyboard } from './components/Keyboard';
import { RunBanner } from './components/RunBanner';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { Toast } from './components/Toast';
import { usePreferences } from './hooks/usePreferences';
import { useWordGame } from './hooks/useWordGame';

type ActiveModal = 'help' | 'stats' | 'settings' | null;

export function App() {
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const { preferences, toggleTheme, toggleHighContrast } = usePreferences();

  const game = useWordGame({
    isModalOpen: activeModal !== null,
    highContrast: preferences.highContrast,
  });

  return (
    <div className="app-shell">
      <Header
        language={game.activeLanguage}
        currentStreak={game.activeRun.currentStreak}
        bestStreak={game.activeStats.bestStreak}
        messages={game.messages}
        onChangeLanguage={game.setActiveLanguage}
        onOpenHelp={() => setActiveModal('help')}
        onOpenStats={() => setActiveModal('stats')}
        onOpenSettings={() => setActiveModal('settings')}
      />

      <main className="game-main">
        <Toast message={game.toastMessage} />

        <div className="board-wrapper">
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
        </div>

        <Keyboard
          keyStates={game.keyboardStates}
          messages={game.messages}
          onLetter={game.inputLetter}
          onBackspace={game.backspace}
          onEnter={game.handlePrimaryAction}
        />
      </main>

      {activeModal === 'help' ? (
        <HelpModal messages={game.messages} onClose={() => setActiveModal(null)} />
      ) : null}

      {activeModal === 'stats' ? (
        <StatsModal
          activeLanguage={game.activeLanguage}
          runs={game.gameState.runs}
          stats={game.gameState.stats}
          messages={game.messages}
          onShare={(lang) => game.shareResult(lang)}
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
          onResetLanguage={(lang) => game.resetLanguageStats(lang)}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </div>
  );
}

export default App;
