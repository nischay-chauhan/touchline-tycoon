import type { CSSProperties } from 'react';
import { GROUPS, formatMoney, type SpaceDef } from '../../game';
import { iconForSpace } from './SpaceIcon';

export function SpaceBanner({ space, compact = false }: { space: SpaceDef; compact?: boolean }) {
  const Icon = iconForSpace(space);
  const group = space.group ? GROUPS[space.group] : null;
  const style = group
    ? ({
        '--banner-color': group.color,
        '--banner-text': group.textColor,
      } as CSSProperties)
    : undefined;

  return (
    <div
      className={`space-banner${compact ? ' space-banner--compact' : ''}${group ? '' : ' space-banner--special'}`}
      style={style}
    >
      <span className="space-banner__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="space-banner__text">
        <span className="space-banner__group">{group ? group.name : 'Board space'}</span>
        <strong className="space-banner__name display">{space.name}</strong>
      </div>
      {typeof space.price === 'number' && (
        <span className="space-banner__price">{formatMoney(space.price)}</span>
      )}
    </div>
  );
}
