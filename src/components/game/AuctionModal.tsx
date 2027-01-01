import { useEffect, useState } from 'react';
import { Check, Gavel, LoaderCircle, Minus, Plus, X } from 'lucide-react';
import {
  AUCTION_INCREMENT,
  SPACES_BY_ID,
  coachForAuction,
  formatMoney,
  minAuctionBid,
  type GameState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';
import { CoachHint } from './CoachHint';
import { SpaceBanner } from './PropertyBits';

interface AuctionModalProps {
  state: GameState;
  busy: boolean;
  coachOn: boolean;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export function AuctionModal({ state, busy, coachOn, onBid, onPass }: AuctionModalProps) {
  const auction = state.auction;
  const auctionId = auction?.propertyId ?? null;
  const auctionTurn = auction?.turnId ?? null;
  const minBid = auction ? minAuctionBid(auction) : 0;

  const [draftInput, setDraftInput] = useState<string>(() => String(minBid));

  useEffect(() => {
    setDraftInput(String(minBid));
  }, [minBid, auctionTurn, auctionId]);

  if (!auction || auctionId === null) return null;
  const space = SPACES_BY_ID[auction.propertyId];
  if (!space) return null;

  const bidder = state.players[auction.turnId];
  if (!bidder) return null;
  const humanTurn = !bidder.isAI && !bidder.bankrupt;
  const canBid = humanTurn && !busy;
  const highBidder = auction.highBidderId !== null ? state.players[auction.highBidderId] : null;
  const maxBid = bidder.cash;
  const parsedBid = draftInput.trim() === '' ? NaN : Number(draftInput);
  const canBidAtAll = minBid <= maxBid;
  const bidValue = canBidAtAll
    ? Math.max(minBid, Math.min(maxBid, Number.isFinite(parsedBid) ? Math.round(parsedBid) : minBid))
    : minBid;
  const quickBids = Array.from(new Set([minBid, minBid + 100, minBid + 200, minBid + 500]))
    .filter((amount) => amount <= maxBid)
    .slice(0, 4);

  const adjust = (delta: number) => {
    const base = Number.isFinite(parsedBid) ? Math.round(parsedBid) : minBid;
    const upper = canBidAtAll ? maxBid : minBid;
    const next = Math.max(minBid, Math.min(upper, base + delta));
    setDraftInput(String(next));
  };

  return (
    <Modal width={620} labelledBy="auction-title" top>
      <div className="modal__header">
        <div className="eyebrow">
          <Gavel aria-hidden="true" className="inline-icon" /> Auction room
        </div>
        <h2 id="auction-title" className="modal__title">
          {highBidder ? 'Going once, going twice…' : 'Who wants to start the bidding?'}
        </h2>
        <p className="modal__subtitle">
          {humanTurn
            ? 'Place a bid above the current high bid, or pass. Last club left with the top bid wins the asset.'
            : `Waiting for ${bidder.name} to make a move…`}
        </p>
      </div>

      <div className="modal__body auction-body">
        <SpaceBanner space={space} compact />

        {humanTurn && <CoachHint advice={coachForAuction(state)} enabled={coachOn} compact />}

        <div className="auction-stage">
          <div className="auction-stage__price">
            <span className="eyebrow">Current high bid</span>
            <strong className="display tabular">
              {auction.highBidderId === null ? formatMoney(0) : formatMoney(auction.currentBid)}
            </strong>
            <div className="auction-stage__holder">
              {highBidder ? (
                <>
                  <ClubCrest
                    badge={highBidder.badge}
                    color={highBidder.color}
                    colorDark={highBidder.colorDark}
                    size="xs"
                  />
                  <span>{highBidder.club}</span>
                </>
              ) : (
                <span>No bids yet</span>
              )}
            </div>
          </div>
          <div className="auction-stage__next">
            <span className="eyebrow">Next bid</span>
            <strong className="tabular">{formatMoney(minBid)}</strong>
            <small>+{formatMoney(AUCTION_INCREMENT)} increments</small>
          </div>
        </div>

        <ul className="auction-bidders" aria-label="Clubs in this auction">
          {auction.order.map((playerId) => {
            const player = state.players[playerId];
            if (!player) return null;
            const isOut = !auction.activeIds.includes(playerId);
            const isHigh = auction.highBidderId === playerId;
            const isTurn = auction.turnId === playerId;
            return (
              <li
                key={playerId}
                className={`auction-bidder${isTurn ? ' is-turn' : ''}${isOut ? ' is-out' : ''}${isHigh ? ' is-high' : ''}`}
              >
                <ClubCrest
                  badge={player.badge}
                  color={player.color}
                  colorDark={player.colorDark}
                  size="sm"
                  muted={isOut}
                />
                <div className="auction-bidder__text">
                  <strong>{player.club}</strong>
                  <small>
                    {player.isAI ? `${player.name} · CPU` : player.name} · {formatMoney(player.cash)}
                  </small>
                </div>
                <span className="auction-bidder__status">
                  {isHigh ? (
                    <>
                      <Check aria-hidden="true" /> Top bid
                    </>
                  ) : isOut ? (
                    'Out'
                  ) : isTurn ? (
                    'Bidding…'
                  ) : (
                    'In'
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <div className={`auction-controls${humanTurn ? '' : ' is-waiting'}`}>
          {humanTurn ? (
            <>
              <div className="auction-controls__label">
                <span className="eyebrow">Your bid</span>
                <span className="auction-controls__cash">Cash available {formatMoney(bidder.cash)}</span>
              </div>
              <div className="auction-controls__row">
                <div className="stepper">
                  <button
                    type="button"
                    className="stepper__btn"
                    onClick={() => adjust(-AUCTION_INCREMENT)}
                    disabled={!canBid || !canBidAtAll || bidValue <= minBid}
                    aria-label={`Decrease bid by ${formatMoney(AUCTION_INCREMENT)}`}
                  >
                    <Minus aria-hidden="true" />
                  </button>
                  <input
                    className="stepper__input tabular"
                    type="number"
                    inputMode="numeric"
                    min={minBid}
                    max={maxBid}
                    step={AUCTION_INCREMENT}
                    value={draftInput}
                    disabled={!canBid || !canBidAtAll}
                    onChange={(event) => setDraftInput(event.target.value)}
                    onBlur={() => setDraftInput(String(bidValue))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && canBid && canBidAtAll && bidValue >= minBid && bidValue <= maxBid) {
                        event.preventDefault();
                        onBid(bidValue);
                      }
                    }}
                    aria-label="Bid amount in thousands of pounds"
                  />
                  <span className="stepper__unit">£k</span>
                  <button
                    type="button"
                    className="stepper__btn"
                    onClick={() => adjust(AUCTION_INCREMENT)}
                    disabled={!canBid || !canBidAtAll || bidValue >= maxBid}
                    aria-label={`Increase bid by ${formatMoney(AUCTION_INCREMENT)}`}
                  >
                    <Plus aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn--primary auction-controls__bid"
                  disabled={!canBid || !canBidAtAll || bidValue < minBid || bidValue > maxBid}
                  onClick={() => onBid(bidValue)}
                  title={
                    !canBidAtAll
                      ? `You need at least ${formatMoney(minBid)} to bid`
                      : bidValue !== parsedBid
                        ? `Bid will be adjusted to ${formatMoney(bidValue)}`
                        : undefined
                  }
                >
                  <Gavel aria-hidden="true" /> Bid {formatMoney(bidValue)}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary auction-controls__pass"
                  disabled={!canBid}
                  onClick={onPass}
                >
                  <X aria-hidden="true" /> Pass
                </button>
              </div>
              <div className="auction-quick">
                {quickBids.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    className={`quick-chip tabular${bidValue === amount ? ' is-active' : ''}`}
                    disabled={!canBid}
                    onClick={() => setDraftInput(String(amount))}
                  >
                    {formatMoney(amount)}
                  </button>
                ))}
                {!canBidAtAll && (
                  <span className="auction-quick__warn">
                    Not enough cash to meet the minimum bid — pass.
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="auction-waiting">
              <LoaderCircle className="spin" aria-hidden="true" />
              <div>
                <strong>
                  {bidder.name} ({bidder.club}) is deciding…
                </strong>
                <span>The bidding will resume automatically.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
