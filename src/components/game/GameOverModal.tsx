import { useMemo, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Crown, Flag, Medal, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { clubValue, formatMoney, type GameState } from '../../game';
import { ClubCrest } from '../ClubCrest';
import { Modal } from '../Modal';

interface GameOverModalProps {
  state: GameState;
  onRematch: () => void;
  onNewSetup: () => void;
}

const CONFETTI_COLORS = ['#f1c257', '#ffdc82', '#45d894', '#ff5968', '#4f8df7', '#a879ff', '#f7f0df'];

function makeConfetti(count: number) {
  let seed = 20261228;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    left: rand() * 100,
    delay: rand() * 2.6,
    duration: 3.4 + rand() * 2.8,
    size: 6 + rand() * 7,
    ratio: 0.5 + rand() * 1.4,
    rotate: rand() * 360,
    drift: (rand() - 0.5) * 160,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length] ?? '#f1c257',
    round: rand() > 0.72,
  }));
}

export function GameOverModal({ state, onRematch, onNewSetup }: GameOverModalProps) {
  const over = state.gameOver;
  const pieces = useMemo(() => makeConfetti(90), []);
  if (!over) return null;

  const winner = state.players[over.winnerId];
  const topValue = over.standings[0]?.clubValue ?? 1;
  if (!winner) return null;

  return (
    <>
      {createPortal(
        <div className="confetti" aria-hidden="true">
          {pieces.map((piece) => (
            <i
              key={piece.id}
              style={
                {
                  left: `${piece.left}%`,
                  width: `${piece.size}px`,
                  height: `${piece.size * piece.ratio}px`,
                  background: piece.color,
                  borderRadius: piece.round ? '50%' : '1px',
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                  '--drift': `${piece.drift}px`,
                  '--spin': `${piece.rotate}deg`,
                } as CSSProperties
              }
            />
          ))}
        </div>,
        document.body,
      )}

      <Modal width={720} labelledBy="gameover-title" top className="modal--scroll">
        <div className="gameover">
          <div className="gameover__glow" aria-hidden="true" />
          <div className="gameover__hero">
            <span className="gameover__trophy" aria-hidden="true">
              <Trophy />
            </span>
            <span className="eyebrow">
              {over.reason === 'season' ? 'Full-time · Final table' : 'Last club standing'}
            </span>
            <h2 id="gameover-title" className="gameover__title display">
              {winner.club} <span>win the league!</span>
            </h2>
            <div className="gameover__winner">
              <ClubCrest
                badge={winner.badge}
                color={winner.color}
                colorDark={winner.colorDark}
                size="lg"
              />
              <div>
                <strong>
                  {winner.isAI ? `${winner.name} (CPU manager)` : winner.name}
                </strong>
                <span>
                  {over.reason === 'season'
                    ? `Top club value after ${state.seasonWeeks} matchweeks`
                    : 'The only club left standing'}
                </span>
              </div>
              <span className="gameover__value tabular">{formatMoney(clubValue(state, winner.id))}</span>
            </div>
          </div>

          <div className="gameover__table">
            <div className="gameover__table-head">
              <span className="eyebrow">Final standings</span>
              <span className="eyebrow">Club value</span>
            </div>
            <ol className="standings">
              {over.standings.map((row, index) => {
                const player = state.players[row.playerId];
                if (!player) return null;
                const isWinner = row.playerId === over.winnerId;
                const width = Math.max(4, Math.round((row.clubValue / (topValue || 1)) * 100));
                return (
                  <li
                    key={row.playerId}
                    className={`standing${isWinner ? ' is-winner' : ''}${player.bankrupt ? ' is-bankrupt' : ''}`}
                  >
                    <span className="standing__rank">
                      {isWinner ? <Crown aria-hidden="true" /> : index === 1 ? <Medal aria-hidden="true" /> : index + 1}
                    </span>
                    <ClubCrest
                      badge={player.badge}
                      color={player.color}
                      colorDark={player.colorDark}
                      size="sm"
                      muted={player.bankrupt}
                    />
                    <div className="standing__main">
                      <div className="standing__top">
                        <strong>{player.club}</strong>
                        <span>
                          {player.isAI ? `${player.name} · CPU` : player.name}
                          {isWinner && (
                            <span className="pill pill--gold standing__pill">
                              <Sparkles aria-hidden="true" /> Champions
                            </span>
                          )}
                          {player.bankrupt && (
                            <span className="pill pill--red standing__pill">Bankrupt</span>
                          )}
                        </span>
                      </div>
                      <div className="standing__bar" aria-hidden="true">
                        <i
                          style={{
                            width: `${width}%`,
                            background: player.bankrupt ? '#55605a' : player.color,
                          }}
                        />
                      </div>
                      <small className="standing__meta">
                        Cash {formatMoney(row.cash)} · {row.propertyCount}{' '}
                        {row.propertyCount === 1 ? 'asset' : 'assets'}
                      </small>
                    </div>
                    <strong className="standing__value tabular">{formatMoney(row.clubValue)}</strong>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="modal__footer gameover__footer">
          <button type="button" className="btn btn--secondary btn--lg" onClick={onNewSetup}>
            <Flag aria-hidden="true" /> New setup
          </button>
          <button type="button" className="btn btn--primary btn--lg" onClick={onRematch}>
            <RotateCcw aria-hidden="true" /> Rematch — same clubs
          </button>
        </div>
      </Modal>
    </>
  );
}
