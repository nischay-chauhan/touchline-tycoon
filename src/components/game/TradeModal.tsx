import { useMemo, useState } from 'react';
import { ArrowLeftRight, PackageOpen, Store } from 'lucide-react';
import {
  MAX_SQUAD_SIZE,
  aiEvaluateTrade,
  formatMoney,
  getTradeBlockReason,
  ownedFootballers,
  ownedPropertyIds,
  type FootballerRole,
  type GameState,
  type TradeEvaluation,
  type TradeOffer,
} from '../../game';
import type { GameController } from '../../game/controller';
import { Modal } from '../Modal';
import { ClubTransfersView } from './market/ClubTransfersView';
import { PlayerMarketView } from './market/PlayerMarketView';
import { TransferDoneModal, TransferHandoffModal } from './market/TransferDialogs';
import { PackOpeningView } from './packs/PackOpeningView';

interface TradeModalProps {
  state: GameState;
  controller: GameController;
  initialTab?: 'market' | 'packs' | 'transfers';
  coachOn: boolean;
  soundOn: boolean;
  onClose: () => void;
}

export function TradeModal({
  state,
  controller,
  initialTab = 'transfers',
  coachOn,
  soundOn,
  onClose,
}: TradeModalProps) {
  const me = state.players[state.currentPlayer];
  const partners = useMemo(
    () => state.players.filter((player) => !player.bankrupt && player.id !== me?.id),
    [state.players, me?.id],
  );

  const [activeTab, setActiveTab] = useState<'market' | 'packs' | 'transfers'>(initialTab);
  const [ownerFilter, setOwnerFilter] = useState<'all' | 'free' | 'mine' | 'rivals'>('all');
  const [roleFilter, setRoleFilter] = useState<'ALL' | FootballerRole>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [partnerId, setPartnerId] = useState<number | null>(partners[0]?.id ?? null);
  const [giveCash, setGiveCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [giveIds, setGiveIds] = useState<number[]>([]);
  const [requestIds, setRequestIds] = useState<number[]>([]);
  const [giveStarIds, setGiveStarIds] = useState<string[]>([]);
  const [requestStarIds, setRequestStarIds] = useState<string[]>([]);
  const [response, setResponse] = useState<TradeEvaluation | null>(null);
  const [mode, setMode] = useState<'edit' | 'handoff' | 'done'>('edit');
  const [pendingOffer, setPendingOffer] = useState<TradeOffer | null>(null);
  const [doneMessage, setDoneMessage] = useState('');

  if (!me) return null;
  const partner = partners.find((player) => player.id === partnerId) ?? partners[0];
  if (!partner) return null;

  const mine = ownedPropertyIds(state, me.id);
  const theirs = ownedPropertyIds(state, partner.id);
  const myStars = ownedFootballers(state, me.id);
  const theirStars = ownedFootballers(state, partner.id);
  const myStarIds = myStars.map((star) => star.id);
  const theirStarIds = theirStars.map((star) => star.id);

  const offer: TradeOffer = {
    fromId: me.id,
    toId: partner.id,
    giveCash,
    requestCash,
    givePropertyIds: giveIds.filter((id) => mine.includes(id)),
    requestPropertyIds: requestIds.filter((id) => theirs.includes(id)),
    giveFootballerIds: giveStarIds.filter((id) => myStarIds.includes(id)),
    requestFootballerIds: requestStarIds.filter((id) => theirStarIds.includes(id)),
  };
  const blockReason = getTradeBlockReason(state, offer);

  const choosePartner = (id: number) => {
    setPartnerId(id);
    setRequestCash(0);
    setRequestIds([]);
    setRequestStarIds([]);
    setGiveCash((value) => Math.min(value, me.cash));
    setResponse(null);
  };

  const toggleNumberId = (list: number[], setList: (next: number[]) => void, id: number) => {
    setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
    setResponse(null);
  };

  const toggleStringId = (list: string[], setList: (next: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
    setResponse(null);
  };

  const submit = () => {
    if (blockReason) return;
    if (partner.isAI) {
      const verdict = aiEvaluateTrade(state, offer);
      if (!verdict.accept) {
        setResponse(verdict);
        return;
      }
      const error = controller.executeTransfer(offer);
      if (error) {
        setResponse({ accept: false, message: error });
        return;
      }
      setDoneMessage(verdict.message);
      setResponse(verdict);
      setPendingOffer(offer);
      setMode('done');
      return;
    }
    setPendingOffer(offer);
    setResponse(null);
    setMode('handoff');
  };

  const acceptHandoff = () => {
    if (!pendingOffer) return;
    const error = controller.executeTransfer(pendingOffer);
    if (error) {
      setMode('edit');
      setPendingOffer(null);
      setResponse({ accept: false, message: error });
      return;
    }
    setDoneMessage(`${partner.name} accepted — the paperwork is done.`);
    setMode('done');
  };

  if (mode === 'done' && pendingOffer) {
    return (
      <TransferDoneModal state={state} offer={pendingOffer} message={doneMessage} onClose={onClose} />
    );
  }

  if (mode === 'handoff' && pendingOffer) {
    return (
      <TransferHandoffModal
        state={state}
        me={me}
        partner={partner}
        offer={pendingOffer}
        onAccept={acceptHandoff}
        onDecline={() => {
          setMode('edit');
          setPendingOffer(null);
          setResponse({ accept: false, message: `${partner.name} declined the offer.` });
        }}
      />
    );
  }

  const allStars = Object.values(state.footballers).sort(
    (a, b) => b.rating - a.rating || b.price - a.price,
  );
  const freeCount = allStars.filter((star) => state.squadMarket[star.id] === null).length;

  return (
    <Modal width={920} labelledBy="trade-title" onClose={onClose} className="modal--scroll">
      <div className="modal__header">
        <div className="market-head-row">
          <div>
            <div className="eyebrow">
              {activeTab === 'market' ? (
                <>
                  <Store aria-hidden="true" className="inline-icon" /> Transfer market · {freeCount}{' '}
                  free agents
                </>
              ) : activeTab === 'packs' ? (
                <>
                  <PackageOpen aria-hidden="true" className="inline-icon" /> Matchday packs ·{' '}
                  {me.packTokens} free {me.packTokens === 1 ? 'token' : 'tokens'}
                </>
              ) : (
                <>
                  <ArrowLeftRight aria-hidden="true" className="inline-icon" /> Transfer window
                </>
              )}
            </div>
            <h2 id="trade-title" className="modal__title">
              {activeTab === 'market'
                ? 'Sign star players'
                : activeTab === 'packs'
                  ? 'Matchday pack room'
                  : 'Propose a transfer'}
            </h2>
          </div>

          <div className="market-tabs" role="tablist" aria-label="Transfer hub views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'market'}
              className={`market-tab${activeTab === 'market' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('market')}
            >
              <Store aria-hidden="true" /> Player market
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'packs'}
              className={`market-tab${activeTab === 'packs' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('packs')}
            >
              <PackageOpen aria-hidden="true" /> Packs
              {me.packTokens > 0 && <span className="market-tab__badge">{me.packTokens}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transfers'}
              className={`market-tab${activeTab === 'transfers' ? ' is-active' : ''}`}
              onClick={() => setActiveTab('transfers')}
            >
              <ArrowLeftRight aria-hidden="true" /> Club transfers
            </button>
          </div>
        </div>

        <p className="modal__subtitle">
          {activeTab === 'market'
            ? `${me.club} have ${formatMoney(me.cash)} available and ${myStars.length}/${MAX_SQUAD_SIZE} stars. Sign free agents for matchday bonuses, or bid for a rival's star.`
            : activeTab === 'packs'
              ? 'Open Starter, European Silver, or World Icon Walkout packs for instant cash boosts, VAR passes, stadium expansions, or star signings.'
              : 'Swap cash, stadiums and star players with a rival manager. Upgraded stadiums must have upgrades sold first.'}
        </p>
      </div>

      {activeTab === 'market' ? (
        <PlayerMarketView
          state={state}
          me={me}
          controller={controller}
          allStars={allStars}
          myStarCount={myStars.length}
          freeCount={freeCount}
          ownerFilter={ownerFilter}
          roleFilter={roleFilter}
          searchQuery={searchQuery}
          onOwnerFilter={setOwnerFilter}
          onRoleFilter={setRoleFilter}
          onSearchQuery={setSearchQuery}
          onOfferRivalStar={(ownerId, starId) => {
            setPartnerId(ownerId);
            setRequestCash(0);
            setRequestIds([]);
            setRequestStarIds([starId]);
            setResponse(null);
            setActiveTab('transfers');
          }}
          onClose={onClose}
        />
      ) : activeTab === 'packs' ? (
        <PackOpeningView
          state={state}
          me={me}
          controller={controller}
          soundOn={soundOn}
          onClose={onClose}
        />
      ) : (
        <ClubTransfersView
          state={state}
          me={me}
          partner={partner}
          partners={partners}
          mine={mine}
          theirs={theirs}
          myStars={myStars}
          theirStars={theirStars}
          giveCash={giveCash}
          requestCash={requestCash}
          giveIds={giveIds}
          requestIds={requestIds}
          giveStarIds={giveStarIds}
          requestStarIds={requestStarIds}
          offer={offer}
          blockReason={blockReason}
          response={response}
          coachOn={coachOn}
          onChoosePartner={choosePartner}
          onGiveCash={(next) => {
            setGiveCash(next);
            setResponse(null);
          }}
          onRequestCash={(next) => {
            setRequestCash(next);
            setResponse(null);
          }}
          onToggleGiveId={(id) => toggleNumberId(giveIds, setGiveIds, id)}
          onToggleRequestId={(id) => toggleNumberId(requestIds, setRequestIds, id)}
          onToggleGiveStarId={(id) => toggleStringId(giveStarIds, setGiveStarIds, id)}
          onToggleRequestStarId={(id) => toggleStringId(requestStarIds, setRequestStarIds, id)}
          onSubmit={submit}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}
