export type FootballerRole = 'FWD' | 'MID' | 'DEF';

export interface FootballerDef {
  id: string;
  name: string;
  clubHint: string;
  role: FootballerRole;
  rating: number;
  price: number;
}

export const MAX_SQUAD_SIZE = 5;
export const FWD_GO_BONUS = 200;
export const MID_RENT_BONUS = 80;
export const DEF_FINE_SHIELD = 150;

export const ROLE_LABEL: Record<FootballerRole, string> = {
  FWD: 'Forward',
  MID: 'Midfielder',
  DEF: 'Defender',
};

export const ROLE_PERK: Record<FootballerRole, string> = {
  FWD: '+£200k Kick-Off bonus',
  MID: '+£80k stadium rent',
  DEF: '-£150k taxes & fines',
};

export const FOOTBALLERS: FootballerDef[] = [
  {
    id: 'mbappe',
    name: 'Kylian Mbappé',
    clubHint: 'Real Madrid',
    role: 'FWD',
    rating: 92,
    price: 2400,
  },
  {
    id: 'lamine-yamal',
    name: 'Lamine Yamal',
    clubHint: 'FC Barcelona',
    role: 'FWD',
    rating: 91,
    price: 2400,
  },
  {
    id: 'haaland',
    name: 'Erling Haaland',
    clubHint: 'Man City',
    role: 'FWD',
    rating: 92,
    price: 2400,
  },
  {
    id: 'bellingham',
    name: 'Jude Bellingham',
    clubHint: 'Real Madrid',
    role: 'MID',
    rating: 91,
    price: 2400,
  },
  {
    id: 'vinicius',
    name: 'Vinícius Jr.',
    clubHint: 'Real Madrid',
    role: 'FWD',
    rating: 91,
    price: 2200,
  },
  {
    id: 'rodri',
    name: 'Rodri',
    clubHint: 'Man City',
    role: 'MID',
    rating: 91,
    price: 2100,
  },
  {
    id: 'salah',
    name: 'Mohamed Salah',
    clubHint: 'Liverpool',
    role: 'FWD',
    rating: 90,
    price: 2000,
  },
  {
    id: 'kane',
    name: 'Harry Kane',
    clubHint: 'Bayern Munich',
    role: 'FWD',
    rating: 90,
    price: 2000,
  },
  {
    id: 'pedri',
    name: 'Pedri',
    clubHint: 'FC Barcelona',
    role: 'MID',
    rating: 90,
    price: 2000,
  },
  {
    id: 'saka',
    name: 'Bukayo Saka',
    clubHint: 'Arsenal',
    role: 'FWD',
    rating: 89,
    price: 1900,
  },
  {
    id: 'musiala',
    name: 'Jamal Musiala',
    clubHint: 'Bayern Munich',
    role: 'MID',
    rating: 89,
    price: 1900,
  },
  {
    id: 'wirtz',
    name: 'Florian Wirtz',
    clubHint: 'Liverpool',
    role: 'MID',
    rating: 89,
    price: 1900,
  },
  {
    id: 'raphinha',
    name: 'Raphinha',
    clubHint: 'FC Barcelona',
    role: 'FWD',
    rating: 89,
    price: 1850,
  },
  {
    id: 'palmer',
    name: 'Cole Palmer',
    clubHint: 'Chelsea',
    role: 'MID',
    rating: 89,
    price: 1850,
  },
  {
    id: 'dembele',
    name: 'Ousmane Dembélé',
    clubHint: 'PSG',
    role: 'FWD',
    rating: 89,
    price: 1800,
  },
  {
    id: 'valverde',
    name: 'Federico Valverde',
    clubHint: 'Real Madrid',
    role: 'MID',
    rating: 89,
    price: 1800,
  },
  {
    id: 'saliba',
    name: 'William Saliba',
    clubHint: 'Arsenal',
    role: 'DEF',
    rating: 88,
    price: 1700,
  },
  {
    id: 'van-dijk',
    name: 'Virgil van Dijk',
    clubHint: 'Liverpool',
    role: 'DEF',
    rating: 89,
    price: 1700,
  },
  {
    id: 'rice',
    name: 'Declan Rice',
    clubHint: 'Arsenal',
    role: 'MID',
    rating: 88,
    price: 1650,
  },
  {
    id: 'hakimi',
    name: 'Achraf Hakimi',
    clubHint: 'PSG',
    role: 'DEF',
    rating: 88,
    price: 1600,
  },
];

export const FOOTBALLERS_BY_ID: Record<string, FootballerDef> = Object.fromEntries(
  FOOTBALLERS.map((player) => [player.id, player]),
);

export const DEFAULT_STARTER_IDS = [
  'mbappe',
  'lamine-yamal',
  'haaland',
  'bellingham',
] as const;

export const TEAM_NAME_SUGGESTIONS = [
  'Real Madrid',
  'FC Barcelona',
  'Arsenal',
  'Man City',
  'Liverpool',
  'PSG',
  'Bayern Munich',
  'Chelsea',
] as const;
