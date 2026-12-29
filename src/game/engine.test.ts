import { describe, expect, it } from 'vitest';
import {
  acknowledgeCard,
  activePlayers,
  aiAuctionBid,
  aiBuyDecision,
  aiEvaluateTrade,
  aiRaiseFundsAction,
  auctionBid,
  auctionPass,
  buildUpgrade,
  buyProperty,
  clubValue,
  computeRent,
  declareBankruptcy,
  declineProperty,
  executeTrade,
  getBuildBlockReason,
  jailPay,
  jailUseCard,
  mortgageProperty,
  releaseFootballer,
  resolveLanding,
  resolvePendingPayment,
  rollFromFree,
  rollFromJail,
  sellPropertyToBank,
  sellUpgrade,
  signFootballer,
  startGame,
  stepMove,
  unmortgageProperty,
} from './index';
import { BOARD, GROUPS, GROUP_SPACE_IDS, STARTING_CASH } from './board';
import { buildPlayerConfigs } from './presets';
import type { GameState, TradeOffer } from './types';

function fresh(overrides: { seasonWeeks?: number; seed?: number } = {}): GameState {
  return startGame({
    players: buildPlayerConfigs('local'),
    seasonWeeks: overrides.seasonWeeks ?? 12,
    seed: overrides.seed ?? 42,
  });
}

function finishMove(state: GameState): GameState {
  let next = state;
  while (next.phase === 'moving' && next.move) {
    next = stepMove(next);
    if (next.move && next.move.remaining === 0) next = resolveLanding(next);
  }
  return next;
}

describe('board data', () => {
  it('has 40 spaces with 28 signable assets', () => {
    expect(BOARD).toHaveLength(40);
    expect(BOARD.map((s) => s.id)).toEqual([...Array(40).keys()]);
    const properties = BOARD.filter((s) => s.price !== undefined);
    expect(properties).toHaveLength(28);
    expect(properties.filter((s) => s.type === 'stadium')).toHaveLength(22);
    expect(properties.filter((s) => s.type === 'media')).toHaveLength(4);
    expect(properties.filter((s) => s.type === 'facility')).toHaveLength(2);
  });

  it('every group has exactly the number of spaces it declares', () => {
    for (const [groupId, group] of Object.entries(GROUPS)) {
      expect(GROUP_SPACE_IDS[groupId as keyof typeof GROUPS]).toHaveLength(group.size);
    }
  });
});

describe('game setup', () => {
  it('creates four clubs with equal cash, fresh properties and shuffled decks', () => {
    const state = fresh();
    expect(state.players).toHaveLength(4);
    expect(state.players.every((p) => p.cash === STARTING_CASH)).toBe(true);
    expect(state.currentPlayer).toBe(0);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.matchweek).toBe(1);
    expect(Object.keys(state.properties)).toHaveLength(28);
    expect(Object.values(state.properties).every((p) => p.ownerId === null && p.level === 0)).toBe(true);
    expect(state.decks.chance).toHaveLength(16);
    expect(state.decks.chest).toHaveLength(16);
    expect(state.logs.length).toBeGreaterThan(0);
  });
});

describe('rolling, moving and buying', () => {
  it('rolls, steps forward, lands on an unowned stadium and signs it', () => {
    let state = fresh();
    state = rollFromFree(state, [1, 2]);
    expect(state.phase).toBe('moving');
    expect(state.move?.remaining).toBe(3);

    state = stepMove(state);
    state = stepMove(state);
    state = stepMove(state);
    expect(state.players[0]?.position).toBe(3);
    expect(state.move?.remaining).toBe(0);

    state = resolveLanding(state);
    expect(state.phase).toBe('awaiting-buy');
    expect(state.pendingBuyId).toBe(3);

    state = buyProperty(state);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 600);
    expect(state.properties[3]?.ownerId).toBe(0);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(1);
  });

  it('pays £2M when passing Kick-Off', () => {
    const base = fresh();
    base.players[0]!.position = 39;
    let state = rollFromFree(base, [1, 2]);
    state = stepMove(state);
    expect(state.players[0]?.position).toBe(0);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 2000);

    state = stepMove(state);
    state = stepMove(state);
    state = resolveLanding(state);
    expect(state.players[0]?.position).toBe(2);
    expect(state.phase).toBe('card');
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 2000);
  });

  it('gives an extra roll for doubles and jails on three doubles in a row', () => {
    const base = fresh();
    base.players[0]!.position = 38;
    let state = rollFromFree(base, [1, 1]);
    expect(state.extraRollPending).toBe(true);
    state = finishMove(state);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 2000);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(0);
    expect(state.doublesCount).toBe(1);

    const rigged = fresh();
    rigged.doublesCount = 2;
    rigged.players[0]!.position = 20;
    let jailed = rollFromFree(rigged, [2, 2]);
    expect(jailed.players[0]?.position).toBe(10);
    expect(jailed.players[0]?.inJail).toBe(true);
    expect(jailed.currentPlayer).toBe(1);
    expect(jailed.phase).toBe('awaiting-roll');
  });

  it('clears extra roll when a Straight Red card is drawn after rolling doubles', () => {
    const base = fresh();
    base.players[0]!.position = 5;
    let state = rollFromFree(base, [1, 1]);
    expect(state.extraRollPending).toBe(true);
    state = finishMove(state);
    expect(state.phase).toBe('card');
    state.drawnCard = { deck: 'chance', cardId: 'chance-jail' };
    state = acknowledgeCard(state);
    expect(state.players[0]?.inJail).toBe(true);
    expect(state.players[0]?.position).toBe(10);
    expect(state.extraRollPending).toBe(false);
    expect(state.currentPlayer).toBe(1);
  });
});

describe('rent', () => {
  it('doubles base rent when a club owns the whole group', () => {
    const state = fresh();
    state.properties[1]!.ownerId = 0;
    state.properties[3]!.ownerId = 0;
    expect(computeRent(state, 3)).toBe(80);
    state.properties[1]!.ownerId = null;
    expect(computeRent(state, 3)).toBe(40);
  });

  it('collects double rent from a visiting club', () => {
    const base = fresh();
    base.properties[1]!.ownerId = 0;
    base.properties[3]!.ownerId = 0;
    base.currentPlayer = 1;
    let state = rollFromFree(base, [1, 2]);
    state = finishMove(state);
    expect(state.players[1]?.cash).toBe(STARTING_CASH - 80);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 80);
    expect(state.currentPlayer).toBe(2);
  });

  it('uses dice multipliers for facilities and counts for media', () => {
    const state = fresh();
    state.properties[12]!.ownerId = 0;
    expect(computeRent(state, 12, 7)).toBe(280);
    state.properties[28]!.ownerId = 0;
    expect(computeRent(state, 12, 7)).toBe(700);
    state.properties[5]!.ownerId = 0;
    expect(computeRent(state, 5)).toBe(250);
    state.properties[15]!.ownerId = 0;
    expect(computeRent(state, 5)).toBe(500);
  });
});

describe('building, loans and selling', () => {
  function ownedGroupState(): GameState {
    const state = fresh();
    state.properties[1]!.ownerId = 0;
    state.properties[3]!.ownerId = 0;
    state.players[0]!.cash = STARTING_CASH - 1200;
    return state;
  }

  it('enforces even building and full-group ownership', () => {
    let state = fresh();
    state.properties[1]!.ownerId = 0;
    expect(getBuildBlockReason(state, 1)).toMatch(/Own all 2 stadiums/);
    expect(() => buildUpgrade(state, 1)).toThrow();

    state = ownedGroupState();
    state = buildUpgrade(state, 1);
    expect(state.properties[1]?.level).toBe(1);
    expect(getBuildBlockReason(state, 1)).toMatch(/Build evenly/);
    expect(() => buildUpgrade(state, 1)).toThrow();

    state = buildUpgrade(state, 3);
    state = buildUpgrade(state, 1);
    expect(state.properties[1]?.level).toBe(2);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 1200 - 3 * 500);

    expect(() => sellUpgrade(state, 3)).toThrow();
    state = sellUpgrade(state, 1);
    expect(state.properties[1]?.level).toBe(1);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 1200 - 3 * 500 + 250);
  });

  it('allows a bank loan only without upgrades, and charging 10% to repay it', () => {
    let state = ownedGroupState();
    state = buildUpgrade(state, 1);
    expect(() => mortgageProperty(state, 1)).toThrow(/Sell all upgrades/);
    state = sellUpgrade(state, 1);
    state = mortgageProperty(state, 1);
    expect(state.properties[1]?.mortgaged).toBe(true);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 1200 - 500 + 250 + 300);
    expect(computeRent(state, 1)).toBe(0);
    expect(getBuildBlockReason(state, 3)).toMatch(/Clear all bank loans/);

    state = unmortgageProperty(state, 1);
    expect(state.properties[1]?.mortgaged).toBe(false);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 1200 - 500 + 250 + 300 - 330);
  });

  it('sells a developed stadium to the bank for half its total value', () => {
    let state = ownedGroupState();
    state = buildUpgrade(state, 1);
    state = buildUpgrade(state, 3);
    const before = state.players[0]!.cash;
    state = sellPropertyToBank(state, 1);
    expect(state.properties[1]).toEqual({ ownerId: null, level: 0, mortgaged: false });
    expect(state.players[0]?.cash).toBe(before + 300 + 250);
  });

  it('tracks club value across purchases, upgrades and loans', () => {
    let state = fresh();
    expect(clubValue(state, 0)).toBe(STARTING_CASH);
    state = ownedGroupState();
    state = mortgageProperty(state, 1);
    expect(clubValue(state, 0)).toBe(STARTING_CASH);
    state = unmortgageProperty(state, 1);
    expect(clubValue(state, 0)).toBe(STARTING_CASH - 30);
    state = buildUpgrade(state, 3);
    expect(clubValue(state, 0)).toBe(STARTING_CASH - 30);
  });
});

describe('auctions', () => {
  function auctionOnSelhurst(): GameState {
    let state = fresh();
    state = rollFromFree(state, [1, 2]);
    state = finishMove(state);
    expect(state.phase).toBe('awaiting-buy');
    return declineProperty(state);
  }

  it('starts with the current club and goes once around the table', () => {
    let state = auctionOnSelhurst();
    expect(state.phase).toBe('auction');
    expect(state.auction?.turnId).toBe(0);
    expect(state.auction?.currentBid).toBe(0);

    state = auctionPass(state);
    expect(state.auction?.turnId).toBe(1);
    expect(() => auctionBid(state, 50)).toThrow(/minimum bid/);

    state = auctionBid(state, 100);
    expect(state.auction?.highBidderId).toBe(1);
    expect(state.auction?.turnId).toBe(2);

    state = auctionBid(state, 200);
    state = auctionPass(state);
    state = auctionPass(state);
    expect(state.auction).toBeNull();
    expect(state.properties[3]?.ownerId).toBe(2);
    expect(state.players[2]?.cash).toBe(STARTING_CASH - 200);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(1);
  });

  it('leaves the property unowned when everyone passes', () => {
    let state = auctionOnSelhurst();
    for (let i = 0; i < 4; i += 1) state = auctionPass(state);
    expect(state.auction).toBeNull();
    expect(state.properties[3]?.ownerId).toBeNull();
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(1);
  });

  it('never lets a club bid beyond its cash', () => {
    let state = auctionOnSelhurst();
    state.players[0]!.cash = 150;
    expect(() => auctionBid(state, 200)).toThrow(/cannot afford/);
    state = auctionPass(state);
    state.players[1]!.cash = 600;
    expect(aiAuctionBid(state)).toBe(100);
  });
});

describe('cards', () => {
  it('applies a cash windfall and passes the turn', () => {
    const base = fresh();
    base.drawnCard = { deck: 'chest', cardId: 'chest-investment' };
    base.phase = 'card';
    base.decks.chest = base.decks.chest.filter((id) => id !== 'chest-investment');
    const state = acknowledgeCard(base);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 1000);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(1);
    expect(state.decks.chest.at(-1)).toBe('chest-investment');
  });

  it('moves the token to a destination, paying Kick-Off salary when passing', () => {
    const base = fresh();
    base.players[0]!.position = 36;
    base.phase = 'card';
    base.drawnCard = { deck: 'chance', cardId: 'chance-media' };
    let state = acknowledgeCard(base);
    expect(state.phase).toBe('moving');
    expect(state.move?.remaining).toBe(9);
    state = finishMove(state);
    expect(state.players[0]?.position).toBe(5);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 2000);
    expect(state.phase).toBe('awaiting-buy');
    expect(state.pendingBuyId).toBe(5);
  });

  it('moves back three spaces and chains into another card space when needed', () => {
    const base = fresh();
    base.players[0]!.position = 36;
    base.phase = 'card';
    base.drawnCard = { deck: 'chance', cardId: 'chance-back3' };
    let state = acknowledgeCard(base);
    expect(state.move?.direction).toBe(-1);
    expect(state.move?.remaining).toBe(3);
    state = stepMove(state);
    state = stepMove(state);
    state = stepMove(state);
    state = resolveLanding(state);
    expect(state.players[0]?.position).toBe(33);
    expect(state.phase).toBe('card');
    expect(state.drawnCard?.deck).toBe('chest');
  });

  it('keeps and replays get-out-of-VAR cards', () => {
    const base = fresh();
    base.phase = 'card';
    base.drawnCard = { deck: 'chance', cardId: 'chance-getout' };
    base.decks.chance = base.decks.chance.filter((id) => id !== 'chance-getout');
    let state = acknowledgeCard(base);
    expect(state.players[0]?.heldCards).toEqual(['chance-getout']);
    expect(state.currentPlayer).toBe(1);

    state.currentPlayer = 0;
    state.players[0]!.inJail = true;
    state.phase = 'awaiting-jail';
    state = jailUseCard(state);
    expect(state.players[0]?.inJail).toBe(false);
    expect(state.players[0]?.heldCards).toEqual([]);
    expect(state.decks.chance.at(-1)).toBe('chance-getout');
    expect(state.phase).toBe('awaiting-roll');
  });

  it('charges repair cards per upgrade tier and per owned stadium', () => {
    const base = fresh();
    base.properties[1]!.ownerId = 0;
    base.properties[1]!.level = 3;
    base.properties[6]!.ownerId = 0;
    base.properties[5]!.ownerId = 0;
    base.phase = 'card';
    base.drawnCard = { deck: 'chest', cardId: 'chest-levy' };
    let state = acknowledgeCard(base);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 500);
    expect(state.currentPlayer).toBe(1);

    base.phase = 'card';
    base.drawnCard = { deck: 'chance', cardId: 'chance-wages' };
    state = acknowledgeCard(base);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 600);
  });
});

describe('VAR Room', () => {
  function jailedState(): GameState {
    const state = fresh();
    state.currentPlayer = 0;
    state.phase = 'awaiting-jail';
    state.players[0]!.position = 10;
    state.players[0]!.inJail = true;
    state.players[0]!.jailTurns = 0;
    return state;
  }

  it('can pay the fine and then roll normally', () => {
    let state = jailPay(jailedState());
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 500);
    expect(state.players[0]?.inJail).toBe(false);
    expect(state.phase).toBe('awaiting-roll');
    state = rollFromFree(state, [1, 2]);
    expect(state.phase).toBe('moving');
  });

  it('breaks free on doubles without an extra roll', () => {
    let state = rollFromJail(jailedState(), [3, 3]);
    expect(state.players[0]?.inJail).toBe(false);
    expect(state.move?.remaining).toBe(6);
    expect(state.extraRollPending).toBe(false);
    state = finishMove(state);
    expect(state.players[0]?.position).toBe(16);
    expect(state.phase).toBe('awaiting-buy');
    state = buyProperty(state);
    expect(state.currentPlayer).toBe(1);
  });

  it('stays in the VAR Room on a failed appeal', () => {
    const state = rollFromJail(jailedState(), [1, 2]);
    expect(state.players[0]?.inJail).toBe(true);
    expect(state.players[0]?.jailTurns).toBe(1);
    expect(state.currentPlayer).toBe(1);
  });

  it('forces payment and a move after a third failed appeal', () => {
    const base = jailedState();
    base.players[0]!.jailTurns = 2;
    let state = rollFromJail(base, [1, 2]);
    expect(state.players[0]?.inJail).toBe(false);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 500);
    expect(state.phase).toBe('moving');
    expect(state.move?.remaining).toBe(3);
    state = finishMove(state);
    expect(state.players[0]?.position).toBe(13);
  });

  it('makes a cash-strapped club raise the release fee before moving', () => {
    const base = jailedState();
    base.players[0]!.jailTurns = 2;
    base.players[0]!.cash = 100;
    base.properties[1]!.ownerId = 0;
    let state = rollFromJail(base, [1, 2]);
    expect(state.phase).toBe('raise-funds');
    expect(state.pendingPayment?.amount).toBe(500);
    expect(state.pendingPayment?.after).toEqual({ type: 'move-after-jail', steps: 3 });

    state = mortgageProperty(state, 1);
    expect(state.players[0]?.cash).toBe(400);
    expect(state.phase).toBe('raise-funds');
    expect(() => mortgageProperty(state, 3)).toThrow(/do not own/);
  });
});

describe('payments, raising funds and bankruptcy', () => {
  function debtState(): GameState {
    const state = fresh({ seasonWeeks: 0 });
    state.players[1]!.position = 36;
    state.properties[39]!.ownerId = 0;
    state.properties[39]!.level = 5;
    state.players[1]!.cash = 5000;
    state.properties[1]!.ownerId = 1;
    state.properties[1]!.level = 2;
    state.currentPlayer = 1;
    return state;
  }

  it('opens the raise-funds phase when rent exceeds cash', () => {
    let state = rollFromFree(debtState(), [1, 2]);
    state = finishMove(state);
    expect(state.currentPlayer).toBe(1);
    expect(state.phase).toBe('raise-funds');
    expect(state.pendingPayment).toMatchObject({
      debtorId: 1,
      creditorId: 0,
      amount: 20000,
      reason: 'rent at Santiago Bernabéu',
    });
    expect(() => resolvePendingPayment(state)).toThrow(/Still short/);
  });

  it('transfers cash and assets to the creditor on bankruptcy', () => {
    let state = rollFromFree(debtState(), [1, 2]);
    state = finishMove(state);
    state = declareBankruptcy(state);
    expect(state.players[1]?.bankrupt).toBe(true);
    expect(state.players[1]?.cash).toBe(0);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 5000);
    expect(state.properties[1]?.ownerId).toBe(0);
    expect(state.properties[1]?.level).toBe(2);
    expect(activePlayers(state)).toHaveLength(3);
    expect(state.currentPlayer).toBe(2);
    expect(state.phase).toBe('awaiting-roll');
  });

  it('returns assets to the bank on bankruptcy to the bank', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 1;
    base.players[1]!.cash = 50;
    base.properties[1]!.ownerId = 1;
    base.properties[1]!.level = 3;
    base.properties[1]!.mortgaged = true;
    base.pendingPayment = {
      debtorId: 1,
      creditorId: null,
      amount: 9999,
      reason: 'tax',
      after: { type: 'finish' },
    };
    let state = declareBankruptcy(base);
    expect(state.players[1]?.bankrupt).toBe(true);
    expect(state.properties[1]).toEqual({ ownerId: null, level: 0, mortgaged: false });
    expect(state.currentPlayer).toBe(2);
  });

  it('resumes the turn after a successful raise-and-pay', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 1;
    base.players[1]!.cash = 100;
    base.properties[1]!.ownerId = 1;
    base.properties[3]!.ownerId = 1;
    base.pendingPayment = {
      debtorId: 1,
      creditorId: 0,
      amount: 600,
      reason: 'rent',
      after: { type: 'finish' },
    };
    let state = mortgageProperty(base, 1);
    expect(state.players[1]?.cash).toBe(400);
    expect(() => resolvePendingPayment(state)).toThrow(/Still short/);
    state = mortgageProperty(state, 3);
    state = resolvePendingPayment(state);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(2);
    expect(state.players[1]?.cash).toBe(100);
    expect(state.players[0]?.cash).toBe(STARTING_CASH + 600);
  });

  it('AI liquidates upgrades then mortgages to cover a debt', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 1;
    base.players[1]!.cash = 100;
    base.properties[1]!.ownerId = 1;
    base.properties[1]!.level = 2;
    base.properties[3]!.ownerId = 1;
    base.properties[3]!.level = 2;
    base.pendingPayment = {
      debtorId: 1,
      creditorId: 0,
      amount: 1500,
      reason: 'rent',
      after: { type: 'finish' },
    };
    let state = base;
    const actions: string[] = [];
    for (let guard = 0; guard < 20 && state.players[1]!.cash < 1500; guard += 1) {
      const action = aiRaiseFundsAction(state, 1);
      if (!action) break;
      actions.push(action.type);
      state =
        action.type === 'sellUpgrade'
          ? sellUpgrade(state, action.propertyId)
          : action.type === 'mortgage'
            ? mortgageProperty(state, action.propertyId)
            : releaseFootballer(state, action.footballerId);
    }
    expect(actions[0]).toBe('sellUpgrade');
    expect(state.players[1]!.cash).toBeGreaterThanOrEqual(1500);
    state = resolvePendingPayment(state);
    expect(state.phase).toBe('awaiting-roll');
    expect(state.currentPlayer).toBe(2);
  });

  it('AI can liquidate large upgraded portfolios exceeding 40 steps without prematurely going bankrupt', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 1;
    base.players[1]!.cash = 0;
    const ids = [1, 3, 6, 8, 9, 11, 13, 14];
    for (const id of ids) {
      base.properties[id]!.ownerId = 1;
      base.properties[id]!.level = 5;
    }
    base.pendingPayment = {
      debtorId: 1,
      creditorId: 0,
      amount: 15_000,
      reason: 'huge rent',
      after: { type: 'finish' },
    };

    let state = base;
    let steps = 0;
    while (state.players[1]!.cash < 15_000 && steps < 200) {
      const action = aiRaiseFundsAction(state, 1);
      if (!action) break;
      steps += 1;
      state =
        action.type === 'sellUpgrade'
          ? sellUpgrade(state, action.propertyId)
          : action.type === 'mortgage'
            ? mortgageProperty(state, action.propertyId)
            : releaseFootballer(state, action.footballerId);
    }

    expect(steps).toBeGreaterThan(40);
    expect(state.players[1]!.cash).toBeGreaterThanOrEqual(15_000);
    state = resolvePendingPayment(state);
    expect(state.players[1]!.bankrupt).toBe(false);
    expect(state.phase).toBe('awaiting-roll');
  });

  it('blocks building, unmortgaging, and trading while raising funds', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 0;
    base.players[0]!.cash = 5000;
    base.properties[1]!.ownerId = 0;
    base.properties[3]!.ownerId = 0;
    base.properties[3]!.mortgaged = true;
    base.pendingPayment = {
      debtorId: 0,
      creditorId: 1,
      amount: 6000,
      reason: 'rent',
      after: { type: 'finish' },
    };

    expect(getBuildBlockReason(base, 1)).toMatch(/raising funds/);
    expect(() => unmortgageProperty(base, 3)).toThrow(/raising funds/);
    expect(() =>
      executeTrade(base, {
        fromId: 0,
        toId: 1,
        giveCash: 100,
        requestCash: 0,
        givePropertyIds: [],
        requestPropertyIds: [],
      }),
    ).toThrow(/before you roll/);
  });
});

describe('star footballers and transfer market', () => {
  it('signs free agents, releases for 75%, trades stars, and applies FWD/MID/DEF perks', () => {
    let state = fresh();
    state = signFootballer(state, 'mbappe');
    state = signFootballer(state, 'rodri');
    state = signFootballer(state, 'saliba');
    expect(state.squadMarket.mbappe).toBe(0);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 2400 - 2100 - 1700);
    expect(clubValue(state, 0)).toBe(STARTING_CASH);

    state.players[0]!.position = 39;
    state = rollFromFree(state, [1, 1]);
    state = stepMove(state);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 6200 + 2200);
    state = finishMove(state);

    const directTax = fresh();
    directTax.squadMarket.saliba = 0;
    directTax.players[0]!.position = 1;
    let taxState = rollFromFree(directTax, [1, 2]);
    taxState = finishMove(taxState);
    expect(taxState.players[0]?.cash).toBe(STARTING_CASH - 1850);

    const rentBase = fresh();
    rentBase.properties[1]!.ownerId = 0;
    rentBase.squadMarket.rodri = 0;
    expect(computeRent(rentBase, 1)).toBe(20 + 80);

    const tradeBase = fresh();
    tradeBase.squadMarket.mbappe = 0;
    tradeBase.squadMarket['lamine-yamal'] = 1;
    let traded = executeTrade(tradeBase, {
      fromId: 0,
      toId: 1,
      giveCash: 0,
      requestCash: 500,
      givePropertyIds: [],
      requestPropertyIds: [],
      giveFootballerIds: ['mbappe'],
      requestFootballerIds: ['lamine-yamal'],
    });
    expect(traded.squadMarket.mbappe).toBe(1);
    expect(traded.squadMarket['lamine-yamal']).toBe(0);
    expect(traded.players[0]?.cash).toBe(STARTING_CASH + 500);

    traded = releaseFootballer(traded, 'lamine-yamal');
    expect(traded.squadMarket['lamine-yamal']).toBeNull();
    expect(traded.players[0]?.cash).toBe(STARTING_CASH + 500 + 1800);
  });
});

describe('transfers and AI', () => {
  function tradeState(): GameState {
    const state = fresh();
    state.properties[1]!.ownerId = 0;
    state.properties[3]!.ownerId = 1;
    state.properties[6]!.ownerId = 0;
    return state;
  }

  it('executes a cash-and-stadium transfer and validates ownership', () => {
    let state = tradeState();
    const offer: TradeOffer = {
      fromId: 0,
      toId: 1,
      giveCash: 500,
      requestCash: 0,
      givePropertyIds: [1],
      requestPropertyIds: [3],
    };
    state = executeTrade(state, offer);
    expect(state.properties[1]?.ownerId).toBe(1);
    expect(state.properties[3]?.ownerId).toBe(0);
    expect(state.players[0]?.cash).toBe(STARTING_CASH - 500);
    expect(state.players[1]?.cash).toBe(STARTING_CASH + 500);
    expect(state.logs[0]?.kind).toBe('trade');
    expect(state.phase).toBe('awaiting-roll');

    const invalid: TradeOffer = { ...offer, givePropertyIds: [99] };
    expect(() => executeTrade(state, invalid)).toThrow();
  });

  it('rejects transfers that include upgraded stadiums', () => {
    const state = tradeState();
    state.properties[1]!.level = 1;
    const offer: TradeOffer = {
      fromId: 0,
      toId: 1,
      giveCash: 0,
      requestCash: 0,
      givePropertyIds: [1],
      requestPropertyIds: [3],
    };
    expect(() => executeTrade(state, offer)).toThrow(/Sell the upgrades/);
  });

  it('AI accepts a generous offer and rejects a lowball', () => {
    const state = tradeState();
    const generous: TradeOffer = {
      fromId: 0,
      toId: 1,
      giveCash: 1500,
      requestCash: 0,
      givePropertyIds: [],
      requestPropertyIds: [3],
    };
    expect(aiEvaluateTrade(state, generous).accept).toBe(true);
    const lowball: TradeOffer = {
      fromId: 0,
      toId: 1,
      giveCash: 200,
      requestCash: 0,
      givePropertyIds: [],
      requestPropertyIds: [3],
    };
    expect(aiEvaluateTrade(state, lowball).accept).toBe(false);
  });

  it('AI buys affordable stadiums and declines when cash would be too tight', () => {
    const state = fresh();
    state.properties[1]!.ownerId = 0;
    state.currentPlayer = 0;
    state.players[0]!.position = 3;
    expect(aiBuyDecision(state, 0)).toBe('buy');
    state.players[0]!.cash = 650;
    expect(aiBuyDecision(state, 0)).toBe('auction');
  });
});

describe('season end', () => {
  it('crowns the highest club value when the final matchweek wraps', () => {
    const base = fresh({ seasonWeeks: 1 });
    base.currentPlayer = 3;
    base.players[3]!.position = 20;
    base.properties[23]!.ownerId = 3;
    base.players[3]!.cash = 18000;
    base.phase = 'awaiting-roll';
    let state = rollFromFree(base, [1, 2]);
    state = finishMove(state);
    expect(state.phase).toBe('game-over');
    expect(state.gameOver?.reason).toBe('season');
    expect(state.gameOver?.winnerId).toBe(3);
    expect(state.gameOver?.standings[0]?.playerId).toBe(3);
  });

  it('ends immediately when only one club remains', () => {
    const base = fresh({ seasonWeeks: 0 });
    base.phase = 'raise-funds';
    base.currentPlayer = 1;
    base.players[1]!.cash = 0;
    for (const id of [2, 3]) base.players[id]!.bankrupt = true;
    base.pendingPayment = {
      debtorId: 1,
      creditorId: 0,
      amount: 100,
      reason: 'rent',
      after: { type: 'finish' },
    };
    const state = declareBankruptcy(base);
    expect(state.phase).toBe('game-over');
    expect(state.gameOver?.reason).toBe('bankruptcy');
    expect(state.gameOver?.winnerId).toBe(0);
  });
});
