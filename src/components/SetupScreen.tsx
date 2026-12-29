import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Flag,
  Shield,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { STARTING_CASH } from '../game/board';
import { formatMoney } from '../game/format';
import { DEFAULT_STARTER_IDS, FOOTBALLERS_BY_ID, TEAM_NAME_SUGGESTIONS } from '../game/players';
import { CLUB_SEEDS, SEASON_OPTIONS, buildPlayerConfigs, type GameMode } from '../game/presets';
import type { GameConfig } from '../game/types';
import { RulesModal } from './game/RulesModal';
import { ClubRowEditor } from './setup/ClubRowEditor';
import { SetupHero } from './setup/SetupHero';

interface SetupScreenProps {
  onStart: (config: GameConfig) => void;
}

export function SetupScreen({ onStart }: SetupScreenProps) {
  const [mode, setMode] = useState<GameMode>('solo');
  const [seasonWeeks, setSeasonWeeks] = useState<number>(12);
  const [showGuide, setShowGuide] = useState(false);
  const [clubs, setClubs] = useState<string[]>(() => CLUB_SEEDS.map((seed) => seed.club));
  const [managers, setManagers] = useState<string[]>(() =>
    CLUB_SEEDS.map((seed) => seed.soloName),
  );
  const [starterIds, setStarterIds] = useState<string[]>(() => [...DEFAULT_STARTER_IDS]);
  const [starterNames, setStarterNames] = useState<string[]>(() =>
    DEFAULT_STARTER_IDS.map((id) => FOOTBALLERS_BY_ID[id]?.name ?? ''),
  );

  const switchMode = (next: GameMode) => {
    if (next === mode) return;
    setMode(next);
    setManagers(CLUB_SEEDS.map((seed) => (next === 'solo' ? seed.soloName : seed.localName)));
  };

  const setClubAt = (index: number, value: string) => {
    setClubs((current) => current.map((club, i) => (i === index ? value : club)));
  };

  const setManagerAt = (index: number, value: string) => {
    setManagers((current) => current.map((name, i) => (i === index ? value : name)));
  };

  const selectStarterAt = (index: number, nextId: string) => {
    const prevId = starterIds[index] ?? DEFAULT_STARTER_IDS[index] ?? 'mbappe';
    const otherIndex = starterIds.findIndex((id, i) => i !== index && id === nextId);

    setStarterIds((current) =>
      current.map((id, i) => (i === index ? nextId : i === otherIndex ? prevId : id)),
    );
    setStarterNames((current) =>
      current.map((name, i) =>
        i === index
          ? (FOOTBALLERS_BY_ID[nextId]?.name ?? name)
          : i === otherIndex
            ? (FOOTBALLERS_BY_ID[prevId]?.name ?? name)
            : name,
      ),
    );
  };

  const setStarterNameAt = (index: number, value: string) => {
    setStarterNames((current) => current.map((name, i) => (i === index ? value : name)));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const overrides = CLUB_SEEDS.map((seed, index) => {
      const starterId = starterIds[index] ?? DEFAULT_STARTER_IDS[index];
      const defaultStarName = starterId ? FOOTBALLERS_BY_ID[starterId]?.name ?? '' : '';
      return {
        club: clubs[index]?.trim() || seed.club,
        name: managers[index]?.trim() || (mode === 'solo' ? seed.soloName : seed.localName),
        starterPlayerId: starterId,
        starterPlayerName: starterNames[index]?.trim() || defaultStarName,
      };
    });
    onStart({ players: buildPlayerConfigs(mode, overrides), seasonWeeks });
  };

  const seasonLabel = seasonWeeks === 0 ? 'Last club standing' : `${seasonWeeks} matchweeks`;

  return (
    <main className="setup">
      <div className="setup__lights" aria-hidden="true" />
      <svg className="setup__pitch" viewBox="0 0 800 800" fill="none" aria-hidden="true">
        <circle cx="400" cy="400" r="160" stroke="currentColor" strokeWidth="2" />
        <circle cx="400" cy="400" r="5" fill="currentColor" />
        <path d="M400 0V800" stroke="currentColor" strokeWidth="2" />
        <rect x="-80" y="250" width="180" height="300" stroke="currentColor" strokeWidth="2" />
        <rect x="700" y="250" width="180" height="300" stroke="currentColor" strokeWidth="2" />
        <circle cx="400" cy="400" r="360" stroke="currentColor" strokeWidth="2" strokeDasharray="3 14" />
      </svg>

      <header className="setup__nav">
        <div className="brand">
          <span className="brand__mark">
            <Shield aria-hidden="true" />
          </span>
          <span className="brand__name display">
            Touchline <em>Tycoon</em>
          </span>
        </div>
        <div className="setup__nav-actions">
          <button
            type="button"
            className="btn btn--secondary btn--sm setup__guide-btn"
            onClick={() => setShowGuide(true)}
          >
            <BookOpen aria-hidden="true" /> How to play &amp; guide
          </button>
          <span className="pill pill--gold setup__nav-pill">
            <Sparkles aria-hidden="true" /> The football club board game
          </span>
        </div>
      </header>

      <div className="setup__grid">
        <SetupHero />

        <form className="setup-panel" onSubmit={handleSubmit} aria-labelledby="setup-panel-title">
          <div className="setup-panel__top">
            <div>
              <div className="eyebrow">Match setup</div>
              <h2 id="setup-panel-title" className="setup-panel__title display">
                Pick your dugout
              </h2>
            </div>
            <span className="setup-panel__crest">
              <Trophy aria-hidden="true" />
            </span>
          </div>

          <fieldset className="setup-fieldset">
            <legend className="setup-label">How are you playing?</legend>
            <div className="mode-grid" role="radiogroup" aria-label="Game mode">
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'solo'}
                className={`mode-card${mode === 'solo' ? ' is-active' : ''}`}
                onClick={() => switchMode('solo')}
              >
                <span className="mode-card__icon">
                  <User aria-hidden="true" />
                </span>
                <span className="mode-card__text">
                  <strong>Solo vs CPU</strong>
                  <small>You + 3 rival managers</small>
                </span>
                <span className="mode-card__radio" aria-hidden="true">
                  <Check />
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'local'}
                className={`mode-card${mode === 'local' ? ' is-active' : ''}`}
                onClick={() => switchMode('local')}
              >
                <span className="mode-card__icon">
                  <Users aria-hidden="true" />
                </span>
                <span className="mode-card__text">
                  <strong>Pass &amp; Play</strong>
                  <small>4 managers, one screen</small>
                </span>
                <span className="mode-card__radio" aria-hidden="true">
                  <Check />
                </span>
              </button>
            </div>
          </fieldset>

          <fieldset className="setup-fieldset">
            <legend className="setup-label">Season length</legend>
            <div className="season-grid" role="radiogroup" aria-label="Season length">
              {SEASON_OPTIONS.map((option) => (
                <button
                  key={option.weeks}
                  type="button"
                  role="radio"
                  aria-checked={seasonWeeks === option.weeks}
                  className={`season-card${seasonWeeks === option.weeks ? ' is-active' : ''}`}
                  onClick={() => setSeasonWeeks(option.weeks)}
                  title={option.description}
                >
                  <strong>{option.label.replace(' season', '')}</strong>
                  <small>{option.detail}</small>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="setup-fieldset">
            <legend className="setup-label">
              Quick pick your team <span>or type any club name below</span>
            </legend>
            <div className="team-presets" role="group" aria-label="Quick club name presets for your team">
              {TEAM_NAME_SUGGESTIONS.map((team) => (
                <button
                  key={team}
                  type="button"
                  className={`team-chip${(clubs[0] ?? '').trim() === team ? ' is-active' : ''}`}
                  onClick={() => setClubAt(0, team)}
                >
                  {team}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="setup-fieldset setup-fieldset--clubs">
            <legend className="setup-label">
              Teams, managers &amp; star players <span>customise all 4 clubs</span>
            </legend>
            <div className="club-edit-list">
              {CLUB_SEEDS.map((seed, index) => (
                <ClubRowEditor
                  key={seed.badge}
                  seed={seed}
                  index={index}
                  mode={mode}
                  clubValue={clubs[index] ?? ''}
                  managerValue={managers[index] ?? ''}
                  starterId={starterIds[index] ?? DEFAULT_STARTER_IDS[index] ?? 'mbappe'}
                  starterName={starterNames[index] ?? ''}
                  onClubChange={(value) => setClubAt(index, value)}
                  onManagerChange={(value) => setManagerAt(index, value)}
                  onSelectStarter={(nextId) => selectStarterAt(index, nextId)}
                  onStarterNameChange={(value) => setStarterNameAt(index, value)}
                />
              ))}
            </div>
          </fieldset>

          <div className="setup-panel__summary">
            <div className="setup-summary__item">
              <span>Starting budget</span>
              <strong>{formatMoney(STARTING_CASH)} + 1 star</strong>
            </div>
            <div className="setup-summary__item">
              <span>Season</span>
              <strong>{seasonLabel}</strong>
            </div>
            <div className="setup-summary__item">
              <span>Free agents</span>
              <strong>16 stars in market</strong>
            </div>
          </div>

          <button type="submit" className="btn btn--primary btn--lg setup-panel__cta">
            <Flag aria-hidden="true" />
            Kick off the season
            <ArrowRight aria-hidden="true" />
          </button>
          <p className="setup-panel__note">
            {mode === 'solo'
              ? 'Three CPU managers will bid, sign stars, build and trade against you.'
              : 'Pass the device around the table — every club is controlled by a human.'}
          </p>
        </form>
      </div>
      {showGuide && <RulesModal context="setup" onClose={() => setShowGuide(false)} />}
    </main>
  );
}
