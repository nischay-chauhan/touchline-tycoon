import { GROUP_SPACE_IDS, SPACES_BY_ID, STADIUM_GROUPS } from '../board';
import {
  getTradeBlockReason,
  ownedPropertyIds,
  playerOf,
} from '../engine';
import { formatMoney } from '../format';
import type { GameState, PlayerId, TradeEvaluation, TradeOffer } from '../types';
import { VISIT_PROB } from './probabilities';
import { dynamicSafetyReserve, groupIds } from './valuation';

function mortgageDebt(price: number, mortgaged: boolean): number {
  return mortgaged ? price * 0.5 : 0;
}

function incomingPropertyValue(
  state: GameState,
  propertyId: number,
  aiPropsAfter: Set<number>,
): number {
  const space = SPACES_BY_ID[propertyId];
  if (!space?.price) return 0;
  const prop = state.properties[propertyId];
  const price = space.price;
  const probBoost = Math.max(0.92, Math.min(1.18, (VISIT_PROB[propertyId] ?? 0.025) / 0.025));
  let value = (price * probBoost) - mortgageDebt(price, prop?.mortgaged ?? false);
  if (space.group) {
    const ids = groupIds(space.group);
    if (ids.every((id) => aiPropsAfter.has(id))) value += price * 0.56;
    else if (ids.some((id) => id !== propertyId && aiPropsAfter.has(id))) value += price * 0.14;
    if (space.group === 'icons') value += price * 0.08;
  }
  return value;
}

function outgoingPropertyValue(
  state: GameState,
  aiId: PlayerId,
  propertyId: number,
  fromPropsAfter: Set<number>,
): number {
  const space = SPACES_BY_ID[propertyId];
  if (!space?.price) return 0;
  const prop = state.properties[propertyId];
  const price = space.price;
  const probBoost = Math.max(0.92, Math.min(1.18, (VISIT_PROB[propertyId] ?? 0.025) / 0.025));
  let value = (price * probBoost) - mortgageDebt(price, prop?.mortgaged ?? false);
  if (space.group) {
    const ids = groupIds(space.group);
    const losingFullSet = ids.every((id) => state.properties[id]?.ownerId === aiId);
    const hasOthers = ids.some((id) => id !== propertyId && state.properties[id]?.ownerId === aiId);
    if (losingFullSet) value += price * 0.65;
    else if (hasOthers) value += price * 0.1;
    if (ids.every((id) => fromPropsAfter.has(id))) value += price * 0.4;
  }
  return value;
}

export function aiEvaluateTrade(state: GameState, offer: TradeOffer): TradeEvaluation {
  const ai = playerOf(state, offer.toId);
  const other = playerOf(state, offer.fromId);
  const club = ai.club;

  const aiOwned = new Set(ownedPropertyIds(state, ai.id));
  const otherOwned = new Set(ownedPropertyIds(state, other.id));

  const aiPropsAfter = new Set(aiOwned);
  for (const id of offer.givePropertyIds) aiPropsAfter.add(id);
  for (const id of offer.requestPropertyIds) aiPropsAfter.delete(id);

  const otherPropsAfter = new Set(otherOwned);
  for (const id of offer.requestPropertyIds) otherPropsAfter.add(id);
  for (const id of offer.givePropertyIds) otherPropsAfter.delete(id);

  let incoming = offer.giveCash;
  for (const id of offer.givePropertyIds) {
    incoming += incomingPropertyValue(state, id, aiPropsAfter);
  }
  for (const starId of offer.giveFootballerIds ?? []) {
    const star = state.footballers[starId];
    if (star) incoming += star.price * (star.rating >= 91 ? 1.08 : 0.98);
  }

  let outgoing = offer.requestCash;
  for (const id of offer.requestPropertyIds) {
    outgoing += outgoingPropertyValue(state, ai.id, id, otherPropsAfter);
  }
  for (const starId of offer.requestFootballerIds ?? []) {
    const star = state.footballers[starId];
    if (star) outgoing += star.price * (star.rating >= 91 ? 1.14 : 1.04);
  }

  const newMonopoly = [...aiPropsAfter].some((id) => {
    const space = SPACES_BY_ID[id];
    if (!space?.group) return false;
    const ids = groupIds(space.group);
    return ids.every((groupId) => aiPropsAfter.has(groupId)) && !ids.every((groupId) => aiOwned.has(groupId));
  });
  const losingMonopoly = offer.requestPropertyIds.some((id) => {
    const space = SPACES_BY_ID[id];
    if (!space?.group) return false;
    const ids = groupIds(space.group);
    return ids.every((groupId) => aiOwned.has(groupId)) && !ids.every((groupId) => aiPropsAfter.has(groupId));
  });

  const reserve = dynamicSafetyReserve(state, ai.id, 1_500);
  if (offer.requestCash > 0 && ai.cash - offer.requestCash < reserve) {
    outgoing += offer.requestCash * 0.1;
  }

  if (losingMonopoly && !newMonopoly) {
    return {
      accept: false,
      message: `${ai.name}: “I'm not breaking up a full set unless something special comes back. That offer isn't it.”`,
    };
  }

  if (incoming <= 0 && outgoing <= 0) {
    return { accept: false, message: `${ai.name}: “There's nothing in that for ${club}.”` };
  }

  const threshold = newMonopoly ? 0.98 : 1.07;
  const accept = incoming >= outgoing * threshold;

  if (accept) {
    const profit = incoming - outgoing;
    const message =
      profit >= 0
        ? `${ai.name}: “That's a fair deal for ${club}. Shake on it.”`
        : newMonopoly
          ? `${ai.name}: “A full set! I'll stretch the budget for that. Deal.”`
          : `${ai.name}: “Close enough — ${club} can live with that. Deal.”`;
    return { accept: true, message };
  }

  const shortfall = outgoing * threshold - incoming;
  const message =
    shortfall > 0
      ? `${ai.name}: “Not quite enough for ${club}. Sweeten it by around ${formatMoney(Math.ceil(shortfall / 100) * 100)} and we can talk.”`
      : `${ai.name}: “I don't see the value for ${club} in that one.”`;
  return { accept: false, message };
}

export function aiProposeTradeAction(state: GameState, aiId: PlayerId): TradeOffer | null {
  const ai = playerOf(state, aiId);
  if (ai.bankrupt || state.phase !== 'awaiting-roll') return null;

  const reserve = dynamicSafetyReserve(state, aiId, 1_800);
  const spareCash = Math.max(0, Math.floor((ai.cash - reserve) / 50) * 50);

  for (const group of STADIUM_GROUPS) {
    const ids = GROUP_SPACE_IDS[group];
    const missing = ids.filter((id) => state.properties[id]?.ownerId !== aiId);
    if (missing.length !== 1) continue;
    const targetId = missing[0];
    if (targetId === undefined) continue;
    const prop = state.properties[targetId];
    const space = SPACES_BY_ID[targetId];
    if (!prop || prop.ownerId === null || prop.level > 0 || !space?.price) continue;

    const partnerId = prop.ownerId;
    const partner = state.players[partnerId];
    if (!partner || partner.bankrupt) continue;

    for (const mult of [1.35, 1.5, 1.65]) {
      const bidPrice = Math.min(spareCash, Math.ceil((space.price * mult) / 50) * 50);
      if (bidPrice < Math.round(space.price * 1.15)) continue;
      const cashOffer: TradeOffer = {
        fromId: aiId,
        toId: partnerId,
        giveCash: bidPrice,
        requestCash: 0,
        givePropertyIds: [],
        requestPropertyIds: [targetId],
      };
      if (getTradeBlockReason(state, cashOffer) !== null) continue;
      if (!partner.isAI || aiEvaluateTrade(state, cashOffer).accept) {
        return cashOffer;
      }
    }

    const aiGiveCandidate = ownedPropertyIds(state, aiId).find((id) => {
      const candidateSpace = SPACES_BY_ID[id];
      const candidateProp = state.properties[id];
      if (!candidateSpace?.group || !candidateProp || candidateProp.level > 0) return false;
      if (candidateSpace.group === group) return false;
      const groupMembers = GROUP_SPACE_IDS[candidateSpace.group];
      return groupMembers.some((gid) => state.properties[gid]?.ownerId === partnerId);
    });

    if (aiGiveCandidate !== undefined) {
      const giveSpace = SPACES_BY_ID[aiGiveCandidate];
      const diff = (space.price - (giveSpace?.price ?? 0)) + 200;
      const giveCash = diff > 0 ? Math.min(spareCash, Math.ceil(diff / 50) * 50) : 0;
      const swapOffer: TradeOffer = {
        fromId: aiId,
        toId: partnerId,
        giveCash,
        requestCash: 0,
        givePropertyIds: [aiGiveCandidate],
        requestPropertyIds: [targetId],
      };
      if (getTradeBlockReason(state, swapOffer) === null) {
        if (!partner.isAI || aiEvaluateTrade(state, swapOffer).accept) {
          return swapOffer;
        }
      }
    }
  }

  return null;
}
