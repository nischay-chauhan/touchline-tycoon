import type { CSSProperties } from 'react';
import { Crown, Lock } from 'lucide-react';
import {
  GROUPS,
  MAX_LEVEL,
  formatMoney,
  isPropertySpace,
  type GameState,
  type PlayerState,
  type SpaceDef,
} from '../../game';
import { hintForSpace, iconForSpace } from './SpaceIcon';
import { getSpacePlacement } from './spaceLayout';

interface BoardSpaceProps {
  space: SpaceDef;
  state: GameState;
  synergy?: boolean;
  onHover?: (id: number | null) => void;
  onSpaceClick: (id: number) => void;
}

function playersOnSpace(state: GameState, spaceId: number): PlayerState[] {
  return state.players.filter((player) => !player.bankrupt && player.position === spaceId);
}

export function BoardSpace({
  space,
  state,
  synergy = false,
  onHover,
  onSpaceClick,
}: BoardSpaceProps) {
  const placement = getSpacePlacement(space.id);
  const isProperty = isPropertySpace(space);
  const prop = state.properties[space.id];
  const owner =
    prop?.ownerId !== null && prop?.ownerId !== undefined ? state.players[prop.ownerId] : null;
  const tokens = playersOnSpace(state, space.id);
  const Icon = iconForSpace(space);
  const group = space.group ? GROUPS[space.group] : null;
  const level = prop?.level ?? 0;
  const isCorner = placement.corner !== null;
  const isSpecial = !isProperty && !isCorner;

  const classes = [
    'space',
    `space--${space.type}`,
    `space--side-${placement.side}`,
    isProperty ? 'space--property' : '',
    isCorner ? `space--corner ${placement.corner}` : '',
    isSpecial ? 'space--special' : '',
    owner ? 'space--owned' : '',
    prop?.mortgaged ? 'space--mortgaged' : '',
    synergy ? 'space--synergy' : '',
    state.landedSpaceId === space.id || state.pendingBuyId === space.id ? 'space--landed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style = {
    ...placement.style,
    ...(group ? { '--group-color': group.color, '--group-text': group.textColor } : {}),
    ...(owner ? { '--owner-color': owner.color } : {}),
  } as CSSProperties;

  const ownerText = owner ? `, owned by ${owner.club}` : '';
  const priceText = isProperty ? `, ${formatMoney(space.price ?? 0)}` : '';
  const mortgagedText = prop?.mortgaged ? ', under a bank loan' : '';

  return (
    <button
      type="button"
      className={classes}
      style={style}
      onMouseEnter={() => onHover?.(space.id)}
      onMouseLeave={() => onHover?.(null)}
      onClick={() => onSpaceClick(space.id)}
      aria-label={`${space.name}${priceText}${ownerText}${mortgagedText}`}
    >
      {isProperty && <span className="space__band" aria-hidden="true" />}

      {isCorner ? (
        <span className="space__corner-body">
          <Icon className="space__corner-icon" aria-hidden="true" />
          <span className="space__corner-name">{space.shortName}</span>
          <span className="space__corner-hint">{hintForSpace(space)}</span>
        </span>
      ) : isProperty ? (
        <span className="space__body">
          <span className="space__name">{space.shortName}</span>
          <span className="space__price">{formatMoney(space.price ?? 0)}</span>
        </span>
      ) : (
        <span className="space__special-body">
          <Icon className="space__special-icon" aria-hidden="true" />
          <span className="space__special-name">{space.shortName}</span>
          <span className="space__special-hint">{hintForSpace(space)}</span>
        </span>
      )}

      {isProperty && space.type === 'stadium' && (
        <span className="space__band-marker" aria-hidden="true">
          {level >= MAX_LEVEL ? (
            <Crown className="space__crown" />
          ) : level > 0 ? (
            Array.from({ length: level }, (_, index) => <i key={index} className="space__pip" />)
          ) : null}
        </span>
      )}

      {isProperty && space.type !== 'stadium' && level === 0 && (
        <span className="space__band-icon" aria-hidden="true">
          <Icon />
        </span>
      )}

      {owner && (
        <span className="space__owner" aria-hidden="true">
          <i />
        </span>
      )}

      {prop?.mortgaged && (
        <span className="space__loan" aria-hidden="true" title="Bank loan">
          <Lock />
        </span>
      )}

      {tokens.length > 0 && (
        <span className="space__tokens">
          {tokens.map((player) => (
            <span
              key={`${player.id}-${player.position}`}
              className={`token token--p${player.id}${state.currentPlayer === player.id ? ' token--active' : ''}`}
              style={
                {
                  '--token-color': player.color,
                  '--token-dark': player.colorDark,
                } as CSSProperties
              }
              title={player.club}
            >
              <span className="token__mono">{player.badge}</span>
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
