# Touchline Tycoon

A polished, playable four-manager football club board game for the browser. It takes the classic
Monopoly loop — roll, move, sign assets, auction, collect rent, build, trade, borrow and try not to
go bust — and rebuilds it around stadiums, media rights and club facilities.

Built with Vite, React 19, strict TypeScript and plain CSS. No backend, no accounts: a whole season
runs locally in one browser tab.

## Quick start

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:5173> and press **Kick off the season**.

## How to play

- **Solo vs CPU** — you manage Northgate FC against three CPU managers.
- **Pass & Play** — four human managers share one device; the app tells you when to pass it on.
- **Season length** — quick (12 matchweeks), full (20 matchweeks) or endless (last club standing).
- **Winning** — when the final whistle blows, the club with the highest **club value** wins
  (cash + asset prices, at half value while under a bank loan, + every upgrade tier built).
  In an endless season, the last non-bankrupt club wins.

### The board

- **40 spaces**: Kick-Off, VAR Room, Red Card, International Break, Financial Fair Play, Agent
  Fees, Chance, Club Chest, **22 stadiums** in 8 leagues, **4 Media Rights** packages and
  **2 Club Facilities**.
- **Kick-Off** pays £2M every time you pass or land on it.
- **Stadiums** — sign an unowned stadium for its price or send it to auction. Own every stadium
  in a league to double base rent and unlock upgrades: Fan Zone → New Stand → Grandstand →
  Mega Stand → Iconic Arena. Upgrades must be built and sold evenly across the league.
- **Media Rights** — rent grows with every package you own (up to 4).
- **Club Facilities** — rent is 4× the dice roll, or 10× with both facilities.
- **Auctions** — declining an asset (or not being able to afford it) opens a live auction:
  bids start at £100k and rise in £100k steps; CPU managers bid according to their own valuation.
- **Chance & Club Chest** — football-flavoured cards: transfer windfalls, red cards, VAR reviews,
  sponsorship bonuses, FFP fines and more. Some are kept as a **VAR Review** card that gets you
  out of the VAR Room for free.
- **VAR Room** — pay a £500k fine, play a VAR Review card, or roll doubles. Three doubles in a row
  is a straight red card. After three failed appeals you pay the fine and move.
- **Bank loans** — borrow half an asset's price at any time before you roll. Loaned assets pay no
  rent until you repay the loan plus 10% interest.
- **Selling** — sell upgrade tiers back for half their cost, or sell an unencumbered asset to the
  bank for half its total value. If a bill is bigger than your cash, you can raise funds from any
  owned asset up to the shortfall, or declare bankruptcy.
- **Customise & Star Players** — pick club presets (e.g. Real Madrid, FC Barcelona, Arsenal) or type custom team/manager names and draft 20 footballers (including Kylian Mbappé, Lamine Yamal, Erling Haaland, Jude Bellingham) with FWD/MID/DEF perks.
- **Market & Transfers** — before rolling, press `B` (**My assets**), `M` (**Market** to sign free-agent stars or release players), or `T` (**Transfers** to swap cash, stadiums and stars with rival clubs). Click any space on the board for its full rent schedule and details. `Escape` closes the top-most dialog and `Tab` stays inside it.

Other conveniences: game pace toggle (normal / fast), sound effects toggle, rules reference, and
abandon match. Sound and pace are session-local; sound preference is saved in `localStorage`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server on `127.0.0.1:5173` |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run preview` | Serve the production build on `127.0.0.1:4173` |
| `npm run typecheck` | Strict TypeScript check across app, config and E2E tests |
| `npm test` | Run engine + formatting unit tests (Vitest) |
| `npm run test:e2e` | Run Playwright end-to-end tests in Chromium |

### End-to-end tests

Playwright starts the dev server automatically if one is not already running. Install a browser
once with `npx playwright install chromium`, then run `npm run test:e2e`.

To use a specific Chromium build instead, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome npm run test:e2e
```

The suite covers setup → match, rules and abandon flows, CPU and Pass & Play transfers, and
buying / stacking dialogs / borrowing / repaying / selling assets.

## Project structure

```
src/
  game/
    types.ts           Shared game types and constants
    board.ts           40-space board, leagues and rent tables
    cards.ts           Chance and Club Chest decks
    players.ts         20 star footballers and club presets
    presets.ts         Clubs, managers and season options
    format.ts          Money formatting (£k stored as integers)
    engine/            Pure immutable state machine (helpers, lifecycle, cards, market, properties, trade, turn)
    ai/                Markov-chain transition matrix, stationary visit odds, EV valuation, planner and proactive trading
    aiTurnStep.ts      Async AI turn stepper with trade cooldowns
    controller.ts      Async driver for animations, CPU turns, UI actions and incoming AI offers
  components/
    setup/             Hero and club row editors
    game/              Board, pitch center, spaces, rail, feed, modals and market hub (market/)
  hooks/               Animated number and audio hooks
  styles/              Modular CSS stylesheets (tokens, primitives, setup, board, pitch, sidebar, modals)
  sound.ts             Tiny WebAudio sound effects (no asset files)
  App.tsx              Session switching, overlays, toasts, modal wiring
e2e/                   Playwright specs and Pass & Play test helpers
```

### Architecture notes

- **The engine is pure and framework-free.** Every rule is a function `GameState -> GameState`
  using structural clones; no randomness hides inside UI code and the same rules run for humans
  and CPUs. Money is stored as integer thousands of pounds to avoid floating-point drift.
- **`GameController` bridges engine and UI.** It serialises async steps (dice tumble, token steps,
  card reveals, CPU turns, raising funds) under a run id so React StrictMode remounts, abandon and
  rematch are safe, and surfaces rejected actions through `setErrorHandler` as toasts.
- **React subscribes via `useSyncExternalStore`.** Snapshots update once per committed state.
  Only the modals that apply to the current phase render, while the board stays visible behind
  them.
- **Accessibility.** Dialogs use `role="dialog"`, `aria-modal`, labelled headings, focus
  restoration, a focus trap and scroll locking; buttons have accessible names and tooltips; unit
  animations respect `prefers-reduced-motion`.

## Notes and limitations

- Matches are not persisted; refreshing or abandoning loses the season.
- Rule simplifications: there are no houses/hotels, no "collect from free parking" pot, and
  utilities use the themed 4×/10× dice multiplier. Rent is not collected while an asset is under
  a bank loan.
- **Algorithmic CPU AI**: CPU managers use a 40×40 Markov-chain transition matrix for landing probabilities, dynamic next-roll danger reserves, EV-based auctions/upgrades, late-game VAR Room risk avoidance, and proactive transfer offers (including bids sent to human clubs via `IncomingOfferModal`).
