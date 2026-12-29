import { ArrowLeftRight, Check, CircleAlert, Handshake, X } from 'lucide-react';
import type { GameState, PlayerState, TradeOffer } from '../../../game';
import { Modal } from '../../Modal';
import { OfferSummary } from './MarketPrimitives';

export function TransferDoneModal({
  state,
  offer,
  message,
  onClose,
}: {
  state: GameState;
  offer: TradeOffer;
  message: string;
  onClose: () => void;
}) {
  return (
    <Modal width={620} labelledBy="trade-title" top onClose={onClose}>
      <div className="modal__header">
        <div className="eyebrow">
          <Handshake aria-hidden="true" className="inline-icon" /> Deal agreed
        </div>
        <h2 id="trade-title" className="modal__title">
          Transfer complete
        </h2>
      </div>
      <div className="modal__body trade-body">
        <div className="callout callout--green">
          <Check aria-hidden="true" />
          <div>
            <strong>Shake on it.</strong>
            <span>{message}</span>
          </div>
        </div>
        <OfferSummary state={state} offer={offer} />
      </div>
      <div className="modal__footer">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Back to the board
        </button>
      </div>
    </Modal>
  );
}

export function TransferHandoffModal({
  state,
  me,
  partner,
  offer,
  onAccept,
  onDecline,
}: {
  state: GameState;
  me: PlayerState;
  partner: PlayerState;
  offer: TradeOffer;
  onAccept: () => void;
  onDecline: () => void;
}) {
  return (
    <Modal width={620} labelledBy="trade-title" top>
      <div className="modal__header">
        <div className="eyebrow">
          <ArrowLeftRight aria-hidden="true" className="inline-icon" /> Offer on the table
        </div>
        <h2 id="trade-title" className="modal__title">
          {partner.club}, your call
        </h2>
        <p className="modal__subtitle">
          Pass the device to <strong>{partner.name}</strong> ({partner.club}). {me.club} have sent
          this transfer offer.
        </p>
      </div>
      <div className="modal__body trade-body">
        <OfferSummary state={state} offer={offer} />
        <div className="callout callout--muted">
          <CircleAlert aria-hidden="true" />
          <div>
            <strong>Check the balance of the deal.</strong>
            <span>
              Cash, stadiums and star players swap instantly. Assets under a bank loan move with the
              loan attached.
            </span>
          </div>
        </div>
      </div>
      <div className="modal__footer trade-handoff__footer">
        <button type="button" className="btn btn--secondary" onClick={onDecline}>
          <X aria-hidden="true" /> Decline
        </button>
        <button type="button" className="btn btn--success btn--lg" onClick={onAccept}>
          <Check aria-hidden="true" /> Accept &amp; complete deal
        </button>
      </div>
    </Modal>
  );
}
