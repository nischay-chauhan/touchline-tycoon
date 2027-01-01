import { useEffect, useState } from 'react';
import { Award, Check, Flame, Gift, KeyRound, PackageOpen, Sparkles, Star, Wallet } from 'lucide-react';
import {
  PACK_TIERS,
  ROLE_PERK,
  formatMoney,
  getOpenPackBlockReason,
  type GameState,
  type PackReward,
  type PackTier,
  type PlayerState,
} from '../../../game';
import type { GameController } from '../../../game/controller';
import { playSfx } from '../../../sound';

interface PackOpeningViewProps {
  state: GameState;
  me: PlayerState;
  controller: GameController;
  soundOn: boolean;
  onClose: () => void;
}

type StagePhase = 'charging' | 'burst' | 'revealed';

const CONFETTI_ANGLES = [-52, -34, -18, -6, 8, 22, 38, 54];

export function PackOpeningView({
  state,
  me,
  controller,
  soundOn,
  onClose,
}: PackOpeningViewProps) {
  const [opening, setOpening] = useState<{ reward: PackReward; phase: StagePhase } | null>(null);

  useEffect(() => {
    if (!opening || opening.phase === 'revealed') return;
    if (opening.phase === 'charging') {
      const timer = window.setTimeout(() => {
        setOpening((curr) => (curr ? { ...curr, phase: 'burst' } : null));
        if (soundOn) {
          playSfx(opening.reward.rarity === 'icon' || opening.reward.rarity === 'gold' ? 'pack-walkout' : 'card');
        }
      }, 650);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      setOpening((curr) => (curr ? { ...curr, phase: 'revealed' } : null));
    }, 340);
    return () => window.clearTimeout(timer);
  }, [opening, soundOn]);

  const handleOpen = (tier: PackTier, useToken = false) => {
    const reward = controller.openPack(tier, useToken);
    if (!reward) return;
    if (soundOn) playSfx('pack-charge');
    setOpening({ reward, phase: 'charging' });
  };

  if (opening) {
    const { reward, phase } = opening;
    const isStar = reward.kind === 'star' && reward.footballer;
    const star = reward.footballer;

    return (
      <>
        <div className="modal__body pack-stage-body">
          <div className={`pack-stage pack-stage--${reward.rarity} pack-stage--${phase}`}>
            <div className="pack-stage__glow" aria-hidden="true" />
            {phase === 'charging' ? (
              <div className={`pack-foil pack-foil--${reward.tier} is-shaking`}>
                <span className="pack-foil__badge">
                  <Sparkles aria-hidden="true" />
                </span>
                <strong className="display">Opening {reward.tier.toUpperCase()} Pack…</strong>
                <small>Tearing the foil seal</small>
              </div>
            ) : (
              <>
                <div className="pack-confetti" aria-hidden="true">
                  {CONFETTI_ANGLES.map((deg, idx) => (
                    <i key={deg} style={{ '--deg': `${deg}deg`, '--delay': `${idx * 45}ms` } as React.CSSProperties} />
                  ))}
                </div>
                <div className={`pack-reveal pack-reveal--${reward.rarity}`}>
                  <span className="pack-reveal__rarity">
                    {reward.rarity === 'icon'
                      ? 'World Icon Walkout'
                      : `${reward.rarity} pull`}
                  </span>

                  {isStar && star ? (
                    <div className="pack-walkout-card">
                      <div className="pack-walkout-card__ovr">
                        <strong className="display tabular">{star.rating}</strong>
                        <span>{star.role}</span>
                      </div>
                      <div className="pack-walkout-card__main">
                        <h3 className="display">{star.name}</h3>
                        <small>{star.clubHint}</small>
                        <div className="pack-walkout-card__perk">
                          <Star aria-hidden="true" />
                          <span>{ROLE_PERK[star.role]} · Worth {formatMoney(star.price)}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="pack-bonus-card">
                      <span className="pack-bonus-card__icon" aria-hidden="true">
                        {reward.kind === 'var-card' ? (
                          <KeyRound />
                        ) : reward.kind === 'upgrade' ? (
                          <Award />
                        ) : (
                          <Wallet />
                        )}
                      </span>
                      <h3 className="display">{reward.title}</h3>
                      <p>{reward.subtitle}</p>
                    </div>
                  )}

                  <div className="pack-reveal__meta">
                    <Check aria-hidden="true" />
                    <span>
                      {isStar && star
                        ? `${star.name} joined ${me.club}'s active squad!`
                        : reward.subtitle}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="modal__footer">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={phase !== 'revealed'}
            onClick={() => setOpening(null)}
          >
            Back to pack shop
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={phase !== 'revealed'}
            onClick={onClose}
          >
            Done
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="modal__body pack-shop-body">
        <div className="pack-token-banner">
          <div className="pack-token-banner__left">
            <span className="pack-token-banner__icon" aria-hidden="true">
              <Gift />
            </span>
            <div>
              <strong>
                {me.packTokens > 0
                  ? `You have ${me.packTokens} free Matchday Pack ${me.packTokens === 1 ? 'Token' : 'Tokens'}!`
                  : 'Earn free Pack Tokens every time you pass Kick-Off'}
              </strong>
              <p>
                Open packs for instant cash windfalls, VAR immunity cards, free stadium upgrades, or
                world-class footballers.
              </p>
            </div>
          </div>
          {me.packTokens > 0 && (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => handleOpen('bronze', true)}
            >
              <Sparkles aria-hidden="true" /> Open free pack
            </button>
          )}
        </div>

        <div className="pack-grid">
          {PACK_TIERS.map((pack) => {
            const cashReason = getOpenPackBlockReason(state, pack.tier, false);
            const canUseToken = pack.acceptsToken && me.packTokens > 0;
            return (
              <article key={pack.tier} className={`pack-card pack-card--${pack.tier}`}>
                <div className="pack-card__art" aria-hidden="true">
                  <span className="pack-card__emblem">
                    {pack.tier === 'gold' ? <Flame /> : pack.tier === 'silver' ? <Sparkles /> : <PackageOpen />}
                  </span>
                  <span className="pack-card__tier">{pack.tier}</span>
                </div>
                <div className="pack-card__body">
                  <div className="pack-card__head">
                    <h3 className="display">{pack.name}</h3>
                    <strong className="pack-card__price tabular">{formatMoney(pack.cost)}</strong>
                  </div>
                  <p className="pack-card__tag">{pack.tagline}</p>
                  <div className="pack-card__odds">
                    <span>Odds &amp; drops:</span> {pack.oddsSummary}
                  </div>
                </div>
                <div className="pack-card__actions">
                  {canUseToken && (
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => handleOpen(pack.tier, true)}
                    >
                      <Gift aria-hidden="true" /> Redeem free token
                    </button>
                  )}
                  <button
                    type="button"
                    className={`btn btn--sm ${canUseToken ? 'btn--secondary' : 'btn--primary'}`}
                    disabled={cashReason !== null}
                    title={cashReason ?? `Buy & open ${pack.name}`}
                    onClick={() => handleOpen(pack.tier, false)}
                  >
                    <PackageOpen aria-hidden="true" /> Open for {formatMoney(pack.cost)}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="modal__footer trade-footer">
        <span className="trade-footer__note">
          Pack stars join your squad straight away (max 5 stars per club). Pass Kick-Off to earn more tokens!
        </span>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </>
  );
}
