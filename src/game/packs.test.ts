import { describe, expect, it } from 'vitest';
import { coachForBuy, coachForTurn } from './coach';
import { openClubPack, rollFromFree, startGame, stepMove } from './engine';
import { buildPlayerConfigs } from './presets';

describe('Matchday Packs and Assistant Coach', () => {
  it('starts every club with 1 pack token and awards another on Kick-Off', () => {
    const start = startGame({ players: buildPlayerConfigs('solo'), seasonWeeks: 12, seed: 3 });
    expect(start.players[0]?.packTokens).toBe(1);

    start.players[0]!.position = 39;
    let moved = rollFromFree(start, [1, 1]);
    moved = stepMove(moved);
    expect(moved.players[0]?.packTokens).toBe(2);
  });

  it('opens starter and icon packs deterministically without exceeding squad cap', () => {
    const start = startGame({ players: buildPlayerConfigs('solo'), seasonWeeks: 12, seed: 4 });
    const starter = openClubPack(start, 'bronze', true, 0.1);
    expect(starter.reward.kind).toBe('star');
    expect(starter.reward.footballer).toBeDefined();
    expect(starter.state.players[0]?.packTokens).toBe(0);
    expect(starter.state.players[0]?.cash).toBe(start.players[0]!.cash);

    const icon = openClubPack(starter.state, 'gold', false, 0.95);
    expect(icon.reward.kind).toBe('cash');
    expect(icon.reward.cashDelta).toBe(3200);
    expect(icon.state.players[0]?.cash).toBe(start.players[0]!.cash - 2000 + 3200);
  });

  it('provides actionable coach guidance for turn prep and buy decisions', () => {
    const state = startGame({ players: buildPlayerConfigs('solo'), seasonWeeks: 12, seed: 5 });
    const prep = coachForTurn(state);
    expect(prep?.headline).toMatch(/Free Matchday Pack ready/i);

    state.phase = 'awaiting-buy';
    state.pendingBuyId = 3;
    state.properties[1]!.ownerId = 0;
    const buyAdvice = coachForBuy(state);
    expect(buyAdvice?.tone).toBe('good');
    expect(buyAdvice?.headline).toMatch(/completes PL Classics/i);
  });
});
