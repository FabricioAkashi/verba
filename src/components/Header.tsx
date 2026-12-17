import type { Messages } from '../lib/i18n';
import type { GameMode, Language } from '../types/game';
import { HelpIcon, SettingsIcon, StatsIcon } from './Icons';

interface HeaderProps {
  mode: GameMode;
  language: Language;
  messages: Messages;
  onChangeMode: (mode: GameMode) => void;
  onChangeLanguage: (lang: Language) => void;
  onOpenHelp: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

const MODES: GameMode[] = ['classic', 'timed', 'crossword', 'wordsearch'];

export function Header({
  mode,
  language,
  messages,
  onChangeMode,
  onChangeLanguage,
  onOpenHelp,
  onOpenStats,
  onOpenSettings,
}: HeaderProps) {
  const getModeLabel = (m: GameMode): string => {
    if (m === 'classic') return messages.modeClassic;
    if (m === 'timed') return messages.modeTimed;
    if (m === 'crossword') return messages.modeCrossword;
    return messages.modeWordSearch;
  };

  return (
    <div className="top-chrome">
      <header className="app-header">
        <div className="header-brand">
          <h1 className="brand-title">{messages.appName}</h1>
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
        </div>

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

      <nav className="mode-nav" role="group" aria-label={messages.modeLabel}>
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            className="mode-nav-btn"
            aria-pressed={mode === m}
            data-mode={m}
            onClick={() => onChangeMode(m)}
          >
            {getModeLabel(m)}
          </button>
        ))}
      </nav>
    </div>
  );
}
