import {
  BOARD,
  GO_SALARY,
  JAIL_FINE,
  STARTING_CASH,
  isPropertySpace,
} from '../board';
import { DECK_IDS } from '../cards';
import { formatMoney } from '../format';
import {
  FOOTBALLERS,
  FOOTBALLERS_BY_ID,
  FWD_GO_BONUS,
  type FootballerDef,
} from '../players';
import type { GameConfig, GameState, MoveState, PlayerId, PlayerState, PropertyState } from '../types';
import { drawCard } from './cards';
import {
  addLog,
  assert,
  clone,
  computeRent,
  mulberry32,
  ownedFootballers,
  playerOf,
  propOf,
  rollPair,
  shuffle,
  spaceOf,
  type DicePair,
} from './helpers';
import {
  advanceTurn,
  beginMove,
  chargePlayer,
  finishAction,
  sendToJail,
} from './lifecycle';

export function startGame(config: GameConfig): GameState {
  assert(config.players.length >= 2 && config.players.length <= 4, 'Touchline Tycoon needs 2–4 clubs');

  const rng = mulberry32(config.seed ?? (Date.now() >>> 0));
  const players: PlayerState[] = config.players.map((player, index) => ({
    id: index,
    name: player.name,
    club: player.club,
    badge: player.badge,
    color: player.color,
    colorDark: player.colorDark,
    isAI: player.isAI,
    cash: STARTING_CASH,
    position: 0,
    inJail: false,
    jailTurns: 0,
    bankrupt: false,
    heldCards: [],
    packTokens: 1,
  }));

  const properties: Record<number, PropertyState> = {};
  for (const space of BOARD) {
    if (isPropertySpace(space)) {
      properties[space.id] = { ownerId: null, level: 0, mortgaged: false };
    }
  }

  const footballers: Record<string, FootballerDef> = structuredClone(FOOTBALLERS_BY_ID);
  const squadMarket: Record<string, PlayerId | null> = {};
  for (const star of FOOTBALLERS) {
    squadMarket[star.id] = null;
  }

  config.players.forEach((playerCfg, index) => {
    const starterId = playerCfg.starterPlayerId;
    if (!starterId) return;
    if (squadMarket[starterId] === null && footballers[starterId]) {
      squadMarket[starterId] = index;
      const customName = playerCfg.starterPlayerName?.trim();
      if (customName) {
        footballers[starterId] = { ...footballers[starterId], name: customName };
      }
      return;
    }
    const customName = playerCfg.starterPlayerName?.trim();
    if (customName && !footballers[starterId]) {
      const customId = `custom-${index}`;
      footballers[customId] = {
        id: customId,
        name: customName,
        clubHint: playerCfg.club,
        role: 'FWD',
        rating: 90,
        price: 2000,
      };
      squadMarket[customId] = index;
    }
  });

  const state: GameState = {
    players,
    properties,
    footballers,
    squadMarket,
    currentPlayer: 0,
    phase: 'awaiting-roll',
    matchweek: 1,
    turnNumber: 1,
    seasonWeeks: config.seasonWeeks,
    decks: {
      chance: shuffle(DECK_IDS.chance, rng),
      chest: shuffle(DECK_IDS.chest, rng),
    },
    lastRoll: null,
    rollSeq: 0,
    move: null,
    extraRollPending: false,
    doublesCount: 0,
    pendingBuyId: null,
    auction: null,
    drawnCard: null,
    pendingPayment: null,
    landedSpaceId: null,
    logs: [],
    nextLogId: 1,
    gameOver: null,
    tradeCount: 0,
  };

  const first = players[0] as PlayerState;
  addLog(state, 'system', `Kick-off! ${players.length} clubs begin the chase for the biggest club in football.`);
  addLog(state, 'info', `${first.club} have the first move. Roll the dice to get the season under way.`, first.id);
  return state;
}

export function rollFromFree(state: GameState, dice?: DicePair): GameState {
  assert(state.phase === 'awaiting-roll', 'It is not time to roll');
  const draft = clone(state);
  const current = playerOf(draft, draft.currentPlayer);
  assert(!current.inJail && !current.bankrupt, 'The current club cannot roll from here');

  const [d1, d2] = rollPair(dice);
  const doubles = d1 === d2;
  draft.rollSeq += 1;
  draft.lastRoll = { d1, d2, seq: draft.rollSeq, playerId: current.id };
  addLog(draft, 'roll', `${current.name} rolled ${d1} + ${d2}${doubles ? ' — doubles!' : ''}.`, current.id);

  draft.landedSpaceId = null;
  draft.pendingBuyId = null;

  if (doubles) {
    draft.doublesCount += 1;
    if (draft.doublesCount >= 3) {
      sendToJail(draft, current.id, 'picked up a third straight red card (three doubles in a row)');
      advanceTurn(draft);
      return draft;
    }
    draft.extraRollPending = true;
  } else {
    draft.extraRollPending = false;
  }

  beginMove(draft, current.id, d1 + d2, 1, true, 'normal');
  return draft;
}

export function rollFromJail(state: GameState, dice?: DicePair): GameState {
  assert(state.phase === 'awaiting-jail', 'You are not in the VAR Room');
  const draft = clone(state);
  const current = playerOf(draft, draft.currentPlayer);
  assert(current.inJail && !current.bankrupt, 'The current club is not serving a ban');

  const [d1, d2] = rollPair(dice);
  const doubles = d1 === d2;
  draft.rollSeq += 1;
  draft.lastRoll = { d1, d2, seq: draft.rollSeq, playerId: current.id };
  addLog(draft, 'roll', `${current.name} rolls ${d1} + ${d2} in the VAR Room${doubles ? ' — doubles!' : '.'}`, current.id);

  draft.extraRollPending = false;
  draft.landedSpaceId = null;

  if (doubles) {
    current.inJail = false;
    current.jailTurns = 0;
    addLog(draft, 'jail', `${current.club} break free with doubles and must move ${d1 + d2} spaces.`, current.id);
    beginMove(draft, current.id, d1 + d2, 1, true, 'jail-release');
    return draft;
  }

  current.jailTurns += 1;
  if (current.jailTurns >= 3) {
    addLog(draft, 'jail', `${current.club} lose a third appeal — they must pay the ${formatMoney(JAIL_FINE)} release fee and move ${d1 + d2}.`, current.id);
    chargePlayer(draft, current.id, JAIL_FINE, null, 'VAR Room release fee', {
      type: 'move-after-jail',
      steps: d1 + d2,
    });
    return draft;
  }

  addLog(draft, 'jail', `${current.club} stay in the VAR Room (failed appeal ${current.jailTurns}/3).`, current.id);
  advanceTurn(draft);
  return draft;
}

export function stepMove(state: GameState): GameState {
  assert(state.phase === 'moving' && state.move, 'No move is in progress');
  const draft = clone(state);
  const move = draft.move as MoveState;
  const player = playerOf(draft, move.playerId);
  const nextPosition = (player.position + move.direction + BOARD.length) % BOARD.length;
  player.position = nextPosition;
  move.remaining -= 1;

  if (move.direction === 1 && nextPosition === 0 && move.collectGo) {
    const fwdCount = ownedFootballers(draft, player.id).filter((star) => star.role === 'FWD').length;
    const bonus = fwdCount * FWD_GO_BONUS;
    const total = GO_SALARY + bonus;
    player.cash += total;
    player.packTokens += 1;
    const verb = move.remaining === 0 ? 'landed on Kick-Off and collected' : 'passed Kick-Off and collected';
    const detail = bonus > 0 ? ` (includes ${formatMoney(bonus)} forward bonus)` : '';
    addLog(draft, 'money-in', `${player.club} ${verb} ${formatMoney(total)} matchday revenue${detail} + 1 Pack Token.`, player.id, total);
  }

  return draft;
}

export function resolveLanding(state: GameState): GameState {
  assert(state.phase === 'moving' && state.move, 'No move is waiting to resolve');
  assert(state.move.remaining === 0, 'The token is still moving');
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  const space = spaceOf(player.position);
  draft.move = null;
  draft.landedSpaceId = space.id;

  switch (space.type) {
    case 'stadium':
    case 'media':
    case 'facility': {
      const prop = propOf(draft, space.id);
      if (prop.ownerId === null) {
        draft.pendingBuyId = space.id;
        draft.phase = 'awaiting-buy';
        addLog(draft, 'property', `${space.name} is available to sign for ${formatMoney(space.price ?? 0)}.`, player.id);
        return draft;
      }
      if (prop.ownerId === player.id) {
        addLog(draft, 'info', `${player.club} arrive at their own ${space.name} — home sweet home.`, player.id);
        finishAction(draft);
        return draft;
      }
      if (prop.mortgaged) {
        addLog(draft, 'info', `${space.name} is under a bank loan — no rent is due.`, player.id);
        finishAction(draft);
        return draft;
      }
      const owner = playerOf(draft, prop.ownerId);
      const diceTotal = draft.lastRoll ? draft.lastRoll.d1 + draft.lastRoll.d2 : 7;
      const rent = computeRent(draft, space.id, diceTotal);
      addLog(draft, 'info', `${player.club} land on ${owner.club}'s ${space.name}. Rent due: ${formatMoney(rent)}.`, player.id);
      chargePlayer(draft, player.id, rent, owner.id, `rent at ${space.name}`, { type: 'finish' });
      return draft;
    }

    case 'tax': {
      const amount = space.taxAmount ?? 0;
      addLog(draft, 'info', `${player.club} land on ${space.name}.`, player.id);
      chargePlayer(draft, player.id, amount, null, space.name, { type: 'finish' });
      return draft;
    }

    case 'chance':
      drawCard(draft, 'chance');
      return draft;

    case 'chest':
      drawCard(draft, 'chest');
      return draft;

    case 'go-to-jail':
      sendToJail(draft, player.id, 'are shown a straight red card');
      advanceTurn(draft);
      return draft;

    case 'free':
      addLog(draft, 'info', `${player.club} enjoy the International Break. A week off — nothing to do.`, player.id);
      finishAction(draft);
      return draft;

    case 'go':
    case 'jail':
    default:
      finishAction(draft);
      return draft;
  }
}
