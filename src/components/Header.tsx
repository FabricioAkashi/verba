import type { Messages } from '../lib/i18n';
import type { GameMode, Language } from '../types/game';
import { HelpIcon, SettingsIcon, StatsIcon } from './Icons';

interface HeaderProps {
  mode: GameMode;
  language: Language;
  currentStreak: number;
  bestStreak: number;
  messages: Messages;
  onChangeMode: (mode: GameMode) => void;
  onChangeLanguage: (lang: Language) => void;
  onOpenHelp: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export function Header({
  mode,
  language,
  currentStreak,
  bestStreak,
  messages,
  onChangeMode,
  onChangeLanguage,
  onOpenHelp,
  onOpenStats,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="app-header">
      <h1 className="brand-title">{messages.appName}</h1>

      <div className="header-switches">
        <div className="lang-switch" role="group" aria-label={messages.languageLabel}>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={language === 'pt'}
            onClick={() => onChangeLanguage('pt')}
          >
            PT
          </button>
          <button
            type="button"
            className="lang-btn"
            aria-pressed={language === 'en'}
            onClick={() => onChangeLanguage('en')}
          >
            EN
          </button>
        </div>

        <div className="mode-switch" role="group" aria-label={messages.modeLabel}>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'classic'}
            onClick={() => onChangeMode('classic')}
          >
            {messages.modeClassic}
          </button>
          <button
            type="button"
            className="mode-btn"
            aria-pressed={mode === 'timed'}
            onClick={() => onChangeMode('timed')}
          >
            {messages.modeTimed}
          </button>
        </div>
      </div>

      {mode === 'classic' ? (
        <div className="streak-readout">
          <div className="streak-metric">
            <span className="streak-label">{messages.streakLabel}</span>
            <span className="streak-value" data-testid="header-streak">
              {currentStreak}
            </span>
          </div>
          <div className="streak-metric">
            <span className="streak-label">{messages.bestLabel}</span>
            <span className="streak-value" data-testid="header-best">
              {bestStreak}
            </span>
          </div>
        </div>
      ) : null}

      <nav className="icon-actions" aria-label="Menu">
        <button
          type="button"
          className="icon-btn"
          aria-label={messages.helpAria}
          onClick={onOpenHelp}
        >
          <HelpIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={messages.statsAria}
          onClick={onOpenStats}
        >
          <StatsIcon />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={messages.settingsAria}
          onClick={onOpenSettings}
        >
          <SettingsIcon />
        </button>
      </nav>
    </header>
  );
}
