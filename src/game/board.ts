import type { GroupDef, GroupId, SpaceDef } from './types';

export const STARTING_CASH = 15_000;
export const GO_SALARY = 2_000;
export const JAIL_FINE = 500;
export const JAIL_POSITION = 10;
export const AUCTION_START = 100;
export const AUCTION_INCREMENT = 100;
export const MAX_LEVEL = 5;
export const PASS_GO_BONUS_LABEL = '£2M';
export const LEVEL_NAMES = [
  'Community Ground',
  'Fan Zone',
  'New Stand',
  'Grandstand',
  'Mega Stand',
  'Iconic Arena',
] as const;

export const GROUPS: Record<GroupId, GroupDef> = {
  grassroots: {
    id: 'grassroots',
    name: 'PL Classics',
    shortName: 'PL Classics',
    color: '#9a633f',
    textColor: '#fff7ed',
    size: 2,
    houseCost: 500,
    kind: 'stadium',
  },
  'league-two': {
    id: 'league-two',
    name: 'Ligue 1',
    shortName: 'Ligue 1',
    color: '#7cc8ee',
    textColor: '#082f49',
    size: 3,
    houseCost: 500,
    kind: 'stadium',
  },
  'league-one': {
    id: 'league-one',
    name: 'Bundesliga',
    shortName: 'Bundesliga',
    color: '#ec5fa4',
    textColor: '#4a0c2c',
    size: 3,
    houseCost: 1000,
    kind: 'stadium',
  },
  championship: {
    id: 'championship',
    name: 'Serie A',
    shortName: 'Serie A',
    color: '#f28a30',
    textColor: '#3d1b04',
    size: 3,
    houseCost: 1000,
    kind: 'stadium',
  },
  europa: {
    id: 'europa',
    name: 'Premier League North',
    shortName: 'PL North',
    color: '#dd3f45',
    textColor: '#fff5f5',
    size: 3,
    houseCost: 1500,
    kind: 'stadium',
  },
  champions: {
    id: 'champions',
    name: 'Premier League London',
    shortName: 'PL London',
    color: '#e4b426',
    textColor: '#3b2703',
    size: 3,
    houseCost: 1500,
    kind: 'stadium',
  },
  'super-league': {
    id: 'super-league',
    name: 'La Liga',
    shortName: 'La Liga',
    color: '#22a55e',
    textColor: '#f0fdf4',
    size: 3,
    houseCost: 2000,
    kind: 'stadium',
  },
  icons: {
    id: 'icons',
    name: 'World Icons',
    shortName: 'World Icons',
    color: '#2d5bbf',
    textColor: '#f4f7ff',
    size: 2,
    houseCost: 2000,
    kind: 'stadium',
  },
  media: {
    id: 'media',
    name: 'Media Rights',
    shortName: 'Media',
    color: '#3b4a5f',
    textColor: '#f8fafc',
    size: 4,
    kind: 'media',
  },
  facilities: {
    id: 'facilities',
    name: 'Club Facilities',
    shortName: 'Facilities',
    color: '#159a92',
    textColor: '#effefa',
    size: 2,
    kind: 'facility',
  },
};

export const STADIUM_GROUPS: GroupId[] = [
  'grassroots',
  'league-two',
  'league-one',
  'championship',
  'europa',
  'champions',
  'super-league',
  'icons',
];

export const MEDIA_RENT = [250, 500, 1000, 2000] as const;
export const FACILITY_MULTIPLIER = 40;
export const FACILITY_MONOPOLY_MULTIPLIER = 100;

const stadium = (
  id: number,
  name: string,
  shortName: string,
  group: GroupId,
  price: number,
  rent: readonly [number, number, number, number, number, number],
  flavor: string,
): SpaceDef => ({
  id,
  type: 'stadium',
  name,
  shortName,
  group,
  price,
  rent,
  houseCost: GROUPS[group].houseCost,
  flavor,
});

const media = (id: number, name: string, shortName: string, flavor: string): SpaceDef => ({
  id,
  type: 'media',
  name,
  shortName,
  group: 'media',
  price: 2000,
  flavor,
});

const facility = (id: number, name: string, shortName: string, flavor: string): SpaceDef => ({
  id,
  type: 'facility',
  name,
  shortName,
  group: 'facilities',
  price: 1500,
  flavor,
});

const chance = (id: number): SpaceDef => ({
  id,
  type: 'chance',
  name: 'Chance',
  shortName: 'Chance',
  flavor: 'The transfer window is never predictable. Draw a Chance card.',
});

const chest = (id: number): SpaceDef => ({
  id,
  type: 'chest',
  name: 'Club Chest',
  shortName: 'Club Chest',
  flavor: 'The boardroom has news for you. Draw a Club Chest card.',
});

export const BOARD: SpaceDef[] = [
  {
    id: 0,
    type: 'go',
    name: 'Kick-Off',
    shortName: 'Kick-Off',
    flavor: 'Collect £2M matchday revenue every time you pass or land here.',
  },
  stadium(
    1,
    'Craven Cottage',
    'Craven Cottage',
    'grassroots',
    600,
    [20, 100, 300, 900, 1600, 2500],
    'Fulham’s historic Thames-side ground with timeless brick stands.',
  ),
  chest(2),
  stadium(
    3,
    'Selhurst Park',
    'Selhurst Park',
    'grassroots',
    600,
    [40, 200, 600, 1800, 3200, 4500],
    'Crystal Palace’s fierce South London cauldron.',
  ),
  {
    id: 4,
    type: 'tax',
    name: 'Financial Fair Play',
    shortName: 'FFP',
    taxAmount: 2000,
    flavor: 'The spending rules have been broken. Pay £2M to the bank.',
  },
  media(5, 'Sky Sports PL', 'Sky Sports', 'Premier League flagship live broadcast package.'),
  stadium(
    6,
    'Stade Vélodrome',
    'Vélodrome',
    'league-two',
    1000,
    [60, 300, 900, 2700, 4000, 5500],
    'Olympique de Marseille’s roaring Mediterranean amphitheatre.',
  ),
  chance(7),
  stadium(
    8,
    'Parc Olympique Lyonnais',
    'Parc OL',
    'league-two',
    1000,
    [60, 300, 900, 2700, 4000, 5500],
    'Olympique Lyonnais’s sleek Ligue 1 fortress.',
  ),
  stadium(
    9,
    'Parc des Princes',
    'Parc Princes',
    'league-two',
    1200,
    [80, 400, 1000, 3000, 4500, 6000],
    'Paris Saint-Germain’s iconic capital arena beneath the Parisian skyline.',
  ),
  {
    id: 10,
    type: 'jail',
    name: 'VAR Room',
    shortName: 'VAR Room',
    flavor: 'Just visiting — or serving a touchline ban. Fine £0.5M for an early release.',
  },
  stadium(
    11,
    'BayArena',
    'BayArena',
    'league-one',
    1400,
    [100, 500, 1500, 4500, 6250, 7500],
    'Bayer Leverkusen’s razor-sharp Bundesliga home.',
  ),
  facility(
    12,
    'La Masia Complex',
    'La Masia',
    'FC Barcelona’s legendary academy and sports campus. Rent is 4× the dice roll.',
  ),
  stadium(
    13,
    'Signal Iduna Park',
    'Signal Iduna',
    'league-one',
    1400,
    [100, 500, 1500, 4500, 6250, 7500],
    'Borussia Dortmund’s wall of noise and the famous Yellow Wall.',
  ),
  stadium(
    14,
    'Allianz Arena',
    'Allianz Arena',
    'league-one',
    1600,
    [120, 600, 1800, 5000, 7000, 9000],
    'FC Bayern Munich’s illuminated European powerhouse in Bavaria.',
  ),
  media(15, 'DAZN Europe', 'DAZN Europe', 'Serie A, La Liga and continental streaming rights.'),
  stadium(
    16,
    'Stadio Diego Maradona',
    'Maradona St.',
    'championship',
    1800,
    [140, 700, 2000, 5500, 7500, 9500],
    'SSC Napoli’s electric southern cauldron.',
  ),
  chest(17),
  stadium(
    18,
    'Stadio Olimpico',
    'Olimpico',
    'championship',
    1800,
    [140, 700, 2000, 5500, 7500, 9500],
    'Rome’s monumental Serie A stage for AS Roma and Lazio.',
  ),
  stadium(
    19,
    'San Siro',
    'San Siro',
    'championship',
    2000,
    [160, 800, 2200, 6000, 8000, 10000],
    'Milan’s cathedral of football, home to AC Milan and Inter.',
  ),
  {
    id: 20,
    type: 'free',
    name: 'International Break',
    shortName: 'Int’l Break',
    flavor: 'A week off. Take a breath — nothing happens here.',
  },
  stadium(
    21,
    'Etihad Stadium',
    'Etihad',
    'europa',
    2200,
    [180, 900, 2500, 7000, 8750, 10500],
    'Manchester City’s modern high-tempo Premier League fortress.',
  ),
  chance(22),
  stadium(
    23,
    'Old Trafford',
    'Old Trafford',
    'europa',
    2200,
    [180, 900, 2500, 7000, 8750, 10500],
    'Manchester United’s Theatre of Dreams.',
  ),
  stadium(
    24,
    'Anfield',
    'Anfield',
    'europa',
    2400,
    [200, 1000, 3000, 7500, 9250, 11000],
    'Liverpool’s legendary Kop and unforgettable European nights.',
  ),
  media(25, 'Canal+ Foot', 'Canal+ Foot', 'Prime Ligue 1 and Champions League broadcast hub.'),
  stadium(
    26,
    'Stamford Bridge',
    'Stamford Bdg',
    'champions',
    2600,
    [220, 1100, 3300, 8000, 9750, 11500],
    'Chelsea’s West London stronghold under the floodlights.',
  ),
  stadium(
    27,
    'Tottenham Hotspur Stadium',
    'Spurs Bowl',
    'champions',
    2600,
    [220, 1100, 3300, 8000, 9750, 11500],
    'North London’s towering single-tier bowl.',
  ),
  facility(
    28,
    'Carrington Complex',
    'Carrington',
    'Elite Premier League performance lab and academy hub. Rent is 4× the dice roll.',
  ),
  stadium(
    29,
    'Emirates Stadium',
    'Emirates',
    'champions',
    2800,
    [240, 1200, 3600, 8500, 10250, 12000],
    'Arsenal’s North London showcase arena.',
  ),
  {
    id: 30,
    type: 'go-to-jail',
    name: 'Red Card',
    shortName: 'Red Card',
    flavor: 'Sent off! Go directly to the VAR Room. Do not pass Kick-Off.',
  },
  stadium(
    31,
    'Cívitas Metropolitano',
    'Metropolitano',
    'super-league',
    3000,
    [260, 1300, 3900, 9000, 11000, 12750],
    'Atlético Madrid’s fierce, high-intensity La Liga cauldron.',
  ),
  stadium(
    32,
    'Estadio San Mamés',
    'San Mamés',
    'super-league',
    3000,
    [260, 1300, 3900, 9000, 11000, 12750],
    'Athletic Club’s iconic Basque cathedral in Bilbao.',
  ),
  chest(33),
  stadium(
    34,
    'Spotify Camp Nou',
    'Camp Nou',
    'super-league',
    3200,
    [280, 1500, 4500, 10000, 12000, 14000],
    'FC Barcelona’s colossal Catalan colosseum.',
  ),
  media(35, 'ESPN FC Global', 'ESPN FC', 'Worldwide football coverage, breaking news and analysis.'),
  chance(36),
  stadium(
    37,
    'Wembley Stadium',
    'Wembley',
    'icons',
    3500,
    [350, 1750, 5000, 11000, 13000, 15000],
    'The iconic arch — home of English finals and world football history.',
  ),
  {
    id: 38,
    type: 'tax',
    name: 'Agent Fees',
    shortName: 'Agent Fees',
    taxAmount: 1000,
    flavor: 'An agent’s cut for a deal you barely remember making. Pay £1M to the bank.',
  },
  stadium(
    39,
    'Santiago Bernabéu',
    'Bernabéu',
    'icons',
    4000,
    [500, 2000, 6000, 14000, 17000, 20000],
    'Real Madrid’s supreme palace of European football. The crown jewel.',
  ),
];

export const SPACES_BY_ID: Record<number, SpaceDef> = Object.fromEntries(
  BOARD.map((space) => [space.id, space]),
);

export const CORNER_IDS = [0, 10, 20, 30] as const;

export const GROUP_SPACE_IDS: Record<GroupId, number[]> = BOARD.reduce(
  (acc, space) => {
    if (space.group) acc[space.group].push(space.id);
    return acc;
  },
  {
    grassroots: [],
    'league-two': [],
    'league-one': [],
    championship: [],
    europa: [],
    champions: [],
    'super-league': [],
    icons: [],
    media: [],
    facilities: [],
  } as Record<GroupId, number[]>,
);

export function isPropertySpace(space: SpaceDef): boolean {
  return typeof space.price === 'number' && typeof space.group === 'string';
}
