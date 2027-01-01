import {
  CircleAlert,
  Dices,
  Gavel,
  KeyRound,
  LoaderCircle,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  GROUPS,
  JAIL_FINE,
  SPACES_BY_ID,
  coachForTurn,
  computeRent,
  formatMoney,
  isPropertySpace,
  type GameState,
} from '../../game';
import type { GameSpeed } from '../../game/controller';
import { ClubCrest } from '../ClubCrest';
import { CoachHint } from './CoachHint';
import { DiceTray } from './DiceTray';

interface BoardCenterProps {
  state: GameState;
  busy: boolean;
  speed: GameSpeed;
  coachOn: boolean;
  canManage: boolean;
  hoveredSpaceId: number | null;
  onOpenPacks: () => void;
  onRoll: () => void;
  onJailPay: () => void;
  onJailCard: () => void;
}

function pitchStatus(state: GameState): string {
  const current = state.players[state.currentPlayer];
  const human = Boolean(current && !current.isAI && !current.bankrupt);
  switch (state.phase) {
    case 'awaiting-roll':
      if (!current) return 'Ready';
      if (!human) return `${current.club} on the clock`;
      return state.extraRollPending ? 'Doubles — roll again' : 'Your move';
    case 'awaiting-jail':
      return human ? 'VAR Room — make your call' : `${current?.name ?? 'Rival'} is in the VAR Room`;
    case 'moving':
      return `${current?.club ?? 'Club'} on the move`;
    case 'awaiting-buy':
      return human ? 'Sign or auction' : `${current?.club ?? 'Rival'} weigh up a deal`;
    case 'auction':
      return 'Auction in progress';
    case 'card':
      return `${current?.club ?? 'Club'} draw a card`;
    case 'raise-funds':
      return 'Raise funds';
    case 'game-over':
      return 'Full-time';
    default:
      return '';
  }
}

function thinkingMessage(state: GameState, human: boolean): string | null {
  const current = state.players[state.currentPlayer];
  if (!current) return null;
  switch (state.phase) {
    case 'awaiting-roll':
    case 'awaiting-jail':
      return human ? null : `${current.name} is weighing up the move`;
    case 'awaiting-buy':
      return human
        ? null
        : `${current.name} is deciding on ${state.pendingBuyId !== null ? SPACES_BY_ID[state.pendingBuyId]?.name : 'the deal'}`;
    case 'card':
      return human ? null : `${current.club} read the card`;
    case 'auction': {
      const bidder = state.auction ? state.players[state.auction.turnId] : null;
      if (!bidder) return null;
      return bidder.isAI ? `${bidder.name} is bidding` : `${bidder.name} to bid`;
    }
    case 'raise-funds': {
      const debtor = state.pendingPayment ? state.players[state.pendingPayment.debtorId] : null;
      return debtor?.isAI ? `${debtor.name} is raising funds` : null;
    }
    default:
      return null;
  }
}

export function BoardCenter({
  state,
  busy,
  speed,
  coachOn,
  canManage,
  hoveredSpaceId,
  onOpenPacks,
  onRoll,
  onJailPay,
  onJailCard,
}: BoardCenterProps) {
  const current = state.players[state.currentPlayer];
  const human = Boolean(current && !current.isAI && !current.bankrupt);
  const phase = state.phase;
  const canRoll = human && !busy && (phase === 'awaiting-roll' || phase === 'awaiting-jail');
  const thinkingLabel = thinkingMessage(state, human);

  let inspectSummary: { title: string; detail: string; accent?: string } | null = null;
  if (hoveredSpaceId !== null) {
    const hovered = SPACES_BY_ID[hoveredSpaceId];
    if (hovered) {
      const group = hovered.group ? GROUPS[hovered.group] : null;
      if (isPropertySpace(hovered)) {
        const prop = state.properties[hovered.id];
        const owner = prop?.ownerId !== null && prop?.ownerId !== undefined ? state.players[prop.ownerId] : null;
        if (owner) {
          const rent = prop?.mortgaged ? 'Bank loan (£0 rent)' : `Rent ${formatMoney(computeRent(state, hovered.id))}`;
          inspectSummary = {
            title: hovered.name,
            detail: `${owner.club} · ${rent}`,
            accent: owner.color,
          };
        } else {
          inspectSummary = {
            title: hovered.name,
            detail: `${group?.name ?? 'Asset'} · Free agent ${formatMoney(hovered.price ?? 0)}`,
            accent: group?.color,
          };
        }
      } else {
        inspectSummary = {
          title: hovered.name,
          detail: hovered.flavor,
        };
      }
    }
  }

  const seasonLabel =
    state.seasonWeeks > 0
      ? `Matchweek ${Math.min(state.matchweek, state.seasonWeeks)} / ${state.seasonWeeks}`
      : `Matchweek ${state.matchweek} · Endless`;
  const progress =
    state.seasonWeeks > 0
      ? Math.min(100, Math.round(((state.matchweek - 1) / state.seasonWeeks) * 100))
      : 0;

  return (
    <div className="pitch" style={{ gridColumn: '2 / span 9', gridRow: '2 / span 9' }}>
      <svg className="pitch__lines" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
        <rect x="24" y="24" width="552" height="552" rx="2" />
        <line x1="300" y1="24" x2="300" y2="576" />
        <circle cx="300" cy="300" r="86" />
        <circle cx="300" cy="300" r="3.5" className="pitch__spot" />
        <rect x="24" y="190" width="96" height="220" />
        <rect x="24" y="245" width="36" height="110" />
        <rect x="480" y="190" width="96" height="220" />
        <rect x="540" y="245" width="36" height="110" />
        <path d="M120 244 A60 60 0 0 1 120 356" />
        <path d="M480 244 A60 60 0 0 0 480 356" />
        <path d="M24 58 A34 34 0 0 0 58 24" />
        <path d="M576 58 A34 34 0 0 1 542 24" />
        <path d="M24 542 A34 34 0 0 1 58 576" />
        <path d="M576 542 A34 34 0 0 0 542 576" />
      </svg>

      <div className="pitch__top">
        <div className="pitch__season">
          <span className="pitch__season-label">Season progress</span>
          <strong>{seasonLabel}</strong>
          {state.seasonWeeks > 0 && (
            <span className="pitch__progress" aria-hidden="true">
              <i style={{ width: `${progress}%` }} />
            </span>
          )}
        </div>
        <div className="pitch__status" aria-live="polite">
          <i className={`pitch__status-dot${busy || thinkingLabel ? ' is-pulsing' : ''}`} />
          {pitchStatus(state)}
        </div>
      </div>

      <div className="pitch__center">
        <div className="pitch__turn">
          {current ? (
            <>
              <ClubCrest
                badge={current.badge}
                color={current.color}
                colorDark={current.colorDark}
                size="md"
              />
              <div className="pitch__turn-text">
                <span className="eyebrow">{human ? 'Your turn' : 'On the clock'}</span>
                <strong>{current.club}</strong>
                <small>{human ? current.name : `${current.name} · CPU manager`}</small>
              </div>
            </>
          ) : (
            <strong>Touchline Tycoon</strong>
          )}
        </div>

        <DiceTray roll={state.lastRoll} activeColor={current?.color ?? '#f1c257'} />

        {inspectSummary ? (
          <div
            className="pitch__inspect"
            style={inspectSummary.accent ? ({ '--inspect-color': inspectSummary.accent } as React.CSSProperties) : undefined}
          >
            <strong>{inspectSummary.title}</strong>
            <span>{inspectSummary.detail}</span>
          </div>
        ) : (
          <CoachHint advice={coachForTurn(state)} enabled={coachOn && human} compact />
        )}

        <div className="pitch__actions">
          {phase === 'game-over' ? (
            <span className="pitch__banner pitch__banner--gold">
              <Trophy aria-hidden="true" /> Full-time — check the final table
            </span>
          ) : human && phase === 'awaiting-roll' ? (
            <div className="pitch__roll-group">
              <button
                type="button"
                className="btn btn--primary btn--lg pitch__roll"
                onClick={onRoll}
                disabled={!canRoll}
              >
                {busy ? (
                  <LoaderCircle className="spin" aria-hidden="true" />
                ) : (
                  <Dices aria-hidden="true" />
                )}
                {state.extraRollPending ? 'Roll again' : 'Roll the dice'}
              </button>
              {canManage && current && current.packTokens > 0 && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm pitch__pack-btn"
                  onClick={onOpenPacks}
                >
                  <PackageOpen aria-hidden="true" />
                  Free pack ({current.packTokens})
                </button>
              )}
            </div>
          ) : human && phase === 'awaiting-jail' ? (
            <div className="pitch__jail-actions">
              <button
                type="button"
                className="btn btn--primary btn--lg pitch__roll"
                onClick={onRoll}
                disabled={!canRoll}
              >
                <Dices aria-hidden="true" /> Roll for release
              </button>
              <div className="pitch__jail-row">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={onJailPay}
                  disabled={busy}
                >
                  Pay {formatMoney(JAIL_FINE)} fine
                </button>
                {current && current.heldCards.length > 0 && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={onJailCard}
                    disabled={busy}
                  >
                    <KeyRound aria-hidden="true" /> Play VAR Review
                  </button>
                )}
              </div>
            </div>
          ) : thinkingLabel ? (
            <span className="pitch__banner">
              <LoaderCircle className="spin" aria-hidden="true" /> {thinkingLabel}…
            </span>
          ) : human && phase === 'moving' ? (
            <span className="pitch__banner">
              <Sparkles aria-hidden="true" /> Moving…
            </span>
          ) : human && phase === 'awaiting-buy' ? (
            <span className="pitch__banner">
              <ShieldCheck aria-hidden="true" /> Deal sheet open — sign or auction
            </span>
          ) : human && phase === 'auction' ? (
            <span className="pitch__banner">
              <Gavel aria-hidden="true" /> Auction room open
            </span>
          ) : human && phase === 'card' ? (
            <span className="pitch__banner">
              <Sparkles aria-hidden="true" /> Card drawn
            </span>
          ) : human && phase === 'raise-funds' ? (
            <span className="pitch__banner">
              <CircleAlert aria-hidden="true" /> Raise funds to cover the debt
            </span>
          ) : (
            <span className="pitch__banner pitch__banner--dim">
              <Dices aria-hidden="true" />{' '}
              {phase === 'moving' ? 'The token is on its way' : 'Reading the play…'}
            </span>
          )}
        </div>
      </div>

      <div className="pitch__footer">
        <span className="pitch__footer-item">
          <i className="pitch__legend pitch__legend--gold" /> Doubles earn another roll
        </span>
        <span className="pitch__footer-item">
          <i className="pitch__legend pitch__legend--red" /> Three doubles = red card
        </span>
        <span className="pitch__footer-item pitch__footer-item--speed">
          {speed === 'fast' ? 'Fast mode' : 'Normal pace'}
        </span>
      </div>
    </div>
  );
}
