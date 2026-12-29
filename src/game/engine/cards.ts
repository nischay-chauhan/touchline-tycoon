import { BOARD, JAIL_FINE } from '../board';
import { CARDS_BY_ID, DECK_IDS, DECK_LABEL } from '../cards';
import type { CardDef, DeckType, GameState, SpaceDef } from '../types';
import { addLog, assert, clone, playerOf, shuffle, spaceOf } from './helpers';
import { advanceTurn, beginMove, chargePlayer, finishAction, sendToJail } from './lifecycle';

export function drawCard(state: GameState, deck: DeckType): void {
  const pile = state.decks[deck];
  if (pile.length === 0) {
    const held = new Set(state.players.flatMap((player) => player.heldCards));
    pile.push(...shuffle(DECK_IDS[deck].filter((id) => !held.has(id)), () => Math.random()));
  }
  const cardId = pile.shift();
  assert(cardId, `The ${DECK_LABEL[deck]} deck is empty`);
  const card = CARDS_BY_ID[cardId];
  if (!card) return;
  const player = playerOf(state, state.currentPlayer);
  state.drawnCard = { deck, cardId };
  state.phase = 'card';
  addLog(state, 'card', `${player.club} drew a ${DECK_LABEL[deck]} card: “${card.title}”.`, player.id);
}

export function acknowledgeCard(state: GameState): GameState {
  assert(state.phase === 'card' && state.drawnCard, 'No card is waiting to be resolved');
  const draft = clone(state);
  const drawn = draft.drawnCard;
  assert(drawn, 'No card is waiting to be resolved');
  const card: CardDef | undefined = CARDS_BY_ID[drawn.cardId];
  assert(card, 'Unknown card');
  const player = playerOf(draft, draft.currentPlayer);
  const effect = card.effect;

  draft.drawnCard = null;

  if (effect.type === 'getOutFree') {
    player.heldCards.push(card.id);
    addLog(draft, 'card', `${player.club} keep “${card.title}” — a free exit from the VAR Room.`, player.id);
    finishAction(draft);
    return draft;
  }

  draft.decks[drawn.deck].push(card.id);

  switch (effect.type) {
    case 'money': {
      const amount = effect.amount;
      if (amount >= 0) {
        player.cash += amount;
        addLog(draft, 'money-in', `${player.club} collected £${amount >= 1000 ? `${Number((amount / 1000).toFixed(2))}M` : `${amount}k`} — ${card.title}.`, player.id, amount);
        finishAction(draft);
      } else {
        chargePlayer(draft, player.id, -amount, null, card.title, { type: 'finish' });
      }
      return draft;
    }

    case 'goToJail': {
      sendToJail(draft, player.id, `drew “${card.title}”`);
      advanceTurn(draft);
      return draft;
    }

    case 'moveTo': {
      const target = spaceOf(effect.spaceId);
      const steps = (target.id - player.position + BOARD.length) % BOARD.length;
      if (!beginMove(draft, player.id, steps, 1, true, 'card')) finishAction(draft);
      else addLog(draft, 'info', `${player.club} head for ${target.name}.`, player.id);
      return draft;
    }

    case 'moveToNearest': {
      let target: SpaceDef | undefined;
      for (let step = 1; step < BOARD.length; step += 1) {
        const candidate = spaceOf((player.position + step) % BOARD.length);
        if (candidate.type === effect.spaceType) {
          target = candidate;
          break;
        }
      }
      assert(target, 'No matching space found');
      const steps = (target.id - player.position + BOARD.length) % BOARD.length;
      if (!beginMove(draft, player.id, steps, 1, true, 'card')) finishAction(draft);
      else addLog(draft, 'info', `${player.club} head for ${target.name}.`, player.id);
      return draft;
    }

    case 'moveBy': {
      const steps = Math.abs(effect.steps);
      const direction: 1 | -1 = effect.steps >= 0 ? 1 : -1;
      if (!beginMove(draft, player.id, steps, direction, direction === 1, 'card')) finishAction(draft);
      return draft;
    }

    case 'repairs': {
      let levels = 0;
      let stadiums = 0;
      for (const space of BOARD) {
        if (space.type === 'stadium' && draft.properties[space.id]?.ownerId === player.id) stadiums += 1;
      }
      for (const prop of Object.values(draft.properties)) {
        if (prop.ownerId === player.id) levels += prop.level;
      }
      const total = (effect.perUpgrade ?? 0) * levels + (effect.perStadium ?? 0) * stadiums;
      if (total <= 0) {
        addLog(draft, 'info', `${player.club} have no stadium costs to pay — nothing due.`, player.id);
        finishAction(draft);
        return draft;
      }
      const detail =
        effect.perUpgrade !== undefined
          ? `${levels} upgrade tier${levels === 1 ? '' : 's'}`
          : `${stadiums} stadium${stadiums === 1 ? '' : 's'}`;
      chargePlayer(draft, player.id, total, null, `${card.title} (${detail})`, { type: 'finish' });
      return draft;
    }
  }
}

export function jailPay(state: GameState): GameState {
  assert(state.phase === 'awaiting-jail', 'You are not in the VAR Room');
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  assert(player.inJail, 'The current club is not in the VAR Room');
  chargePlayer(draft, player.id, JAIL_FINE, null, 'VAR Room release fee', { type: 'release-jail' });
  return draft;
}

export function jailUseCard(state: GameState): GameState {
  assert(state.phase === 'awaiting-jail', 'You are not in the VAR Room');
  const draft = clone(state);
  const player = playerOf(draft, draft.currentPlayer);
  assert(player.inJail, 'The current club is not in the VAR Room');
  const cardId = player.heldCards.pop();
  assert(cardId, 'No VAR Review card is held');
  const card = CARDS_BY_ID[cardId];
  if (card) draft.decks[card.deck].push(cardId);
  player.inJail = false;
  player.jailTurns = 0;
  draft.phase = 'awaiting-roll';
  addLog(
    draft,
    'jail',
    `${player.club} play their “${card?.title ?? 'VAR Review'}” card and walk free. They can roll normally.`,
    player.id,
  );
  return draft;
}
