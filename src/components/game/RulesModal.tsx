import {
  BookOpen,
  Bot,
  Dices,
  Gavel,
  HandCoins,
  Hammer,
  Landmark,
  Scale,
  Star,
  Trophy,
} from 'lucide-react';
import { Modal } from '../Modal';

interface RulesModalProps {
  onClose: () => void;
}

const SECTIONS = [
  {
    icon: Trophy,
    title: 'The goal',
    points: [
      'Be the club with the highest club value when the final whistle blows — or the last club standing in an endless season.',
      'Club value = cash + price of owned assets (half if under a bank loan) + every upgrade tier built + squad star players.',
      'Season limit is set at kick-off: 12 matchweeks, 20 matchweeks or endless.',
    ],
  },
  {
    icon: Dices,
    title: 'Your turn',
    points: [
      'Roll two dice and move that many spaces clockwise around the 40-space board.',
      'Doubles earn another roll. Three doubles in a row is a red card — straight to the VAR Room.',
      'Pass or land on Kick-Off to collect £2M matchday revenue (plus £200k per Forward in your squad).',
    ],
  },
  {
    icon: Landmark,
    title: 'Stadiums, media & facilities',
    points: [
      'Land on an unowned asset to sign it for the listed fee, or send it to auction for every active club to bid on.',
      'Own all 2–3 stadiums in a league to double base rent and unlock upgrades: Fan Zone → New Stand → Grandstand → Mega Stand → Iconic Arena.',
      'Build evenly across a league. Upgrades cost the league’s build fee and sell back for half.',
      'Media Rights pay more for each package you own (up to £2M). Facility rent is 4× the dice roll, or 10× with both facilities.',
    ],
  },
  {
    icon: Star,
    title: 'Transfer market & star players',
    points: [
      'Open Market (M) before rolling to sign free-agent stars like Kylian Mbappé, Lamine Yamal, Erling Haaland and Jude Bellingham (up to 5 stars per club).',
      'Forwards (FWD) add +£200k at Kick-Off; Midfielders (MID) add +£80k rent on your stadiums; Defenders (DEF) cut bank taxes & fines by £150k.',
      'Release a star back to free agents anytime before rolling (or when raising funds) for 75% of their fee, or trade them in Club Transfers (T).',
    ],
  },
  {
    icon: Gavel,
    title: 'Auctions',
    points: [
      'Decline an asset (or have too little cash) and it goes under the hammer straight away.',
      'Bidding starts at £100k in £100k increments; each club may bid or pass once per round.',
      'When a bid is on the table and only one club remains in, the hammer falls. If nobody bids, the asset stays unowned.',
    ],
  },
  {
    icon: HandCoins,
    title: 'Cards, fines & the VAR Room',
    points: [
      'Chance and Club Chest spaces draw from 16-card football decks — windfalls, fines, transfers, repairs and free exits.',
      'Financial Fair Play costs £2M and Agent Fees cost £1M (reduced by any Defenders in your squad).',
      'Red Card, the “Straight Red” card or three doubles sends you to the VAR Room. Roll doubles, play a VAR Review card, or pay £500k to get out. After three failed appeals you pay £500k and move.',
    ],
  },
  {
    icon: Hammer,
    title: 'Loans, selling & transfers',
    points: [
      'Before rolling you can upgrade stadiums, sell upgrades, take a bank loan against an asset (half its price, no upgrades allowed, no rent collected), repay a loan (plus 10% interest) or sell an asset back to the bank.',
      'Transfers: swap cash, star players and un-upgraded assets with any active club before rolling.',
      'Short on cash? Sell upgrades, take loans, sell assets or release star players until you can pay. If you still cannot pay, declare bankruptcy.',
    ],
  },
  {
    icon: Bot,
    title: 'How CPU managers play',
    points: [
      'Before rolling, CPUs clear bank loans when holding £2M+ spare cash, build the highest-ROI stadium upgrade (keeping a reserve), and sign affordable star free agents.',
      'In auctions and landings, CPUs value completing a league (+32–55%), blocking rivals (+12%), and cash reserves — dropping out once bids pass their limit.',
      'On trade offers, CPUs weigh cash, loan debt, full-set bonuses, and star ratings: they reject breaking their own full set unless they complete a new one.',
    ],
  },
];

export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <Modal width={900} labelledBy="rules-title" onClose={onClose} className="modal--scroll">
      <div className="modal__header">
        <div className="eyebrow">
          <BookOpen aria-hidden="true" className="inline-icon" /> Touchline Tycoon handbook
        </div>
        <h2 id="rules-title" className="modal__title">
          Rules of the game
        </h2>
        <p className="modal__subtitle">
          Monopoly-style trading, rebuilt as a battle for football supremacy. Every owner counts,
          every deal matters.
        </p>
      </div>
      <div className="modal__body rules-body">
        <div className="rules-grid">
          {SECTIONS.map(({ icon: Icon, title, points }) => (
            <section key={title} className="rules-card">
              <div className="rules-card__head">
                <span className="rules-card__icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3 className="rules-card__title display">{title}</h3>
              </div>
              <ul>
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="rules-callout">
          <Scale aria-hidden="true" />
          <p>
            <strong>Quick tip:</strong> A full league transforms your earning power. Riverside
            Park and Ironworks Lane cost £1.2M together, double their base rent as soon as you own
            both, and can grow into a £7M rent fortress at Iconic Arena level. Pair them with a
            Midfielder in the Market to boost every stadium payout!
          </p>
        </div>
      </div>
      <div className="modal__footer">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Back to the match
        </button>
      </div>
    </Modal>
  );
}
