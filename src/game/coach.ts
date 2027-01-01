import { GROUP_SPACE_IDS, GROUPS, SPACES_BY_ID } from './board';
import {
  aiBuildAction,
  aiEvaluateTrade,
  aiMaxBid,
  dynamicSafetyReserve,
} from './ai';
import { completesGroup } from './ai/valuation';
import { expectedRentExposure } from './ai/probabilities';
import {
  activePlayers,
  computeRent,
  minAuctionBid,
  ownedPropertyIds,
  playerOf,
} from './engine';
import { formatMoney } from './format';
import type { GameState, PlayerId, TradeOffer } from './types';

export interface CoachAdvice {
  tone: 'good' | 'warn' | 'tip';
  headline: string;
  detail: string;
}

function rivalCompletesSet(state: GameState, playerId: PlayerId, propertyId: number): boolean {
  const space = SPACES_BY_ID[propertyId];
  if (!space?.group) return false;
  const others = GROUP_SPACE_IDS[space.group].filter((id) => id !== propertyId);
  return (
    others.length > 0 &&
    activePlayers(state).some(
      (rival) =>
        rival.id !== playerId &&
        others.every((id) => state.properties[id]?.ownerId === rival.id),
    )
  );
}

export function coachForBuy(state: GameState): CoachAdvice | null {
  if (state.phase !== 'awaiting-buy' || state.pendingBuyId === null) return null;
  const player = state.players[state.currentPlayer];
  const space = SPACES_BY_ID[state.pendingBuyId];
  if (!player || player.isAI || !space || !space.price) return null;

  const price = space.price;
  const cashAfter = player.cash - price;
  const completing = completesGroup(state, player.id, space.id);
  const blocking = rivalCompletesSet(state, player.id, space.id);
  const reserve = dynamicSafetyReserve(state, player.id, completing ? 250 : 750);
  const { maxHit } = expectedRentExposure(state, player.id, computeRent);
  const groupName = space.group ? GROUPS[space.group].shortName : 'this group';

  if (player.cash < price) {
    const cap = aiMaxBid(state, player.id, space.id);
    return {
      tone: 'warn',
      headline: `Short ${formatMoney(price - player.cash)} — goes to auction`,
      detail: cap >= 100
        ? `Aim to bid up to ${formatMoney(cap)} in the auction room while keeping cash safe.`
        : 'Pass the opening bid unless it goes cheaply — protect your bankroll.',
    };
  }

  if (completing && cashAfter >= reserve) {
    return {
      tone: 'good',
      headline: `Must-sign: completes ${groupName}`,
      detail: `Doubles base rent immediately and unlocks stand upgrades with ${formatMoney(cashAfter)} cash left.`,
    };
  }

  if (blocking && cashAfter >= 250) {
    return {
      tone: 'good',
      headline: `Block rival monopoly in ${groupName}`,
      detail: `Leaving this goes to auction where a rival only needs this ground to complete ${groupName}.`,
    };
  }

  if (cashAfter < reserve) {
    const maxSafe = Math.max(0, player.cash - reserve);
    return {
      tone: 'warn',
      headline: `Risky cash squeeze (${formatMoney(cashAfter)} left)`,
      detail: maxHit > cashAfter
        ? `Top rival threat ahead is ${formatMoney(maxHit)}. Sending to auction avoids spending over ~${formatMoney(maxSafe)}.`
        : `Consider auctioning to win below sticker price and preserve ~${formatMoney(reserve)} buffer.`,
    };
  }

  return {
    tone: 'tip',
    headline: `Solid signing (${formatMoney(cashAfter)} buffer left)`,
    detail: maxHit > 0
      ? `Safe margin above upcoming ${formatMoney(maxHit)} max rent risk on the next roll.`
      : `Builds portfolio value with plenty of liquidity for upcoming Matchweeks.`,
  };
}

export function coachForAuction(state: GameState): CoachAdvice | null {
  const auction = state.auction;
  if (state.phase !== 'auction' || !auction) return null;
  const bidder = state.players[auction.turnId];
  const space = SPACES_BY_ID[auction.propertyId];
  if (!bidder || bidder.isAI || !space || !space.price) return null;

  const minBid = minAuctionBid(auction);
  const reserve = dynamicSafetyReserve(state, bidder.id, 650);
  const safeCeiling = Math.max(0, Math.floor((bidder.cash - reserve) / 100) * 100);
  const evCap = aiMaxBid(state, bidder.id, space.id);
  const recommendedMax = Math.min(safeCeiling, Math.max(evCap, Math.round(space.price * 1.1)));

  if (completesGroup(state, bidder.id, space.id) && minBid <= bidder.cash - 200) {
    return {
      tone: 'good',
      headline: `Monopoly target — stretch up to ${formatMoney(Math.max(recommendedMax, space.price))}`,
      detail: 'Winning this unlocks full-set doubled rent and stadium upgrades.',
    };
  }

  if (minBid > safeCeiling) {
    return {
      tone: 'warn',
      headline: `Pass advised above ${formatMoney(safeCeiling)}`,
      detail: `Bidding higher dips into your ${formatMoney(reserve)} next-roll safety buffer.`,
    };
  }

  return {
    tone: 'tip',
    headline: `Value zone up to ${formatMoney(Math.max(minBid, recommendedMax))}`,
    detail: `List price is ${formatMoney(space.price)} — stay disciplined and fold if rivals push past value.`,
  };
}

export function coachForTrade(state: GameState, offer: TradeOffer, viewerId: PlayerId): CoachAdvice | null {
  const from = playerOf(state, offer.fromId);
  const to = playerOf(state, offer.toId);
  if (!from || !to) return null;

  const viewerIsTarget = viewerId === to.id;
  const evalPerspective: TradeOffer = viewerIsTarget
    ? offer
    : {
        fromId: offer.toId,
        toId: offer.fromId,
        giveCash: offer.requestCash,
        requestCash: offer.giveCash,
        givePropertyIds: offer.requestPropertyIds,
        requestPropertyIds: offer.givePropertyIds,
        giveFootballerIds: offer.requestFootballerIds,
        requestFootballerIds: offer.giveFootballerIds,
      };

  const verdict = aiEvaluateTrade(state, evalPerspective);
  const partnerId = viewerIsTarget ? from.id : to.id;
  const partnerName = viewerIsTarget ? from.club : to.club;
  const gainedProps = viewerIsTarget ? offer.givePropertyIds : offer.requestPropertyIds;
  const lostProps = viewerIsTarget ? offer.requestPropertyIds : offer.givePropertyIds;

  const youComplete = gainedProps.some((id) => completesGroup(state, viewerId, id));
  const rivalCompletes = lostProps.some((id) => completesGroup(state, partnerId, id));

  if (rivalCompletes && !youComplete) {
    return {
      tone: 'warn',
      headline: `Caution: hands ${partnerName} a full league`,
      detail: 'Ask for extra cash, a key stadium, or a top footballer before letting them complete a set.',
    };
  }

  if (youComplete) {
    return {
      tone: 'good',
      headline: 'Completes a full league for your club',
      detail: 'Unlocks doubled rent and upgrades — worth paying a fair premium to close it.',
    };
  }

  return {
    tone: verdict.accept ? 'good' : 'tip',
    headline: verdict.accept ? 'Fair-to-favorable exchange' : 'Slightly light on incoming value',
    detail: verdict.accept
      ? 'Asset values and league impact balance nicely in your favour.'
      : 'Rival valuation leans against this package — sweeten or request less to improve odds.',
  };
}

export function coachForTurn(state: GameState): CoachAdvice | null {
  const current = state.players[state.currentPlayer];
  if (!current || current.isAI || current.bankrupt) return null;

  if (state.phase === 'awaiting-jail') {
    const { maxHit } = expectedRentExposure(state, current.id, computeRent);
    if (maxHit >= 1200 && ownedPropertyIds(state, current.id).length > 0) {
      return {
        tone: 'tip',
        headline: 'Dangerous board ahead — rolling for free is smart',
        detail: `Max rival rent nearby is ${formatMoney(maxHit)}. Appealing saves £500k and shields you briefly.`,
      };
    }
    return {
      tone: 'tip',
      headline: 'VAR Room — pick bail if unowned grounds remain',
      detail: 'Pay £500k (or use VAR Review) when you still want to race for unowned leagues.',
    };
  }

  if (state.phase !== 'awaiting-roll') return null;

  if (current.packTokens > 0) {
    return {
      tone: 'good',
      headline: `Free Matchday Pack ready (${current.packTokens} available)`,
      detail: 'Open Market → Matchday Packs before rolling for free cash, VAR passes, or star players.',
    };
  }

  const upgradeId = aiBuildAction(state, current.id);
  if (upgradeId !== null) {
    const space = SPACES_BY_ID[upgradeId];
    if (space) {
      return {
        tone: 'good',
        headline: `Upgrade available: ${space.name}`,
        detail: 'Open My Assets (B) before rolling to build a stand while keeping a healthy reserve.',
      };
    }
  }

  const { maxHit } = expectedRentExposure(state, current.id, computeRent);
  if (maxHit >= 1200 && current.cash < maxHit) {
    return {
      tone: 'warn',
      headline: `Danger ahead: ${formatMoney(maxHit)} max rent within 1 roll`,
      detail: 'Keep a bank loan or free-agent release in mind if you land on a rival fortress.',
    };
  }

  if (state.turnNumber <= 2) {
    return {
      tone: 'tip',
      headline: 'Manage club before rolling',
      detail: 'Use My Assets (B), Market (M), or Transfers (T) anytime on your turn before rolling.',
    };
  }

  return null;
}
