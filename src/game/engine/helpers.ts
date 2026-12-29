import {
  AUCTION_INCREMENT,
  AUCTION_START,
  BOARD,
  FACILITY_MONOPOLY_MULTIPLIER,
  FACILITY_MULTIPLIER,
  GROUP_SPACE_IDS,
  MEDIA_RENT,
  SPACES_BY_ID,
  isPropertySpace,
} from '../board';
import { formatMoney } from '../format';
import { MID_RENT_BONUS, type FootballerDef } from '../players';
import type {
  AuctionState,
  GameState,
  GroupId,
  LogEntry,
  LogKind,
  PlayerId,
  PlayerState,
  PropertyState,
  SpaceDef,
} from '../types';

export type DicePair = readonly [number, number];

export function error(message: string): never {
  throw new Error(message);
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) error(message);
}

export function requireReason(reason: string | null): void {
  if (reason) error(reason);
}

export function playerOf(state: GameState, id: PlayerId): PlayerState {
  const player = state.players[id];
  assert(player, `Unknown player ${id}`);
  return player;
}

export function spaceOf(id: number): SpaceDef {
  const space = SPACES_BY_ID[id];
  assert(space, `Unknown space ${id}`);
  return space;
}

export function propOf(state: GameState, id: number): PropertyState {
  const prop = state.properties[id];
  assert(prop, `Space ${id} is not a property`);
  return prop;
}

export function clone(state: GameState): GameState {
  return structuredClone(state);
}

export function addLog(
  state: GameState,
  kind: LogKind,
  text: string,
  playerId?: PlayerId,
  amount?: number,
): void {
  const entry: LogEntry = { id: state.nextLogId, kind, text };
  if (playerId !== undefined) entry.playerId = playerId;
  if (amount !== undefined) entry.amount = amount;
  state.nextLogId += 1;
  state.logs.unshift(entry);
  if (state.logs.length > 160) state.logs.length = 160;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i] as T;
    const b = result[j] as T;
    result[i] = b;
    result[j] = a;
  }
  return result;
}

export function rollPair(dice?: DicePair): [number, number] {
  if (dice) {
    const [d1, d2] = dice;
    assert(
      Number.isInteger(d1) && Number.isInteger(d2) && d1 >= 1 && d1 <= 6 && d2 >= 1 && d2 <= 6,
      'Dice must be integers between 1 and 6',
    );
    return [d1, d2];
  }
  return [Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)];
}

export function activePlayers(state: GameState): PlayerState[] {
  return state.players.filter((player) => !player.bankrupt);
}

export function ownedPropertyIds(state: GameState, playerId: PlayerId): number[] {
  return BOARD.filter((space) => isPropertySpace(space) && state.properties[space.id]?.ownerId === playerId)
    .map((space) => space.id);
}

export function ownedFootballers(state: GameState, playerId: PlayerId): FootballerDef[] {
  const result: FootballerDef[] = [];
  for (const [id, ownerId] of Object.entries(state.squadMarket)) {
    if (ownerId !== playerId) continue;
    const star = state.footballers[id];
    if (star) result.push(star);
  }
  return result.sort((a, b) => b.rating - a.rating || b.price - a.price);
}

export function freeAgentFootballers(state: GameState): FootballerDef[] {
  const result: FootballerDef[] = [];
  for (const [id, ownerId] of Object.entries(state.squadMarket)) {
    if (ownerId !== null) continue;
    const star = state.footballers[id];
    if (star) result.push(star);
  }
  return result.sort((a, b) => b.rating - a.rating || b.price - a.price);
}

export function releaseFootballerValue(footballer: FootballerDef): number {
  return Math.floor(footballer.price * 0.75);
}

export function ownsGroup(state: GameState, playerId: PlayerId | null, group: GroupId): boolean {
  if (playerId === null) return false;
  const ids = GROUP_SPACE_IDS[group];
  return ids.length > 0 && ids.every((id) => state.properties[id]?.ownerId === playerId);
}

export function clubValue(state: GameState, playerId: PlayerId): number {
  const player = playerOf(state, playerId);
  if (player.bankrupt) return 0;
  let total = player.cash;
  for (const space of BOARD) {
    if (!isPropertySpace(space)) continue;
    const prop = state.properties[space.id];
    if (!prop || prop.ownerId !== playerId) continue;
    const price = space.price ?? 0;
    total += prop.mortgaged ? price / 2 : price;
    total += prop.level * (space.houseCost ?? 0);
  }
  for (const star of ownedFootballers(state, playerId)) {
    total += star.price;
  }
  return Math.round(total);
}

export function computeRent(state: GameState, propertyId: number, diceTotal?: number): number {
  const space = SPACES_BY_ID[propertyId];
  const prop = state.properties[propertyId];
  if (!space || !prop || prop.ownerId === null || prop.mortgaged) return 0;
  const ownerId = prop.ownerId;

  if (space.type === 'media') {
    const count = GROUP_SPACE_IDS.media.filter((id) => state.properties[id]?.ownerId === ownerId).length;
    return MEDIA_RENT[Math.max(0, count - 1)] ?? 0;
  }

  if (space.type === 'facility') {
    const dice = diceTotal ?? (state.lastRoll ? state.lastRoll.d1 + state.lastRoll.d2 : 7);
    const multiplier = ownsGroup(state, ownerId, 'facilities')
      ? FACILITY_MONOPOLY_MULTIPLIER
      : FACILITY_MULTIPLIER;
    return dice * multiplier;
  }

  if (space.type === 'stadium' && space.rent) {
    const midCount = ownedFootballers(state, ownerId).filter((star) => star.role === 'MID').length;
    const midBonus = midCount * MID_RENT_BONUS;
    if (prop.level > 0) return (space.rent[prop.level] ?? 0) + midBonus;
    const base = space.rent[0];
    return (space.group && ownsGroup(state, ownerId, space.group) ? base * 2 : base) + midBonus;
  }

  return 0;
}

export function minAuctionBid(auction: AuctionState): number {
  return auction.highBidderId === null
    ? AUCTION_START
    : auction.currentBid + AUCTION_INCREMENT;
}

export function mortgageValue(propertyId: number): number {
  return Math.floor((spaceOf(propertyId).price ?? 0) / 2);
}

export function unmortgageCost(propertyId: number): number {
  return Math.round((spaceOf(propertyId).price ?? 0) * 0.55);
}

export function upgradeSellValue(propertyId: number): number {
  return Math.floor((spaceOf(propertyId).houseCost ?? 0) / 2);
}

export function sellToBankValue(state: GameState, propertyId: number): number {
  const space = spaceOf(propertyId);
  const prop = propOf(state, propertyId);
  if (prop.mortgaged) return 0;
  return Math.floor((space.price ?? 0) / 2) + Math.floor((prop.level * (space.houseCost ?? 0)) / 2);
}

export function assetPhaseReason(state: GameState, playerId: PlayerId, allowRaiseFunds: boolean): string | null {
  if (state.phase === 'raise-funds') {
    if (!allowRaiseFunds) return 'You cannot do that while raising funds.';
    return state.pendingPayment?.debtorId === playerId ? null : 'Only the club raising funds can do that.';
  }
  if (state.phase !== 'awaiting-roll' && state.phase !== 'awaiting-jail') {
    return 'Club management is only available before you roll.';
  }
  if (state.currentPlayer !== playerId) return 'It is not your turn.';
  const player = playerOf(state, playerId);
  if (player.bankrupt) return 'Bankrupt clubs cannot manage assets.';
  return null;
}

export function addActionLog(
  state: GameState,
  kind: LogKind,
  text: string,
  playerId?: PlayerId,
  amount?: number,
): void {
  addLog(state, kind, text, playerId, amount);
}

export function formattedMoney(amount: number): string {
  return formatMoney(amount);
}
