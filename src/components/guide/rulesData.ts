import {
  Bot,
  Dices,
  Gavel,
  HandCoins,
  Hammer,
  Landmark,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react';

export interface TurnStep {
  step: string;
  title: string;
  detail: string;
}

export interface RulesSection {
  icon: LucideIcon;
  title: string;
  points: readonly string[];
}

export interface ExamplePlay {
  tag: string;
  title: string;
  setup: string;
  steps: readonly string[];
  outcome: string;
}

export const TURN_FLOW: readonly TurnStep[] = [
  {
    step: '01',
    title: 'Manage before kick-off',
    detail: 'Press B for upgrades/loans, M to sign stars, or T to trade before rolling.',
  },
  {
    step: '02',
    title: 'Roll & move',
    detail: 'Roll two dice clockwise. Doubles give an extra roll; 3 doubles = VAR Room.',
  },
  {
    step: '03',
    title: 'Sign or auction',
    detail: 'Buy unowned grounds outright or send them to a £100k-step live auction.',
  },
  {
    step: '04',
    title: 'Build your dynasty',
    detail: 'Complete a colour league to double base rent and unlock Fan Zone → Iconic Arena.',
  },
];

export const RULES_SECTIONS: readonly RulesSection[] = [
  {
    icon: Trophy,
    title: 'The goal & club value',
    points: [
      'Finish top on club value when the matchweek limit ends — or be the last solvent club in Endless mode.',
      'Club value = cash + asset prices (half if under a bank loan) + all upgrades + squad star fees.',
      'Pass or land on Kick-Off to collect £2M matchday revenue plus +£200k per Forward.',
    ],
  },
  {
    icon: Landmark,
    title: 'Stadiums, media & facilities',
    points: [
      'Own every stadium in a colour league to double base rent and unlock 5 upgrade tiers.',
      'Upgrades must be built and sold evenly across stadiums in the same league.',
      'Media Rights pay £250k → £500k → £1M → £2M as you stack 1–4 packages; Facilities pay 4× or 10× dice.',
    ],
  },
  {
    icon: Star,
    title: 'Transfer market & star perks',
    points: [
      'Sign up to 5 free-agent footballers in Market (M), including Mbappé, Lamine Yamal, Haaland and Bellingham.',
      'FWD adds +£200k at Kick-Off; MID adds +£80k rent on owned stadiums; DEF cuts taxes & fines by £150k.',
      'Release any star back for 75% cash anytime before rolling, or include stars in Club Transfers (T).',
    ],
  },
  {
    icon: Gavel,
    title: 'Live auctions',
    points: [
      'Declining an unowned space (or lacking cash to buy it) opens a table-wide auction immediately.',
      'Bidding starts at £100k in £100k steps until only one active bidder remains.',
      'If every club passes before an opening bid, the asset remains unowned on the board.',
    ],
  },
  {
    icon: HandCoins,
    title: 'Cards, fines & the VAR Room',
    points: [
      'Chance & Club Chest draw from 32 football cards: prize windfalls, repairs, transfers and VAR exits.',
      'FFP Levy (£2M) and Agent Fees (£1M) drop by £150k for each Defender in your squad.',
      'In the VAR Room, roll doubles, play a VAR Review card, or pay £500k (forced after 3 failed rolls).',
    ],
  },
  {
    icon: Hammer,
    title: 'Loans, swaps & raising funds',
    points: [
      'Borrow 50% of an un-upgraded asset’s price from the bank anytime before rolling; loaned assets pay no rent.',
      'Repay a loan for principal + 10% interest, or sell an asset permanently to the bank for 50% total value.',
      'Short on rent? Liquidate upgrades, take loans, sell assets or release stars in Raise Funds to avoid bankruptcy.',
    ],
  },
  {
    icon: Dices,
    title: 'Transfer rules',
    points: [
      'Propose cash, stadium and star-player swaps on your turn before rolling via Transfers (T).',
      'Upgraded stadiums must have their stands sold evenly back to tier 0 before trading.',
      'CPU rivals may also approach you before their own roll with deadline-day buyout offers.',
    ],
  },
  {
    icon: Bot,
    title: 'How CPU managers play',
    points: [
      'CPUs compute 40-space landing odds via Markov chains to rank high-traffic builds and auctions.',
      'They hold dynamic cash reserves based on opponent threats one roll ahead and stay in VAR late game when big rents loom.',
      'They proactively trade for a final missing stadium via cash buyouts or mutually helpful swaps.',
    ],
  },
];

export const EXAMPLE_PLAYS: readonly ExamplePlay[] = [
  {
    tag: 'Play 01 · Monopoly surge',
    title: 'Turn a cheap Grassroots pair into a £7M trap',
    setup: 'You own Riverside Park (£600k) and land on Ironworks Lane (£600k) with £2.6M cash.',
    steps: [
      'Sign Ironworks Lane for £600k — both Grassroots stadiums instantly double from £20k/£40k to £40k/£80k base rent.',
      'Open My Assets (B) on your next turn and upgrade both evenly to Fan Zone (£500k each).',
      'Keep upgrading evenly up to Iconic Arena (£500k per tier).',
    ],
    outcome: 'Total investment £6.2M now charges visitors £2.5M–£4.5M+ on the early side of the board.',
  },
  {
    tag: 'Play 02 · Star synergy',
    title: 'Stack Forward & Defender passives',
    setup: 'Early matchweek with £4.2M cash, 1 starter Forward (Mbappé) and a Defender free agent available.',
    steps: [
      'Open Market (M) and filter Free Agents → sign William Saliba (DEF, £1.7M).',
      'Each pass of Kick-Off pays £2.2M instead of £2.0M thanks to Mbappé (+£200k).',
      'Land on Financial Fair Play (£2M): Saliba cuts the bill by £150k so you only pay £1.85M.',
    ],
    outcome: 'Across 4 laps that combo saves £600k+ in taxes/fines and adds £800k extra income.',
  },
  {
    tag: 'Play 03 · Smart auction',
    title: 'Win a league blocker under list price',
    setup: 'You land on an unowned £2.2M stadium while holding £2.4M cash; rivals also have £1.8M–£3M.',
    steps: [
      'Spending £2.2M outright leaves just £200k — dangerous if you hit a £1M+ rent next turn.',
      'Click Send to auction instead and let rivals open at £100k.',
      'Step bids to £1.6M where tight-reserve CPUs fold, keeping £800k safety cash.',
    ],
    outcome: 'You secure the stadium for £600k less than sticker price without risking a loan spiral.',
  },
  {
    tag: 'Play 04 · Crisis & VAR defence',
    title: 'Survive a £1.4M rent hit without going bust',
    setup: 'You hold £600k cash, an un-upgraded £1.8M stadium, and land on an opponent’s Mega Stand (£1.4M).',
    steps: [
      'When Raise Funds opens, click Take bank loan (+£900k) on your £1.8M stadium — cash jumps to £1.5M.',
      'Pay the £1.4M rent immediately and survive with £100k left instead of declaring bankruptcy.',
      'Later, if caught in VAR Room while 3 rivals own Iconic Arenas, roll instead of paying £500k fine.',
    ],
    outcome: 'You stay in the season until passing Kick-Off (£2M), then repay the loan (£990k) cleanly.',
  },
];

export const KEYBOARD_SHORTCUTS = [
  { key: 'B', action: 'Open My Assets (build stands, take/repay loans, sell)' },
  { key: 'M', action: 'Open Transfer Market (sign or release star footballers)' },
  { key: 'T', action: 'Open Club Transfers (cash, stadium & star swaps)' },
  { key: 'Esc', action: 'Close the top-most dialog' },
] as const;

export const BOARD_LEGEND = [
  {
    token: 'band',
    title: 'League colour bar',
    detail: 'Matches stadiums in the same league. Own all 2–3 to double base rent and build stands.',
  },
  {
    token: 'pips',
    title: 'Stand pips & Crown',
    detail: 'White pips show upgrade tiers 1–4; a gold crown marks a full tier-5 Iconic Arena.',
  },
  {
    token: 'owner',
    title: 'Owner border & badge',
    detail: 'Coloured rim + bottom dot show which rival club owns the space.',
  },
  {
    token: 'loan',
    title: 'Diagonal stripe & padlock',
    detail: 'Asset is under a bank loan and pays £0 rent until repaid with 10% interest.',
  },
] as const;
