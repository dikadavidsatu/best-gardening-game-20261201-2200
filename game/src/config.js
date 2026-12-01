// config.js — every tunable number for Willowmere, the four-season garden game.
// Crops, seasons, weather, tools, scoring and the day loop all read from here so
// a balance change is one edit, never a hunt through the renderer or the loop.

export const GARDEN = {
  cols: 6,
  rows: 4,
  plotSize: 126,
  gap: 14,
  originX: 227,
  originY: 140,
};

export const YEAR = {
  daysPerSeason: 7,
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  // Season goal: coins the gardener must earn during that season for a bonus.
  seasonGoals: [120, 220, 340, 480],
};

// One crop definition. growDays is days of watered growth to maturity;
// value is the base sale price; season is the season that pays double.
export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', seedCost: 4, growDays: 2, value: 12,
    season: 'Spring', key: '1',
    colours: { sprout: '#7ec850', leaf: '#3f9e3a', bloom: '#ffd23e', stem: '#2f7d2c' },
    blurb: 'A cheerful yellow bloom. Fast, cheap, and loved by bees.',
  },
  starcarrot: {
    id: 'starcarrot', name: 'Star Carrot', seedCost: 5, growDays: 2, value: 14,
    season: 'Summer', key: '2',
    colours: { sprout: '#8fd45a', leaf: '#2e8b3a', bloom: '#ff8c42', stem: '#2f7d2c' },
    blurb: 'Sweet orange roots that glow faintly at dusk.',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', seedCost: 9, growDays: 3, value: 26,
    season: 'Autumn', key: '3',
    colours: { sprout: '#9be36d', leaf: '#3a7d44', bloom: '#b388ff', stem: '#2f7d2c' },
    blurb: 'Violet berries that ripen best under cool autumn moons.',
  },
  goldencorn: {
    id: 'goldencorn', name: 'Golden Corn', seedCost: 12, growDays: 4, value: 34,
    season: 'Summer', key: '4',
    colours: { sprout: '#a5d84f', leaf: '#4a9e2f', bloom: '#f5c542', stem: '#3a8b2a' },
    blurb: 'Tall golden stalks. Slow, thirsty, and worth every drop.',
  },
  emberpumpkin: {
    id: 'emberpumpkin', name: 'Ember Pumpkin', seedCost: 16, growDays: 5, value: 52,
    season: 'Autumn', key: '5',
    colours: { sprout: '#7ec850', leaf: '#2e7d32', bloom: '#ff6b35', stem: '#2f7d2c' },
    blurb: 'A great orange globe that smoulders like banked coals.',
  },
  frostturnip: {
    id: 'frostturnip', name: 'Frost Turnip', seedCost: 8, growDays: 3, value: 24,
    season: 'Winter', key: '6',
    colours: { sprout: '#a8e6a1', leaf: '#5aa469', bloom: '#e8f6ff', stem: '#4a7d5a' },
    blurb: 'Pale roots that sweeten after the first frost.',
  },
};

export const CROP_ORDER = ['sunpetal', 'starcarrot', 'moonberry', 'goldencorn', 'emberpumpkin', 'frostturnip'];

export const TOOLS = {
  plant: { id: 'plant', name: 'Plant seeds', key: 'Q', hint: 'Click a bed to plant the selected seed' },
  water: { id: 'water', name: 'Watering can', key: 'W', hint: 'Click a bed to water it (+40 moisture)' },
  harvest: { id: 'harvest', name: 'Harvest basket', key: 'E', hint: 'Click a glowing mature crop to harvest it' },
  spray: { id: 'spray', name: 'Aphid spray', key: 'R', hint: 'Click a pest-covered bed to clear the aphids' },
  clear: { id: 'clear', name: 'Trowel', key: 'T', hint: 'Click a withered bed to clear it' },
};

export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀', moisture: -25, growth: 1.0, blurb: 'Bright sun. Soil dries fast — water well.' },
  cloudy: { name: 'Cloudy', icon: '☁', moisture: -10, growth: 1.0, blurb: 'Soft grey light. A gentle growing day.' },
  rainy: { name: 'Rainy', icon: '☂', moisture: 45, growth: 1.25, blurb: 'Free rain! Every bed drinks its fill.' },
  storm: { name: 'Storm', icon: '⚡', moisture: 60, growth: 0.75, blurb: 'Wild weather. Rain soaks the beds, but lightning may scorch a crop.' },
};

export const ECONOMY = {
  startCoins: 40,
  energyPerDay: 36,
  costPlant: 1,
  costWater: 1,
  costHarvest: 1,
  costSpray: 1,
  costClear: 1,
  costCompost: 6,
  compostBoost: 1, // +1 growth day credit when composted
  seasonGoalBonus: 40,
  heartRestoreCost: 25,
  startHearts: 3,
  maxHearts: 5,
  witherDays: 2, // mature crop left unharvested this many days withers
  pestChancePerMaturePlot: 0.12,
  priceSwing: 0.3, // daily market prices swing ±30%
};

export const SCORE = {
  perCoinEarned: 1,
  perHarvest: 5,
  perSeasonGoal: 50,
  perHeartLeft: 25,
};

export const PALETTE = {
  skyTop: '#bfe8ff',
  skyBottom: '#eafbe7',
  grass: '#79c25f',
  grassDark: '#5da744',
  soil: '#6b4a2f',
  soilWet: '#4a3220',
  soilDry: '#8a6a45',
  bedEdge: '#4e3421',
  hud: '#fff8e7',
  hudBorder: '#3d2b1f',
  ink: '#2e2118',
  accent: '#e07840',
  gold: '#f5c542',
};
