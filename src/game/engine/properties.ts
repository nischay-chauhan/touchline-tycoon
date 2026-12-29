import {
  GROUP_SPACE_IDS,
  GROUPS,
  LEVEL_NAMES,
  MAX_LEVEL,
  SPACES_BY_ID,
} from '../board';
import { formatMoney } from '../format';
import type { GameState, PlayerId } from '../types';
import {
  addLog,
  assetPhaseReason,
  clone,
  mortgageValue,
  playerOf,
  propOf,
  requireReason,
  sellToBankValue,
  spaceOf,
  unmortgageCost,
  upgradeSellValue,
} from './helpers';

export function getBuildBlockReason(
  state: GameState,
  propertyId: number,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, false);
  if (phaseReason) return phaseReason;
  const player = playerOf(state, playerId);
  const space = SPACES_BY_ID[propertyId];
  if (!space || space.type !== 'stadium' || !space.group) return 'Only stadiums can be upgraded.';
  const prop = state.properties[propertyId];
  if (!prop || prop.ownerId !== playerId) return 'You do not own this stadium.';
  if (prop.mortgaged) return 'Repay the bank loan before upgrading.';
  const group = GROUPS[space.group];
  const ids = GROUP_SPACE_IDS[space.group];
  if (!ids.every((id) => state.properties[id]?.ownerId === playerId)) {
    return `Own all ${group.size} stadiums in ${group.name} to build here.`;
  }
  if (ids.some((id) => state.properties[id]?.mortgaged)) {
    return 'Clear all bank loans in this group first.';
  }
  if (prop.level >= MAX_LEVEL) return 'This stadium is already an Iconic Arena.';
  const cost = space.houseCost ?? 0;
  if (player.cash < cost) return `Not enough cash — you need ${formatMoney(cost)}.`;
  const newLevels = ids.map((id) => (id === propertyId ? (state.properties[id]?.level ?? 0) + 1 : (state.properties[id]?.level ?? 0)));
  if (Math.max(...newLevels) - Math.min(...newLevels) > 1) {
    return 'Build evenly — upgrade the lowest-tier stadium in this group first.';
  }
  return null;
}

export function getSellUpgradeBlockReason(
  state: GameState,
  propertyId: number,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, true);
  if (phaseReason) return phaseReason;
  const space = SPACES_BY_ID[propertyId];
  const prop = state.properties[propertyId];
  if (!space || !prop || prop.ownerId !== playerId) return 'You do not own this asset.';
  if (prop.level <= 0) return 'There are no upgrades to sell here.';
  const ids = space.group ? GROUP_SPACE_IDS[space.group] : [propertyId];
  const levels = ids.map((id) => state.properties[id]?.level ?? 0);
  if (prop.level < Math.max(...levels)) return 'Sell from the highest-tier stadium in the group first.';
  return null;
}

export function getMortgageBlockReason(
  state: GameState,
  propertyId: number,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, true);
  if (phaseReason) return phaseReason;
  const prop = state.properties[propertyId];
  if (!prop || prop.ownerId !== playerId) return 'You do not own this asset.';
  if (prop.mortgaged) return 'This asset is already under a bank loan.';
  if (prop.level > 0) return 'Sell all upgrades on this stadium before taking a loan.';
  return null;
}

export function getUnmortgageBlockReason(
  state: GameState,
  propertyId: number,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, false);
  if (phaseReason) return phaseReason;
  const player = playerOf(state, playerId);
  const prop = state.properties[propertyId];
  if (!prop || prop.ownerId !== playerId) return 'You do not own this asset.';
  if (!prop.mortgaged) return 'This asset is not under a bank loan.';
  const cost = unmortgageCost(propertyId);
  if (player.cash < cost) return `Not enough cash — you need ${formatMoney(cost)}.`;
  return null;
}

export function getSellToBankBlockReason(
  state: GameState,
  propertyId: number,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, true);
  if (phaseReason) return phaseReason;
  const prop = state.properties[propertyId];
  if (!prop || prop.ownerId !== playerId) return 'You do not own this asset.';
  if (prop.mortgaged) return 'This asset is already loaned to the bank.';
  return null;
}

export function buildUpgrade(state: GameState, propertyId: number): GameState {
  requireReason(getBuildBlockReason(state, propertyId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const cost = space.houseCost ?? 0;
  player.cash -= cost;
  prop.level += 1;
  addLog(draft, 'build', `${player.club} upgraded ${space.name} to ${LEVEL_NAMES[prop.level] ?? 'a new tier'} for ${formatMoney(cost)}.`, player.id, cost);
  return draft;
}

export function sellUpgrade(state: GameState, propertyId: number): GameState {
  requireReason(getSellUpgradeBlockReason(state, propertyId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const payout = upgradeSellValue(propertyId);
  prop.level -= 1;
  player.cash += payout;
  addLog(draft, 'money-in', `${player.club} sold upgrades at ${space.name} for ${formatMoney(payout)}.`, player.id, payout);
  return draft;
}

export function mortgageProperty(state: GameState, propertyId: number): GameState {
  requireReason(getMortgageBlockReason(state, propertyId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const payout = mortgageValue(propertyId);
  prop.mortgaged = true;
  player.cash += payout;
  addLog(draft, 'property', `${player.club} took a bank loan against ${space.name} for ${formatMoney(payout)}.`, player.id, payout);
  return draft;
}

export function unmortgageProperty(state: GameState, propertyId: number): GameState {
  requireReason(getUnmortgageBlockReason(state, propertyId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const cost = unmortgageCost(propertyId);
  player.cash -= cost;
  prop.mortgaged = false;
  addLog(draft, 'property', `${player.club} cleared the bank loan on ${space.name} for ${formatMoney(cost)}.`, player.id, cost);
  return draft;
}

export function sellPropertyToBank(state: GameState, propertyId: number): GameState {
  requireReason(getSellToBankBlockReason(state, propertyId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const payout = sellToBankValue(draft, propertyId);
  prop.ownerId = null;
  prop.level = 0;
  prop.mortgaged = false;
  player.cash += payout;
  addLog(draft, 'property', `${player.club} sold ${space.name} to the bank for ${formatMoney(payout)}.`, player.id, payout);
  return draft;
}
