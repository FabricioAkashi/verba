import type { Messages } from '../lib/i18n';
import type { KeyState } from '../types/game';
import { BackspaceIcon } from './Icons';

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'BACKSPACE'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'ENTER'],
] as const;

interface KeyboardProps {
  keyStates: Record<string, KeyState>;
  messages: Messages;
  onLetter: (letter: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
}

export function Keyboard({
  keyStates,
  messages,
  onLetter,
  onBackspace,
  onEnter,
}: KeyboardProps) {
  return (
    <div className="keyboard" role="group" aria-label="Keyboard">
      {KEYBOARD_ROWS.map((row, rowIndex) => (
        <div key={rowIndex} className="keyboard-row">
          {row.map((key) => {
            if (key === 'BACKSPACE') {
              return (
                <button
                  key={key}
                  type="button"
                  className="key-btn key-btn--wide"
                  aria-label={messages.backspaceAria}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onBackspace}
                >
                  <BackspaceIcon />
                </button>
              );
            }

            if (key === 'ENTER') {
              return (
                <button
                  key={key}
                  type="button"
                  className="key-btn key-btn--wide"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onEnter}
                >
                  {messages.enterLabel}
                </button>
              );
            }

            const state = keyStates[key] ?? 'unused';
            const stateClass = state !== 'unused' ? ` key-btn--${state}` : '';

            return (
              <button
                key={key}
                type="button"
                className={`key-btn${stateClass}`}
                data-key={key}
                data-state={state}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onLetter(key)}
              >
                {key.toUpperCase()}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
