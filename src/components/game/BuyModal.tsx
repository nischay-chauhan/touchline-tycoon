import { FileSignature, Gavel, Landmark, Sparkles } from 'lucide-react';
import {
  GROUPS,
  GROUP_SPACE_IDS,
  MEDIA_RENT,
  SPACES_BY_ID,
  coachForBuy,
  formatMoney,
  type GameState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import { CoachHint } from './CoachHint';
import { RentTable, SpaceBanner } from './PropertyBits';

interface BuyModalProps {
  state: GameState;
  coachOn: boolean;
  onBuy: () => void;
  onAuction: () => void;
}

export function BuyModal({ state, coachOn, onBuy, onAuction }: BuyModalProps) {
  const id = state.pendingBuyId;
  if (id === null) return null;
  const space = SPACES_BY_ID[id];
  const current = state.players[state.currentPlayer];
  if (!space || !current) return null;

  const price = space.price ?? 0;
  const shortfall = Math.max(0, price - current.cash);
  const affordable = shortfall === 0;
  const group = space.group ? GROUPS[space.group] : null;
  const groupIds = space.group ? GROUP_SPACE_IDS[space.group] : [];
  const ownedInGroup = groupIds.filter(
    (gid) => gid !== id && state.properties[gid]?.ownerId === current.id,
  ).length;
  const completesSet =
    space.type === 'stadium' && groupIds.length > 0 && ownedInGroup === groupIds.length - 1;

  let baseRent = '—';
  if (space.type === 'stadium' && space.rent) {
    baseRent = formatMoney(completesSet ? space.rent[0] * 2 : space.rent[0]);
  } else if (space.type === 'media') {
    baseRent = formatMoney(MEDIA_RENT[0] ?? 0);
  } else if (space.type === 'facility') {
    baseRent = '4× dice';
  }

  return (
    <Modal width={620} labelledBy="buy-title" top>
      <div className="modal__header">
        <div className="eyebrow">Deal sheet · {group ? group.name : 'Board space'}</div>
        <h2 id="buy-title" className="modal__title">
          Sign {space.name}?
        </h2>
        <div className="buy-club">
          <ClubCrest badge={current.badge} color={current.color} colorDark={current.colorDark} size="sm" />
          <div className="buy-club__text">
            <strong>{current.club}</strong>
            <span>
              {current.name} · Cash {formatMoney(current.cash)}
            </span>
          </div>
        </div>
      </div>

      <div className="modal__body buy-body">
        <SpaceBanner space={space} />

        <CoachHint advice={coachForBuy(state)} enabled={coachOn} />

        <p className="buy-flavor">“{space.flavor}”</p>

        {completesSet && group && (
          <div className="callout callout--gold">
            <Sparkles aria-hidden="true" />
            <div>
              <strong>This completes {group.name}!</strong>
              <span>
                All {group.size} stadiums under one owner: base rent doubles and you can start
                building upgrades.
              </span>
            </div>
          </div>
        )}

        <div className="deal-grid">
          <div className="deal-tile">
            <span>Signing fee</span>
            <strong>{formatMoney(price)}</strong>
          </div>
          <div className="deal-tile">
            <span>Cash after deal</span>
            <strong className={affordable ? '' : 'is-negative'}>
              {affordable ? formatMoney(current.cash - price) : '—'}
            </strong>
          </div>
          <div className="deal-tile">
            <span>Base rent</span>
            <strong>{baseRent}</strong>
          </div>
        </div>

        <RentTable state={state} space={space} />
      </div>

      <div className="modal__footer buy-footer">
        <button type="button" className="btn btn--secondary" onClick={onAuction}>
          <Gavel aria-hidden="true" /> Send to auction
        </button>
        <button
          type="button"
          className="btn btn--primary btn--lg buy-footer__sign"
          onClick={onBuy}
          disabled={!affordable}
          title={affordable ? 'Sign the stadium' : `You are ${formatMoney(shortfall)} short`}
        >
          {affordable ? <FileSignature aria-hidden="true" /> : <Landmark aria-hidden="true" />}
          {affordable ? `Sign for ${formatMoney(price)}` : `${formatMoney(shortfall)} short — auction it`}
        </button>
      </div>
    </Modal>
  );
}
