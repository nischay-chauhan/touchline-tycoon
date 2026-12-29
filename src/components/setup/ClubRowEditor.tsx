import type { CSSProperties } from 'react';
import { Bot, Pencil, Star, User } from 'lucide-react';
import { FOOTBALLERS, FOOTBALLERS_BY_ID, ROLE_PERK } from '../../game/players';
import type { ClubSeed, GameMode } from '../../game/presets';
import { ClubCrest } from '../ClubCrest';

interface ClubRowEditorProps {
  seed: ClubSeed;
  index: number;
  mode: GameMode;
  clubValue: string;
  managerValue: string;
  starterId: string;
  starterName: string;
  onClubChange: (value: string) => void;
  onManagerChange: (value: string) => void;
  onSelectStarter: (nextId: string) => void;
  onStarterNameChange: (value: string) => void;
}

function previewBadge(clubName: string, defaultClub: string, fallback: string): string {
  const trimmed = clubName.trim();
  if (!trimmed || trimmed === defaultClub) return fallback;
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function ClubRowEditor({
  seed,
  index,
  mode,
  clubValue,
  managerValue,
  starterId,
  starterName,
  onClubChange,
  onManagerChange,
  onSelectStarter,
  onStarterNameChange,
}: ClubRowEditorProps) {
  const isAI = mode === 'solo' && index !== 0;
  const badge = previewBadge(clubValue, seed.club, seed.badge);
  const starterDef = FOOTBALLERS_BY_ID[starterId];

  return (
    <div
      className="club-edit"
      style={{ '--club-color': seed.color } as CSSProperties}
    >
      <div className="club-edit__top">
        <ClubCrest
          badge={badge}
          color={seed.color}
          colorDark={seed.colorDark}
          size="md"
        />
        <div className="club-edit__fields">
          <label className="club-edit__field">
            <span className="sr-only">Club {index + 1} name</span>
            <span className="club-edit__prefix">Team</span>
            <input
              type="text"
              value={clubValue}
              onChange={(event) => onClubChange(event.target.value)}
              maxLength={20}
              placeholder={seed.club}
              autoComplete="off"
              spellCheck={false}
            />
            <Pencil className="club-edit__pencil" aria-hidden="true" />
          </label>
          <label className="club-edit__field club-edit__field--manager">
            <span className="sr-only">Manager {index + 1} name</span>
            <span className="club-edit__prefix">Manager</span>
            <input
              type="text"
              value={managerValue}
              onChange={(event) => onManagerChange(event.target.value)}
              maxLength={16}
              placeholder={mode === 'solo' ? seed.soloName : seed.localName}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <span
          className={`club-edit__role${isAI ? ' club-edit__role--ai' : ' club-edit__role--human'}`}
        >
          {isAI ? <Bot aria-hidden="true" /> : <User aria-hidden="true" />}
          {isAI ? 'CPU' : mode === 'solo' ? 'You' : index === 0 ? 'You' : 'Human'}
        </span>
      </div>

      <div className="club-edit__star-row">
        <label className="club-edit__star-select-wrap">
          <span className="sr-only">Club {index + 1} star player preset</span>
          <Star className="club-edit__star-icon" aria-hidden="true" />
          <select
            className="club-edit__star-select"
            value={starterId}
            onChange={(event) => onSelectStarter(event.target.value)}
            aria-label={`Select star player for club ${index + 1}`}
          >
            {FOOTBALLERS.map((star) => (
              <option key={star.id} value={star.id}>
                {star.name} ({star.role} · {star.rating})
              </option>
            ))}
          </select>
        </label>
        <label className="club-edit__star-name">
          <span className="sr-only">Club {index + 1} custom star player name</span>
          <input
            type="text"
            value={starterName}
            onChange={(event) => onStarterNameChange(event.target.value)}
            maxLength={22}
            placeholder={starterDef?.name ?? 'Star player'}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        {starterDef && (
          <span className="club-edit__star-perk" title={ROLE_PERK[starterDef.role]}>
            {starterDef.role} · {ROLE_PERK[starterDef.role]}
          </span>
        )}
      </div>
    </div>
  );
}
