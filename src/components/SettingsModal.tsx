import { useState } from 'react';
import type { Messages } from '../lib/i18n';
import type { Language, UserPreferences } from '../types/game';
import { Modal } from './Modal';

interface SettingsModalProps {
  activeLanguage: Language;
  preferences: UserPreferences;
  messages: Messages;
  onToggleTheme: () => void;
  onToggleHighContrast: () => void;
  onResetLanguage: (lang: Language) => void;
  onClose: () => void;
}

export function SettingsModal({
  activeLanguage,
  preferences,
  messages,
  onToggleTheme,
  onToggleHighContrast,
  onResetLanguage,
  onClose,
}: SettingsModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <Modal title={messages.settingsModalTitle} closeLabel={messages.closeAria} onClose={onClose}>
      <div className="settings-list">
        <div className="setting-item">
          <div className="setting-info">
            <span className="setting-title">{messages.themeLabel}</span>
            <span className="setting-desc">
              {messages.themeDesc} (
              {preferences.theme === 'dark' ? messages.themeDark : messages.themeLight})
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.theme === 'light'}
            aria-label={messages.themeLabel}
            className="switch-btn"
            onClick={onToggleTheme}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="setting-item">
          <div className="setting-info">
            <span className="setting-title">{messages.contrastLabel}</span>
            <span className="setting-desc">{messages.contrastDesc}</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.highContrast}
            aria-label={messages.contrastLabel}
            className="switch-btn"
            onClick={onToggleHighContrast}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="setting-item">
          <div className="setting-info">
            <span className="setting-title">{messages.resetLabel}</span>
            <span className="setting-desc">{messages.resetDesc(activeLanguage)}</span>
          </div>
          {confirmingReset ? (
            <div className="reset-actions">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  onResetLanguage(activeLanguage);
                  setConfirmingReset(false);
                }}
              >
                {messages.resetConfirmButton}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmingReset(false)}
              >
                {messages.resetCancelButton}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmingReset(true)}
            >
              {messages.resetButton}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
