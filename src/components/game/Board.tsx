import { BOARD, type GameState } from '../../game';
import type { GameSpeed } from '../../game/controller';
import { BoardCenter } from './BoardCenter';
import { BoardSpace } from './BoardSpace';

interface BoardProps {
  state: GameState;
  busy: boolean;
  speed: GameSpeed;
  onSpaceClick: (id: number) => void;
  onRoll: () => void;
  onJailPay: () => void;
  onJailCard: () => void;
}

export function Board({
  state,
  busy,
  speed,
  onSpaceClick,
  onRoll,
  onJailPay,
  onJailCard,
}: BoardProps) {
  return (
    <div className="board-frame">
      <div className="board" role="group" aria-label="Touchline Tycoon board">
        {BOARD.map((space) => (
          <BoardSpace key={space.id} space={space} state={state} onSpaceClick={onSpaceClick} />
        ))}
        <BoardCenter
          state={state}
          busy={busy}
          speed={speed}
          onRoll={onRoll}
          onJailPay={onJailPay}
          onJailCard={onJailCard}
        />
      </div>
    </div>
  );
}
