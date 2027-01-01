import { runAutoStep } from './aiTurnStep';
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
  resolvePendingPayment,
  rollFromFree,
  rollFromJail,
  sellPropertyToBank,
  sellUpgrade,
  signFootballer,
  startGame,
  unmortgageProperty,
} from './engine';
import type { GameConfig, GameState, PackReward, PackTier, PlayerId, TradeOffer } from './types';

export type GameSpeed = 'normal' | 'fast';

export interface ControllerSnapshot {
  state: GameState;
  busy: boolean;
  speed: GameSpeed;
  pendingAiOffer: TradeOffer | null;
}

const SPEED_FACTOR: Record<GameSpeed, number> = { normal: 1, fast: 0.42 };

export class GameController {
  private state: GameState;
  private busy = false;
  private speed: GameSpeed = 'normal';
  private pendingAiOffer: TradeOffer | null = null;
  private snapshot: ControllerSnapshot;
  private listeners = new Set<() => void>();
  private runId = 1;
  private driving = false;
  private driveRequested = false;
  private lastPresentedRollSeq = 0;
  private aiTradeCooldown = new Map<string, number>();
  private errorHandler: ((message: string) => void) | null = null;

  constructor(config: GameConfig) {
    this.state = startGame(config);
    this.lastPresentedRollSeq = this.state.lastRoll?.seq ?? 0;
    this.snapshot = {
      state: this.state,
      busy: false,
      speed: this.speed,
      pendingAiOffer: null,
    };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ControllerSnapshot => this.snapshot;

  start(): void {
    void this.ensureDrive();
  }

  dispose(): void {
    this.runId += 1;
    this.driveRequested = false;
    this.driving = false;
  }

  setSpeed(speed: GameSpeed): void {
    if (this.speed === speed) return;
    this.speed = speed;
    this.publish();
  }

  setErrorHandler(handler: ((message: string) => void) | null): void {
    this.errorHandler = handler;
  }

  roll(): void {
    if (this.busy || !this.isCurrentHuman()) return;
    if (this.state.phase === 'awaiting-jail') {
      this.runSafe(() => rollFromJail(this.state), true);
    } else if (this.state.phase === 'awaiting-roll') {
      this.runSafe(() => rollFromFree(this.state), true);
    }
  }

  buy(): void {
    if (this.busy || !this.isCurrentHuman() || this.state.phase !== 'awaiting-buy') return;
    this.runSafe(() => buyProperty(this.state), true);
  }

  decline(): void {
    if (this.busy || !this.isCurrentHuman() || this.state.phase !== 'awaiting-buy') return;
    this.runSafe(() => declineProperty(this.state), true);
  }

  bid(amount: number): void {
    if (this.busy || this.state.phase !== 'auction' || !this.state.auction) return;
    if (playerOf(this.state, this.state.auction.turnId).isAI) return;
    this.runSafe(() => auctionBid(this.state, amount), true);
  }

  passAuction(): void {
    if (this.busy || this.state.phase !== 'auction' || !this.state.auction) return;
    if (playerOf(this.state, this.state.auction.turnId).isAI) return;
    this.runSafe(() => auctionPass(this.state), true);
  }

  acknowledgeCard(): void {
    if (this.busy || !this.isCurrentHuman() || this.state.phase !== 'card') return;
    this.runSafe(() => acknowledgeCard(this.state), true);
  }

  jailFine(): void {
    if (this.busy || !this.isCurrentHuman() || this.state.phase !== 'awaiting-jail') return;
    this.runSafe(() => jailPay(this.state), true);
  }

  jailCard(): void {
    if (this.busy || !this.isCurrentHuman() || this.state.phase !== 'awaiting-jail') return;
    this.runSafe(() => jailUseCard(this.state), true);
  }

  payPending(): void {
    if (this.busy || this.state.phase !== 'raise-funds' || !this.state.pendingPayment) return;
    if (playerOf(this.state, this.state.pendingPayment.debtorId).isAI) return;
    this.runSafe(() => resolvePendingPayment(this.state), true);
  }

  declareBankruptcy(): void {
    if (this.busy || this.state.phase !== 'raise-funds' || !this.state.pendingPayment) return;
    if (playerOf(this.state, this.state.pendingPayment.debtorId).isAI) return;
    this.runSafe(() => declareBankruptcy(this.state), true);
  }

  build(propertyId: number): boolean {
    return this.assetAction(buildUpgrade, propertyId);
  }

  sellUpgrade(propertyId: number): boolean {
    return this.assetAction(sellUpgrade, propertyId);
  }

  mortgage(propertyId: number): boolean {
    return this.assetAction(mortgageProperty, propertyId);
  }

  unmortgage(propertyId: number): boolean {
    return this.assetAction(unmortgageProperty, propertyId);
  }

  sellToBank(propertyId: number): boolean {
    return this.assetAction(sellPropertyToBank, propertyId);
  }

  signStar(footballerId: string): boolean {
    if (this.busy || !this.isCurrentHuman()) return false;
    return this.runSafe(() => signFootballer(this.state, footballerId), false);
  }

  releaseStar(footballerId: string): boolean {
    if (this.busy || !this.isCurrentHuman()) return false;
    return this.runSafe(() => releaseFootballer(this.state, footballerId), false);
  }

  openPack(tier: PackTier, useToken = false): PackReward | null {
    if (this.busy || !this.isCurrentHuman()) return null;
    try {
      const { state, reward } = openClubPack(this.state, tier, useToken);
      this.commit(state, false);
      return reward;
    } catch (err) {
      this.report(err);
      return null;
    }
  }

  executeTransfer(offer: TradeOffer): string | null {
    if (this.busy || this.pendingAiOffer) return 'Hold on — the game is still resolving a move.';
    const reason = getTradeBlockReason(this.state, offer);
    if (reason) return reason;
    try {
      this.commit(executeTrade(this.state, offer), false);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : 'The transfer could not be completed.';
    }
  }

  respondToAiOffer(accept: boolean): void {
    const offer = this.pendingAiOffer;
    if (!offer) return;
    this.pendingAiOffer = null;
    if (accept && getTradeBlockReason(this.state, offer) === null) {
      try {
        this.state = executeTrade(this.state, offer);
      } catch (err) {
        this.report(err);
      }
    }
    this.publish();
    void this.ensureDrive();
  }

  private runSafe(fn: () => GameState, drive: boolean): boolean {
    try {
      this.commit(fn(), drive);
      return true;
    } catch (err) {
      this.report(err);
      return false;
    }
  }

  private assetAction(
    action: (state: GameState, propertyId: number) => GameState,
    propertyId: number,
  ): boolean {
    if (this.busy || !this.isCurrentHuman()) return false;
    return this.runSafe(() => action(this.state, propertyId), false);
  }

  private isCurrentHuman(): boolean {
    const current = this.state.players[this.state.currentPlayer];
    return Boolean(current && !current.isAI && !current.bankrupt);
  }

  private report(err: unknown): void {
    console.error('[Touchline] action failed:', err);
    const message = err instanceof Error ? err.message : 'That move is not allowed right now.';
    this.errorHandler?.(message);
  }

  private commit(next: GameState, drive: boolean): void {
    this.state = next;
    this.publish();
    if (drive) void this.ensureDrive();
  }

  private publish(): void {
    this.snapshot = {
      state: this.state,
      busy: this.busy,
      speed: this.speed,
      pendingAiOffer: this.pendingAiOffer,
    };
    for (const listener of this.listeners) listener();
  }

  private setBusy(busy: boolean): void {
    if (this.busy === busy) return;
    this.busy = busy;
    this.publish();
  }

  private sleep = (ms: number): Promise<void> =>
    new Promise((resolve) => {
      setTimeout(resolve, Math.max(10, Math.round(ms * SPEED_FACTOR[this.speed])));
    });

  private tradeKey(aiId: PlayerId, propertyId: number): string {
    return `${aiId}:${propertyId}`;
  }

  private async ensureDrive(): Promise<void> {
    this.driveRequested = true;
    if (this.driving) return;
    this.driving = true;
    const runId = this.runId;
    this.setBusy(true);

    try {
      while (this.driveRequested && runId === this.runId) {
        this.driveRequested = false;
        const keepGoing = await runAutoStep({
          runId,
          isActive: () => runId === this.runId,
          getState: () => this.state,
          setState: (next) => {
            this.state = next;
            this.publish();
          },
          sleep: this.sleep,
          getLastPresentedRollSeq: () => this.lastPresentedRollSeq,
          setLastPresentedRollSeq: (seq) => {
            this.lastPresentedRollSeq = seq;
          },
          canAttemptAiTrade: (aiId, propertyId, round) =>
            round >= (this.aiTradeCooldown.get(this.tradeKey(aiId, propertyId)) ?? 0),
          markAiTradeAttempt: (aiId, propertyId, nextRound) => {
            this.aiTradeCooldown.set(this.tradeKey(aiId, propertyId), nextRound);
          },
          onHumanTradeOffer: (offer) => {
            this.pendingAiOffer = offer;
            this.publish();
          },
          hasPendingHumanOffer: () => this.pendingAiOffer !== null,
        });
        if (runId !== this.runId) return;
        if (keepGoing) this.driveRequested = true;
      }
    } catch (err) {
      this.report(err);
    } finally {
      if (runId === this.runId) {
        this.driving = false;
        this.setBusy(false);
      }
    }
  }
}
