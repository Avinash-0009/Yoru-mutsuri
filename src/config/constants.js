export const GAME_CONFIG = {
  width: 960,
  height: 540,
  backgroundColor: '#0c1124',
};

export const WORLD = {
  width: 2240,
  height: 1560,
  tileSize: 48,
};

export const PLAYER_CONFIG = {
  speed: 220,
  bodyWidth: 22,
  bodyHeight: 16,
  bodyOffsetX: 13,
  bodyOffsetY: 30,
  spawnX: 1120,
  spawnY: 1320,
};

export const PALETTE = {
  nightSky: '#0c1124',
  grassBase: '#1b2b27',
  grassDark: '#162420',
  grassLight: '#243a33',
  stoneBase: '#4c4e64',
  stoneLight: '#666982',
  stoneDark: '#35374a',
  waterDeep: '#0d1d38',
  waterMid: '#163058',
  waterHighlight: '#356091',
  toriiRed: '#cf342d',
  toriiHighlight: '#f05a48',
  toriiDark: '#871d1a',
  lanternRed: '#e83d30',
  lanternWarm: '#ffbe6b',
  sakuraDark: '#8e3d64',
  sakuraMid: '#d976a1',
  sakuraLight: '#f8bdd6',
  gold: '#ffd470',
};

export const CHARMS = [
  {
    id: 'koi',
    name: 'Koi Charm',
    jp: '鯉',
    source: 'Goldfish Catching (Kingyo Sukui)',
    hint: 'Score 40+ pts at Goldfish Stall (West).',
    color: '#ff8a5b',
  },
  {
    id: 'yumi',
    name: 'Yumi Charm',
    jp: '弓',
    source: 'Shooting Gallery (Shateki)',
    hint: 'Score 60+ pts at Shooting Stall (West).',
    color: '#ff5d6c',
  },
  {
    id: 'nori',
    name: 'Nori Charm',
    jp: '味',
    source: 'Yatai Food Stall',
    hint: 'Serve 4+ orders at Food Stall (East).',
    color: '#63d69b',
  },
  {
    id: 'hoshi',
    name: 'Hoshi Charm',
    jp: '星',
    source: 'Tanabata Wish Tree',
    hint: 'Hang a wish on Wish Tree (East).',
    color: '#7cc6fe',
  },
  {
    id: 'kagura',
    name: 'Kagura Charm',
    jp: '神',
    source: 'Grand Shrine Offering',
    hint: 'Offer 50 coins at Grand Shrine (North).',
    color: '#ffd470',
  },
];

export const TOTAL_CHARMS = CHARMS.length;
export const SHRINE_OFFERING_COST = 50;

export const FOOD_MENU = [
  { id: 'takoyaki', name: 'Takoyaki', jp: 'たこ焼き', color: '#e69f5c', emoji: '🐙' },
  { id: 'ramen', name: 'Ramen', jp: 'ラーメン', color: '#f2c166', emoji: '🍜' },
  { id: 'taiyaki', name: 'Taiyaki', jp: 'たい焼き', color: '#d48c46', emoji: '🐟' },
  { id: 'kakigori', name: 'Kakigori', jp: 'かき氷', color: '#78d2f5', emoji: '🍧' },
  { id: 'dango', name: 'Dango', jp: '団子', color: '#f5a3bf', emoji: '🍡' },
  { id: 'okonomiyaki', name: 'Okonomiyaki', jp: 'お好み焼き', color: '#c96f4a', emoji: '🥞' },
];

export const DEPTH = {
  ground: 0,
  lightPool: 5,
  shadow: 8,
  propBase: 10,
  actors: 20,
  overhead: 9000,
  particles: 9500,
  prompt: 9700,
};
