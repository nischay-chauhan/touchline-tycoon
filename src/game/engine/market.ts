import { AUCTION_START } from '../board';
import { formatMoney } from '../format';
import { MAX_SQUAD_SIZE } from '../players';
import type { AuctionState, GameState, PlayerId } from '../types';
import {
  addLog,
  assert,
  assetPhaseReason,
  clone,
  error,
  minAuctionBid,
  ownedFootballers,
  playerOf,
  propOf,
  releaseFootballerValue,
  requireReason,
  spaceOf,
} from './helpers';
import { finishAction } from './lifecycle';

export function startAuction(state: GameState, propertyId: number): void {
  const order: PlayerId[] = [];
  const count = state.players.length;
  for (let step = 0; step < count; step += 1) {
    const id = (state.currentPlayer + step) % count;
    const player = state.players[id];
    if (player && !player.bankrupt) order.push(id);
  }
  const firstBidder = order[0];
  assert(firstBidder !== undefined, 'No active clubs available for the auction');

  state.auction = {
    propertyId,
    order,
    activeIds: [...order],
    turnId: firstBidder,
    currentBid: 0,
    highBidderId: null,
  };
  state.phase = 'auction';
  const space = spaceOf(propertyId);
  addLog(state, 'auction', `${space.name} goes to auction. Opening bid ${formatMoney(AUCTION_START)}.`);
}

function nextAuctionBidder(auction: AuctionState, afterId: PlayerId): PlayerId {
  const start = auction.order.indexOf(afterId);
  const count = auction.order.length;
  for (let step = 1; step <= count; step += 1) {
    const id = auction.order[(start + step) % count];
    if (id !== undefined && auction.activeIds.includes(id)) return id;
  }
  return error('No active bidder remains in the auction');
}

function finalizeAuction(state: GameState): void {
  const auction = state.auction;
  assert(auction, 'No auction is running');
  const winnerId = auction.highBidderId;
  assert(winnerId !== null, 'Nobody has bid in this auction');
  const winner = playerOf(state, winnerId);
  const amount = auction.currentBid;
  const propertyId = auction.propertyId;
  const space = spaceOf(propertyId);
  const prop = propOf(state, propertyId);

  assert(winner.cash >= amount, 'The winning bidder cannot cover their bid');
  winner.cash -= amount;
  prop.ownerId = winnerId;
  state.auction = null;
  addLog(state, 'auction', `${winner.club} won ${space.name} at auction for ${formatMoney(amount)}.`, winnerId, amount);
  finishAction(state);
}

export function buyProperty(state: GameState): GameState {
  assert(state.phase === 'awaiting-buy' && state.pendingBuyId !== null, 'No stadium is waiting to be signed');
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const propertyId = draft.pendingBuyId as number;
  const space = spaceOf(propertyId);
  const prop = propOf(draft, propertyId);
  const price = space.price ?? 0;

  assert(prop.ownerId === null, 'That stadium already has an owner');
  assert(player.cash >= price, 'Not enough cash to sign this stadium');

  player.cash -= price;
  prop.ownerId = player.id;
  draft.pendingBuyId = null;
  addLog(draft, 'property', `${player.club} signed ${space.name} for ${formatMoney(price)}.`, player.id, price);
  finishAction(draft);
  return draft;
}

export function declineProperty(state: GameState): GameState {
  assert(state.phase === 'awaiting-buy' && state.pendingBuyId !== null, 'No stadium is waiting to be signed');
  const draft = clone(state);
  const propertyId = draft.pendingBuyId as number;
  draft.pendingBuyId = null;
  startAuction(draft, propertyId);
  return draft;
}

export function auctionBid(state: GameState, amount: number): GameState {
  assert(state.phase === 'auction' && state.auction, 'No auction is running');
  const draft = clone(state);
  const auction = draft.auction as AuctionState;
  const bidder = playerOf(draft, auction.turnId);
  const space = spaceOf(auction.propertyId);

  assert(Number.isInteger(amount) && amount > 0, 'Bids must be whole pounds');
  assert(amount >= minAuctionBid(auction), `The minimum bid is ${formatMoney(minAuctionBid(auction))}`);
  assert(amount <= bidder.cash, `${bidder.club} cannot afford that bid`);

  auction.currentBid = amount;
  auction.highBidderId = bidder.id;
  addLog(draft, 'auction', `${bidder.club} bid ${formatMoney(amount)} for ${space.name}.`, bidder.id, amount);

  if (auction.activeIds.length === 1) {
    finalizeAuction(draft);
    return draft;
  }
  auction.turnId = nextAuctionBidder(auction, bidder.id);
  return draft;
}

export function auctionPass(state: GameState): GameState {
  assert(state.phase === 'auction' && state.auction, 'No auction is running');
  const draft = clone(state);
  const auction = draft.auction as AuctionState;
  const passerId = auction.turnId;
  const space = spaceOf(auction.propertyId);

  auction.activeIds = auction.activeIds.filter((id) => id !== passerId);

  if (auction.highBidderId !== null && auction.activeIds.length === 1) {
    finalizeAuction(draft);
    return draft;
  }

  if (auction.activeIds.length === 0) {
    addLog(draft, 'auction', `No club bid for ${space.name}. It stays on the market.`);
    draft.auction = null;
    finishAction(draft);
    return draft;
  }

  auction.turnId = nextAuctionBidder(auction, passerId);
  return draft;
}

export function getSignFootballerBlockReason(
  state: GameState,
  footballerId: string,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, false);
  if (phaseReason) return phaseReason;
  const star = state.footballers[footballerId];
  if (!star) return 'Unknown player.';
  const ownerId = state.squadMarket[footballerId];
  if (ownerId !== null) {
    const owner = ownerId !== undefined ? state.players[ownerId] : undefined;
    return owner ? `${star.name} already plays for ${owner.club}.` : 'This player is not a free agent.';
  }
  if (ownedFootballers(state, playerId).length >= MAX_SQUAD_SIZE) {
    return `Squad full — max ${MAX_SQUAD_SIZE} star players per club.`;
  }
  const player = playerOf(state, playerId);
  if (player.cash < star.price) {
    return `Not enough cash — you need ${formatMoney(star.price)}.`;
  }
  return null;
}

export function getReleaseFootballerBlockReason(
  state: GameState,
  footballerId: string,
  playerId: PlayerId = state.currentPlayer,
): string | null {
  const phaseReason = assetPhaseReason(state, playerId, true);
  if (phaseReason) return phaseReason;
  const star = state.footballers[footballerId];
  if (!star) return 'Unknown player.';
  if (state.squadMarket[footballerId] !== playerId) return `${star.name} is not in your squad.`;
  return null;
}

export function signFootballer(state: GameState, footballerId: string): GameState {
  requireReason(getSignFootballerBlockReason(state, footballerId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const star = draft.footballers[footballerId];
  assert(star, 'Unknown player.');
  player.cash -= star.price;
  draft.squadMarket[footballerId] = player.id;
  addLog(draft, 'property', `${player.club} signed ${star.name} from the transfer market for ${formatMoney(star.price)}.`, player.id, star.price);
  return draft;
}

export function releaseFootballer(state: GameState, footballerId: string): GameState {
  requireReason(getReleaseFootballerBlockReason(state, footballerId));
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const star = draft.footballers[footballerId];
  assert(star, 'Unknown player.');
  const payout = releaseFootballerValue(star);
  draft.squadMarket[footballerId] = null;
  player.cash += payout;
  addLog(draft, 'money-in', `${player.club} released ${star.name} to the transfer market for ${formatMoney(payout)}.`, player.id, payout);
  return draft;
}
