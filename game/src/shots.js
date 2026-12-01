// shots.js — deterministic scenes for the entry's screenshots. A shot is picked
// with ?shot=<name>&seed=<n> in the page URL: it builds a fixed garden state
// (same seed, same beds every time) and parks the watering can over a bed,
// so the screenshots are real renders of this game's own code, replayable
// by anyone who opens the same URL. The game itself never depends on shots.

import { CROPS, CROP_ORDER } from './config.js';
import { mulberry32 } from './world.js';

// A small plan language: each entry is [cropId, stage, moisture, pest?].
const SCENES = {
  // Cover: a lush mid-Spring garden, crops at every stage, can in hand.
  cover: {
    day: 4, seasonIndex: 0, coins: 86, score: 214, energy: 14, hearts: 4,
    weather: 'sunny',
    beds: [
      ['sunpetal', 4, 80], ['starcarrot', 3, 60], ['moonberry', 2, 45], ['goldencorn', 3, 70], ['emberpumpkin', 1, 50], ['frostturnip', 2, 40],
      ['starcarrot', 4, 85], ['sunpetal', 2, 55], ['goldencorn', 4, 90, true], ['moonberry', 3, 65], ['sunpetal', 3, 50], ['emberpumpkin', 2, 45],
      ['moonberry', 4, 75], ['frostturnip', 3, 60], ['sunpetal', 1, 40], ['starcarrot', 2, 55], ['goldencorn', 2, 50], ['moonberry', 1, 35],
      ['emberpumpkin', 3, 65], ['sunpetal', 4, 80], ['frostturnip', 4, 70], ['starcarrot', 1, 45], ['moonberry', 3, 60], ['sunpetal', 2, 50],
    ],
    basket: { sunpetal: 3, starcarrot: 2, moonberry: 1 },
    log: ['Aphids found the Golden Corn! Spray them before tomorrow.', 'Harvested a Sunpetal — it is in your basket.', 'Moonberry is ripe and ready to pick!'],
    canAt: { col: 2, row: 1 },
  },
  // Planting: early Spring morning, fresh beds, seeds going in.
  plant: {
    day: 1, seasonIndex: 0, coins: 40, score: 12, energy: 20, hearts: 3,
    weather: 'cloudy',
    beds: [
      ['sunpetal', 1, 45], ['starcarrot', 1, 45], ['moonberry', 1, 50], ['goldencorn', 1, 45], null, null,
      ['sunpetal', 2, 55], ['starcarrot', 2, 55], ['moonberry', 1, 45], null, null, null,
      ['frostturnip', 1, 40], ['sunpetal', 1, 45], null, null, null, null,
      null, null, null, null, null, null,
    ],
    basket: {},
    log: ['Welcome to Willowmere! Plant seeds, water them, harvest before they wither.', 'Planted Sunpetal. Water it to help it grow.'],
    canAt: { col: 2, row: 0 },
    tool: 'plant',
  },
  // Harvest: late Summer, baskets full, ripe crops glowing.
  harvest: {
    day: 6, seasonIndex: 1, coins: 148, score: 486, energy: 9, hearts: 5,
    weather: 'sunny',
    beds: [
      ['goldencorn', 4, 85], ['starcarrot', 4, 80], ['sunpetal', 4, 75], ['emberpumpkin', 3, 70], ['moonberry', 4, 85], ['goldencorn', 4, 90],
      ['sunpetal', 4, 80], ['starcarrot', 4, 85], ['goldencorn', 3, 65], ['sunpetal', 3, 60], ['moonberry', 4, 80], ['emberpumpkin', 4, 85],
      ['starcarrot', 3, 70], ['goldencorn', 4, 85], ['sunpetal', 4, 80], ['moonberry', 3, 65], ['starcarrot', 4, 80], ['goldencorn', 2, 55],
      ['emberpumpkin', 4, 90], ['sunpetal', 4, 75], ['moonberry', 4, 85], ['goldencorn', 4, 80], ['starcarrot', 4, 75], ['sunpetal', 3, 60],
    ],
    basket: { goldencorn: 4, starcarrot: 5, sunpetal: 6, moonberry: 2 },
    log: ['Sold 9 harvests at the market for 212 coins!', 'Golden Corn is ripe and ready to pick!', 'Season goal met — Summer paid off!'],
    canAt: { col: 4, row: 1 },
    tool: 'harvest',
  },
  // End of the year: the final score screen over a Winter garden.
  end: {
    day: 7, seasonIndex: 3, coins: 320, score: 1240, energy: 0, hearts: 3,
    earnedTotal: 980,
    weather: 'cloudy',
    beds: [
      ['frostturnip', 4, 60], ['frostturnip', 3, 55], null, null, ['frostturnip', 2, 50], null,
      null, ['frostturnip', 4, 65], null, null, null, null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
    ],
    basket: {},
    log: ['The year is done. The garden rests until spring.'],
    over: true, won: true, overReason: 'A year of good harvests — Willowmere blooms!',
    canAt: null,
  },
};

export function applyShot(state, name, seed) {
  const scene = SCENES[name];
  if (!scene) return false;
  const rng = mulberry32(seed || 1);
  state.phase = 'play';
  state.day = scene.day;
  state.seasonIndex = scene.seasonIndex;
  state.yearDay = scene.seasonIndex * 7 + scene.day;
  state.coins = scene.coins;
  state.score = scene.score;
  state.energy = scene.energy;
  state.hearts = scene.hearts;
  state.weather = scene.weather;
  state.forecast = ['rainy', 'sunny', 'cloudy'];
  state.basket = { ...scene.basket };
  state.log = [...scene.log];
  state.earnedThisSeason = Math.min(scene.coins, 180);
  if (scene.earnedTotal !== undefined) state.earnedTotal = scene.earnedTotal;
  state.harvests = 24;
  state.planted = 38;
  state.watered = 41;
  state.pestsCleared = 6;
  state.seasonGoalsMet = scene.seasonIndex;
  state.selectedTool = scene.tool || 'water';
  state.selectedSeed = 'sunpetal';

  scene.beds.forEach((bed, i) => {
    const plot = state.plots[i];
    if (!bed) {
      plot.crop = null; plot.stage = 0; plot.growth = 0; plot.moisture = 45;
      plot.composted = false; plot.pest = false; plot.matureDays = 0;
      return;
    }
    const [cropId, stage, moisture, pest] = bed;
    const crop = CROPS[cropId];
    plot.crop = cropId;
    plot.stage = stage;
    plot.growth = stage * (crop.growDays / 3);
    plot.moisture = moisture;
    plot.composted = rng() < 0.25 && stage >= 2;
    plot.pest = Boolean(pest);
    plot.matureDays = stage === 4 ? 1 : 0;
    plot.sparkle = stage === 4 ? 1 : 0;
  });

  if (scene.over) {
    state.over = true;
    state.won = scene.won;
    state.overReason = scene.overReason;
    state.bestScore = Math.max(state.bestScore, state.score);
  }
  return scene.canAt || null;
}

export function shotNames() {
  return Object.keys(SCENES);
}
