import { useEffect, useRef } from 'react';
import type { GameState } from '../game';
import { playSfx } from '../sound';

export function useGameAudio(state: GameState, enabled: boolean): void {
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  const previous = useRef({
    rollSeq: state.rollSeq,
    drawnCardId: state.drawnCard?.cardId ?? '',
    topLogId: state.logs[0]?.id ?? 0,
    positions: state.players.map((player) => player.position).join(','),
    phase: state.phase,
  });

  useEffect(() => {
    const prev = previous.current;
    const positions = state.players.map((player) => player.position).join(',');
    const topLog = state.logs[0];
    const cardId = state.drawnCard?.cardId ?? '';

    if (enabledRef.current) {
      if (state.rollSeq > prev.rollSeq) {
        playSfx('roll');
      } else if (state.phase === 'moving' && positions !== prev.positions) {
        playSfx('step');
      }
      if (state.drawnCard && cardId !== prev.drawnCardId) playSfx('card');
      if (topLog && topLog.id !== prev.topLogId) {
        switch (topLog.kind) {
          case 'money-in':
          case 'trade':
            playSfx('coin');
            break;
          case 'money-out':
            playSfx('pay');
            break;
          case 'property':
          case 'build':
            playSfx('build');
            break;
          case 'jail':
          case 'bankrupt':
            playSfx('bad');
            break;
          case 'auction':
            playSfx('click');
            break;
          default:
            break;
        }
      }
      if (state.phase === 'game-over' && prev.phase !== 'game-over') playSfx('win');
    }

    previous.current = {
      rollSeq: state.rollSeq,
      drawnCardId: cardId,
      topLogId: topLog?.id ?? 0,
      positions,
      phase: state.phase,
    };
  }, [state]);
}
