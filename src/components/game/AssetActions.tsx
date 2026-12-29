import {
  ArrowDownRight,
  Building2,
  CircleAlert,
  Hammer,
  LockOpen,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  LEVEL_NAMES,
  MAX_LEVEL,
  SPACES_BY_ID,
  formatMoney,
  getBuildBlockReason,
  getMortgageBlockReason,
  getSellToBankBlockReason,
  getSellUpgradeBlockReason,
  getUnmortgageBlockReason,
  isPropertySpace,
  mortgageValue,
  sellToBankValue,
  unmortgageCost,
  upgradeSellValue,
  type GameState,
} from '../../game';
import type { GameController } from '../../game/controller';
import { ConfirmButton } from './ConfirmButton';

interface AssetActionsProps {
  state: GameState;
  spaceId: number;
  controller: GameController;
  raiseFunds?: boolean;
  className?: string;
}

export function AssetActions({
  state,
  spaceId,
  controller,
  raiseFunds = false,
  className = '',
}: AssetActionsProps) {
  const space = SPACES_BY_ID[spaceId];
  const prop = state.properties[spaceId];
  const player = state.players[state.currentPlayer];
  if (!space || !prop || !player || prop.ownerId !== player.id || !isPropertySpace(space)) {
    return null;
  }

  const level = prop.level;
  const isStadium = space.type === 'stadium';
  const nextLevelName = LEVEL_NAMES[Math.min(MAX_LEVEL, level + 1)] ?? 'upgrade';
  const reasons: string[] = [];

  const buildReason =
    isStadium && level < MAX_LEVEL && !raiseFunds ? getBuildBlockReason(state, spaceId) : null;
  if (buildReason) reasons.push(buildReason);

  const sellReason = level > 0 ? getSellUpgradeBlockReason(state, spaceId) : null;
  if (sellReason) reasons.push(sellReason);

  const loanReason = prop.mortgaged
    ? getUnmortgageBlockReason(state, spaceId)
    : getMortgageBlockReason(state, spaceId);
  if (loanReason && (prop.mortgaged ? !raiseFunds : true)) reasons.push(loanReason);

  const sellBankReason = !prop.mortgaged ? getSellToBankBlockReason(state, spaceId) : null;
  if (sellBankReason) reasons.push(sellBankReason);

  return (
    <div className={`asset-actions${className ? ` ${className}` : ''}`}>
      <div className="asset-actions__grid">
        {isStadium && level < MAX_LEVEL && !raiseFunds && (
          <button
            type="button"
            className="btn btn--primary btn--sm asset-actions__btn"
            disabled={buildReason !== null}
            title={buildReason ?? `Upgrade to ${nextLevelName}`}
            onClick={() => controller.build(spaceId)}
          >
            <Hammer aria-hidden="true" />
            Upgrade to {nextLevelName}
            <span className="asset-actions__cost">{formatMoney(space.houseCost ?? 0)}</span>
          </button>
        )}

        {level > 0 && (
          <button
            type="button"
            className="btn btn--secondary btn--sm asset-actions__btn"
            disabled={sellReason !== null}
            title={sellReason ?? 'Sell one upgrade tier for half its cost'}
            onClick={() => controller.sellUpgrade(spaceId)}
          >
            <ArrowDownRight aria-hidden="true" />
            Sell upgrade
            <span className="asset-actions__gain">+{formatMoney(upgradeSellValue(spaceId))}</span>
          </button>
        )}

        {prop.mortgaged ? (
          !raiseFunds && (
            <button
              type="button"
              className="btn btn--secondary btn--sm asset-actions__btn"
              disabled={loanReason !== null}
              title={loanReason ?? 'Repay the bank loan plus 10% interest'}
              onClick={() => controller.unmortgage(spaceId)}
            >
              <LockOpen aria-hidden="true" />
              Repay loan
              <span className="asset-actions__cost">{formatMoney(unmortgageCost(spaceId))}</span>
            </button>
          )
        ) : (
          <button
            type="button"
            className="btn btn--secondary btn--sm asset-actions__btn"
            disabled={loanReason !== null}
            title={loanReason ?? 'Take a bank loan for half the asset price (no rent while loaned)'}
            onClick={() => controller.mortgage(spaceId)}
          >
            <TrendingUp aria-hidden="true" />
            Take bank loan
            <span className="asset-actions__gain">+{formatMoney(mortgageValue(spaceId))}</span>
          </button>
        )}

        {!prop.mortgaged && (
          <ConfirmButton
            className="btn btn--secondary btn--sm asset-actions__btn asset-actions__btn--danger"
            icon={<RefreshCw aria-hidden="true" />}
            label={
              <>
                Sell to bank{' '}
                <span className="asset-actions__gain">
                  +{formatMoney(sellToBankValue(state, spaceId))}
                </span>
              </>
            }
            confirmLabel={
              <>Confirm sale +{formatMoney(sellToBankValue(state, spaceId))}?</>
            }
            title={
              sellBankReason ??
              'Sell this asset back to the bank permanently for half its total value'
            }
            disabled={sellBankReason !== null}
            onConfirm={() => controller.sellToBank(spaceId)}
          />
        )}
      </div>

      {reasons.length > 0 && (
        <ul className="asset-actions__reasons">
          {reasons.slice(0, 2).map((reason) => (
            <li key={reason}>
              <CircleAlert aria-hidden="true" /> {reason}
            </li>
          ))}
        </ul>
      )}
      {isStadium && level > 0 && (
        <p className="asset-actions__note">
          <Building2 aria-hidden="true" /> {LEVEL_NAMES[level]} · {level}/{MAX_LEVEL} tiers built
        </p>
      )}
    </div>
  );
}
