import { useState } from 'react';
import { Briefcase, ChevronRight, Grid3x3, Landmark, Lock, Star, Wallet } from 'lucide-react';
import {
  GROUPS,
  LEVEL_NAMES,
  ROLE_PERK,
  SPACES_BY_ID,
  clubValue,
  computeRent,
  formatMoney,
  getReleaseFootballerBlockReason,
  ownedFootballers,
  ownedPropertyIds,
  releaseFootballerValue,
  type GameState,
} from '../../game';
import type { GameController } from '../../game/controller';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import { ConfirmButton } from './ConfirmButton';
import { LeaguesMatrix } from './LeaguesMatrix';

interface AssetsModalProps {
  state: GameState;
  controller: GameController;
  onOpenProperty: (propertyId: number) => void;
  onClose: () => void;
}

export function AssetsModal({ state, controller, onOpenProperty, onClose }: AssetsModalProps) {
  const [tab, setTab] = useState<'portfolio' | 'leagues'>('portfolio');
  const current = state.players[state.currentPlayer];
  if (!current) return null;

  const holdings = ownedPropertyIds(state, current.id);
  const stars = ownedFootballers(state, current.id);
  const value = clubValue(state, current.id);
  const cash = current.cash;
  const loans = holdings.filter((id) => state.properties[id]?.mortgaged).length;
  const upgrades = holdings.reduce((sum, id) => sum + (state.properties[id]?.level ?? 0), 0);

  return (
    <Modal width={620} labelledBy="assets-title" onClose={onClose} className="modal--scroll">
      <div className="modal__header">
        <div className="market-head-row">
          <div>
            <div className="eyebrow">Club management</div>
            <h2 id="assets-title" className="modal__title">
              {current.club} assets
            </h2>
          </div>
          <div className="market-tabs" role="tablist" aria-label="Asset views">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'portfolio'}
              className={`market-tab${tab === 'portfolio' ? ' is-active' : ''}`}
              onClick={() => setTab('portfolio')}
            >
              <Briefcase aria-hidden="true" /> Portfolio
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'leagues'}
              className={`market-tab${tab === 'leagues' ? ' is-active' : ''}`}
              onClick={() => setTab('leagues')}
            >
              <Grid3x3 aria-hidden="true" /> Leagues
            </button>
          </div>
        </div>
        <div className="buy-club">
          <ClubCrest badge={current.badge} color={current.color} colorDark={current.colorDark} size="sm" />
          <div className="buy-club__text">
            <strong>{current.name}</strong>
            <span>
              {tab === 'portfolio'
                ? 'Select an asset to upgrade, refinance or sell.'
                : 'See every league set at a glance — spot monopolies and missing rivals.'}
            </span>
          </div>
        </div>
      </div>

      <div className="modal__body assets-body">
        {tab === 'leagues' ? (
          <LeaguesMatrix state={state} viewerId={current.id} onOpenProperty={onOpenProperty} />
        ) : (
          <>
        <div className="deal-grid deal-grid--three">
          <div className="deal-tile">
            <span>
              <Wallet aria-hidden="true" /> Cash
            </span>
            <strong className="tabular">{formatMoney(cash)}</strong>
          </div>
          <div className="deal-tile">
            <span>Club value</span>
            <strong className="tabular">{formatMoney(value)}</strong>
          </div>
          <div className="deal-tile">
            <span>Upgrades / loans</span>
            <strong className="tabular">
              {upgrades} / {loans}
            </strong>
          </div>
        </div>

        {holdings.length === 0 ? (
          <div className="empty-state">
            <Landmark aria-hidden="true" />
            <strong>No assets yet</strong>
            <span>Land on an unowned stadium or media package to sign your first deal.</span>
          </div>
        ) : (
          <ul className="asset-list">
            {holdings.map((id) => {
              const space = SPACES_BY_ID[id];
              const prop = state.properties[id];
              if (!space || !prop) return null;
              const group = space.group ? GROUPS[space.group] : null;
              const rent = computeRent(state, id);
              return (
                <li key={id}>
                  <button type="button" className="asset-row" onClick={() => onOpenProperty(id)}>
                    <i className="asset-row__swatch" style={{ background: group?.color ?? '#888' }} aria-hidden="true" />
                    <span className="asset-row__main">
                      <span className="asset-row__name">
                        <strong>{space.name}</strong>
                        <small>{group?.name}</small>
                      </span>
                      <span className="asset-row__chips">
                        {prop.mortgaged ? (
                          <span className="mini-chip mini-chip--red">
                            <Lock aria-hidden="true" /> Bank loan
                          </span>
                        ) : (
                          <span className="mini-chip mini-chip--gold tabular">
                            Rent {formatMoney(rent)}
                          </span>
                        )}
                        {prop.level > 0 && (
                          <span className="mini-chip">
                            Lv {prop.level} · {LEVEL_NAMES[prop.level]}
                          </span>
                        )}
                      </span>
                    </span>
                    <ChevronRight className="asset-row__chevron" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {stars.length > 0 && (
          <div className="assets-squad">
            <span className="eyebrow">Star squad ({stars.length})</span>
            <ul className="assets-squad__list">
              {stars.map((star) => {
                const releaseReason = getReleaseFootballerBlockReason(state, star.id);
                const payout = releaseFootballerValue(star);
                return (
                  <li key={star.id} className="assets-squad__item">
                    <span className={`star-role star-role--${star.role.toLowerCase()}`}>{star.role}</span>
                    <div className="assets-squad__info">
                      <strong>
                        <Star aria-hidden="true" className="inline-icon" /> {star.name}
                      </strong>
                      <small>
                        OVR {star.rating} · {ROLE_PERK[star.role]} · Value {formatMoney(star.price)}
                      </small>
                    </div>
                    <ConfirmButton
                      className="btn btn--secondary btn--sm"
                      label={`Release +${formatMoney(payout)}`}
                      confirmLabel={`Confirm +${formatMoney(payout)}?`}
                      disabled={releaseReason !== null}
                      title={releaseReason ?? `Release ${star.name} to free agents for ${formatMoney(payout)}`}
                      onConfirm={() => controller.releaseStar(star.id)}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {current.heldCards.length > 0 && (
          <div className="assets-cards">
            <span className="eyebrow">Held cards</span>
            <ul>
              {current.heldCards.map((cardId, index) => (
                <li key={`${cardId}-${index}`}>VAR Review — free release from the VAR Room</li>
              ))}
            </ul>
          </div>
        )}
          </>
        )}
      </div>

      <div className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}
