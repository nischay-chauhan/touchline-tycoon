import { useState } from 'react';
import { BOARD, SPACES_BY_ID, type GameState } from '../../game';
import type { GameSpeed } from '../../game/controller';
import { BoardCenter } from './BoardCenter';
import { BoardSpace } from './BoardSpace';

interface BoardProps {
  state: GameState;
  busy: boolean;
  speed: GameSpeed;
  coachOn: boolean;
  canManage: boolean;
  onSpaceClick: (id: number) => void;
  onOpenPacks: () => void;
  onRoll: () => void;
  onJailPay: () => void;
  onJailCard: () => void;
}

export function Board({
  state,
  busy,
  speed,
  coachOn,
  canManage,
  onSpaceClick,
  onOpenPacks,
  onRoll,
  onJailPay,
  onJailCard,
}: BoardProps) {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const hoveredGroup = hoveredId !== null ? SPACES_BY_ID[hoveredId]?.group ?? null : null;

  return (
    <div className="board-frame">
      <div className="board" role="group" aria-label="Touchline Tycoon board">
        {BOARD.map((space) => (
          <BoardSpace
            key={space.id}
            space={space}
            state={state}
            synergy={Boolean(hoveredGroup && space.group === hoveredGroup && space.id !== hoveredId)}
            onHover={setHoveredId}
            onSpaceClick={onSpaceClick}
          />
        ))}
        <BoardCenter
          state={state}
          busy={busy}
          speed={speed}
          coachOn={coachOn}
          canManage={canManage}
          hoveredSpaceId={hoveredId}
          onOpenPacks={onOpenPacks}
          onRoll={onRoll}
          onJailPay={onJailPay}
          onJailCard={onJailCard}
        />
      </div>
    </div>
  );
}
