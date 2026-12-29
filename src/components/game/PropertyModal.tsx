import { Ban, Lock, Sparkles } from 'lucide-react';
import {
  GROUPS,
  JAIL_FINE,
  LEVEL_NAMES,
  SPACES_BY_ID,
  formatMoney,
  isPropertySpace,
  mortgageValue,
  sellToBankValue,
  unmortgageCost,
  upgradeSellValue,
  type GameState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import type { GameController } from '../../game/controller';
import { AssetActions, RentTable, SpaceBanner } from './PropertyBits';
import { iconForSpace } from './SpaceIcon';

interface PropertyModalProps {
  spaceId: number;
  state: GameState;
  controller: GameController;
  onClose: () => void;
  top?: boolean;
}

function SpecialSpaceInfo({ spaceId, state }: { spaceId: number; state: GameState }) {
  const space = SPACES_BY_ID[spaceId];
  if (!space) return null;
  const Icon = iconForSpace(space);

  const lines: string[] = [];
  switch (space.type) {
    case 'go':
      lines.push('Collect £2M matchday revenue every time you pass or land on Kick-Off.');
      lines.push('The season starts here. Roll doubles to earn another roll.');
      break;
    case 'jail':
      lines.push('Just visiting? Nothing happens. Sent here by a Red Card, card or three doubles?');
      lines.push(
        `On your next turn, roll doubles to break free, play a VAR Review card, or pay the ${formatMoney(JAIL_FINE)} fine. After three failed appeals you pay the fine and move.`,
      );
      break;
    case 'free':
      lines.push('A quiet international break. Catch your breath — nothing happens here.');
      lines.push('No bonus pot, no fine. Just a week off.');
      break;
    case 'go-to-jail':
      lines.push('Sent straight to the VAR Room. Do not pass Kick-Off, do not collect £2M.');
      lines.push('Your turn ends immediately.');
      break;
    case 'tax':
      lines.push(`${space.flavor}`);
      lines.push(`Landing here costs ${formatMoney(space.taxAmount ?? 0)} straight to the bank.`);
      break;
    case 'chance':
      lines.push(space.flavor);
      lines.push(`${state.decks.chance.length} cards remain in the Chance deck.`);
      break;
    case 'chest':
      lines.push(space.flavor);
      lines.push(`${state.decks.chest.length} cards remain in the Club Chest deck.`);
      break;
    default:
      lines.push(space.flavor);
  }

  return (
    <div className="prop-special">
      <span className="prop-special__icon" aria-hidden="true">
        <Icon />
      </span>
      <ul className="prop-special__lines">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

export function PropertyModal({ spaceId, state, controller, onClose, top = false }: PropertyModalProps) {
  const space = SPACES_BY_ID[spaceId];
  if (!space) return null;

  if (!isPropertySpace(space)) {
    return (
      <Modal width={520} labelledBy="space-modal-title" onClose={onClose} top={top}>
        <div className="modal__header">
          <div className="eyebrow">Board space</div>
          <h2 id="space-modal-title" className="modal__title">
            {space.name}
          </h2>
        </div>
        <div className="modal__body prop-body">
          <SpaceBanner space={space} />
          <SpecialSpaceInfo spaceId={spaceId} state={state} />
        </div>
        <div className="modal__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  const prop = state.properties[spaceId];
  const group = space.group ? GROUPS[space.group] : null;
  const owner = prop?.ownerId !== null && prop?.ownerId !== undefined ? state.players[prop.ownerId] : null;
  const level = prop?.level ?? 0;
  const current = state.players[state.currentPlayer];
  const isSoloHuman = state.players.filter((player) => !player.isAI).length === 1;
  const isCurrentHumansAsset = Boolean(owner && current && !current.isAI && owner.id === current.id);
  const isViewerAsset = isSoloHuman ? Boolean(owner && !owner.isAI) : isCurrentHumansAsset;
  const isStadium = space.type === 'stadium';
  const eyebrow = group
    ? group.kind === 'stadium'
      ? `${group.name} · Stadium`
      : group.name
    : 'Asset';

  return (
    <Modal width={600} labelledBy="space-modal-title" onClose={onClose} top={top}>
      <div className="modal__header">
        <div className="eyebrow">{eyebrow}</div>
        <h2 id="space-modal-title" className="modal__title">
          {space.name}
        </h2>
      </div>

      <div className="modal__body prop-body">
        <SpaceBanner space={space} />

        <p className="buy-flavor">“{space.flavor}”</p>

        <div className="prop-owner-row">
          {owner ? (
            <>
              <ClubCrest badge={owner.badge} color={owner.color} colorDark={owner.colorDark} size="sm" muted={owner.bankrupt} />
              <div className="prop-owner-row__text">
                <strong>
                  {owner.club}
                  {owner.bankrupt ? ' · bankrupt' : ''}
                </strong>
                <span>
                  {owner.name}
                  {isStadium && level > 0 ? ` · ${LEVEL_NAMES[level]}` : ''}
                </span>
              </div>
              {prop?.mortgaged && (
                <span className="pill pill--red">
                  <Lock aria-hidden="true" /> Bank loan
                </span>
              )}
              {isViewerAsset && !prop?.mortgaged && (
                <span className="pill pill--green">
                  <Sparkles aria-hidden="true" /> Your asset
                </span>
              )}
            </>
          ) : (
            <>
              <span className="prop-owner-row__vacant" aria-hidden="true">
                <Ban />
              </span>
              <div className="prop-owner-row__text">
                <strong>Free agent</strong>
                <span>Sign it by landing here — or win it in an auction.</span>
              </div>
              {typeof space.price === 'number' && <span className="pill pill--gold">{formatMoney(space.price)}</span>}
            </>
          )}
        </div>

        {prop?.mortgaged && (
          <div className="callout callout--muted">
            <Lock aria-hidden="true" />
            <div>
              <strong>No rent is collected while a bank loan is active.</strong>
              <span>Repay {formatMoney(unmortgageCost(spaceId))} (loan + 10% interest) to restore rent and upgrades.</span>
            </div>
          </div>
        )}

        <RentTable state={state} space={space} />

        <div className="deal-grid deal-grid--four">
          <div className="deal-tile">
            <span>Price</span>
            <strong>{formatMoney(space.price ?? 0)}</strong>
          </div>
          <div className="deal-tile">
            <span>{isStadium ? 'Upgrade cost' : 'Loan value'}</span>
            <strong>
              {isStadium && space.houseCost !== undefined
                ? formatMoney(space.houseCost)
                : formatMoney(mortgageValue(spaceId))}
            </strong>
          </div>
          <div className="deal-tile">
            <span>{isStadium ? 'Upgrade resale' : 'Repay loan'}</span>
            <strong>
              {isStadium && space.houseCost !== undefined
                ? formatMoney(upgradeSellValue(spaceId))
                : formatMoney(unmortgageCost(spaceId))}
            </strong>
          </div>
          <div className="deal-tile">
            <span>Sell to bank</span>
            <strong>{formatMoney(sellToBankValue(state, spaceId))}</strong>
          </div>
        </div>

        {isCurrentHumansAsset ? (
          <div className="prop-manage">
            <span className="eyebrow">Club management</span>
            <AssetActions state={state} spaceId={spaceId} controller={controller} />
          </div>
        ) : isViewerAsset ? (
          <p className="prop-hint">Club management is available on your turn before rolling.</p>
        ) : owner ? (
          <p className="prop-hint">Transfers can only be proposed by the club on the clock, before rolling.</p>
        ) : null}
      </div>

      <div className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
