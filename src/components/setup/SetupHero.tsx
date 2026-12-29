import { Gavel, Landmark, MonitorPlay, Star } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: Landmark,
    title: 'Sign the stadiums',
    text: '22 grounds across 8 leagues. Complete a division and build it into an icon.',
  },
  {
    icon: Star,
    title: 'Sign latest football stars',
    text: 'Draft Kylian Mbappé, Lamine Yamal & more — and sign free agents in the Transfer Market.',
  },
  {
    icon: Gavel,
    title: 'Auctions & transfers',
    text: 'Outbid rivals in the room, then swap stars, cash and stadiums to build a dynasty.',
  },
  {
    icon: MonitorPlay,
    title: 'Survive the drama',
    text: 'FFP fines, agent fees, red cards, VAR rooms and 32 football-themed cards.',
  },
];

const TICKER_ITEMS = [
  'Kylian Mbappé',
  'Lamine Yamal',
  'Santiago Bernabéu',
  'Anfield',
  'San Siro',
  'Spotify Camp Nou',
  'Parc des Princes',
  'Transfer Market',
];

export function SetupHero() {
  return (
    <section className="setup-hero" aria-labelledby="setup-title">
      <div className="setup-hero__eyebrow eyebrow">
        <span className="setup-hero__line" /> 4 clubs · 20 star players · endless bragging rights
      </div>
      <h1 id="setup-title" className="setup-hero__title display">
        Own the club.
        <br />
        <span>Rule the game.</span>
      </h1>
      <p className="setup-hero__copy">
        The classic property-trading board game, rebuilt for football. Pick your team,
        draft world-class stars like Kylian Mbappé and Lamine Yamal, expand stadiums stand
        by stand, and win the transfer market.
      </p>

      <div className="setup-hero__badge-row" aria-label="Game at a glance">
        <div className="setup-stat">
          <span className="setup-stat__num display">22</span>
          <span className="setup-stat__label">Stadiums</span>
        </div>
        <div className="setup-stat">
          <span className="setup-stat__num display">20</span>
          <span className="setup-stat__label">Star players</span>
        </div>
        <div className="setup-stat">
          <span className="setup-stat__num display">32</span>
          <span className="setup-stat__label">Cards</span>
        </div>
        <div className="setup-stat">
          <span className="setup-stat__num display">4</span>
          <span className="setup-stat__label">Clubs</span>
        </div>
      </div>

      <ul className="setup-hero__features">
        {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="setup-feature">
            <span className="setup-feature__icon">
              <Icon aria-hidden="true" />
            </span>
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="setup-hero__ticker" aria-hidden="true">
        <div className="setup-hero__ticker-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="setup-hero__ticker-item">
              <span>{item}</span>
              <i>◆</i>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
