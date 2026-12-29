import { describe, expect, it } from 'vitest';
import { buildPlayerConfigs } from '../presets';
import { startGame } from '../engine';
import {
  TRANSITION_MATRIX,
  VISIT_PROB,
  aiBuildAction,
  aiJailAction,
  aiProposeTradeAction,
  dynamicSafetyReserve,
} from './index';

describe('Markov probability and EV AI', () => {
  it('produces valid stochastic transition rows and stationary visit distribution', () => {
    for (const row of TRANSITION_MATRIX) {
      const sum = row.reduce((acc, p) => acc + p, 0);
      expect(sum).toBeCloseTo(1, 6);
    }
    const visitSum = VISIT_PROB.reduce((acc, p) => acc + p, 0);
    expect(visitSum).toBeCloseTo(1, 6);
    expect(VISIT_PROB[10]).toBeGreaterThan(VISIT_PROB[0]!);
    expect(VISIT_PROB[30]).toBeCloseTo(0, 6);
  });

  it('increases safety reserve when high-rent opponent stadiums sit ahead', () => {
    const safeState = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 7 });
    const dangerousState = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 7 });
    dangerousState.players[0]!.position = 33;
    dangerousState.properties[39]!.ownerId = 1;
    dangerousState.properties[39]!.level = 5;

    const safeReserve = dynamicSafetyReserve(safeState, 0, 450);
    const dangerReserve = dynamicSafetyReserve(dangerousState, 0, 450);
    expect(dangerReserve).toBeGreaterThan(safeReserve);
  });

  it('stays in the VAR Room late game when opponent rents are dangerous', () => {
    const state = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 7 });
    state.currentPlayer = 0;
    state.phase = 'awaiting-jail';
    state.players[0]!.inJail = true;
    state.players[0]!.position = 10;
    state.players[0]!.heldCards = ['chance-getout'];

    for (const prop of Object.values(state.properties)) {
      prop.ownerId = 1;
    }
    state.properties[39]!.level = 5;

    expect(aiJailAction(state)).toBe('roll');
  });

  it('prioritizes upgrades with higher Markov visit probability and rent ROI', () => {
    const state = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 7 });
    state.players[0]!.cash = 10_000;
    state.properties[1]!.ownerId = 0;
    state.properties[3]!.ownerId = 0;
    const pick = aiBuildAction(state, 0);
    expect([1, 3]).toContain(pick);
  });

  it('proposes mutually beneficial trades when one stadium completes a league', () => {
    const state = startGame({ players: buildPlayerConfigs('local'), seasonWeeks: 12, seed: 7 });
    state.players[1]!.isAI = true;
    state.players[2]!.isAI = true;
    state.currentPlayer = 1;
    state.properties[1]!.ownerId = 1;
    state.properties[3]!.ownerId = 2;

    const offer = aiProposeTradeAction(state, 1);
    expect(offer).not.toBeNull();
    expect(offer?.requestPropertyIds).toEqual([3]);
    expect(offer?.toId).toBe(2);
  });
});
