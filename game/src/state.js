// state.js — the whole game state for Willowmere: garden beds, inventory,
// calendar, coins, hearts, energy, score and the day loop's bookkeeping.
// Pure data plus small helpers; nothing here touches the canvas or the DOM.

import { CROPS, CROP_ORDER, ECONOMY, GARDEN, YEAR } from './config.js';

export function makeEmptyPlot() {
  return {
    crop: null,        // crop id or null
    stage: 0,          // 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature
    growth: 0,         // fractional progress toward the next stage
    moisture: 45,      // 0..100, watered soil grows
    composted: false,  // composted beds grow one day faster
    pest: false,       // aphids on this bed
    matureDays: 0,     // days spent mature and unharvested (wither clock)
    sparkle: 0,        // harvest-ready shimmer timer
  };
}

export function newGame(seed = 1) {
  const plots = [];
  for (let i = 0; i < GARDEN.cols * GARDEN.rows; i++) plots.push(makeEmptyPlot());
  return {
    seed,
    day: 1,                 // day within the season (1..7)
    seasonIndex: 0,         // 0 Spring .. 3 Winter
    yearDay: 1,             // absolute day 1..28
    coins: ECONOMY.startCoins,
    score: 0,
    earnedThisSeason: 0,
    earnedTotal: 0,
    hearts: ECONOMY.startHearts,
    energy: ECONOMY.energyPerDay,
    plots,
    basket: {},             // crop id -> harvested count waiting to sell
    sold: {},               // crop id -> total sold (lifetime)
    selectedSeed: 'sunpetal',
    selectedTool: 'plant',
    weather: 'sunny',
    forecast: ['sunny', 'cloudy', 'rainy'],
    prices: defaultPrices(),
    seasonGoalsMet: 0,
    harvests: 0,
    planted: 0,
    watered: 0,
    pestsCleared: 0,
    bestScore: loadBestScore(),
    over: false,
    won: false,
    overReason: '',
    phase: 'title', // 'title' | 'play' | 'summary'
    paused: false,
    log: ['Welcome to Willowmere! Plant seeds, water them, harvest before they wither.'],
    daySummary: null,
  };
}

export function defaultPrices() {
  const prices = {};
  for (const id of CROP_ORDER) prices[id] = CROPS[id].value;
  return prices;
}

export function seasonName(state) {
  return YEAR.seasons[state.seasonIndex];
}

export function seasonDayCount(state) {
  return YEAR.daysPerSeason;
}

export function isLastDayOfYear(state) {
  return state.seasonIndex === 3 && state.day === YEAR.daysPerSeason;
}

export function seasonGoal(state) {
  return YEAR.seasonGoals[state.seasonIndex];
}

export function seasonProgress(state) {
  return state.earnedThisSeason / seasonGoal(state);
}

export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(state) {
  let total = 0;
  for (const [id, count] of Object.entries(state.basket)) {
    total += count * state.prices[id];
  }
  return total;
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= GARDEN.cols || row < 0 || row >= GARDEN.rows) return null;
  return state.plots[row * GARDEN.cols + col];
}

export function plotIndex(col, row) {
  return row * GARDEN.cols + col;
}

export function plotColRow(index) {
  return { col: index % GARDEN.cols, row: Math.floor(index / GARDEN.cols) };
}

export function stageName(plot) {
  if (!plot.crop) return 'Empty bed';
  return ['Empty', 'Seed', 'Sprout', 'Growing', 'Mature'][plot.stage];
}

export function isMature(plot) {
  return plot.crop !== null && plot.stage === 4;
}

export function isWithered(plot) {
  return plot.crop !== null && plot.stage === 5;
}

export function canPlant(plot) {
  return plot.crop === null;
}

export function canWater(plot) {
  return plot.crop !== null && !isWithered(plot) && plot.moisture < 100;
}

export function canHarvest(plot) {
  return isMature(plot) && !plot.pest;
}

export function canSpray(plot) {
  return plot.pest;
}

export function canClear(plot) {
  return isWithered(plot);
}

export function addLog(state, message) {
  state.log.unshift(message);
  if (state.log.length > 5) state.log.length = 5;
}

export function addScore(state, points) {
  state.score += points;
}

export function earnCoins(state, amount, why) {
  state.coins += amount;
  state.earnedTotal += amount;
  state.earnedThisSeason += amount;
  addScore(state, amount * 1);
  if (why) addLog(state, why);
}

const BEST_KEY = 'willowmere-best-score';

export function loadBestScore() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = raw === null ? 0 : parseInt(raw, 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage may be unavailable (hosted sandbox): best score is a bonus, not a rule.
  }
}

export function finaliseScore(state) {
  state.score += state.hearts * 25;
  state.score += state.seasonGoalsMet * 50;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    saveBestScore(state.score);
  }
  return state.score;
}
