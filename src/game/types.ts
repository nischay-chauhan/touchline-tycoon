import type { FootballerDef } from './players';

export type DeckType = 'chance' | 'chest';
export type SpaceType =
  | 'go'
  | 'stadium'
  | 'media'
  | 'facility'
  | 'chance'
  | 'chest'
  | 'tax'
  | 'jail'
  | 'free'
  | 'go-to-jail';

export type GroupId =
  | 'grassroots'
  | 'league-two'
  | 'league-one'
  | 'championship'
  | 'europa'
  | 'champions'
  | 'super-league'
  | 'icons'
  | 'media'
  | 'facilities';

export type GroupKind = 'stadium' | 'media' | 'facility';

export interface GroupDef {
  id: GroupId;
  name: string;
  shortName: string;
  color: string;
  textColor: string;
  size: number;
  houseCost?: number;
  kind: GroupKind;
}

export interface SpaceDef {
  id: number;
  type: SpaceType;
  name: string;
  shortName: string;
  group?: GroupId;
  price?: number;
  rent?: readonly [number, number, number, number, number, number];
  houseCost?: number;
  taxAmount?: number;
  flavor: string;
}

export interface CardDef {
  id: string;
  deck: DeckType;
  title: string;
  text: string;
  icon: 'windfall' | 'fine' | 'move' | 'jail' | 'freedom' | 'repair' | 'sponsor' | 'youth';
  effect:
    | { type: 'money'; amount: number }
    | { type: 'moveTo'; spaceId: number }
    | { type: 'moveToNearest'; spaceType: 'media' | 'facility' }
    | { type: 'moveBy'; steps: number }
    | { type: 'goToJail' }
    | { type: 'getOutFree' }
    | { type: 'repairs'; perUpgrade?: number; perStadium?: number };
}

export type PlayerId = number;

export interface ClubPreset {
  name: string;
  club: string;
  badge: string;
  color: string;
  colorDark: string;
}

export interface PlayerConfig extends ClubPreset {
  isAI: boolean;
  starterPlayerId?: string;
  starterPlayerName?: string;
}

export interface GameConfig {
  players: PlayerConfig[];
  seasonWeeks: number;
  seed?: number;
}

export interface PlayerState extends ClubPreset {
  id: number;
  isAI: boolean;
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  bankrupt: boolean;
  heldCards: string[];
  packTokens: number;
}

export type PackTier = 'bronze' | 'silver' | 'gold';

export interface PackReward {
  tier: PackTier;
  usedFreeToken: boolean;
  cost: number;
  rarity: 'bronze' | 'silver' | 'gold' | 'icon';
  kind: 'star' | 'cash' | 'var-card' | 'upgrade';
  title: string;
  subtitle: string;
  cashDelta: number;
  footballer?: FootballerDef;
  upgradedSpaceName?: string;
}

export interface PropertyState {
  ownerId: number | null;
  level: number;
  mortgaged: boolean;
}

export interface DiceRoll {
  d1: number;
  d2: number;
  seq: number;
  playerId: number;
}

export interface MoveState {
  playerId: number;
  remaining: number;
  direction: 1 | -1;
  collectGo: boolean;
  kind: 'normal' | 'jail-release' | 'card';
}

export interface AuctionState {
  propertyId: number;
  order: PlayerId[];
  activeIds: PlayerId[];
  turnId: PlayerId;
  currentBid: number;
  highBidderId: PlayerId | null;
}

export type PendingAfter =
  | { type: 'finish' }
  | { type: 'release-jail' }
  | { type: 'move-after-jail'; steps: number };

export interface PendingPayment {
  debtorId: PlayerId;
  creditorId: PlayerId | null;
  amount: number;
  reason: string;
  after: PendingAfter;
}

export interface DrawnCard {
  deck: DeckType;
  cardId: string;
}

export type LogKind =
  | 'info'
  | 'roll'
  | 'money-in'
  | 'money-out'
  | 'property'
  | 'build'
  | 'card'
  | 'jail'
  | 'auction'
  | 'trade'
  | 'system'
  | 'bankrupt';

export interface LogEntry {
  id: number;
  kind: LogKind;
  text: string;
  playerId?: PlayerId;
  amount?: number;
}

export type Phase =
  | 'awaiting-roll'
  | 'awaiting-jail'
  | 'moving'
  | 'awaiting-buy'
  | 'auction'
  | 'card'
  | 'raise-funds'
  | 'game-over';

export interface Standing {
  playerId: PlayerId;
  clubValue: number;
  cash: number;
  propertyCount: number;
}

export interface GameOverState {
  winnerId: PlayerId;
  reason: 'bankruptcy' | 'season';
  standings: Standing[];
}

export interface GameState {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  footballers: Record<string, FootballerDef>;
  squadMarket: Record<string, PlayerId | null>;
  currentPlayer: PlayerId;
  phase: Phase;
  matchweek: number;
  turnNumber: number;
  seasonWeeks: number;
  decks: Record<DeckType, string[]>;
  lastRoll: DiceRoll | null;
  rollSeq: number;
  move: MoveState | null;
  extraRollPending: boolean;
  doublesCount: number;
  pendingBuyId: number | null;
  auction: AuctionState | null;
  drawnCard: DrawnCard | null;
  pendingPayment: PendingPayment | null;
  landedSpaceId: number | null;
  logs: LogEntry[];
  nextLogId: number;
  gameOver: GameOverState | null;
  tradeCount: number;
}

export interface TradeOffer {
  fromId: PlayerId;
  toId: PlayerId;
  giveCash: number;
  requestCash: number;
  givePropertyIds: number[];
  requestPropertyIds: number[];
  giveFootballerIds?: string[];
  requestFootballerIds?: string[];
}

export interface TradeEvaluation {
  accept: boolean;
  message: string;
}
