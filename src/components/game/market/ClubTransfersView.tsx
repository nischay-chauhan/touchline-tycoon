import { Bot, CircleAlert, Handshake, User } from 'lucide-react';
import {
  coachForTrade,
  describeTrade,
  formatMoney,
  type FootballerDef,
  type GameState,
  type PlayerState,
  type TradeEvaluation,
  type TradeOffer,
} from '../../../game';
import { ClubCrest } from '../../ClubCrest';
import { CoachHint } from '../CoachHint';
import {
  AssetPickList,
  CashPicker,
  StarPickList,
  TradeClubBadge,
} from './MarketPrimitives';

interface ClubTransfersViewProps {
  state: GameState;
  me: PlayerState;
  partner: PlayerState;
  partners: PlayerState[];
  mine: number[];
  theirs: number[];
  myStars: FootballerDef[];
  theirStars: FootballerDef[];
  giveCash: number;
  requestCash: number;
  giveIds: number[];
  requestIds: number[];
  giveStarIds: string[];
  requestStarIds: string[];
  offer: TradeOffer;
  blockReason: string | null;
  response: TradeEvaluation | null;
  coachOn: boolean;
  onChoosePartner: (id: number) => void;
  onGiveCash: (next: number) => void;
  onRequestCash: (next: number) => void;
  onToggleGiveId: (id: number) => void;
  onToggleRequestId: (id: number) => void;
  onToggleGiveStarId: (id: string) => void;
  onToggleRequestStarId: (id: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function ClubTransfersView({
  state,
  me,
  partner,
  partners,
  mine,
  theirs,
  myStars,
  theirStars,
  giveCash,
  requestCash,
  giveIds,
  requestIds,
  giveStarIds,
  requestStarIds,
  offer,
  blockReason,
  response,
  coachOn,
  onChoosePartner,
  onGiveCash,
  onRequestCash,
  onToggleGiveId,
  onToggleRequestId,
  onToggleGiveStarId,
  onToggleRequestStarId,
  onSubmit,
  onClose,
}: ClubTransfersViewProps) {
  const canSend = blockReason === null;

  return (
    <>
      <div className="modal__body trade-body">
        <div className="trade-partner">
          <span className="eyebrow">Deal with</span>
          <div className="trade-partner__list" role="radiogroup" aria-label="Choose a club to trade with">
            {partners.map((player) => {
              const active = player.id === partner.id;
              return (
                <button
                  key={player.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`trade-partner__btn${active ? ' is-active' : ''}`}
                  onClick={() => onChoosePartner(player.id)}
                >
                  <ClubCrest
                    badge={player.badge}
                    color={player.color}
                    colorDark={player.colorDark}
                    size="sm"
                  />
                  <span className="trade-partner__text">
                    <strong>{player.club}</strong>
                    <small>
                      {player.isAI ? <Bot aria-hidden="true" /> : <User aria-hidden="true" />}
                      {player.name} · {formatMoney(player.cash)}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="trade-columns">
          <section className="trade-col" aria-label="What you give">
            <div className="trade-col__head">
              <div>
                <span className="eyebrow">Outgoing</span>
                <h3 className="trade-col__title">You give</h3>
              </div>
              <TradeClubBadge player={me} size="xs" />
            </div>

            <CashPicker
              id="give-cash"
              label={`Cash from ${me.club}`}
              value={giveCash}
              max={me.cash}
              onChange={onGiveCash}
            />

            <span className="eyebrow trade-assets__label">Stadiums &amp; assets</span>
            <AssetPickList
              ids={mine}
              selected={giveIds}
              partnerColor={me.color}
              emptyText="You have no stadiums or assets yet."
              onToggle={onToggleGiveId}
              state={state}
            />

            <span className="eyebrow trade-assets__label">Star players</span>
            <StarPickList
              stars={myStars}
              selected={giveStarIds}
              partnerColor={me.color}
              emptyText="No star players in your squad."
              onToggle={onToggleGiveStarId}
            />
          </section>

          <section className="trade-col trade-col--receive" aria-label="What you request">
            <div className="trade-col__head">
              <div>
                <span className="eyebrow">Incoming</span>
                <h3 className="trade-col__title">You request</h3>
              </div>
              <TradeClubBadge player={partner} size="xs" />
            </div>

            <CashPicker
              id="request-cash"
              label={`Cash from ${partner.club}`}
              value={requestCash}
              max={partner.cash}
              partner
              onChange={onRequestCash}
            />

            <span className="eyebrow trade-assets__label">Stadiums &amp; assets</span>
            <AssetPickList
              ids={theirs}
              selected={requestIds}
              partnerColor={partner.color}
              emptyText={`${partner.club} have no stadiums or assets yet.`}
              onToggle={onToggleRequestId}
              state={state}
            />

            <span className="eyebrow trade-assets__label">Star players</span>
            <StarPickList
              stars={theirStars}
              selected={requestStarIds}
              partnerColor={partner.color}
              emptyText={`${partner.club} have no star players.`}
              onToggle={onToggleRequestStarId}
            />
          </section>
        </div>

        <CoachHint
          advice={blockReason === null ? coachForTrade(state, offer, me.id) : null}
          enabled={coachOn}
          compact
        />

        <div className="trade-preview">
          <div className="trade-preview__offer">
            <span className="eyebrow">Offer summary</span>
            <p>{describeTrade(state, offer)}</p>
          </div>
          {response && !response.accept && (
            <div className="trade-response" role="status">
              <CircleAlert aria-hidden="true" />
              <span>{response.message}</span>
            </div>
          )}
          {blockReason && (
            <p className="trade-block" role="status">
              <CircleAlert aria-hidden="true" /> {blockReason}
            </p>
          )}
        </div>
      </div>

      <div className="modal__footer trade-footer">
        <span className="trade-footer__note">
          {partner.isAI
            ? `${partner.name} will respond straight away.`
            : `${partner.name} will need to review and accept on this device.`}
        </span>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--primary" disabled={!canSend} onClick={onSubmit}>
          <Handshake aria-hidden="true" /> Send offer to {partner.name}
        </button>
      </div>
    </>
  );
}
