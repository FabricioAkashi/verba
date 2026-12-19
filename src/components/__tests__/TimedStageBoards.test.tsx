import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../../lib/i18n';
import type { TimedBoardState } from '../../types/game';
import { TimedStageBoards } from '../TimedStageBoards';

function makeBoard(id: string, status: TimedBoardState['status'] = 'playing'): TimedBoardState {
  return {
    id,
    targetDisplay: 'TERMO',
    targetNormalized: 'termo',
    rows: [],
    currentLetters: ['', '', '', '', ''],
    cursorIndex: 0,
    status,
  };
}

describe('TimedStageBoards', () => {
  it('renders positive time delta badge only on the solved board card', () => {
    const boards = [makeBoard('b0', 'won'), makeBoard('b1', 'playing')];

    render(
      <TimedStageBoards
        boards={boards}
        focusedBoardIndex={1}
        revealingRows={{}}
        shakingBoard={null}
        deltaFeedback={{ id: 1, deltaSeconds: 45, boardIndex: 0 }}
        messages={MESSAGES.pt}
        onFocusBoard={vi.fn()}
        onSelectTile={vi.fn()}
      />
    );

    const badges = screen.getAllByTestId('timed-board-delta');
    expect(badges).toHaveLength(1);
    expect(badges[0]).toHaveTextContent('+45s');
    expect(badges[0]).toHaveClass('timed-delta--plus');
    expect(badges[0].closest('[data-board-index="0"]')).not.toBeNull();
  });

  it('renders negative time delta badge only on the failed board card', () => {
    const boards = [makeBoard('b0', 'playing'), makeBoard('b1', 'failed')];

    render(
      <TimedStageBoards
        boards={boards}
        focusedBoardIndex={0}
        revealingRows={{}}
        shakingBoard={null}
        deltaFeedback={{ id: 2, deltaSeconds: -20, boardIndex: 1 }}
        messages={MESSAGES.pt}
        onFocusBoard={vi.fn()}
        onSelectTile={vi.fn()}
      />
    );

    const badges = screen.getAllByTestId('timed-board-delta');
    expect(badges).toHaveLength(1);
    expect(badges[0]).toHaveTextContent('-20s');
    expect(badges[0]).toHaveClass('timed-delta--minus');
    expect(badges[0].closest('[data-board-index="1"]')).not.toBeNull();
  });
});
