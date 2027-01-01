import {
  aiAuctionBid,
  aiBuildAction,
  aiBuyDecision,
  aiJailAction,
  aiProposeTradeAction,
  aiRaiseFundsAction,
  aiSignFootballerAction,
  aiUnmortgageAction,
} from './ai';
import {
  acknowledgeCard,
  auctionBid,
  auctionPass,
  buildUpgrade,
  buyProperty,
  declareBankruptcy,
  declineProperty,
  executeTrade,
  getTradeBlockReason,
  jailPay,
  jailUseCard,
  mortgageProperty,
  openClubPack,
  playerOf,
  releaseFootballer,
  resolveLanding,
  resolvePendingPayment,
  rollFromFree,
  rollFromJail,
  sellUpgrade,
  signFootballer,
  stepMove,
  unmortgageProperty,
} from './engine';
import type { GameState, PlayerId, TradeOffer } from './types';

export interface AutoStepContext {
  readonly runId: number;
  isActive: () => boolean;
  getState: () => GameState;
  setState: (next: GameState) => void;
  sleep: (ms: number) => Promise<void>;
  getLastPresentedRollSeq: () => number;
  setLastPresentedRollSeq: (seq: number) => void;
  canAttemptAiTrade: (aiId: PlayerId, propertyId: number, round: number) => boolean;
  markAiTradeAttempt: (aiId: PlayerId, propertyId: number, nextRound: number) => void;
  onHumanTradeOffer: (offer: TradeOffer) => void;
  hasPendingHumanOffer: () => boolean;
}

async function stepMoving(ctx: AutoStepContext): Promise<boolean> {
  while (ctx.getState().phase === 'moving' && ctx.getState().move) {
    const move = ctx.getState().move;
    if (!move) break;
    if (move.remaining > 0) {
      await ctx.sleep(115);
      if (!ctx.isActive()) return false;
      const latest = ctx.getState();
      if (latest.phase === 'moving' && latest.move && latest.move.remaining > 0) {
        ctx.setState(stepMove(latest));
      }
    } else {
      await ctx.sleep(180);
      if (!ctx.isActive()) return false;
      const latest = ctx.getState();
      if (latest.phase === 'moving' && latest.move && latest.move.remaining === 0) {
        ctx.setState(resolveLanding(latest));
      }
    }
  }
  return true;
}

async function stepRaiseFunds(ctx: AutoStepContext): Promise<boolean> {
  const pending = ctx.getState().pendingPayment;
  if (!pending) return false;
  const debtor = playerOf(ctx.getState(), pending.debtorId);
  if (!debtor.isAI) return false;
  await ctx.sleep(620);
  if (!ctx.isActive()) return false;

  let guard = 0;
  while (guard < 200) {
    const latest = ctx.getState();
    if (latest.phase !== 'raise-funds' || !latest.pendingPayment) break;
    if (playerOf(latest, latest.pendingPayment.debtorId).cash >= latest.pendingPayment.amount) break;
    guard += 1;
    const action = aiRaiseFundsAction(latest, latest.pendingPayment.debtorId);
    if (!action) break;
    const updated =
      action.type === 'sellUpgrade'
        ? sellUpgrade(latest, action.propertyId)
        : action.type === 'mortgage'
          ? mortgageProperty(latest, action.propertyId)
          : releaseFootballer(latest, action.footballerId);
    ctx.setState(updated);
    await ctx.sleep(260);
    if (!ctx.isActive()) return false;
  }

  const after = ctx.getState();
  if (after.phase === 'raise-funds' && after.pendingPayment) {
    const currentDebtor = playerOf(after, after.pendingPayment.debtorId);
    ctx.setState(
      currentDebtor.cash >= after.pendingPayment.amount
        ? resolvePendingPayment(after)
        : declareBankruptcy(after),
    );
  }
  return true;
}

async function tryAiTradeOffer(ctx: AutoStepContext, state: GameState, aiId: PlayerId): Promise<'none' | 'executed' | 'pending-human'> {
  const offer = aiProposeTradeAction(state, aiId);
  if (!offer) return 'none';
  const targetPropId = offer.requestPropertyIds[0];
  if (targetPropId === undefined) return 'none';
  if (!ctx.canAttemptAiTrade(aiId, targetPropId, state.matchweek)) return 'none';
  if (getTradeBlockReason(state, offer) !== null) return 'none';

  const partner = playerOf(state, offer.toId);
  ctx.markAiTradeAttempt(aiId, targetPropId, state.matchweek + (partner.isAI ? 3 : 4));

  if (!partner.isAI) {
    ctx.onHumanTradeOffer(offer);
    return 'pending-human';
  }

  await ctx.sleep(520);
  if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return 'none';
  if (getTradeBlockReason(ctx.getState(), offer) !== null) return 'none';
  ctx.setState(executeTrade(ctx.getState(), offer));
  return 'executed';
}

async function stepAwaitingRoll(ctx: AutoStepContext): Promise<boolean> {
  const state = ctx.getState();
  const current = playerOf(state, state.currentPlayer);
  if (!current.isAI) return false;

  const tradeOutcome = await tryAiTradeOffer(ctx, state, current.id);
  if (tradeOutcome === 'pending-human') return false;
  if (tradeOutcome === 'executed') return true;
  if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;

  if (current.packTokens > 0 && ctx.getState().matchweek >= 2) {
    await ctx.sleep(420);
    if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;
    ctx.setState(openClubPack(ctx.getState(), 'bronze', true).state);
    return true;
  }

  const unmortgageId = aiUnmortgageAction(ctx.getState(), current.id);
  if (unmortgageId !== null) {
    await ctx.sleep(420);
    if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;
    ctx.setState(unmortgageProperty(ctx.getState(), unmortgageId));
    return true;
  }

  const buildId = aiBuildAction(ctx.getState(), current.id);
  if (buildId !== null) {
    await ctx.sleep(440);
    if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;
    ctx.setState(buildUpgrade(ctx.getState(), buildId));
    return true;
  }

  const starId = aiSignFootballerAction(ctx.getState(), current.id);
  if (starId !== null) {
    await ctx.sleep(420);
    if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;
    ctx.setState(signFootballer(ctx.getState(), starId));
    return true;
  }

  await ctx.sleep(680);
  if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-roll') return false;
  ctx.setState(rollFromFree(ctx.getState()));
  return true;
}

export async function runAutoStep(ctx: AutoStepContext): Promise<boolean> {
  if (!ctx.isActive() || ctx.hasPendingHumanOffer()) return false;
  let state = ctx.getState();
  if (state.phase === 'game-over') return false;

  const roll = state.lastRoll;
  if (roll && roll.seq > ctx.getLastPresentedRollSeq()) {
    ctx.setLastPresentedRollSeq(roll.seq);
    await ctx.sleep(820);
    if (!ctx.isActive()) return false;
    state = ctx.getState();
  }

  switch (state.phase) {
    case 'moving':
      return stepMoving(ctx);

    case 'awaiting-buy': {
      const current = playerOf(state, state.currentPlayer);
      if (!current.isAI) return false;
      await ctx.sleep(700);
      if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-buy') return false;
      const decision = aiBuyDecision(ctx.getState(), current.id);
      ctx.setState(decision === 'buy' ? buyProperty(ctx.getState()) : declineProperty(ctx.getState()));
      return true;
    }

    case 'auction': {
      const auction = state.auction;
      if (!auction) return false;
      const bidder = playerOf(state, auction.turnId);
      if (!bidder.isAI) return false;
      await ctx.sleep(680);
      if (!ctx.isActive() || ctx.getState().phase !== 'auction' || !ctx.getState().auction) return false;
      const amount = aiAuctionBid(ctx.getState());
      ctx.setState(amount !== null ? auctionBid(ctx.getState(), amount) : auctionPass(ctx.getState()));
      return true;
    }

    case 'card': {
      const current = playerOf(state, state.currentPlayer);
      if (!current.isAI) return false;
      await ctx.sleep(1550);
      if (!ctx.isActive() || ctx.getState().phase !== 'card') return false;
      ctx.setState(acknowledgeCard(ctx.getState()));
      return true;
    }

    case 'raise-funds':
      return stepRaiseFunds(ctx);

    case 'awaiting-jail': {
      const current = playerOf(state, state.currentPlayer);
      if (!current.isAI) return false;
      await ctx.sleep(650);
      if (!ctx.isActive() || ctx.getState().phase !== 'awaiting-jail') return false;
      const decision = aiJailAction(ctx.getState());
      const latest = ctx.getState();
      ctx.setState(
        decision === 'card'
          ? jailUseCard(latest)
          : decision === 'pay'
            ? jailPay(latest)
            : rollFromJail(latest),
      );
      return true;
    }

    case 'awaiting-roll':
      return stepAwaitingRoll(ctx);

    case 'game-over':
    default:
      return false;
  }
}
