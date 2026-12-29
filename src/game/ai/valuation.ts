import { AUCTION_INCREMENT, GROUP_SPACE_IDS, SPACES_BY_ID } from '../board';
import { activePlayers, computeRent, playerOf, spaceOf } from '../engine';
import type { GameState, GroupId, PlayerId } from '../types';
import { VISIT_PROB, expectedRentExposure } from './probabilities';

const AGGRESSION: Record<number, number> = { 0: 1.0, 1: 1.02, 2: 0.96, 3: 1.08 };

export function groupIds(group: GroupId): number[] {
  return GROUP_SPACE_IDS[group];
}

export function completesGroup(state: GameState, playerId: PlayerId, propertyId: number): boolean {
  const space = spaceOf(propertyId);
  if (!space.group) return false;
  return groupIds(space.group).every(
    (id) => id === propertyId || state.properties[id]?.ownerId === playerId,
  );
}

export function ownsAnyInGroup(state: GameState, playerId: PlayerId, group: GroupId): number {
  return groupIds(group).filter((id) => state.properties[id]?.ownerId === playerId).length;
}

export function dynamicSafetyReserve(state: GameState, playerId: PlayerId, baseReserve: number): number {
  const { expectedRent, maxHit } = expectedRentExposure(state, playerId, computeRent);
  const dangerFloor = Math.min(2_600, Math.round(expectedRent * 1.4 + maxHit * 0.35));
  return Math.max(baseReserve, dangerFloor);
}

export function expectedGroupYieldScore(
  state: GameState,
  playerId: PlayerId,
  propertyId: number,
): number {
  const space = SPACES_BY_ID[propertyId];
  if (!space || !space.price) return 0;
  const prob = VISIT_PROB[propertyId] ?? 0.025;
  const opponents = Math.max(1, activePlayers(state).length - 1);
  if (space.type === 'stadium' && space.rent) {
    const targetRent = completesGroup(state, playerId, propertyId)
      ? space.rent[2] ?? space.rent[0] * 2
      : space.rent[0];
    return prob * targetRent * opponents;
  }
  if (space.type === 'media') {
    const owned = ownsAnyInGroup(state, playerId, 'media') + 1;
    const rent = [250, 500, 1000, 2000][Math.min(3, owned - 1)] ?? 250;
    return prob * rent * opponents;
  }
  if (space.type === 'facility') {
    const owned = ownsAnyInGroup(state, playerId, 'facilities') + 1;
    return prob * (owned >= 2 ? 700 : 280) * opponents;
  }
  return 0;
}

export function aiMaxBid(state: GameState, playerId: PlayerId, propertyId: number): number {
  const space = SPACES_BY_ID[propertyId];
  const prop = state.properties[propertyId];
  const player = state.players[playerId];
  if (!space || !prop || !player || prop.ownerId !== null) return 0;

  const price = space.price ?? 0;
  if (price <= 0) return 0;
  const group = space.group;
  const visitFactor = Math.max(0.85, Math.min(1.22, (VISIT_PROB[propertyId] ?? 0.025) / 0.025));
  let factor = (AGGRESSION[playerId] ?? 1) * (0.72 + 0.28 * visitFactor);

  if (group) {
    const ids = groupIds(group);
    const others = ids.filter((id) => id !== propertyId);
    const owned = others.filter((id) => state.properties[id]?.ownerId === playerId).length;
    if (owned === others.length && others.length > 0) {
      factor *= group === 'icons' ? 1.58 : group === 'grassroots' ? 1.35 : 1.48;
    } else if (owned > 0) {
      factor *= 1 + 0.16 * (owned / Math.max(1, others.length));
    }
    if (group === 'media') factor *= 1.08;
    if (group === 'facilities') factor *= 0.92;
    if (group === 'icons') factor *= 1.08;

    const blocking = activePlayers(state).some(
      (opponent) =>
        opponent.id !== playerId &&
        others.length > 0 &&
        others.every((id) => state.properties[id]?.ownerId === opponent.id),
    );
    if (blocking) factor *= 1.18;
  }

  const evBonus = expectedGroupYieldScore(state, playerId, propertyId) * 0.18;
  const completing = completesGroup(state, playerId, propertyId);
  const reserve = dynamicSafetyReserve(state, playerId, completing ? 150 : 450);
  const cap = Math.max(0, player.cash - reserve);
  const raw = Math.min(price * factor + evBonus, cap);
  return Math.max(0, Math.floor(raw / AUCTION_INCREMENT) * AUCTION_INCREMENT);
}

export function aiBuyDecision(state: GameState, playerId: PlayerId): 'buy' | 'auction' {
  const player = playerOf(state, playerId);
  const space = spaceOf(player.position);
  const price = space.price ?? 0;
  if (player.cash < price) return 'auction';
  if (!space.group) return 'buy';

  const completing = completesGroup(state, playerId, space.id);
  const ownedInGroup = ownsAnyInGroup(state, playerId, space.group);
  const blocking = activePlayers(state).some((opponent) => {
    if (opponent.id === playerId) return false;
    const others = groupIds(space.group!).filter((id) => id !== space.id);
    return others.length > 0 && others.every((id) => state.properties[id]?.ownerId === opponent.id);
  });

  const baseReserve = completing || blocking ? 250 : ownedInGroup > 0 ? 650 : 1050;
  const reserve = dynamicSafetyReserve(state, playerId, baseReserve);
  if (player.cash - price >= reserve) return 'buy';
  if (price <= 800 && player.cash - price >= 300) return 'buy';
  return 'auction';
}
