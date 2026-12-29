import { useMemo, type CSSProperties } from 'react';
import { Bot, Coins, Crown, Landmark, Star, User } from 'lucide-react';
import {
  GROUPS,
  ROLE_PERK,
  clubValue,
  formatMoney,
  isPropertySpace,
  ownedFootballers,
  ownedPropertyIds,
  SPACES_BY_ID,
  type GameState,
  type PlayerState,
} from '../../game';
import { ClubCrest } from '../ClubCrest';
import { AnimatedMoney } from '../AnimatedMoney';

interface ClubRailProps {
  state: GameState;
}

interface StandRow {
  player: PlayerState;
  value: number;
  assets: number;
  stadiums: number;
}

function StandingsCard({
  row,
  rank,
  state,
}: {
  row: StandRow;
  rank: number;
  state: GameState;
}) {
  const { player, value, assets, stadiums } = row;
  const stars = ownedFootballers(state, player.id);
  const isTurn = state.currentPlayer === player.id && !player.bankrupt && state.phase !== 'game-over';
  const ownsMost = rank === 1 && !player.bankrupt && state.phase === 'game-over';

  return (
    <li
      className={`club-card${isTurn ? ' is-turn' : ''}${player.bankrupt ? ' is-bankrupt' : ''}`}
      style={
        {
          '--club-color': player.color,
          '--club-color-dark': player.colorDark,
        } as CSSProperties
      }
    >
      <div className="club-card__rank" aria-hidden="true">
        {ownsMost ? <Crown /> : rank}
      </div>
      <ClubCrest
        badge={player.badge}
        color={player.color}
        colorDark={player.colorDark}
        size="md"
        muted={player.bankrupt}
      />
      <div className="club-card__main">
        <div className="club-card__top">
          <strong className="club-card__club">{player.club}</strong>
          <span className="club-card__role" title={player.isAI ? 'CPU manager' : 'Human manager'}>
            {player.isAI ? <Bot aria-hidden="true" /> : <User aria-hidden="true" />}
            {player.name}
          </span>
        </div>
        {player.bankrupt ? (
          <span className="club-card__bankrupt">Bankrupt — out of the league</span>
        ) : (
          <>
            <div className="club-card__money">
              <AnimatedMoney value={player.cash} className="club-card__cash" />
              <span className="club-card__value" title="Club value: cash + stadium value + upgrades">
                {formatMoney(value)}
              </span>
            </div>
            <div className="club-card__meta">
              <span>
                <Landmark aria-hidden="true" /> {assets} {assets === 1 ? 'asset' : 'assets'}
              </span>
              <span>
                <Coins aria-hidden="true" /> {stadiums} {stadiums === 1 ? 'stadium' : 'stadiums'}
              </span>
              {player.heldCards.length > 0 && (
                <span className="club-card__card-count" title="VAR Review cards held">
                  VAR ×{player.heldCards.length}
                </span>
              )}
            </div>
            {stars.length > 0 && (
              <div className="club-card__stars" aria-label="Star players">
                {stars.slice(0, 3).map((star) => (
                  <span key={star.id} className="club-card__star" title={`${star.name} (${star.role}) — ${ROLE_PERK[star.role]}`}>
                    <Star aria-hidden="true" />
                    {star.name}
                  </span>
                ))}
                {stars.length > 3 && (
                  <span className="club-card__star">+{stars.length - 3}</span>
                )}
              </div>
            )}
            {stadiums > 0 && (
              <div className="club-card__chips" aria-label="Stadium groups owned">
                {ownedPropertyIds(state, player.id)
                  .filter((id) => SPACES_BY_ID[id]?.type === 'stadium')
                  .slice(0, 12)
                  .map((id) => {
                    const space = SPACES_BY_ID[id];
                    const groupColor = space?.group ? GROUPS[space.group].color : undefined;
                    return (
                      <i
                        key={id}
                        title={space?.name}
                        className={state.properties[id]?.mortgaged ? 'is-loaned' : ''}
                        style={{ background: groupColor }}
                      />
                    );
                  })}
              </div>
            )}
          </>
        )}
      </div>
      {isTurn && <span className="club-card__pulse" aria-hidden="true" />}
      {player.inJail && !player.bankrupt && <span className="club-card__tag">VAR Room</span>}
    </li>
  );
}

export function ClubRail({ state }: ClubRailProps) {
  const rows = useMemo<StandRow[]>(() => {
    return state.players
      .map((player) => {
        const owned = ownedPropertyIds(state, player.id);
        return {
          player,
          value: clubValue(state, player.id),
          assets: owned.length,
          stadiums: owned.filter((id) => {
            const space = SPACES_BY_ID[id];
            return Boolean(space && isPropertySpace(space) && space.type === 'stadium');
          }).length,
        };
      })
      .sort((a, b) => {
        const aOut = a.player.bankrupt ? 1 : 0;
        const bOut = b.player.bankrupt ? 1 : 0;
        return aOut - bOut || b.value - a.value || a.player.id - b.player.id;
      });
  }, [state]);

  return (
    <aside className="rail" aria-label="Club table">
      <div className="rail__head">
        <div>
          <span className="eyebrow">Live table</span>
          <h2 className="rail__title display">Club value</h2>
        </div>
        <span className="pill pill--gold">
          <Crown aria-hidden="true" /> Top club wins
        </span>
      </div>

      <ol className="club-list">
        {rows.map((row, index) => (
          <StandingsCard key={row.player.id} row={row} rank={index + 1} state={state} />
        ))}
      </ol>

      <div className="rail__note">
        <div className="rail__note-head">
          <span className="eyebrow">How value adds up</span>
        </div>
        <p>
          Cash + stadium price + upgrades + star players. Bank loans count at half value, so borrow
          wisely.
        </p>
      </div>
    </aside>
  );
}
