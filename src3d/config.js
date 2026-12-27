export const RENDER_CONFIG = {
  maxWidth: 1280,
  maxHeight: 720,
  maxPixelRatio: 1.5, // Tuned for M1 8GB integrated GPU
  fov: 52,
  near: 0.2,
  far: 180,
};

export const WORLD_BOUNDS = {
  minX: -28,
  maxX: 34.4,
  minZ: -54,
  maxZ: 22,
};

export const PLAYER_CONFIG = {
  radius: 0.45,
  walkSpeed: 6.2,
  sprintSpeed: 9.2,
  turnSpeed: 10.5,
  spawnX: 0,
  spawnZ: 14,
};

export const CAMERA_CONFIG = {
  distance: 9.2,
  minDistance: 3.8,
  maxDistance: 16.5,
  heightOffset: 1.95,
  pitch: 0.28,
  minPitch: 0.06,
  maxPitch: 1.18,
  mouseSensitivity: 0.0052,
  touchSensitivity: 0.0065,
  zoomStep: 0.009,
  followLerp: 9.0,
  orbitLerp: 14.0,
  zoomLerp: 11.0,
  wallPullInLerp: 22.0,
  wallEaseOutLerp: 6.5,
  minGroundClearance: 0.95,
};

export const PALETTE = {
  skyTop: 0x0f2f3f,
  skyHorizon: 0x266370,
  fog: 0x1b4554,
  grass: 0x1b2b25,
  stone: 0x52566e,
  stoneAlt: 0x45495f,
  curb: 0x383b4e,
  woodDark: 0x3b261f,
  woodMid: 0x5a392c,
  woodWarm: 0x7c4e39,
  plaster: 0xdccbb0,
  roofBlue: 0x1f2f63,
  roofCharcoal: 0x26293a,
  roofCrimson: 0x6b252c,
  toriiRed: 0xcf342d,
  lanternRed: 0xe84234,
  lanternAmber: 0xffb357,
  shojiGlow: 0xffd584,
  sakuraPink: 0xf4a6c6,
  sakuraDeep: 0xc76996,
  pineGreen: 0x1f3d33,
};

export const CHARMS = [
  { id: 'koi', name: 'Koi Charm', jp: '鯉', hint: 'Score 40+ at Goldfish Stall (West Street)', color: '#ff8a5b' },
  { id: 'yumi', name: 'Yumi Charm', jp: '弓', hint: 'Score 60+ at Shooting Gallery (West Street)', color: '#ff5d6c' },
  { id: 'nori', name: 'Nori Charm', jp: '味', hint: 'Serve 4+ dishes at Food Stall (East Street)', color: '#63d69b' },
  { id: 'hoshi', name: 'Hoshi Charm', jp: '星', hint: 'Hang a wish at Seaside Wish Tree (East Sea)', color: '#7cc6fe' },
  { id: 'kagura', name: 'Kagura Charm', jp: '神', hint: 'Offer 50 coins at Grand Shrine (North)', color: '#ffd470' },
];

export const SHRINE_OFFERING_COST = 50;

export const FOOD_MENU_3D = [
  { id: 'takoyaki', name: 'Takoyaki', jp: 'たこ焼き', color: 0xd98a45, accent: 0x6b3e1d, plateColor: 0xf2e4cc, key: '1' },
  { id: 'ramen', name: 'Ramen', jp: 'ラーメン', color: 0xf2c15a, accent: 0xd94b3b, plateColor: 0x262938, key: '2' },
  { id: 'taiyaki', name: 'Taiyaki', jp: 'たい焼き', color: 0xcf803c, accent: 0x6e3a1f, plateColor: 0xefe8d8, key: '3' },
  { id: 'kakigori', name: 'Kakigori', jp: 'かき氷', color: 0x70d4ff, accent: 0xff7da4, plateColor: 0xe6f7ff, key: '4' },
  { id: 'dango', name: 'Dango', jp: '団子', color: 0xf5a6c2, accent: 0x79d48b, plateColor: 0x5c3c2a, key: '5' },
  { id: 'okonomiyaki', name: 'Okonomiyaki', jp: 'お好み焼き', color: 0xc26c42, accent: 0x5a8c42, plateColor: 0x3b2a22, key: '6' },
];

export const SHOP_ITEMS = [
  {
    id: 'fox-mask',
    name: 'Kitsune Fox Mask',
    icon: '🦊',
    price: 35,
    desc: 'Painted shrine fox mask worn on the side of your head.',
  },
  {
    id: 'sakura-pin',
    name: 'Sakura Hairpin',
    icon: '🌸',
    price: 25,
    desc: 'Glowing pink blossom ornament pinned into your hair.',
  },
  {
    id: 'uchiwa-fan',
    name: 'Festival Uchiwa Fan',
    icon: '🪭',
    price: 30,
    desc: 'Round crimson paper fan carried in your right hand.',
  },
  {
    id: 'gold-obi',
    name: 'Golden Obi Trim',
    icon: '✨',
    price: 40,
    desc: 'Shimmering golden silk ribbon wrapping your yukata sash.',
  },
  {
    id: 'mini-lantern',
    name: 'Spirit Mini Lantern',
    icon: '🏮',
    price: 55,
    desc: 'Warm floating chochin lantern bobbing beside your shoulder.',
  },
];

export const HIDDEN_COLLECTIBLES = [
  {
    id: 'crane',
    name: 'Jade Origami Crane',
    icon: '🕊️',
    color: 0x5de6a5,
    x: -23.0,
    z: -30.0,
    desc: 'Folded with emerald festival paper at the west alley corner.',
  },
  {
    id: 'furin',
    name: 'Crimson Wind Chime',
    icon: '🎐',
    color: 0xff6b78,
    x: -17.5,
    z: 5.5,
    desc: 'A glass fūrin hidden behind the West Machiya Inn blossoms.',
  },
  {
    id: 'chasen',
    name: 'Golden Tea Whisk',
    icon: '🍵',
    color: 0xffd470,
    x: -19.2,
    z: -37.2,
    desc: 'Artisan bamboo whisk left beside the North-West Tea House.',
  },
  {
    id: 'shell',
    name: 'Moonlit Sea Shell',
    icon: '🐚',
    color: 0x8ce2ff,
    x: 23.8,
    z: 6.5,
    desc: 'A shimmering pearl shell tucked along the south boardwalk.',
  },
  {
    id: 'torii-charm',
    name: 'Mini Shrine Keychain',
    icon: '⛩️',
    color: 0xff8866,
    x: 19.6,
    z: -38.0,
    desc: 'A tiny carved torii charm hidden behind the coastal house.',
  },
];

export const QUEST_DEFS = [
  {
    id: 'q-goldfish',
    npc: 'Aoi',
    title: 'Golden Scoop',
    desc: 'Score 40+ points in Goldfish Catching (West Street).',
    rewardCoins: 30,
    rewardItem: { id: 'k-fish', name: 'Glass Fish Token', icon: '🐠', desc: 'A tiny blown-glass koi gifted by Aoi.' },
    goal: 1,
  },
  {
    id: 'q-shooting',
    npc: 'Kenji',
    title: 'Festival Sharpshooter',
    desc: 'Score 60+ points at the Shooting Gallery (West Street).',
    rewardCoins: 35,
    rewardItem: { id: 'k-daruma', name: 'Lucky Daruma', icon: '🪆', desc: 'Painted red daruma won for sharp aim.' },
    goal: 1,
  },
  {
    id: 'q-food',
    npc: 'Ren',
    title: 'Warm Yatai Kitchen',
    desc: 'Serve 4+ orders in the Food Stall Challenge (East Street).',
    rewardCoins: 30,
    rewardItem: { id: 'k-ramen', name: 'Festival Chopsticks', icon: '🥢', desc: 'Lacquered chopsticks gifted by Ren.' },
    goal: 1,
  },
  {
    id: 'q-relics',
    npc: 'Hana (Guide)',
    title: 'Hidden Festival Relics',
    desc: 'Discover 3 hidden collectibles tucked around the village.',
    rewardCoins: 45,
    rewardItem: { id: 'k-compass', name: 'Starlight Compass', icon: '🧭', desc: 'Points toward the brightest summer lanterns.' },
    goal: 3,
  },
  {
    id: 'q-sea',
    npc: 'Yuki',
    title: 'Wish by the Waves',
    desc: 'Tie a wish at the Seaside Wish Tree and visit the Fireworks Pier.',
    rewardCoins: 40,
    rewardItem: { id: 'k-ribbon', name: 'Ocean Breeze Ribbon', icon: '🎀', desc: 'A silky blue ribbon scented with sea salt.' },
    goal: 2,
  },
];
