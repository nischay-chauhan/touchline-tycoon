import type { ClubPreset, PlayerConfig } from './types';

export interface ClubSeed extends Omit<ClubPreset, 'name'> {
  soloName: string;
  localName: string;
}

export const CLUB_SEEDS: ClubSeed[] = [
  {
    club: 'Northgate FC',
    badge: 'NG',
    soloName: 'You',
    localName: 'Alex',
    color: '#ff5968',
    colorDark: '#a81335',
  },
  {
    club: 'Royal Harbour',
    badge: 'RH',
    soloName: 'Elena',
    localName: 'Elena',
    color: '#4f8df7',
    colorDark: '#1e46b8',
  },
  {
    club: 'Goldcrest Utd',
    badge: 'GC',
    soloName: 'Marco',
    localName: 'Marco',
    color: '#f2a51f',
    colorDark: '#a35a05',
  },
  {
    club: 'Violet Rovers',
    badge: 'VR',
    soloName: 'Theo',
    localName: 'Theo',
    color: '#a879ff',
    colorDark: '#5b2cc4',
  },
];

export type GameMode = 'solo' | 'local';

export function buildPlayerConfigs(
  mode: GameMode,
  overrides?: Partial<Pick<PlayerConfig, 'name' | 'club' | 'badge' | 'starterPlayerId' | 'starterPlayerName'>>[],
): PlayerConfig[] {
  return CLUB_SEEDS.map((seed, index) => {
    const override = overrides?.[index];
    const clubName = override?.club?.trim() || seed.club;
    const config: PlayerConfig = {
      club: clubName,
      name:
        override?.name?.trim() ||
        (mode === 'solo' ? seed.soloName : seed.localName),
      badge:
        override?.badge?.trim() ||
        (clubName === seed.club ? seed.badge : deriveClubBadge(clubName, seed.badge)),
      color: seed.color,
      colorDark: seed.colorDark,
      isAI: mode === 'solo' ? index !== 0 : false,
    };
    if (override?.starterPlayerId) config.starterPlayerId = override.starterPlayerId;
    if (override?.starterPlayerName?.trim()) config.starterPlayerName = override.starterPlayerName.trim();
    return config;
  });
}

function deriveClubBadge(clubName: string, fallback: string): string {
  const words = clubName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  }
  const single = words[0] ?? '';
  if (single.length >= 2) return single.slice(0, 2).toUpperCase();
  return fallback;
}

export const SEASON_OPTIONS = [
  {
    weeks: 12,
    label: 'Quick season',
    detail: '12 matchweeks',
    description: 'A fast-paced dash. Biggest club value when the final whistle blows.',
  },
  {
    weeks: 20,
    label: 'Full season',
    detail: '20 matchweeks',
    description: 'More time to build dynasties, complete sets and strike deals.',
  },
  {
    weeks: 0,
    label: 'Endless',
    detail: 'Last club standing',
    description: 'No final whistle. Play until three clubs are bankrupt.',
  },
] as const;
