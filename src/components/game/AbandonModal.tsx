import { Modal } from '../Modal';

interface AbandonModalProps {
  onKeepPlaying: () => void;
  onAbandon: () => void;
}

export function AbandonModal({ onKeepPlaying, onAbandon }: AbandonModalProps) {
  return (
    <Modal width={460} labelledBy="abandon-title" onClose={onKeepPlaying} top>
      <div className="modal__header">
        <div className="eyebrow">Abandon match</div>
        <h2 id="abandon-title" className="modal__title">
          Leave the board?
        </h2>
        <p className="modal__subtitle">
          This season will be lost and you will return to match setup. Nothing is saved.
        </p>
      </div>
      <div className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={onKeepPlaying}>
          Keep playing
        </button>
        <button type="button" className="btn btn--danger" onClick={onAbandon}>
          Abandon match
        </button>
      </div>
    </Modal>
  );
}
