import { BOARD, JAIL_POSITION } from '../board';
import { CHANCE_CARDS, CHEST_CARDS } from '../cards';
import type { CardDef, GameState, PlayerId } from '../types';

const BOARD_SIZE = BOARD.length;
const THREE_DOUBLES_PROB = 1 / 216;

export const DICE_SUM_PROB: readonly number[] = (() => {
  const counts = Array<number>(13).fill(0);
  for (let d1 = 1; d1 <= 6; d1 += 1) {
    for (let d2 = 1; d2 <= 6; d2 += 1) {
      counts[d1 + d2] = (counts[d1 + d2] ?? 0) + 1;
    }
  }
  return counts.map((count) => count / 36);
})();

function nearestSpace(from: number, spaceType: 'media' | 'facility'): number {
  for (let step = 1; step < BOARD_SIZE; step += 1) {
    const idx = (from + step) % BOARD_SIZE;
    if (BOARD[idx]?.type === spaceType) return idx;
  }
  return from;
}

function addDistribution(
  target: number[],
  spaceId: number,
  weight: number,
  depth = 0,
): void {
  const space = BOARD[spaceId];
  if (!space) return;
  if (space.type === 'go-to-jail') {
    target[JAIL_POSITION] = (target[JAIL_POSITION] ?? 0) + weight;
    return;
  }
  if ((space.type === 'chance' || space.type === 'chest') && depth < 2) {
    const deck: CardDef[] = space.type === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
    const cardWeight = weight / deck.length;
    for (const card of deck) {
      const effect = card.effect;
      if (effect.type === 'goToJail') {
        target[JAIL_POSITION] = (target[JAIL_POSITION] ?? 0) + cardWeight;
      } else if (effect.type === 'moveTo') {
        addDistribution(target, effect.spaceId, cardWeight, depth + 1);
      } else if (effect.type === 'moveToNearest') {
        addDistribution(
          target,
          nearestSpace(spaceId, effect.spaceType),
          cardWeight,
          depth + 1,
        );
      } else if (effect.type === 'moveBy') {
        const nextId = (spaceId + effect.steps + BOARD_SIZE) % BOARD_SIZE;
        addDistribution(target, nextId, cardWeight, depth + 1);
      } else {
        target[spaceId] = (target[spaceId] ?? 0) + cardWeight;
      }
    }
    return;
  }
  target[spaceId] = (target[spaceId] ?? 0) + weight;
}

export const TRANSITION_MATRIX: readonly (readonly number[])[] = (() => {
  const matrix: number[][] = [];
  for (let from = 0; from < BOARD_SIZE; from += 1) {
    const row = Array<number>(BOARD_SIZE).fill(0);
    for (let sum = 2; sum <= 12; sum += 1) {
      const prob = (DICE_SUM_PROB[sum] ?? 0) * (1 - THREE_DOUBLES_PROB);
      const landed = (from + sum) % BOARD_SIZE;
      addDistribution(row, landed, prob);
    }
    row[JAIL_POSITION] = (row[JAIL_POSITION] ?? 0) + THREE_DOUBLES_PROB;
    matrix.push(row);
  }
  return matrix;
})();

export const VISIT_PROB: readonly number[] = (() => {
  let dist = Array<number>(BOARD_SIZE).fill(1 / BOARD_SIZE);
  for (let iter = 0; iter < 64; iter += 1) {
    const next = Array<number>(BOARD_SIZE).fill(0);
    for (let from = 0; from < BOARD_SIZE; from += 1) {
      const pFrom = dist[from] ?? 0;
      const row = TRANSITION_MATRIX[from];
      if (!row) continue;
      for (let to = 0; to < BOARD_SIZE; to += 1) {
        next[to] = (next[to] ?? 0) + pFrom * (row[to] ?? 0);
      }
    }
    dist = next;
  }
  return dist;
})();

export function expectedRentExposure(
  state: GameState,
  playerId: PlayerId,
  computeRentFn: (state: GameState, spaceId: number, diceTotal?: number) => number,
): { expectedRent: number; maxHit: number } {
  const player = state.players[playerId];
  if (!player || player.bankrupt) return { expectedRent: 0, maxHit: 0 };
  const row = TRANSITION_MATRIX[player.position];
  if (!row) return { expectedRent: 0, maxHit: 0 };

  let expectedRent = 0;
  let maxHit = 0;
  for (let spaceId = 0; spaceId < BOARD_SIZE; spaceId += 1) {
    const prob = row[spaceId] ?? 0;
    if (prob <= 0) continue;
    const space = BOARD[spaceId];
    const prop = state.properties[spaceId];
    if (space?.type === 'tax') {
      expectedRent += prob * (space.taxAmount ?? 0) * 0.5;
      continue;
    }
    if (!prop || prop.ownerId === null || prop.ownerId === playerId || prop.mortgaged) {
      continue;
    }
    const rent = computeRentFn(state, spaceId, 7);
    expectedRent += prob * rent;
    if (rent > maxHit) maxHit = rent;
  }
  return { expectedRent, maxHit };
}
