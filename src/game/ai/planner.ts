import { AUCTION_START, BOARD, JAIL_FINE, SPACES_BY_ID } from '../board';
import {
  activePlayers,
  computeRent,
  freeAgentFootballers,
  getBuildBlockReason,
  getMortgageBlockReason,
  getReleaseFootballerBlockReason,
  getSellUpgradeBlockReason,
  getSignFootballerBlockReason,
  minAuctionBid,
  ownedFootballers,
  ownedPropertyIds,
  playerOf,
  spaceOf,
  unmortgageCost,
} from '../engine';
import type { GameState, GroupId, PlayerId } from '../types';
import { VISIT_PROB, expectedRentExposure } from './probabilities';
import { aiMaxBid, dynamicSafetyReserve, groupIds } from './valuation';

export type AiAssetAction =
  | { type: 'sellUpgrade'; propertyId: number }
  | { type: 'mortgage'; propertyId: number }
  | { type: 'releaseFootballer'; footballerId: string };

export function aiAuctionBid(state: GameState): number | null {
  const auction = state.auction;
  if (!auction) return null;
  const bidder = playerOf(state, auction.turnId);
  const minimum = minAuctionBid(auction);
  const max = aiMaxBid(state, bidder.id, auction.propertyId);
  if (bidder.cash < minimum || max < minimum) return null;
  return Math.max(minimum, AUCTION_START);
}

export function aiJailAction(state: GameState): 'card' | 'pay' | 'roll' {
  const player = playerOf(state, state.currentPlayer);
  const unownedCount = BOARD.filter(
    (space) => space.price !== undefined && state.properties[space.id]?.ownerId === null,
  ).length;
  const lateGame = unownedCount <= 6;

  if (lateGame) {
    let worstOpponentThreat = 0;
    for (const [idStr, prop] of Object.entries(state.properties)) {
      if (prop.ownerId === null || prop.ownerId === player.id || prop.mortgaged) continue;
      const rent = computeRent(state, Number(idStr), 7);
      if (rent > worstOpponentThreat) worstOpponentThreat = rent;
    }
    if (worstOpponentThreat >= 1_200) return 'roll';
  }

  if (player.heldCards.length > 0) return 'card';
  const reserve = dynamicSafetyReserve(state, player.id, 1_800);
  if (player.cash >= JAIL_FINE + reserve) return 'pay';
  return 'roll';
}

export function aiBuildAction(state: GameState, playerId: PlayerId): number | null {
  const player = playerOf(state, playerId);
  const reserve = dynamicSafetyReserve(
    state,
    playerId,
    550 + 180 * ownedPropertyIds(state, playerId).length,
  );
  const opponents = Math.max(1, activePlayers(state).length - 1);
  let best: { id: number; score: number } | null = null;

  for (const id of ownedPropertyIds(state, playerId)) {
    if (getBuildBlockReason(state, id, playerId) !== null) continue;
    const space = spaceOf(id);
    const prop = state.properties[id];
    if (!space.rent || !prop) continue;
    const cost = space.houseCost ?? 0;
    if (player.cash - cost < reserve) continue;
    const currentRent = computeRent(state, id);
    const nextRent = space.rent[Math.min(prop.level + 1, 5)] ?? currentRent;
    const visitWeight = VISIT_PROB[id] ?? 0.025;
    const tierSweetSpot = prop.level === 2 ? 1.18 : 1.0;
    const score = ((nextRent - currentRent) * visitWeight * opponents * tierSweetSpot) / Math.max(1, cost);
    if (!best || score > best.score) best = { id, score };
  }
  return best?.id ?? null;
}

export function aiUnmortgageAction(state: GameState, playerId: PlayerId): number | null {
  const player = playerOf(state, playerId);
  const reserve = dynamicSafetyReserve(state, playerId, 1_600);
  const candidates = ownedPropertyIds(state, playerId)
    .filter((id) => state.properties[id]?.mortgaged)
    .map((id) => {
      const space = SPACES_BY_ID[id];
      const baseRent = space?.rent?.[0] ?? 250;
      const prob = VISIT_PROB[id] ?? 0.025;
      const cost = unmortgageCost(id);
      return { id, cost, yieldRatio: (baseRent * prob) / Math.max(1, cost) };
    })
    .sort((a, b) => b.yieldRatio - a.yieldRatio || a.cost - b.cost);

  for (const candidate of candidates) {
    if (player.cash - candidate.cost >= reserve) return candidate.id;
  }
  return null;
}

export function aiSignFootballerAction(state: GameState, playerId: PlayerId): string | null {
  const player = playerOf(state, playerId);
  const squad = ownedFootballers(state, playerId);
  if (squad.length >= 3) return null;

  const stadiumCount = ownedPropertyIds(state, playerId).filter(
    (id) => SPACES_BY_ID[id]?.type === 'stadium',
  ).length;
  const reserve = dynamicSafetyReserve(state, playerId, 2_800 + squad.length * 600);
  const { expectedRent } = expectedRentExposure(state, playerId, computeRent);

  let best: { id: string; score: number } | null = null;
  for (const star of freeAgentFootballers(state)) {
    if (getSignFootballerBlockReason(state, star.id, playerId) !== null) continue;
    if (player.cash - star.price < reserve) continue;
    let roleEv = 220;
    if (star.role === 'MID') roleEv = 100 + stadiumCount * 95;
    if (star.role === 'DEF') roleEv = 140 + Math.min(200, expectedRent * 0.12);
    const score = (star.rating * 3 + roleEv) / Math.max(1, star.price);
    if (!best || score > best.score) best = { id: star.id, score };
  }
  return best?.id ?? null;
}

function isFullGroup(state: GameState, playerId: PlayerId, group: GroupId): boolean {
  return groupIds(group).every((id) => state.properties[id]?.ownerId === playerId);
}

export function aiRaiseFundsAction(state: GameState, playerId: PlayerId): AiAssetAction | null {
  const owned = ownedPropertyIds(state, playerId);

  const upgradeCandidates = owned
    .filter(
      (id) =>
        (state.properties[id]?.level ?? 0) > 0 &&
        getSellUpgradeBlockReason(state, id, playerId) === null,
    )
    .sort((a, b) => {
      const aLoss = (SPACES_BY_ID[a]?.rent?.[state.properties[a]?.level ?? 1] ?? 0) * (VISIT_PROB[a] ?? 0.025);
      const bLoss = (SPACES_BY_ID[b]?.rent?.[state.properties[b]?.level ?? 1] ?? 0) * (VISIT_PROB[b] ?? 0.025);
      return aLoss - bLoss;
    });
  const upgradeId = upgradeCandidates[0];
  if (upgradeId !== undefined) return { type: 'sellUpgrade', propertyId: upgradeId };

  const mortgageCandidates = owned
    .filter((id) => getMortgageBlockReason(state, id, playerId) === null)
    .sort((a, b) => {
      const aSpace = SPACES_BY_ID[a];
      const bSpace = SPACES_BY_ID[b];
      const aFull = aSpace?.group ? isFullGroup(state, playerId, aSpace.group) : false;
      const bFull = bSpace?.group ? isFullGroup(state, playerId, bSpace.group) : false;
      if (aFull !== bFull) return Number(aFull) - Number(bFull);
      const aEv = computeRent(state, a) * (VISIT_PROB[a] ?? 0.025);
      const bEv = computeRent(state, b) * (VISIT_PROB[b] ?? 0.025);
      return aEv - bEv;
    });
  const mortgageId = mortgageCandidates[0];
  if (mortgageId !== undefined) return { type: 'mortgage', propertyId: mortgageId };

  const releaseCandidate = ownedFootballers(state, playerId)
    .filter((star) => getReleaseFootballerBlockReason(state, star.id, playerId) === null)
    .sort((a, b) => a.price - b.price)[0];
  if (releaseCandidate) return { type: 'releaseFootballer', footballerId: releaseCandidate.id };

  return null;
}
