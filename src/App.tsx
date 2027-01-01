import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { SetupScreen } from './components/SetupScreen';
import { Toasts, type Toast } from './components/Toasts';
import { AbandonModal } from './components/game/AbandonModal';
import { AssetsModal } from './components/game/AssetsModal';
import { AuctionModal } from './components/game/AuctionModal';
import { Board } from './components/game/Board';
import { BuyModal } from './components/game/BuyModal';
import { CardModal } from './components/game/CardModal';
import { ClubRail } from './components/game/ClubRail';
import { FeedPanel } from './components/game/FeedPanel';
import { GameHeader } from './components/game/GameHeader';
import { GameOverModal } from './components/game/GameOverModal';
import { IncomingOfferModal } from './components/game/IncomingOfferModal';
import { PropertyModal } from './components/game/PropertyModal';
import { RaiseFundsModal } from './components/game/RaiseFundsModal';
import { RulesModal } from './components/game/RulesModal';
import { SpotlightTour } from './components/game/SpotlightTour';
import { TradeModal } from './components/game/TradeModal';
import { GameController } from './game/controller';
import type { GameConfig } from './game';
import { useGameAudio } from './hooks/useGameAudio';
import { playSfx } from './sound';

interface GameInstanceProps {
  config: GameConfig;
  onExit: () => void;
  onRematch: () => void;
}

function GameInstance({ config, onExit, onRematch }: GameInstanceProps) {
  const [controller] = useState(() => new GameController(config));
  const { state, busy, speed, pendingAiOffer } = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
  );

  const [propertyId, setPropertyId] = useState<number | null>(null);
  const [showAssets, setShowAssets] = useState(false);
  const [tradeTab, setTradeTab] = useState<'market' | 'packs' | 'transfers' | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showAbandon, setShowAbandon] = useState(false);
  const showTrade = tradeTab !== null;
  const [soundOn, setSoundOn] = useState(() => {
    try {
      return window.localStorage.getItem('tt-sound') !== 'off';
    } catch {
      return true;
    }
  });
  const [coachOn, setCoachOn] = useState(() => {
    try {
      return window.localStorage.getItem('tt-coach') !== 'off';
    } catch {
      return true;
    }
  });
  const [tourStep, setTourStep] = useState<number | null>(() => {
    try {
      return window.localStorage.getItem('tt-tour-done') === '1' ? null : 0;
    } catch {
      return 0;
    }
  });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);
  const toastTimers = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const timer = toastTimers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    toastSeq.current += 1;
    const id = toastSeq.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      toastTimers.current.delete(id);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4600);
    toastTimers.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    };
  }, []);

  useEffect(() => {
    controller.setErrorHandler((message) => pushToast(message, 'error'));
    controller.start();
    return () => {
      controller.setErrorHandler(null);
      controller.dispose();
    };
  }, [controller, pushToast]);

  useGameAudio(state, soundOn);

  const lastTurn = useRef({ player: state.currentPlayer, turn: state.turnNumber });
  useEffect(() => {
    const last = lastTurn.current;
    lastTurn.current = { player: state.currentPlayer, turn: state.turnNumber };
    if (state.turnNumber === last.turn) return;
    const next = state.players[state.currentPlayer];
    if (!next || next.isAI || next.bankrupt || state.phase === 'game-over') return;
    if (!state.players.some((player) => player.isAI)) {
      pushToast(`Pass the device to ${next.name} — ${next.club} are up.`, 'info');
    }
  }, [state.currentPlayer, state.turnNumber, state.phase, state.players, pushToast]);

  const current = state.players[state.currentPlayer];
  const isHumanTurn = Boolean(current && !current.isAI && !current.bankrupt);
  const canManage =
    isHumanTurn && !busy && (state.phase === 'awaiting-roll' || state.phase === 'awaiting-jail');
  const pendingDebtor = state.pendingPayment ? state.players[state.pendingPayment.debtorId] : null;
  const showRaise =
    state.phase === 'raise-funds' &&
    state.pendingPayment !== null &&
    Boolean(pendingDebtor && !pendingDebtor.isAI && !pendingDebtor.bankrupt);
  const showBuy = state.phase === 'awaiting-buy' && state.pendingBuyId !== null && isHumanTurn;
  const showAuction = state.phase === 'auction' && state.auction !== null;
  const showCard = state.phase === 'card' && state.drawnCard !== null;
  const anyOverlayOpen =
    propertyId !== null ||
    showAssets ||
    showTrade ||
    showRules ||
    showAbandon ||
    pendingAiOffer !== null ||
    state.phase === 'game-over';

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const modalOpen =
        anyOverlayOpen || showBuy || showAuction || showCard || showRaise;
      if (modalOpen || !canManage) return;
      const key = event.key.toLowerCase();
      if (key === 'b') {
        event.preventDefault();
        setShowAssets(true);
      } else if (key === 'm') {
        event.preventDefault();
        setTradeTab('market');
      } else if (key === 'p') {
        event.preventDefault();
        setTradeTab('packs');
      } else if (key === 't') {
        event.preventDefault();
        setTradeTab('transfers');
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [anyOverlayOpen, canManage, showAuction, showBuy, showCard, showRaise]);

  const toggleSound = () => {
    setSoundOn((value) => {
      const next = !value;
      try {
        window.localStorage.setItem('tt-sound', next ? 'on' : 'off');
      } catch {
        void 0;
      }
      if (next) playSfx('click');
      return next;
    });
  };

  const toggleCoach = () => {
    setCoachOn((value) => {
      const next = !value;
      try {
        window.localStorage.setItem('tt-coach', next ? 'on' : 'off');
      } catch {
        void 0;
      }
      if (next) playSfx('click');
      return next;
    });
  };

  const dismissTour = () => {
    setTourStep(null);
    try {
      window.localStorage.setItem('tt-tour-done', '1');
    } catch {
      void 0;
    }
  };

  const showTour =
    tourStep !== null &&
    state.turnNumber <= 4 &&
    canManage &&
    !anyOverlayOpen &&
    !showBuy &&
    !showAuction &&
    !showCard &&
    !showRaise;

  return (
    <div className="game">
      <GameHeader
        state={state}
        speed={speed}
        soundOn={soundOn}
        coachOn={coachOn}
        canManage={canManage && !anyOverlayOpen}
        onOpenAssets={() => setShowAssets(true)}
        onOpenMarket={() => setTradeTab('market')}
        onOpenPacks={() => setTradeTab('packs')}
        onOpenTrade={() => setTradeTab('transfers')}
        onOpenRules={() => setShowRules(true)}
        onToggleSpeed={() => controller.setSpeed(speed === 'fast' ? 'normal' : 'fast')}
        onToggleSound={toggleSound}
        onToggleCoach={toggleCoach}
        onAbandon={() => setShowAbandon(true)}
      />

      <main className="game__layout">
        <ClubRail state={state} />
        <Board
          state={state}
          busy={busy}
          speed={speed}
          coachOn={coachOn}
          canManage={canManage && !anyOverlayOpen}
          onSpaceClick={setPropertyId}
          onOpenPacks={() => setTradeTab('packs')}
          onRoll={() => controller.roll()}
          onJailPay={() => controller.jailFine()}
          onJailCard={() => controller.jailCard()}
        />
        <div className="game__right">
          {showTour && (
            <SpotlightTour
              step={tourStep}
              onNext={() => setTourStep((step) => (step !== null ? step + 1 : null))}
              onDismiss={dismissTour}
            />
          )}
          <FeedPanel state={state} />
        </div>
      </main>

      {showAssets && (
        <AssetsModal
          state={state}
          controller={controller}
          onClose={() => setShowAssets(false)}
          onOpenProperty={(id) => setPropertyId(id)}
        />
      )}

      {tradeTab !== null && (
        <TradeModal
          key={`trade-${state.turnNumber}`}
          state={state}
          controller={controller}
          initialTab={tradeTab}
          coachOn={coachOn}
          soundOn={soundOn}
          onClose={() => setTradeTab(null)}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      {showAbandon && (
        <AbandonModal
          onKeepPlaying={() => setShowAbandon(false)}
          onAbandon={() => {
            setShowAbandon(false);
            onExit();
          }}
        />
      )}

      {pendingAiOffer && (
        <IncomingOfferModal
          state={state}
          offer={pendingAiOffer}
          coachOn={coachOn}
          onAccept={() => controller.respondToAiOffer(true)}
          onDecline={() => controller.respondToAiOffer(false)}
        />
      )}

      {propertyId !== null && (
        <PropertyModal
          spaceId={propertyId}
          state={state}
          controller={controller}
          top={showAssets}
          onClose={() => setPropertyId(null)}
        />
      )}

      {showBuy && (
        <BuyModal
          state={state}
          coachOn={coachOn}
          onBuy={() => controller.buy()}
          onAuction={() => controller.decline()}
        />
      )}

      {showAuction && (
        <AuctionModal
          state={state}
          busy={busy}
          coachOn={coachOn}
          onBid={(amount) => controller.bid(amount)}
          onPass={() => controller.passAuction()}
        />
      )}

      {showCard && <CardModal state={state} onAcknowledge={() => controller.acknowledgeCard()} />}

      {showRaise && (
        <RaiseFundsModal
          state={state}
          controller={controller}
          onPay={() => controller.payPending()}
          onBankrupt={() => controller.declareBankruptcy()}
        />
      )}

      {state.phase === 'game-over' && state.gameOver && (
        <GameOverModal state={state} onRematch={onRematch} onNewSetup={onExit} />
      )}

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

interface Session {
  id: number;
  config: GameConfig;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const nextId = useRef(1);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [session?.id]);

  if (!session) {
    return (
      <SetupScreen
        onStart={(config) => {
          nextId.current += 1;
          setSession({ id: nextId.current, config });
        }}
      />
    );
  }

  return (
    <GameInstance
      key={session.id}
      config={session.config}
      onExit={() => setSession(null)}
      onRematch={() => {
        nextId.current += 1;
        setSession({ id: nextId.current, config: session.config });
      }}
    />
  );
}
