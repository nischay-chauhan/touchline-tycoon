import {
  ArrowLeftRight,
  Briefcase,
  CircleHelp,
  FastForward,
  Lightbulb,
  LogOut,
  PackageOpen,
  Shield,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameSpeed } from '../../game/controller';
import type { GameState } from '../../game';
import { ClubCrest } from '../ClubCrest';

interface GameHeaderProps {
  state: GameState;
  speed: GameSpeed;
  soundOn: boolean;
  coachOn: boolean;
  canManage: boolean;
  onOpenAssets: () => void;
  onOpenMarket: () => void;
  onOpenPacks: () => void;
  onOpenTrade: () => void;
  onOpenRules: () => void;
  onToggleSpeed: () => void;
  onToggleSound: () => void;
  onToggleCoach: () => void;
  onAbandon: () => void;
}

export function GameHeader({
  state,
  speed,
  soundOn,
  coachOn,
  canManage,
  onOpenAssets,
  onOpenMarket,
  onOpenPacks,
  onOpenTrade,
  onOpenRules,
  onToggleSpeed,
  onToggleSound,
  onToggleCoach,
  onAbandon,
}: GameHeaderProps) {
  const current = state.players[state.currentPlayer];
  const freePacks = current && !current.isAI ? current.packTokens : 0;

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="brand__mark brand__mark--sm">
          <Shield aria-hidden="true" />
        </span>
        <span className="brand__name brand__name--sm display">
          Touchline <em>Tycoon</em>
        </span>
      </div>

      <div className="topbar__turn" aria-live="polite">
        {current && (
          <>
            <ClubCrest
              badge={current.badge}
              color={current.color}
              colorDark={current.colorDark}
              size="xs"
            />
            <span className="topbar__turn-text">
              <strong>{current.club}</strong>
              <small>
                {current.isAI ? `${current.name} · CPU` : `${current.name} · Human`}
              </small>
            </span>
          </>
        )}
      </div>

      <nav className="topbar__controls" aria-label="Game controls">
        <button
          type="button"
          className="btn btn--secondary btn--sm topbar__btn"
          onClick={onOpenAssets}
          disabled={!canManage}
          title={canManage ? 'Manage your stadiums and loans (B)' : 'Club management is available on your turn before rolling'}
        >
          <Briefcase aria-hidden="true" />
          <span className="topbar__btn-label">My assets</span>
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm topbar__btn"
          onClick={onOpenMarket}
          disabled={!canManage}
          title={canManage ? 'Sign free-agent stars like Mbappé & Lamine Yamal (M)' : 'Transfer market is available on your turn before rolling'}
        >
          <Store aria-hidden="true" />
          <span className="topbar__btn-label">Market</span>
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm topbar__btn"
          onClick={onOpenTrade}
          disabled={!canManage}
          title={canManage ? 'Propose a transfer to another club (T)' : 'Transfers can be agreed on your turn before rolling'}
        >
          <ArrowLeftRight aria-hidden="true" />
          <span className="topbar__btn-label">Transfers</span>
        </button>
        <button
          type="button"
          className={`icon-btn topbar__icon topbar__pack-btn${freePacks > 0 && canManage ? ' has-badge' : ''}`}
          onClick={onOpenPacks}
          disabled={!canManage}
          title={
            canManage
              ? freePacks > 0
                ? `Open Matchday Packs (${freePacks} free!) (P)`
                : 'Matchday Packs (P)'
              : 'Matchday Packs open on your turn before rolling'
          }
          aria-label="Matchday packs"
        >
          <PackageOpen aria-hidden="true" />
          {freePacks > 0 && <span className="topbar__pack-dot" aria-hidden="true" />}
        </button>
        <span className="topbar__divider" aria-hidden="true" />
        <button
          type="button"
          className={`icon-btn topbar__icon${coachOn ? ' is-active' : ''}`}
          onClick={onToggleCoach}
          title={coachOn ? 'Assistant coach tips on' : 'Assistant coach tips off'}
          aria-label={`Coach tips ${coachOn ? 'on' : 'off'}`}
          aria-pressed={coachOn}
        >
          <Lightbulb aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`icon-btn topbar__icon${speed === 'fast' ? ' is-active' : ''}`}
          onClick={onToggleSpeed}
          title={speed === 'fast' ? 'Game pace: fast (click for normal)' : 'Game pace: normal (click for fast)'}
          aria-label={`Game pace: ${speed === 'fast' ? 'fast' : 'normal'}`}
          aria-pressed={speed === 'fast'}
        >
          <FastForward aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`icon-btn topbar__icon${soundOn ? ' is-active' : ''}`}
          onClick={onToggleSound}
          title={soundOn ? 'Sound effects on' : 'Sound effects off'}
          aria-label={`Sound effects ${soundOn ? 'on' : 'off'}`}
          aria-pressed={soundOn}
        >
          {soundOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="icon-btn topbar__icon"
          onClick={onOpenRules}
          title="Rules & quick reference"
          aria-label="Rules and quick reference"
        >
          <CircleHelp aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon-btn topbar__icon topbar__icon--danger"
          onClick={onAbandon}
          title="Abandon match"
          aria-label="Abandon match"
        >
          <LogOut aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
