import { SPACES_BY_ID } from '../board';
import { formatMoney } from '../format';
import { MAX_SQUAD_SIZE } from '../players';
import type { GameState, TradeOffer } from '../types';
import {
  addLog,
  clone,
  ownedFootballers,
  playerOf,
  requireReason,
  spaceOf,
} from './helpers';

export function getTradeBlockReason(state: GameState, offer: TradeOffer): string | null {
  if (state.phase !== 'awaiting-roll' && state.phase !== 'awaiting-jail') {
    return 'Transfers can only be agreed before you roll.';
  }
  if (offer.fromId !== state.currentPlayer) return 'Only the club on the clock can propose a transfer.';
  if (offer.fromId === offer.toId) return 'Choose a different club to trade with.';
  const from = state.players[offer.fromId];
  const to = state.players[offer.toId];
  if (!from || !to) return 'Unknown club.';
  if (from.bankrupt || to.bankrupt) return 'Both clubs must still be active.';

  const giveStarIds = offer.giveFootballerIds ?? [];
  const requestStarIds = offer.requestFootballerIds ?? [];

  if (
    !Number.isInteger(offer.giveCash) ||
    !Number.isInteger(offer.requestCash) ||
    offer.giveCash < 0 ||
    offer.requestCash < 0
  ) {
    return 'Cash amounts must be whole, positive numbers.';
  }
  if (offer.giveCash > from.cash) {
    return `${from.club} only have ${formatMoney(from.cash)} in cash.`;
  }
  if (offer.requestCash > to.cash) {
    return `${to.club} only have ${formatMoney(to.cash)} in cash.`;
  }
  if (
    offer.giveCash === 0 &&
    offer.requestCash === 0 &&
    offer.givePropertyIds.length === 0 &&
    offer.requestPropertyIds.length === 0 &&
    giveStarIds.length === 0 &&
    requestStarIds.length === 0
  ) {
    return 'Add at least one stadium, star player or cash amount to the offer.';
  }

  const allIds = [...offer.givePropertyIds, ...offer.requestPropertyIds];
  if (new Set(allIds).size !== allIds.length) return 'A stadium cannot appear twice in the same transfer.';

  const allStarIds = [...giveStarIds, ...requestStarIds];
  if (new Set(allStarIds).size !== allStarIds.length) return 'A player cannot appear twice in the same transfer.';

  for (const id of offer.givePropertyIds) {
    const prop = state.properties[id];
    const space = SPACES_BY_ID[id];
    if (!prop || !space?.price) return 'Invalid stadium in the offer.';
    if (prop.ownerId !== from.id) return `${space.name} does not belong to ${from.club}.`;
    if (prop.level > 0) return `Sell the upgrades on ${space.name} before including it in a transfer.`;
  }
  for (const id of offer.requestPropertyIds) {
    const prop = state.properties[id];
    const space = SPACES_BY_ID[id];
    if (!prop || !space?.price) return 'Invalid stadium in the offer.';
    if (prop.ownerId !== to.id) return `${space.name} does not belong to ${to.club}.`;
    if (prop.level > 0) return `Sell the upgrades on ${space.name} before including it in a transfer.`;
  }

  for (const id of giveStarIds) {
    const star = state.footballers[id];
    if (!star) return 'Invalid player in the offer.';
    if (state.squadMarket[id] !== from.id) return `${star.name} does not belong to ${from.club}.`;
  }
  for (const id of requestStarIds) {
    const star = state.footballers[id];
    if (!star) return 'Invalid player in the offer.';
    if (state.squadMarket[id] !== to.id) return `${star.name} does not belong to ${to.club}.`;
  }

  const fromSquadAfter = ownedFootballers(state, from.id).length - giveStarIds.length + requestStarIds.length;
  const toSquadAfter = ownedFootballers(state, to.id).length - requestStarIds.length + giveStarIds.length;
  if (fromSquadAfter > MAX_SQUAD_SIZE) {
    return `${from.club} cannot hold more than ${MAX_SQUAD_SIZE} star players.`;
  }
  if (toSquadAfter > MAX_SQUAD_SIZE) {
    return `${to.club} cannot hold more than ${MAX_SQUAD_SIZE} star players.`;
  }
  return null;
}

export function describeTrade(state: GameState, offer: TradeOffer): string {
  const from = playerOf(state, offer.fromId);
  const to = playerOf(state, offer.toId);
  const giveParts: string[] = [];
  const requestParts: string[] = [];
  if (offer.giveCash > 0) giveParts.push(formatMoney(offer.giveCash));
  for (const id of offer.givePropertyIds) giveParts.push(spaceOf(id).name);
  for (const id of offer.giveFootballerIds ?? []) {
    const star = state.footballers[id];
    if (star) giveParts.push(star.name);
  }
  if (offer.requestCash > 0) requestParts.push(formatMoney(offer.requestCash));
  for (const id of offer.requestPropertyIds) requestParts.push(spaceOf(id).name);
  for (const id of offer.requestFootballerIds ?? []) {
    const star = state.footballers[id];
    if (star) requestParts.push(star.name);
  }

  const giveText = giveParts.length ? giveParts.join(' + ') : 'nothing';
  const requestText = requestParts.length ? requestParts.join(' + ') : 'nothing';
  return `${from.club} send ${giveText} to ${to.club} in exchange for ${requestText}.`;
}

export function executeTrade(state: GameState, offer: TradeOffer): GameState {
  requireReason(getTradeBlockReason(state, offer));
  const draft = clone(state);
  const from = playerOf(draft, offer.fromId);
  const to = playerOf(draft, offer.toId);

  const summary = describeTrade(draft, offer);
  from.cash = from.cash - offer.giveCash + offer.requestCash;
  to.cash = to.cash - offer.requestCash + offer.giveCash;
  for (const id of offer.givePropertyIds) {
    const prop = draft.properties[id];
    if (prop) prop.ownerId = to.id;
  }
  for (const id of offer.requestPropertyIds) {
    const prop = draft.properties[id];
    if (prop) prop.ownerId = from.id;
  }
  for (const id of offer.giveFootballerIds ?? []) {
    if (id in draft.squadMarket) draft.squadMarket[id] = to.id;
  }
  for (const id of offer.requestFootballerIds ?? []) {
    if (id in draft.squadMarket) draft.squadMarket[id] = from.id;
  }
  draft.tradeCount += 1;
  addLog(draft, 'trade', `Transfer agreed: ${summary}`, from.id);
  return draft;
}
