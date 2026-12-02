// Kebun Pelangi: every number the garden runs on. One place, so tuning the game
// never means hunting through the drawing or the rules.
export const VIEW = { width: 1280, height: 720 };

// The garden: 6 columns by 4 rows of beds on the left, a panel on the right.
export const GARDEN = {
  x: 28,
  y: 96,
  cols: 6,
  rows: 4,
  plot: 138,
  gap: 10,
  plotHeight: 112,
};

export const SEASONS = [
  { id: 'semi', name: 'Musim Semi', short: 'Semi', color: '#7ec850', light: '#e8f7d8', days: 7 },
  { id: 'panas', name: 'Musim Panas', short: 'Panas', color: '#f2a93b', light: '#fdeecd', days: 7 },
  { id: 'gugur', name: 'Musim Gugur', short: 'Gugur', color: '#d97b2f', light: '#fbe3c8', days: 7 },
  { id: 'dingin', name: 'Musim Dingin', short: 'Dingin', color: '#7fb3d5', light: '#dceefb', days: 7 },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 28
export const GOAL_COINS = 600;
export const START_COINS = 45;

// A crop: how long it takes, what it costs, what it sells for, and which season
// loves it (selling in its favourite season pays double — the hold-or-sell choice).
export const CROPS = [
  {
    id: 'wortel', name: 'Wortel', color: '#e8722a', leaf: '#4c9a3f',
    growDays: 2, seedPrice: 4, sellPrice: 7, favourite: 'semi', blurb: 'Cepat panen',
  },
  {
    id: 'tomat', name: 'Tomat', color: '#d9382b', leaf: '#3f8f3a',
    growDays: 3, seedPrice: 6, sellPrice: 12, favourite: 'panas', blurb: 'Buah merah',
  },
  {
    id: 'cabai', name: 'Cabai', color: '#c22e2e', leaf: '#2f7d32',
    growDays: 4, seedPrice: 8, sellPrice: 16, favourite: 'panas', blurb: 'Pedas!',
  },
  {
    id: 'jagung', name: 'Jagung', color: '#f2c230', leaf: '#5a9e3d',
    growDays: 5, seedPrice: 10, sellPrice: 22, favourite: 'gugur', blurb: 'Tongkol emas',
  },
  {
    id: 'labu', name: 'Labu', color: '#e8873a', leaf: '#4c8a3f',
    growDays: 6, seedPrice: 13, sellPrice: 30, favourite: 'gugur', blurb: 'Raksasa kebun',
  },
];

// Growth stages a crop is drawn in: 0 seed, 1 sprout, 2 bush, 3 flowering, 4 ripe.
export const STAGE_NAMES = ['Benih', 'Tunas', 'Tumbuh', 'Berbunga', 'Siap panen'];
export const MAX_MOISTURE = 2;
export const DRY_DAYS_TO_WILT = 2;
export const WILTED_DAYS_TO_DIE = 2;

export const TOOLS = {
  can: { id: 'can', name: 'Penyiram', key: 'Q' },
  glove: { id: 'glove', name: 'Sarung Panen', key: 'E' },
  shovel: { id: 'shovel', name: 'Sekop', key: 'X' },
};

// Keys: 1-5 pick a seed, Q/E/X pick a tool, Space ends the day, J sells the basket.
export const KEYS = {
  endDay: ' ',
  sell: 'j',
  pause: 'p',
  mute: 'm',
  restart: 'r',
};

export const STEP = 1 / 60;
export const BEST_KEY = 'kebun-pelangi-best-coins';
