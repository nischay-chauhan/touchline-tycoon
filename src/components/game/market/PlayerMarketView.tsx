import { Search, Sparkles } from 'lucide-react';
import {
  ROLE_PERK,
  formatMoney,
  getReleaseFootballerBlockReason,
  getSignFootballerBlockReason,
  releaseFootballerValue,
  type FootballerDef,
  type FootballerRole,
  type GameState,
  type PlayerState,
} from '../../../game';
import type { GameController } from '../../../game/controller';
import { ClubCrest } from '../../ClubCrest';
import { ConfirmButton } from '../ConfirmButton';

interface PlayerMarketViewProps {
  state: GameState;
  me: PlayerState;
  controller: GameController;
  allStars: FootballerDef[];
  myStarCount: number;
  freeCount: number;
  ownerFilter: 'all' | 'free' | 'mine' | 'rivals';
  roleFilter: 'ALL' | FootballerRole;
  searchQuery: string;
  onOwnerFilter: (next: 'all' | 'free' | 'mine' | 'rivals') => void;
  onRoleFilter: (next: 'ALL' | FootballerRole) => void;
  onSearchQuery: (next: string) => void;
  onOfferRivalStar: (ownerId: number, starId: string) => void;
  onClose: () => void;
}

export function PlayerMarketView({
  state,
  me,
  controller,
  allStars,
  myStarCount,
  freeCount,
  ownerFilter,
  roleFilter,
  searchQuery,
  onOwnerFilter,
  onRoleFilter,
  onSearchQuery,
  onOfferRivalStar,
  onClose,
}: PlayerMarketViewProps) {
  const query = searchQuery.trim().toLowerCase();
  const filteredStars = allStars.filter((star) => {
    const ownerId = state.squadMarket[star.id] ?? null;
    if (ownerFilter === 'free' && ownerId !== null) return false;
    if (ownerFilter === 'mine' && ownerId !== me.id) return false;
    if (ownerFilter === 'rivals' && (ownerId === null || ownerId === me.id)) return false;
    if (roleFilter !== 'ALL' && star.role !== roleFilter) return false;
    if (
      query &&
      !star.name.toLowerCase().includes(query) &&
      !star.clubHint.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  return (
    <>
      <div className="modal__body market-body">
        <div className="market-toolbar">
          <div className="market-filter-group" role="group" aria-label="Filter by availability">
            {(
              [
                ['all', 'All'],
                ['free', `Free agents (${freeCount})`],
                ['mine', `My squad (${myStarCount})`],
                ['rivals', 'Rival clubs'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`market-pill${ownerFilter === key ? ' is-active' : ''}`}
                onClick={() => onOwnerFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="market-toolbar__right">
            <div className="market-filter-group" role="group" aria-label="Filter by role">
              {(['ALL', 'FWD', 'MID', 'DEF'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  className={`market-pill${roleFilter === role ? ' is-active' : ''}`}
                  onClick={() => onRoleFilter(role)}
                >
                  {role}
                </button>
              ))}
            </div>
            <label className="market-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchQuery(event.target.value)}
                placeholder="Search Mbappé, Yamal…"
                aria-label="Search players"
              />
            </label>
          </div>
        </div>

        {filteredStars.length === 0 ? (
          <div className="empty-state">
            <Sparkles aria-hidden="true" />
            <strong>No players match those filters</strong>
            <span>Try switching availability or clearing your search.</span>
          </div>
        ) : (
          <ul className="market-grid">
            {filteredStars.map((star) => {
              const ownerId = state.squadMarket[star.id] ?? null;
              const owner = ownerId !== null ? state.players[ownerId] : null;
              const isMine = ownerId === me.id;
              const signReason =
                ownerId === null ? getSignFootballerBlockReason(state, star.id) : null;
              const releaseReason = isMine
                ? getReleaseFootballerBlockReason(state, star.id)
                : null;
              const releaseVal = releaseFootballerValue(star);

              return (
                <li
                  key={star.id}
                  className={`star-card${isMine ? ' is-mine' : ''}${owner && !isMine ? ' is-rival' : ''}`}
                >
                  <div className="star-card__top">
                    <span className="star-card__rating tabular">{star.rating}</span>
                    <span className={`star-role star-role--${star.role.toLowerCase()}`}>
                      {star.role}
                    </span>
                    <div className="star-card__title">
                      <strong>{star.name}</strong>
                      <small>{star.clubHint}</small>
                    </div>
                    <span className="star-card__fee tabular">{formatMoney(star.price)}</span>
                  </div>

                  <div className="star-card__perk">
                    <Sparkles aria-hidden="true" />
                    <span>{ROLE_PERK[star.role]}</span>
                  </div>

                  <div className="star-card__foot">
                    {owner ? (
                      <span className="star-card__owner">
                        <ClubCrest
                          badge={owner.badge}
                          color={owner.color}
                          colorDark={owner.colorDark}
                          size="xs"
                        />
                        <span>{isMine ? 'In your squad' : owner.club}</span>
                      </span>
                    ) : (
                      <span className="star-card__free">Free agent</span>
                    )}

                    {ownerId === null ? (
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        disabled={signReason !== null}
                        title={signReason ?? `Sign ${star.name} for ${formatMoney(star.price)}`}
                        onClick={() => controller.signStar(star.id)}
                      >
                        Sign {formatMoney(star.price)}
                      </button>
                    ) : isMine ? (
                      <ConfirmButton
                        className="btn btn--secondary btn--sm"
                        label={`Release +${formatMoney(releaseVal)}`}
                        confirmLabel={`Confirm +${formatMoney(releaseVal)}?`}
                        disabled={releaseReason !== null}
                        title={
                          releaseReason ??
                          `Release ${star.name} to free agents for ${formatMoney(releaseVal)}`
                        }
                        onConfirm={() => controller.releaseStar(star.id)}
                      />
                    ) : owner ? (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => onOfferRivalStar(owner.id, star.id)}
                      >
                        Make offer
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="modal__footer trade-footer">
        <span className="trade-footer__note">
          Forwards boost Kick-Off cash · Midfielders boost stadium rent · Defenders cut taxes &amp;
          fines.
        </span>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}
