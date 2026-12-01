// world.js — the living garden: a seeded random stream, the weather roll,
// the day-end growth step, pests, withering, the market and season changes.
// All randomness flows through mulberry32 so a screenshot seed replays exactly.

import { CROPS, ECONOMY, WEATHER, YEAR } from './config.js';
import {
  addLog, addScore, basketCount, defaultPrices, earnCoins, finaliseScore,
  isLastDayOfYear, isMature, isWithered, plotAt, seasonGoal, seasonName,
} from './state.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickWeighted(rng, entries) {
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = rng() * total;
  for (const [value, w] of entries) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function rollWeather(rng, season) {
  // Rain is likelier in Spring and Autumn; storms are rare everywhere.
  const table = {
    Spring: [['sunny', 3], ['cloudy', 3], ['rainy', 4], ['storm', 1]],
    Summer: [['sunny', 6], ['cloudy', 3], ['rainy', 2], ['storm', 1]],
    Autumn: [['sunny', 2], ['cloudy', 4], ['rainy', 4], ['storm', 1]],
    Winter: [['sunny', 3], ['cloudy', 4], ['rainy', 2], ['storm', 1]],
  }[season];
  return pickWeighted(rng, table);
}

export function rollForecast(state, rng) {
  const out = [];
  for (let i = 0; i < 3; i++) out.push(rollWeather(rng, seasonName(state)));
  return out;
}

export function rollPrices(state, rng) {
  const prices = {};
  for (const [id, crop] of Object.entries(CROPS)) {
    const swing = 1 + (rng() * 2 - 1) * ECONOMY.priceSwing;
    const seasonal = crop.season === seasonName(state) ? 1.25 : 1;
    prices[id] = Math.max(2, Math.round(crop.value * swing * seasonal));
  }
  return prices;
}

// One growth step for a single plot at day end. Returns a short event string.
export function growPlot(plot, weather, rng) {
  if (!plot.crop || isWithered(plot)) return null;
  const crop = CROPS[plot.crop];
  const w = WEATHER[weather];

  // Water first: rain soaks, sun dries.
  plot.moisture = Math.max(0, Math.min(100, plot.moisture + w.moisture));

  if (plot.pest) {
    // Aphids eat the crop's progress while they stay.
    plot.growth = Math.max(0, plot.growth - 0.5);
    return null;
  }

  const watered = plot.moisture >= 30;
  const rate = (watered ? 1 : 0.4) * w.growth * (plot.composted ? 1.5 : 1);
  plot.growth += rate;

  // Stage thresholds: seed -> sprout -> growing -> mature over growDays.
  const perStage = crop.growDays / 3;
  const stage = Math.min(4, 1 + Math.floor(plot.growth / perStage));
  const grew = stage > plot.stage;
  plot.stage = stage;
  if (plot.stage === 4) {
    plot.sparkle = 1;
    plot.matureDays += 1;
    if (plot.matureDays > ECONOMY.witherDays) {
      plot.stage = 5; // withered
      return `${crop.name} withered on the vine.`;
    }
    return grew ? `${crop.name} is ripe and ready to pick!` : null;
  }
  return grew ? `${crop.name} grew a little taller.` : null;
}

export function endDay(state, rng) {
  const events = [];
  const weather = state.weather;
  const w = WEATHER[weather];

  // Grow every bed first.
  for (const plot of state.plots) {
    const ev = growPlot(plot, weather, rng);
    if (ev) events.push(ev);
  }

  // Aphids left untreated from an earlier day eat the crop overnight and
  // cost the garden a heart. (Pests that appear tonight can still be
  // sprayed tomorrow — the player always gets one day to react.)
  let pestDamage = 0;
  for (const plot of state.plots) {
    if (plot.pest) {
      pestDamage += 1;
      plot.crop = null; plot.stage = 0; plot.growth = 0; plot.pest = false;
    }
  }
  if (pestDamage > 0) {
    state.hearts = Math.max(0, state.hearts - 1);
    events.push(`Aphids ruined ${pestDamage} bed${pestDamage > 1 ? 's' : ''} overnight — the garden lost a heart.`);
    addLog(state, 'The aphids ate through the night. Spray them the same day!');
  }

  // Fresh pests settle on mature crops tonight.
  for (const plot of state.plots) {
    if (isMature(plot) && !plot.pest && rng() < ECONOMY.pestChancePerMaturePlot) {
      plot.pest = true;
      events.push(`Aphids found the ${CROPS[plot.crop].name}! Spray them before tomorrow.`);
    }
  }

  // A storm may scorch one random planted bed.
  if (weather === 'storm') {
    const planted = state.plots.filter((p) => p.crop && !isWithered(p));
    if (planted.length > 0 && rng() < 0.5) {
      const victim = planted[Math.floor(rng() * planted.length)];
      const name = CROPS[victim.crop].name;
      victim.crop = null; victim.stage = 0; victim.growth = 0; victim.pest = false;
      events.push(`Lightning scorched a ${name}!`);
    }
  }

  // Season goal check at the season's last day.
  const lastDayOfSeason = state.day === YEAR.daysPerSeason;
  if (lastDayOfSeason) {
    if (state.earnedThisSeason >= seasonGoal(state)) {
      state.seasonGoalsMet += 1;
      earnCoins(state, ECONOMY.seasonGoalBonus, `Season goal met! +${ECONOMY.seasonGoalBonus} coins bonus.`);
      addScore(state, 50);
      events.push(`Season goal met — ${seasonName(state)} paid off!`);
    } else {
      events.push(`Season goal missed (${state.earnedThisSeason}/${seasonGoal(state)} coins).`);
    }
  }

  // Advance the calendar.
  state.daySummary = {
    weather,
    events: events.slice(0, 4),
    earned: state.earnedThisSeason,
    goal: seasonGoal(state),
    goalMet: lastDayOfSeason && state.earnedThisSeason >= seasonGoal(state),
  };

  if (isLastDayOfYear(state)) {
    state.over = true;
    state.won = state.seasonGoalsMet >= 3;
    state.overReason = state.won
      ? 'A year of good harvests — Willowmere blooms!'
      : 'The year is done. The garden rests until spring.';
    finaliseScore(state);
    return state.daySummary;
  }

  if (state.day === YEAR.daysPerSeason) {
    state.day = 1;
    state.seasonIndex = (state.seasonIndex + 1) % 4;
    state.earnedThisSeason = 0;
    addLog(state, `${seasonName(state)} has arrived. New season, new chances.`);
  } else {
    state.day += 1;
  }
  state.yearDay += 1;
  state.energy = ECONOMY.energyPerDay;
  state.weather = state.forecast[0];
  state.forecast = rollForecast(state, rng);
  state.prices = rollPrices(state, rng);

  if (state.hearts <= 0) {
    state.over = true;
    state.won = false;
    state.overReason = 'The garden lost its last heart. The beds go quiet.';
    finaliseScore(state);
  }
  return state.daySummary;
}

// ---- Player actions: each costs energy and returns true when it did something.

export function spendEnergy(state, cost) {
  if (state.energy < cost) {
    addLog(state, 'Out of energy for today — end the day to rest.');
    return false;
  }
  state.energy -= cost;
  return true;
}

export function plantSeed(state, col, row, rng) {
  const plot = plotAt(state, col, row);
  if (!plot || plot.crop) return false;
  const crop = CROPS[state.selectedSeed];
  if (state.coins < crop.seedCost) {
    addLog(state, `Not enough coins for ${crop.name} seeds (need ${crop.seedCost}).`);
    return false;
  }
  if (!spendEnergy(state, ECONOMY.costPlant)) return false;
  state.coins -= crop.seedCost;
  plot.crop = crop.id;
  plot.stage = 1;
  plot.growth = 0;
  plot.moisture = 45;
  plot.composted = false;
  plot.pest = false;
  plot.matureDays = 0;
  state.planted += 1;
  addScore(state, 2);
  addLog(state, `Planted ${crop.name}. Water it to help it grow.`);
  return true;
}

export function waterPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.crop || isWithered(plot)) return false;
  if (plot.moisture >= 100) {
    addLog(state, 'That bed is already soaked.');
    return false;
  }
  if (!spendEnergy(state, ECONOMY.costWater)) return false;
  plot.moisture = Math.min(100, plot.moisture + 40);
  state.watered += 1;
  addScore(state, 1);
  return true;
}

export function harvestPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !isMature(plot) || plot.pest) return false;
  if (!spendEnergy(state, ECONOMY.costHarvest)) return false;
  const crop = CROPS[plot.crop];
  state.basket[plot.crop] = (state.basket[plot.crop] || 0) + 1;
  state.harvests += 1;
  addScore(state, 5);
  addLog(state, `Harvested a ${crop.name} — it is in your basket. Sell it from the market!`);
  plot.crop = null; plot.stage = 0; plot.growth = 0; plot.moisture = 45;
  plot.composted = false; plot.pest = false; plot.matureDays = 0;
  return true;
}

export function sprayPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.pest) return false;
  if (!spendEnergy(state, ECONOMY.costSpray)) return false;
  plot.pest = false;
  state.pestsCleared += 1;
  addScore(state, 3);
  addLog(state, 'Aphids cleared! The crop can breathe again.');
  return true;
}

export function clearPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !isWithered(plot)) return false;
  if (!spendEnergy(state, ECONOMY.costClear)) return false;
  plot.crop = null; plot.stage = 0; plot.growth = 0; plot.moisture = 45;
  plot.composted = false; plot.pest = false; plot.matureDays = 0;
  addLog(state, 'Cleared the withered bed. Fresh soil, fresh start.');
  return true;
}

export function compostPlot(state, col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || !plot.crop || plot.composted || isWithered(plot)) return false;
  if (state.coins < ECONOMY.costCompost) {
    addLog(state, `Compost costs ${ECONOMY.costCompost} coins.`);
    return false;
  }
  state.coins -= ECONOMY.costCompost;
  plot.composted = true;
  addLog(state, 'Compost worked into the soil — this crop grows faster now.');
  return true;
}

export function sellBasket(state) {
  const count = basketCount(state);
  if (count === 0) {
    addLog(state, 'Your basket is empty — harvest something first.');
    return 0;
  }
  let total = 0;
  for (const [id, n] of Object.entries(state.basket)) {
    const price = state.prices[id];
    total += n * price;
    state.sold[id] = (state.sold[id] || 0) + n;
  }
  state.basket = {};
  earnCoins(state, total, `Sold ${count} harvest${count > 1 ? 's' : ''} at the market for ${total} coins!`);
  return total;
}

export function buyHeart(state) {
  if (state.hearts >= ECONOMY.maxHearts) {
    addLog(state, 'Your garden already has full hearts.');
    return false;
  }
  if (state.coins < ECONOMY.heartRestoreCost) {
    addLog(state, `A heart costs ${ECONOMY.heartRestoreCost} coins.`);
    return false;
  }
  state.coins -= ECONOMY.heartRestoreCost;
  state.hearts += 1;
  addLog(state, 'A new heart blooms in the garden!');
  return true;
}
