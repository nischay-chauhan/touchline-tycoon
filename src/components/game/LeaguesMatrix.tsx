import type { CSSProperties } from 'react';
import {
  GROUPS,
  GROUP_SPACE_IDS,
  SPACES_BY_ID,
  STADIUM_GROUPS,
  computeRent,
  formatMoney,
  ownsGroup,
  type GameState,
  type PlayerId,
} from '../../game';

interface LeaguesMatrixProps {
  state: GameState;
  viewerId: PlayerId;
  onOpenProperty: (propertyId: number) => void;
}

export function LeaguesMatrix({ state, viewerId, onOpenProperty }: LeaguesMatrixProps) {
  return (
    <div className="league-matrix">
      {STADIUM_GROUPS.map((groupId) => {
        const group = GROUPS[groupId];
        const ids = GROUP_SPACE_IDS[groupId];
        const myCount = ids.filter((id) => state.properties[id]?.ownerId === viewerId).length;
        const iOwnAll = ownsGroup(state, viewerId, groupId);
        const oneAway = !iOwnAll && myCount === ids.length - 1;

        return (
          <section key={groupId} className="league-card" style={{ '--league-color': group.color } as CSSProperties}>
            <header className="league-card__head">
              <div className="league-card__title">
                <i className="league-card__dot" aria-hidden="true" />
                <strong>{group.name}</strong>
              </div>
              <span
                className={`league-card__badge${iOwnAll ? ' is-full' : oneAway ? ' is-close' : ''}`}
              >
                {iOwnAll ? 'Monopoly' : oneAway ? '1 away!' : `${myCount}/${ids.length} yours`}
              </span>
            </header>
            <div className="league-card__slots">
              {ids.map((id) => {
                const space = SPACES_BY_ID[id];
                const prop = state.properties[id];
                if (!space || !prop) return null;
                const owner = prop.ownerId !== null ? state.players[prop.ownerId] : null;
                const rent = prop.ownerId !== null && !prop.mortgaged ? computeRent(state, id) : 0;

                return (
                  <button
                    key={id}
                    type="button"
                    className={`league-slot${owner?.id === viewerId ? ' is-mine' : owner ? ' is-rival' : ''}`}
                    style={owner ? ({ '--slot-owner': owner.color } as CSSProperties) : undefined}
                    onClick={() => onOpenProperty(id)}
                  >
                    <span className="league-slot__name">{space.shortName}</span>
                    <span className="league-slot__meta">
                      {owner ? (
                        <>
                          <i className="league-slot__pip" aria-hidden="true" />
                          {owner.badge} · {prop.mortgaged ? 'Loan' : formatMoney(rent)}
                        </>
                      ) : (
                        `Free · ${formatMoney(space.price ?? 0)}`
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
