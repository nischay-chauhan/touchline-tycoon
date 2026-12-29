import {
  Coins,
  GraduationCap,
  HandCoins,
  Handshake,
  KeyRound,
  LoaderCircle,
  MoveRight,
  OctagonX,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import {
  CARDS_BY_ID,
  DECK_LABEL,
  SPACES_BY_ID,
  formatMoney,
  type CardDef,
  type GameState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';

const CARD_ICONS: Record<CardDef['icon'], LucideIcon> = {
  windfall: Coins,
  fine: HandCoins,
  move: MoveRight,
  jail: OctagonX,
  freedom: KeyRound,
  repair: Wrench,
  sponsor: Handshake,
  youth: GraduationCap,
};

interface CardBadge {
  label: string;
  tone: 'good' | 'bad' | 'gold';
}

function cardEffectBadge(card: CardDef): CardBadge {
  const effect = card.effect;
  switch (effect.type) {
    case 'money':
      return effect.amount >= 0
        ? { label: `+${formatMoney(effect.amount)} to club`, tone: 'good' }
        : { label: `-${formatMoney(-effect.amount)} to bank`, tone: 'bad' };
    case 'moveTo':
      return {
        label: `Move to ${SPACES_BY_ID[effect.spaceId]?.name ?? 'target'}`,
        tone: 'gold',
      };
    case 'moveToNearest':
      return {
        label:
          effect.spaceType === 'media'
            ? 'Move to nearest Media Rights'
            : 'Move to nearest Facility',
        tone: 'gold',
      };
    case 'moveBy':
      return {
        label:
          effect.steps >= 0
            ? `Advance ${effect.steps} spaces`
            : `Move back ${Math.abs(effect.steps)} spaces`,
        tone: 'gold',
      };
    case 'goToJail':
      return { label: 'Straight to VAR Room', tone: 'bad' };
    case 'getOutFree':
      return { label: 'Keep · Free VAR Room exit', tone: 'good' };
    case 'repairs':
      return effect.perUpgrade !== undefined
        ? { label: `${formatMoney(effect.perUpgrade)} per upgrade tier`, tone: 'bad' }
        : { label: `${formatMoney(effect.perStadium ?? 0)} per stadium`, tone: 'bad' };
  }
}

interface CardModalProps {
  state: GameState;
  onAcknowledge: () => void;
}

export function CardModal({ state, onAcknowledge }: CardModalProps) {
  const drawn = state.drawnCard;
  if (!drawn) return null;
  const card = CARDS_BY_ID[drawn.cardId];
  const current = state.players[state.currentPlayer];
  if (!card || !current) return null;

  const human = !current.isAI;
  const Icon = CARD_ICONS[card.icon] ?? Sparkles;
  const isChance = drawn.deck === 'chance';
  const badge = cardEffectBadge(card);

  return (
    <Modal width={500} labelledBy="card-title" top>
      <div className={`card-modal card-modal--${drawn.deck}`} key={card.id}>
        <div className="card-modal__top">
          <div className="card-modal__deck">
            <span className="eyebrow">{DECK_LABEL[drawn.deck]}</span>
            <span className="card-modal__deck-name display">
              {isChance ? 'Chance' : 'Club Chest'}
            </span>
          </div>
          <div className="card-modal__club">
            <ClubCrest badge={current.badge} color={current.color} colorDark={current.colorDark} size="sm" />
            <div>
              <strong>{current.club}</strong>
              <small>{current.name}</small>
            </div>
          </div>
        </div>

        <div className="card-modal__card" role="group" aria-labelledby="card-title">
          <div className="card-modal__sigil" aria-hidden="true">
            <Icon />
          </div>
          <span className="card-modal__kicker">
            {isChance ? 'The transfer window turns' : 'News from the boardroom'}
          </span>
          <h2 id="card-title" className="card-modal__title display">
            {card.title}
          </h2>
          <p className="card-modal__text">{card.text}</p>
          <span className={`card-modal__effect card-modal__effect--${badge.tone}`}>
            {badge.label}
          </span>
        </div>

        <div className="card-modal__footer">
          {human ? (
            <button type="button" className="btn btn--primary btn--lg btn--block" onClick={onAcknowledge}>
              <Sparkles aria-hidden="true" /> Apply card &amp; continue
            </button>
          ) : (
            <div className="card-modal__waiting">
              <LoaderCircle className="spin" aria-hidden="true" />
              <span>{current.name} is applying the card…</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
