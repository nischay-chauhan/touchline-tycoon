import type { CSSProperties } from 'react';
import { ArrowRight, Check, Lock, Star } from 'lucide-react';
import {
  GROUPS,
  LEVEL_NAMES,
  ROLE_PERK,
  SPACES_BY_ID,
  formatMoney,
  type FootballerDef,
  type GameState,
  type PlayerState,
  type TradeOffer,
} from '../../../game';
import { ClubCrest } from '../../ClubCrest';

export function TradeClubBadge({
  player,
  size = 'sm',
}: {
  player: PlayerState;
  size?: 'xs' | 'sm' | 'md';
}) {
  return (
    <span className="trade-club-badge">
      <ClubCrest
        badge={player.badge}
        color={player.color}
        colorDark={player.colorDark}
        size={size}
      />
      <span className="trade-club-badge__text">
        <strong>{player.club}</strong>
        <small>{player.isAI ? `${player.name} · CPU` : `${player.name} · Human`}</small>
      </span>
    </span>
  );
}

export function AssetPickList({
  ids,
  selected,
  partnerColor,
  emptyText,
  onToggle,
  state,
}: {
  ids: number[];
  selected: number[];
  partnerColor: string;
  emptyText: string;
  onToggle: (id: number) => void;
  state: GameState;
}) {
  if (ids.length === 0) return <p className="trade-empty">{emptyText}</p>;
  return (
    <ul className="trade-assets">
      {ids.map((id) => {
        const space = SPACES_BY_ID[id];
        const prop = state.properties[id];
        if (!space || !prop) return null;
        const group = space.group ? GROUPS[space.group] : null;
        const upgraded = prop.level > 0;
        const isSelected = selected.includes(id);
        return (
          <li key={id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              className={`trade-asset${isSelected ? ' is-selected' : ''}${upgraded ? ' is-locked' : ''}`}
              disabled={upgraded}
              onClick={() => onToggle(id)}
              title={
                upgraded
                  ? `Sell all upgrades on ${space.name} before trading it`
                  : `${isSelected ? 'Remove' : 'Add'} ${space.name}`
              }
              style={{ '--swatch': partnerColor } as CSSProperties}
            >
              <i
                className="trade-asset__swatch"
                style={{ background: group?.color ?? '#888' }}
                aria-hidden="true"
              />
              <span className="trade-asset__text">
                <strong>{space.name}</strong>
                <small>
                  {formatMoney(space.price ?? 0)}
                  {prop.mortgaged ? ' · bank loan' : ''}
                  {upgraded ? ` · ${LEVEL_NAMES[prop.level]}` : ''}
                </small>
              </span>
              <span className="trade-asset__box" aria-hidden="true">
                {upgraded ? <Lock /> : isSelected ? <Check /> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function StarPickList({
  stars,
  selected,
  partnerColor,
  emptyText,
  onToggle,
}: {
  stars: FootballerDef[];
  selected: string[];
  partnerColor: string;
  emptyText: string;
  onToggle: (id: string) => void;
}) {
  if (stars.length === 0) return <p className="trade-empty">{emptyText}</p>;
  return (
    <ul className="trade-assets trade-assets--stars">
      {stars.map((star) => {
        const isSelected = selected.includes(star.id);
        return (
          <li key={star.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              className={`trade-asset${isSelected ? ' is-selected' : ''}`}
              onClick={() => onToggle(star.id)}
              style={{ '--swatch': partnerColor } as CSSProperties}
            >
              <span className={`star-role star-role--${star.role.toLowerCase()}`}>{star.role}</span>
              <span className="trade-asset__text">
                <strong>{star.name}</strong>
                <small>
                  OVR {star.rating} · {formatMoney(star.price)} · {ROLE_PERK[star.role]}
                </small>
              </span>
              <span className="trade-asset__box" aria-hidden="true">
                {isSelected ? <Check /> : null}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function OfferSide({
  state,
  cash,
  ids,
  starIds,
}: {
  state: GameState;
  cash: number;
  ids: number[];
  starIds: string[];
}) {
  return (
    <div className="offer-summary__side">
      {cash > 0 && <span className="offer-chip offer-chip--cash">{formatMoney(cash)}</span>}
      {ids.map((id) => {
        const space = SPACES_BY_ID[id];
        if (!space) return null;
        const group = space.group ? GROUPS[space.group] : null;
        return (
          <span key={id} className="offer-chip">
            <i style={{ background: group?.color ?? '#888' }} aria-hidden="true" />
            {space.name}
          </span>
        );
      })}
      {starIds.map((starId) => {
        const star = state.footballers[starId];
        if (!star) return null;
        return (
          <span key={starId} className="offer-chip offer-chip--star">
            <Star aria-hidden="true" />
            {star.name}
          </span>
        );
      })}
      {cash === 0 && ids.length === 0 && starIds.length === 0 && (
        <span className="offer-chip offer-chip--none">Nothing</span>
      )}
    </div>
  );
}

export function OfferSummary({ state, offer }: { state: GameState; offer: TradeOffer }) {
  const from = state.players[offer.fromId];
  const to = state.players[offer.toId];
  if (!from || !to) return null;

  return (
    <div className="offer-summary">
      <div className="offer-summary__col">
        <span className="eyebrow">{to.club} receive</span>
        <OfferSide
          state={state}
          cash={offer.giveCash}
          ids={offer.givePropertyIds}
          starIds={offer.giveFootballerIds ?? []}
        />
      </div>
      <ArrowRight className="offer-summary__arrow" aria-hidden="true" />
      <div className="offer-summary__col">
        <span className="eyebrow">{from.club} receive</span>
        <OfferSide
          state={state}
          cash={offer.requestCash}
          ids={offer.requestPropertyIds}
          starIds={offer.requestFootballerIds ?? []}
        />
      </div>
    </div>
  );
}

export function CashPicker({
  id,
  label,
  value,
  max,
  partner,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  max: number;
  partner?: boolean;
  onChange: (next: number) => void;
}) {
  const clamped = Math.max(0, Math.min(max, value));
  const bump = (delta: number) => {
    onChange(Math.max(0, Math.min(max, clamped + delta)));
  };

  return (
    <div className="trade-cash">
      <div className="trade-cash__top">
        <label htmlFor={id} className="eyebrow">
          {label}
        </label>
        <output htmlFor={id} className="trade-cash__value tabular">
          {formatMoney(clamped)}
        </output>
      </div>
      <input
        id={id}
        className={`trade-range${partner ? ' trade-range--partner' : ''}`}
        type="range"
        min={0}
        max={max}
        step={50}
        value={clamped}
        disabled={max === 0}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="trade-cash__quick">
        {[100, 500, 1000].map((step) => (
          <button
            key={step}
            type="button"
            className="trade-cash__chip"
            disabled={max === 0 || clamped >= max}
            onClick={() => bump(step)}
          >
            +{formatMoney(step)}
          </button>
        ))}
        <button
          type="button"
          className="trade-cash__chip"
          disabled={max === 0 || clamped === 0}
          onClick={() => onChange(0)}
        >
          Reset
        </button>
        <span className="trade-cash__avail tabular">{formatMoney(max)} max</span>
      </div>
    </div>
  );
}
