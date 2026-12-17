import type { Messages } from '../lib/i18n';
import { Modal } from './Modal';

interface HelpModalProps {
  messages: Messages;
  onClose: () => void;
}

interface ExampleRowProps {
  word: string;
  highlightIndex: number;
  state: 'correct' | 'present' | 'absent';
  description: string;
}

function ExampleRow({ word, highlightIndex, state, description }: ExampleRowProps) {
  const letters = word.split('');
  const highlightedChar = letters[highlightIndex] ?? '';

  return (
    <div>
      <div className="help-example-row">
        {letters.map((char, idx) => (
          <span
            key={idx}
            className={`mini-tile${idx === highlightIndex ? ` mini-tile--${state}` : ''}`}
          >
            {char}
          </span>
        ))}
      </div>
      <p className="help-example-caption">
        <strong>{highlightedChar}</strong> {description}
      </p>
    </div>
  );
}

export function HelpModal({ messages, onClose }: HelpModalProps) {
  const { correct, present, absent } = messages.helpExampleWords;

  return (
    <Modal title={messages.helpModalTitle} closeLabel={messages.closeAria} onClose={onClose}>
      <div className="help-copy">
        <p>{messages.helpIntro}</p>
        <p>{messages.helpInfiniteRule}</p>
        <p>{messages.helpAccentRule}</p>
        <p>{messages.helpCursorRule}</p>
      </div>

      <div>
        <h3 className="section-heading">{messages.helpTimedTitle}</h3>
        <div className="help-copy">
          {messages.helpTimedRules.map((rule, idx) => (
            <p key={idx}>{rule}</p>
          ))}
        </div>
      </div>

      <div>
        <h3 className="section-heading">{messages.helpCrosswordTitle}</h3>
        <div className="help-copy">
          {messages.helpCrosswordRules.map((rule, idx) => (
            <p key={idx}>{rule}</p>
          ))}
        </div>
      </div>

      <div>
        <h3 className="section-heading">{messages.helpWordSearchTitle}</h3>
        <div className="help-copy">
          {messages.helpWordSearchRules.map((rule, idx) => (
            <p key={idx}>{rule}</p>
          ))}
        </div>
      </div>

      <div>
        <h3 className="section-heading">{messages.helpExamplesTitle}</h3>
        <div className="help-example-group">
          <ExampleRow
            word={correct.word}
            highlightIndex={correct.highlightIndex}
            state="correct"
            description={messages.helpCorrectDesc}
          />
          <ExampleRow
            word={present.word}
            highlightIndex={present.highlightIndex}
            state="present"
            description={messages.helpPresentDesc}
          />
          <ExampleRow
            word={absent.word}
            highlightIndex={absent.highlightIndex}
            state="absent"
            description={messages.helpAbsentDesc}
          />
        </div>
      </div>
    </Modal>
  );
}
