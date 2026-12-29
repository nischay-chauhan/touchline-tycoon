import {
  FACILITY_MONOPOLY_MULTIPLIER,
  FACILITY_MULTIPLIER,
  GROUP_SPACE_IDS,
  LEVEL_NAMES,
  MEDIA_RENT,
  formatMoney,
  ownsGroup,
  type GameState,
  type SpaceDef,
} from '../../game';

export interface RentRow {
  label: string;
  value: string;
  active: boolean;
}

export function rentRows(state: GameState, space: SpaceDef): RentRow[] {
  const prop = state.properties[space.id];
  const ownerId = prop?.ownerId ?? null;

  if (space.type === 'stadium' && space.rent) {
    const fullSet = ownerId !== null && space.group ? ownsGroup(state, ownerId, space.group) : false;
    const isDoubledBase = fullSet && (prop?.level ?? 0) === 0;
    const labels = ['Base rent', LEVEL_NAMES[1], LEVEL_NAMES[2], LEVEL_NAMES[3], LEVEL_NAMES[4], LEVEL_NAMES[5]];
    return labels.map((label, index) => {
      const baseAmount = space.rent?.[index] ?? 0;
      const amount = index === 0 && isDoubledBase ? baseAmount * 2 : baseAmount;
      return {
        label: index === 0 && isDoubledBase ? 'Base rent · doubled' : label,
        value: formatMoney(amount),
        active: !prop?.mortgaged && (prop?.level ?? 0) === index,
      };
    });
  }

  if (space.type === 'media') {
    const count =
      ownerId === null
        ? 0
        : GROUP_SPACE_IDS.media.filter((id) => state.properties[id]?.ownerId === ownerId).length;
    return MEDIA_RENT.map((rent, index) => ({
      label: `${index + 1} media ${index === 0 ? 'package' : 'packages'}`,
      value: formatMoney(rent),
      active: !prop?.mortgaged && count > 0 && count - 1 === index,
    }));
  }

  if (space.type === 'facility') {
    const count =
      ownerId === null
        ? 0
        : GROUP_SPACE_IDS.facilities.filter((id) => state.properties[id]?.ownerId === ownerId).length;
    return [
      {
        label: 'One facility',
        value: `${FACILITY_MULTIPLIER / 10}× dice roll`,
        active: !prop?.mortgaged && count === 1,
      },
      {
        label: 'Both facilities',
        value: `${FACILITY_MONOPOLY_MULTIPLIER / 10}× dice roll`,
        active: !prop?.mortgaged && count === 2,
      },
    ];
  }

  return [];
}

export function RentTable({ state, space }: { state: GameState; space: SpaceDef }) {
  const rows = rentRows(state, space);
  if (rows.length === 0) return null;

  return (
    <div className="rent-block">
      <div className="rent-block__head">
        <span className="eyebrow">Rent schedule</span>
        {space.type === 'stadium' && space.houseCost !== undefined && (
          <span className="rent-block__note">Upgrades {formatMoney(space.houseCost)} each</span>
        )}
      </div>
      <ul className="rent-table">
        {rows.map((row, index) => (
          <li key={row.label} className={`rent-table__row${row.active ? ' is-active' : ''}`}>
            <span className="rent-table__step">{space.type === 'stadium' ? index : '•'}</span>
            <span className="rent-table__label">{row.label}</span>
            <strong className="rent-table__value tabular">{row.value}</strong>
          </li>
        ))}
      </ul>
      {space.type === 'stadium' && (
        <p className="rent-block__foot">
          Own every stadium in the league to double base rent and unlock upgrades. Level 5
          stadiums become an Iconic Arena.
        </p>
      )}
      {space.type === 'facility' && (
        <p className="rent-block__foot">
          Rent is the dice total × {FACILITY_MULTIPLIER / 10} (or ×{' '}
          {FACILITY_MONOPOLY_MULTIPLIER / 10} with both facilities). Roll a 7 and one lab costs{' '}
          {formatMoney(7 * FACILITY_MULTIPLIER)}.
        </p>
      )}
    </div>
  );
}
