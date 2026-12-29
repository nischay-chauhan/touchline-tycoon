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
    name: 'Grassroots League',
    shortName: 'Grassroots',
    color: '#9a633f',
    textColor: '#fff7ed',
    size: 2,
    houseCost: 500,
    kind: 'stadium',
  },
  'league-two': {
    id: 'league-two',
    name: 'League Two',
    shortName: 'League Two',
    color: '#7cc8ee',
    textColor: '#082f49',
    size: 3,
    houseCost: 500,
    kind: 'stadium',
  },
  'league-one': {
    id: 'league-one',
    name: 'League One',
    shortName: 'League One',
    color: '#ec5fa4',
    textColor: '#4a0c2c',
    size: 3,
    houseCost: 1000,
    kind: 'stadium',
  },
  championship: {
    id: 'championship',
    name: 'Championship',
    shortName: 'Championship',
    color: '#f28a30',
    textColor: '#3d1b04',
    size: 3,
    houseCost: 1000,
    kind: 'stadium',
  },
  europa: {
    id: 'europa',
    name: 'Europa League',
    shortName: 'Europa',
    color: '#dd3f45',
    textColor: '#fff5f5',
    size: 3,
    houseCost: 1500,
    kind: 'stadium',
  },
  champions: {
    id: 'champions',
    name: 'Champions League',
    shortName: 'Champions',
    color: '#e4b426',
    textColor: '#3b2703',
    size: 3,
    houseCost: 1500,
    kind: 'stadium',
  },
  'super-league': {
    id: 'super-league',
    name: 'Super League',
    shortName: 'Super League',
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
    'Riverside Park',
    'Riverside Park',
    'grassroots',
    600,
    [20, 100, 300, 900, 1600, 2500],
    'A tight old ground with the stands right on top of the pitch.',
  ),
  chest(2),
  stadium(
    3,
    'Ironworks Lane',
    'Ironworks Lane',
    'grassroots',
    600,
    [40, 200, 600, 1800, 3200, 4500],
    'Forged in the industrial heartland, loud on a Saturday afternoon.',
  ),
  {
    id: 4,
    type: 'tax',
    name: 'Financial Fair Play',
    shortName: 'FFP',
    taxAmount: 2000,
    flavor: 'The spending rules have been broken. Pay £2M to the bank.',
  },
  media(5, 'Matchday TV', 'Matchday TV', 'The flagship live broadcast package.'),
  stadium(
    6,
    'Harbour End',
    'Harbour End',
    'league-two',
    1000,
    [60, 300, 900, 2700, 4000, 5500],
    'Sea air, seagulls and a raucous home end.',
  ),
  chance(7),
  stadium(
    8,
    'Cannon Park',
    'Cannon Park',
    'league-two',
    1000,
    [60, 300, 900, 2700, 4000, 5500],
    'A fortress built on discipline and set pieces.',
  ),
  stadium(
    9,
    'East Dock Stadium',
    'East Dock',
    'league-two',
    1200,
    [80, 400, 1000, 3000, 4500, 6000],
    'Container cranes and floodlights frame the docklands skyline.',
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
    'Kingsbridge Arena',
    'Kingsbridge',
    'league-one',
    1400,
    [100, 500, 1500, 4500, 6250, 7500],
    'A riverside arena with a sloping roof and a famous away end.',
  ),
  facility(
    12,
    'Sports Science Lab',
    'Science Lab',
    'Altitude pods and recovery data. Rent is 4× the dice roll.',
  ),
  stadium(
    13,
    'Regent Road',
    'Regent Road',
    'league-one',
    1400,
    [100, 500, 1500, 4500, 6250, 7500],
    'Georgian terraces surround a ground steeped in tradition.',
  ),
  stadium(
    14,
    'Crown Gardens',
    'Crown Gardens',
    'league-one',
    1600,
    [120, 600, 1800, 5000, 7000, 9000],
    'Manicured lawns and a royal box overlooking the halfway line.',
  ),
  media(15, 'Global Streaming', 'Global Stream', 'Every match, every continent, one subscription.'),
  stadium(
    16,
    'Old Foundry Ground',
    'Old Foundry',
    'championship',
    1800,
    [140, 700, 2000, 5500, 7500, 9500],
    'Brick walls, cast-iron turnstiles and generations of noise.',
  ),
  chest(17),
  stadium(
    18,
    'Cotton Mill End',
    'Cotton Mill End',
    'championship',
    1800,
    [140, 700, 2000, 5500, 7500, 9500],
    'A cathedral of the industrial game, reborn for the modern era.',
  ),
  stadium(
    19,
    'Grand Central Park',
    'Grand Central',
    'championship',
    2000,
    [160, 800, 2200, 6000, 8000, 10000],
    'Supporters pour straight off the platforms into the stands.',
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
    'Victoria Road',
    'Victoria Road',
    'europa',
    2200,
    [180, 900, 2500, 7000, 8750, 10500],
    'A proper old-school ground with a wall of noise behind the goal.',
  ),
  chance(22),
  stadium(
    23,
    'Albert Park',
    'Albert Park',
    'europa',
    2200,
    [180, 900, 2500, 7000, 8750, 10500],
    'A jewel of Victorian football architecture.',
  ),
  stadium(
    24,
    'Olympia Field',
    'Olympia Field',
    'europa',
    2400,
    [200, 1000, 3000, 7500, 9250, 11000],
    'European nights here are the stuff of legend.',
  ),
  media(25, 'Matchday Radio', 'Radio', 'The soundtrack of every away day.'),
  stadium(
    26,
    'Palm Bay Stadium',
    'Palm Bay',
    'champions',
    2600,
    [220, 1100, 3300, 8000, 9750, 11500],
    'A sun-drenched bowl where the game is played at full speed.',
  ),
  stadium(
    27,
    'Marina Park',
    'Marina Park',
    'champions',
    2600,
    [220, 1100, 3300, 8000, 9750, 11500],
    'Yachts in the harbour, stars on the pitch.',
  ),
  facility(
    28,
    'Youth Academy',
    'Youth Academy',
    'The next generation trains here. Rent is 4× the dice roll.',
  ),
  stadium(
    29,
    'Sunset Boulevard',
    'Sunset Blvd',
    'champions',
    2800,
    [240, 1200, 3600, 8500, 10250, 12000],
    'Glittering lights, celebrity rows and a pitch like a stage.',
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
    'Champions Way',
    'Champions Way',
    'super-league',
    3000,
    [260, 1300, 3900, 9000, 11000, 12750],
    'A sweeping modern arena built for the biggest occasions.',
  ),
  stadium(
    32,
    'Hillsborough Park',
    'Hillsborough',
    'super-league',
    3000,
    [260, 1300, 3900, 9000, 11000, 12750],
    'A towering kop that shakes when the old anthem plays.',
  ),
  chest(33),
  stadium(
    34,
    'Continental Arena',
    'Continental',
    'super-league',
    3200,
    [280, 1500, 4500, 10000, 12000, 14000],
    'A spaceship of a stadium, glowing on the skyline.',
  ),
  media(35, 'Sports Wire', 'Sports Wire', 'Breaking news, Rumours and exclusive interviews.'),
  chance(36),
  stadium(
    37,
    'Stade Lumière',
    'Stade Lumière',
    'icons',
    3500,
    [350, 1750, 5000, 11000, 13000, 15000],
    'The City of Light’s grandest stage.',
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
    'The Colosseum',
    'The Colosseum',
    'icons',
    4000,
    [500, 2000, 6000, 14000, 17000, 20000],
    'The greatest stage in world football. Every kid dreams of playing here.',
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
