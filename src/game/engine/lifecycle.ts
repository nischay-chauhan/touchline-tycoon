import { BOARD, JAIL_POSITION, isPropertySpace } from '../board';
import { CARDS_BY_ID } from '../cards';
import { formatMoney } from '../format';
import { DEF_FINE_SHIELD } from '../players';
import type {
  GameOverState,
  GameState,
  MoveState,
  PendingAfter,
  PlayerId,
  Standing,
} from '../types';
import {
  activePlayers,
  addLog,
  assert,
  clone,
  clubValue,
  ownedFootballers,
  ownedPropertyIds,
  playerOf,
} from './helpers';

export function endGame(state: GameState, reason: 'bankruptcy' | 'season'): void {
  if (state.phase === 'game-over') return;
  const active = activePlayers(state);
  let winnerId: PlayerId;

  if (reason === 'bankruptcy') {
    winnerId = active[0]?.id ?? state.players[0]?.id ?? 0;
  } else {
    const ranked = [...active].sort(
      (a, b) =>
        clubValue(state, b.id) - clubValue(state, a.id) ||
        b.cash - a.cash ||
        a.id - b.id,
    );
    winnerId = ranked[0]?.id ?? state.players[0]?.id ?? 0;
  }

  const bankruptIds = new Set(state.players.filter((p) => p.bankrupt).map((p) => p.id));
  const standings: Standing[] = state.players
    .map((player) => ({
      playerId: player.id,
      clubValue: player.bankrupt ? 0 : clubValue(state, player.id),
      cash: player.bankrupt ? 0 : player.cash,
      propertyCount: ownedPropertyIds(state, player.id).length,
    }))
    .sort((a, b) => {
      const aOut = bankruptIds.has(a.playerId) ? 1 : 0;
      const bOut = bankruptIds.has(b.playerId) ? 1 : 0;
      return aOut - bOut || b.clubValue - a.clubValue || b.cash - a.cash || a.playerId - b.playerId;
    });

  const winner = playerOf(state, winnerId);
  const gameOver: GameOverState = { winnerId, reason, standings };

  state.move = null;
  state.pendingBuyId = null;
  state.auction = null;
  state.drawnCard = null;
  state.pendingPayment = null;
  state.extraRollPending = false;
  state.gameOver = gameOver;
  state.phase = 'game-over';

  if (reason === 'bankruptcy') {
    addLog(state, 'system', `${winner.club} are the last club standing — champions of Touchline!`, winner.id);
  } else {
    addLog(
      state,
      'system',
      `Full-time! ${winner.club} finish top of the table with a club value of ${formatMoney(clubValue(state, winner.id))}.`,
      winner.id,
    );
  }
}

export function advanceTurn(state: GameState): void {
  const active = activePlayers(state);
  if (active.length <= 1) {
    endGame(state, 'bankruptcy');
    return;
  }

  const from = state.currentPlayer;
  const count = state.players.length;
  let nextId = -1;
  let wrapped = false;

  for (let step = 1; step <= count; step += 1) {
    const id = (from + step) % count;
    if (id <= from) wrapped = true;
    const candidate = state.players[id];
    if (candidate && !candidate.bankrupt) {
      nextId = id;
      break;
    }
  }
  if (nextId < 0) {
    endGame(state, 'bankruptcy');
    return;
  }

  state.move = null;
  state.extraRollPending = false;
  state.doublesCount = 0;
  state.pendingBuyId = null;
  state.auction = null;
  state.drawnCard = null;
  state.pendingPayment = null;
  state.landedSpaceId = null;

  if (wrapped) {
    state.matchweek += 1;
    if (state.seasonWeeks > 0 && state.matchweek > state.seasonWeeks) {
      state.currentPlayer = nextId;
      endGame(state, 'season');
      return;
    }
  }

  state.currentPlayer = nextId;
  state.turnNumber += 1;
  const next = playerOf(state, nextId);
  state.phase = next.inJail ? 'awaiting-jail' : 'awaiting-roll';
}

export function finishAction(state: GameState): void {
  if (state.phase === 'game-over') return;
  const active = activePlayers(state);
  if (active.length <= 1) {
    endGame(state, 'bankruptcy');
    return;
  }

  const current = playerOf(state, state.currentPlayer);
  if (!current.bankrupt && state.extraRollPending && !current.inJail) {
    state.extraRollPending = false;
    state.phase = 'awaiting-roll';
    state.pendingBuyId = null;
    state.auction = null;
    state.drawnCard = null;
    state.pendingPayment = null;
    state.move = null;
    state.landedSpaceId = null;
    addLog(state, 'info', `${current.club} rolled doubles — they roll again.`, current.id);
    return;
  }

  advanceTurn(state);
}

export function sendToJail(state: GameState, playerId: PlayerId, reason: string): void {
  const player = playerOf(state, playerId);
  player.position = JAIL_POSITION;
  player.inJail = true;
  player.jailTurns = 0;
  state.extraRollPending = false;
  state.doublesCount = 0;
  state.move = null;
  state.landedSpaceId = JAIL_POSITION;
  addLog(state, 'jail', `${player.club} ${reason} — straight to the VAR Room!`, player.id);
}

export function beginMove(
  state: GameState,
  playerId: PlayerId,
  steps: number,
  direction: 1 | -1,
  collectGo: boolean,
  kind: MoveState['kind'],
): boolean {
  if (steps <= 0) return false;
  state.move = { playerId, remaining: steps, direction, collectGo, kind };
  state.phase = 'moving';
  state.landedSpaceId = null;
  return true;
}

export function applyAfterPayment(state: GameState, after: PendingAfter): void {
  if (state.phase === 'game-over') return;
  switch (after.type) {
    case 'finish':
      finishAction(state);
      return;

    case 'release-jail': {
      const player = playerOf(state, state.currentPlayer);
      player.inJail = false;
      player.jailTurns = 0;
      addLog(state, 'jail', `${player.club} paid the release fee and can roll normally.`, player.id);
      state.phase = 'awaiting-roll';
      return;
    }

    case 'move-after-jail': {
      const player = playerOf(state, state.currentPlayer);
      player.inJail = false;
      player.jailTurns = 0;
      if (!beginMove(state, player.id, after.steps, 1, true, 'jail-release')) finishAction(state);
      return;
    }
  }
}

export function chargePlayer(
  state: GameState,
  debtorId: PlayerId,
  amount: number,
  creditorId: PlayerId | null,
  reason: string,
  after: PendingAfter,
): boolean {
  const debtor = playerOf(state, debtorId);
  const defCount =
    creditorId === null
      ? ownedFootballers(state, debtorId).filter((star) => star.role === 'DEF').length
      : 0;
  const shield =
    creditorId === null && defCount > 0 && amount > 100
      ? Math.min(amount - 100, defCount * DEF_FINE_SHIELD)
      : 0;
  const due = amount - shield;
  const fullReason = shield > 0 ? `${reason} (defenders saved ${formatMoney(shield)})` : reason;

  if (due <= 0) {
    applyAfterPayment(state, after);
    return true;
  }

  if (debtor.cash >= due) {
    debtor.cash -= due;
    if (creditorId !== null) {
      const creditor = playerOf(state, creditorId);
      creditor.cash += due;
      addLog(state, 'money-out', `${debtor.club} paid ${formatMoney(due)} to ${creditor.club} — ${fullReason}.`, debtorId, due);
    } else {
      addLog(state, 'money-out', `${debtor.club} paid ${formatMoney(due)} to the bank — ${fullReason}.`, debtorId, due);
    }
    applyAfterPayment(state, after);
    return true;
  }

  state.pendingPayment = { debtorId, creditorId, amount: due, reason: fullReason, after };
  state.phase = 'raise-funds';
  const creditor = creditorId !== null ? playerOf(state, creditorId) : null;
  addLog(
    state,
    'money-out',
    `${debtor.club} owe ${formatMoney(due)} to ${creditor ? creditor.club : 'the bank'} (${fullReason}) and must raise funds.`,
    debtorId,
    due,
  );
  return false;
}

export function resolvePendingPayment(state: GameState): GameState {
  assert(state.phase === 'raise-funds' && state.pendingPayment, 'No payment is due');
  const draft = clone(state);
  const pending = draft.pendingPayment;
  assert(pending, 'No payment is due');
  const debtor = playerOf(draft, pending.debtorId);
  assert(debtor.cash >= pending.amount, 'Still short — raise more funds first');

  debtor.cash -= pending.amount;
  if (pending.creditorId !== null) {
    const creditor = playerOf(draft, pending.creditorId);
    creditor.cash += pending.amount;
    addLog(draft, 'money-out', `${debtor.club} paid ${formatMoney(pending.amount)} to ${creditor.club} — ${pending.reason}.`, debtor.id, pending.amount);
  } else {
    addLog(draft, 'money-out', `${debtor.club} paid ${formatMoney(pending.amount)} to the bank — ${pending.reason}.`, debtor.id, pending.amount);
  }

  const after = pending.after;
  draft.pendingPayment = null;
  applyAfterPayment(draft, after);
  return draft;
}

export function declareBankruptcy(state: GameState): GameState {
  assert(state.phase === 'raise-funds' && state.pendingPayment, 'Bankruptcy can only be declared when a payment is due');
  const draft = clone(state);
  const pending = draft.pendingPayment;
  assert(pending, 'No payment is due');
  const debtor = playerOf(draft, pending.debtorId);
  const creditor = pending.creditorId !== null ? playerOf(draft, pending.creditorId) : null;

  if (creditor) creditor.cash += debtor.cash;
  debtor.cash = 0;

  for (const space of BOARD) {
    if (!isPropertySpace(space)) continue;
    const prop = draft.properties[space.id];
    if (!prop || prop.ownerId !== debtor.id) continue;
    if (creditor) {
      prop.ownerId = creditor.id;
    } else {
      prop.ownerId = null;
      prop.level = 0;
      prop.mortgaged = false;
    }
  }

  for (const [starId, ownerId] of Object.entries(draft.squadMarket)) {
    if (ownerId === debtor.id) {
      draft.squadMarket[starId] = creditor ? creditor.id : null;
    }
  }

  for (const cardId of debtor.heldCards) {
    const card = CARDS_BY_ID[cardId];
    if (card) draft.decks[card.deck].push(cardId);
  }
  debtor.heldCards = [];
  debtor.bankrupt = true;
  debtor.inJail = false;
  debtor.jailTurns = 0;

  addLog(
    draft,
    'bankrupt',
    creditor
      ? `${debtor.club} declared bankruptcy. ${creditor.club} took over their cash and assets.`
      : `${debtor.club} declared bankruptcy. Their stadiums are back on the market.`,
    debtor.id,
  );

  draft.pendingPayment = null;
  draft.phase = 'awaiting-roll';
  advanceTurn(draft);
  return draft;
}
