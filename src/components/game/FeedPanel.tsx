import {
  ArrowLeftRight,
  Banknote,
  Building2,
  CircleAlert,
  Coins,
  Dices,
  Flag,
  Gavel,
  Hammer,
  Info,
  Megaphone,
  Scale,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { formatMoney, type GameState, type LogEntry, type LogKind } from '../../game';
import { ClubCrest } from '../ClubCrest';

const KIND_ICON: Record<LogKind, LucideIcon> = {
  info: Info,
  roll: Dices,
  'money-in': Coins,
  'money-out': Banknote,
  property: Building2,
  build: Hammer,
  card: Sparkles,
  jail: Scale,
  auction: Gavel,
  trade: ArrowLeftRight,
  system: Megaphone,
  bankrupt: CircleAlert,
};

interface FeedPanelProps {
  state: GameState;
}

function FeedItem({ entry, state }: { entry: LogEntry; state: GameState }) {
  const Icon = KIND_ICON[entry.kind] ?? Flag;
  const player = entry.playerId !== undefined ? state.players[entry.playerId] : undefined;

  return (
    <li className={`feed__item feed__item--${entry.kind}`}>
      <span className="feed__icon" aria-hidden="true">
        <Icon />
      </span>
      <div className="feed__text">
        <p>{entry.text}</p>
        {player && (
          <span className="feed__byline">
            <ClubCrest
              badge={player.badge}
              color={player.color}
              colorDark={player.colorDark}
              size="xs"
            />
            {player.club}
          </span>
        )}
      </div>
      {entry.amount !== undefined && entry.amount > 0 && (
        <span className="feed__amount tabular">{formatMoney(entry.amount)}</span>
      )}
    </li>
  );
}

export function FeedPanel({ state }: FeedPanelProps) {
  return (
    <aside className="feed" aria-label="Match feed">
      <div className="feed__head">
        <div>
          <span className="eyebrow">Match feed</span>
          <h2 className="feed__title display">As it happens</h2>
        </div>
        <span className="feed__live">
          <i aria-hidden="true" /> Live
        </span>
      </div>
      <ol className="feed__list">
        {state.logs.map((entry) => (
          <FeedItem key={entry.id} entry={entry} state={state} />
        ))}
      </ol>
    </aside>
  );
}
