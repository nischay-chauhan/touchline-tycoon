import { ArrowLeftRight, Check, X } from 'lucide-react';
import {
  SPACES_BY_ID,
  coachForTrade,
  formatMoney,
  type GameState,
  type TradeOffer,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import { CoachHint } from './CoachHint';

interface IncomingOfferModalProps {
  state: GameState;
  offer: TradeOffer;
  coachOn: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function IncomingOfferModal({
  state,
  offer,
  coachOn,
  onAccept,
  onDecline,
}: IncomingOfferModalProps) {
  const from = state.players[offer.fromId];
  const to = state.players[offer.toId];
  if (!from || !to) return null;

  return (
    <Modal width={560} labelledBy="incoming-offer-title" onClose={onDecline}>
      <div className="modal__header">
        <div className="eyebrow">
          <ArrowLeftRight aria-hidden="true" />
          Incoming transfer bid
        </div>
        <h2 id="incoming-offer-title" className="modal__title">
          {from.club} have approached {to.club}
        </h2>
        <p className="modal__subtitle">
          {from.name} tabled a deadline-day proposal ahead of their roll.
        </p>
      </div>

      <div className="offer-columns">
        <div className="offer-col">
          <div className="offer-col__head">
            <ClubCrest badge={from.badge} color={from.color} colorDark={from.colorDark} size="xs" />
            <span>{from.club} offer</span>
          </div>
          {offer.giveCash > 0 && <div className="offer-chip offer-chip--cash">+{formatMoney(offer.giveCash)} cash</div>}
          {offer.givePropertyIds.map((id) => (
            <div key={id} className="offer-chip">
              {SPACES_BY_ID[id]?.name ?? `Space #${id}`}
            </div>
          ))}
          {(offer.giveFootballerIds ?? []).map((id) => (
            <div key={id} className="offer-chip">
              {state.footballers[id]?.name ?? id}
            </div>
          ))}
          {offer.giveCash === 0 &&
            offer.givePropertyIds.length === 0 &&
            (offer.giveFootballerIds?.length ?? 0) === 0 && (
              <div className="offer-col__empty">No assets offered</div>
            )}
        </div>

        <div className="offer-col">
          <div className="offer-col__head">
            <ClubCrest badge={to.badge} color={to.color} colorDark={to.colorDark} size="xs" />
            <span>In exchange for</span>
          </div>
          {offer.requestCash > 0 && (
            <div className="offer-chip offer-chip--cash">{formatMoney(offer.requestCash)} cash</div>
          )}
          {offer.requestPropertyIds.map((id) => (
            <div key={id} className="offer-chip">
              {SPACES_BY_ID[id]?.name ?? `Space #${id}`}
            </div>
          ))}
          {(offer.requestFootballerIds ?? []).map((id) => (
            <div key={id} className="offer-chip">
              {state.footballers[id]?.name ?? id}
            </div>
          ))}
        </div>
      </div>

      <div className="offer-coach-wrap">
        <CoachHint advice={coachForTrade(state, offer, offer.toId)} enabled={coachOn} compact />
      </div>

      <div className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={onDecline}>
          <X aria-hidden="true" />
          Decline offer
        </button>
        <button type="button" className="btn btn--primary" onClick={onAccept}>
          <Check aria-hidden="true" />
          Accept transfer
        </button>
      </div>
    </Modal>
  );
}
