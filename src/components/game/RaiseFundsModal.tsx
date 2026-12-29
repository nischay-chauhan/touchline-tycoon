import { CircleAlert, Landmark, Star, TriangleAlert, Wallet } from 'lucide-react';
import {
  GROUPS,
  ROLE_PERK,
  SPACES_BY_ID,
  formatMoney,
  getMortgageBlockReason,
  getReleaseFootballerBlockReason,
  getSellToBankBlockReason,
  getSellUpgradeBlockReason,
  ownedFootballers,
  ownedPropertyIds,
  releaseFootballerValue,
  type GameState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import { ConfirmButton } from './ConfirmButton';
import type { GameController } from '../../game/controller';
import { AssetActions } from './PropertyBits';

interface RaiseFundsModalProps {
  state: GameState;
  controller: GameController;
  onPay: () => void;
  onBankrupt: () => void;
}

export function RaiseFundsModal({ state, controller, onPay, onBankrupt }: RaiseFundsModalProps) {
  const pending = state.pendingPayment;
  if (!pending) return null;
  const debtor = state.players[pending.debtorId];
  if (!debtor) return null;

  const creditor = pending.creditorId !== null ? state.players[pending.creditorId] : null;
  const shortfall = Math.max(0, pending.amount - debtor.cash);
  const canPay = shortfall === 0;

  const owned = ownedPropertyIds(state, debtor.id);
  const stars = ownedFootballers(state, debtor.id).filter(
    (star) => getReleaseFootballerBlockReason(state, star.id, debtor.id) === null,
  );
  const raisable = owned.filter((id) => {
    const prop = state.properties[id];
    if (!prop) return false;
    if (prop.level > 0 && getSellUpgradeBlockReason(state, id, debtor.id) === null) return true;
    if (!prop.mortgaged && getMortgageBlockReason(state, id, debtor.id) === null) return true;
    if (!prop.mortgaged && getSellToBankBlockReason(state, id, debtor.id) === null) return true;
    return false;
  });

  const consequence =
    pending.after.type === 'finish'
      ? 'Once paid, your turn ends.'
      : pending.after.type === 'release-jail'
        ? 'Once paid, you are released and can roll normally.'
        : `Once paid, you are released and move ${pending.after.steps} spaces.`;

  return (
    <Modal width={680} labelledBy="raise-title" top>
      <div className="modal__header">
        <div className="eyebrow">
          <TriangleAlert aria-hidden="true" className="inline-icon" /> Cash crisis
        </div>
        <h2 id="raise-title" className="modal__title">
          Raise {formatMoney(shortfall > 0 ? shortfall : 0)} more
        </h2>
        <div className="buy-club">
          <ClubCrest badge={debtor.badge} color={debtor.color} colorDark={debtor.colorDark} size="sm" />
          <div className="buy-club__text">
            <strong>{debtor.club}</strong>
            <span>
              {debtor.name} must find {formatMoney(pending.amount)} for {pending.reason}
              {creditor ? ` — owed to ${creditor.club}` : ' — owed to the bank'}.
            </span>
          </div>
        </div>
      </div>

      <div className="modal__body raise-body">
        <div className="raise-hero">
          <div className="raise-hero__main">
            <span className="eyebrow">Amount due</span>
            <strong className="display tabular">{formatMoney(pending.amount)}</strong>
            <small>
              {creditor ? `To ${creditor.club} · ${pending.reason}` : `To the bank · ${pending.reason}`}
            </small>
          </div>
          <div className="raise-hero__stats">
            <div className="deal-tile">
              <span>
                <Wallet aria-hidden="true" /> Cash on hand
              </span>
              <strong className="tabular">{formatMoney(debtor.cash)}</strong>
            </div>
            <div className={`deal-tile${canPay ? ' is-good' : ' is-bad'}`}>
              <span>
                <Landmark aria-hidden="true" /> {canPay ? 'Covered' : 'Still short'}
              </span>
              <strong className="tabular">{formatMoney(shortfall)}</strong>
            </div>
          </div>
        </div>

        <div className="callout callout--muted">
          <CircleAlert aria-hidden="true" />
          <div>
            <strong>Sell upgrades first, then borrow or sell assets.</strong>
            <span>
              Upgrades return half their cost; bank loans pay half the asset price and suspend
              rent; selling to the bank pays half of everything. {consequence}
            </span>
          </div>
        </div>

        {raisable.length > 0 || stars.length > 0 ? (
          <ul className="raise-assets">
            {raisable.map((id) => {
              const space = SPACES_BY_ID[id];
              const prop = state.properties[id];
              if (!space || !prop) return null;
              const group = space.group ? GROUPS[space.group] : null;
              return (
                <li key={id} className="raise-asset">
                  <div className="raise-asset__head">
                    <i
                      className="raise-asset__swatch"
                      style={{ background: group?.color ?? '#888' }}
                      aria-hidden="true"
                    />
                    <strong>{space.name}</strong>
                    <span className="raise-asset__meta">
                      {prop.mortgaged
                        ? 'Bank loan active'
                        : prop.level > 0
                          ? `Level ${prop.level} stadium`
                          : group?.name}
                    </span>
                  </div>
                  <AssetActions state={state} spaceId={id} controller={controller} raiseFunds />
                </li>
              );
            })}
            {stars.map((star) => {
              const payout = releaseFootballerValue(star);
              return (
                <li key={`star-${star.id}`} className="raise-asset">
                  <div className="raise-asset__head">
                    <Star className="inline-icon" aria-hidden="true" />
                    <strong>{star.name}</strong>
                    <span className="raise-asset__meta">
                      {star.role} · {ROLE_PERK[star.role]}
                    </span>
                  </div>
                  <div className="asset-actions__grid">
                    <ConfirmButton
                      className="btn btn--secondary btn--sm asset-actions__btn"
                      label={`Release to market +${formatMoney(payout)}`}
                      confirmLabel={`Confirm release +${formatMoney(payout)}?`}
                      onConfirm={() => controller.releaseStar(star.id)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty-state">
            <CircleAlert aria-hidden="true" />
            <strong>No assets left to raise cash from</strong>
            <span>Declaring bankruptcy is the only option left.</span>
          </div>
        )}
      </div>

      <div className="modal__footer raise-footer">
        <ConfirmButton
          className="btn btn--danger btn--sm"
          label="Declare bankruptcy"
          confirmLabel="Tap again to go bankrupt"
          title="Hand your clubs and cash to your creditor and leave the game"
          onConfirm={onBankrupt}
        />
        <button
          type="button"
          className="btn btn--primary btn--lg"
          disabled={!canPay}
          onClick={onPay}
          title={canPay ? 'Pay the debt' : `Raise ${formatMoney(shortfall)} more first`}
        >
          {canPay ? `Pay ${formatMoney(pending.amount)}` : `Short by ${formatMoney(shortfall)}`}
        </button>
      </div>
    </Modal>
  );
}
