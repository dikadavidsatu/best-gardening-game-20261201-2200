// main.js — the game loop and the click router for Willowmere.
// One requestAnimationFrame loop: read input, apply the selected tool to the
// bed under the mouse, advance days, and hand the state to the renderer.
// The page also answers ?shot=<name>&seed=<n> with a deterministic scene
// (see shots.js) so the entry's screenshots replay exactly.

import { GARDEN, TOOLS, CROPS, CROP_ORDER, ECONOMY } from './config.js';
import {
  newGame, plotAt, basketCount, basketValue, isMature, isWithered, seasonName,
} from './state.js';
import {
  buyHeart, clearPlot, compostPlot, endDay, harvestPlot, mulberry32,
  plantSeed, rollForecast, rollPrices, sellBasket, sprayPlot, waterPlot,
} from './world.js';
import { createInput, pointInRect, VIEW } from './input.js';
import { createRenderer } from './render.js';
import { createHud, LAYOUT } from './hud.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const renderer = createRenderer(canvas);
const hud = createHud(canvas);
const audio = createAudio();

let state = newGame(20261201);
let rng = mulberry32(state.seed);
let lastTime = performance.now();
let shotCan = null; // watering-can park position for a screenshot scene

// ---- Screenshot scenes -------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = parseInt(params.get('seed') || '1', 10);
  shotCan = applyShot(state, shotName, seed);
  if (shotCan) {
    // Park the mouse over the scene's bed so the watering can shows in hand.
    const x = GARDEN.originX + shotCan.col * (GARDEN.plotSize + GARDEN.gap) + GARDEN.plotSize / 2;
    const y = GARDEN.originY + shotCan.row * (GARDEN.plotSize + GARDEN.gap) + GARDEN.plotSize / 2;
    input.mouseX = x;
    input.mouseY = y;
    input.hoverPlot = { col: shotCan.col, row: shotCan.row };
  }
  if (state.over) state.phase = 'play';
} else {
  state.weather = 'sunny';
  state.forecast = rollForecast(state, rng);
  state.prices = rollPrices(state, rng);
}

function plotScreenCentre(col, row) {
  return {
    x: GARDEN.originX + col * (GARDEN.plotSize + GARDEN.gap) + GARDEN.plotSize / 2,
    y: GARDEN.originY + row * (GARDEN.plotSize + GARDEN.gap) + GARDEN.plotSize / 2,
  };
}

function applyToolToPlot(col, row) {
  const plot = plotAt(state, col, row);
  if (!plot) return;
  const centre = plotScreenCentre(col, row);
  let done = false;
  switch (state.selectedTool) {
    case 'plant':
      done = plantSeed(state, col, row, rng);
      if (done) { audio.plant(); renderer.addParticles('plant', centre.x, centre.y + 20); }
      break;
    case 'water':
      done = waterPlot(state, col, row);
      if (done) { audio.water(); renderer.addParticles('water', centre.x, centre.y); }
      break;
    case 'harvest': {
      const cropId = plot.crop;
      done = harvestPlot(state, col, row);
      if (done) {
        audio.harvest();
        renderer.addParticles('harvest', centre.x, centre.y);
        renderer.addFloater(`+${state.prices[cropId]} coins`, centre.x, centre.y - 20, '#ffe27a');
      }
      break;
    }
    case 'spray':
      done = sprayPlot(state, col, row);
      if (done) { audio.spray(); renderer.addParticles('spray', centre.x, centre.y); }
      break;
    case 'clear':
      done = clearPlot(state, col, row);
      if (done) audio.click();
      break;
  }
  if (!done) audio.error();
}

function endTheDay() {
  audio.dayEnd();
  const summary = endDay(state, rng);
  state.phase = summary && !state.over ? 'summary' : 'play';
  if (state.over) audio.gameOver();
  else if (summary && summary.goalMet) audio.season();
}

function routeClick() {
  const x = input.mouseX;
  const y = input.mouseY;

  // Title screen: any click starts.
  if (state.phase === 'title') {
    audio.ensure();
    audio.startMusic();
    audio.click();
    state.phase = 'play';
    return;
  }
  // Day summary: any click continues.
  if (state.phase === 'summary') {
    audio.click();
    state.phase = 'play';
    return;
  }
  // Game over: any click restarts.
  if (state.over) {
    audio.click();
    restart();
    return;
  }
  if (state.paused) {
    state.paused = false;
    audio.click();
    return;
  }

  // HUD buttons first.
  if (pointInRect(x, y, LAYOUT.endDayBtn)) { endTheDay(); return; }
  if (pointInRect(x, y, LAYOUT.sellBtn)) {
    const earned = sellBasket(state);
    if (earned > 0) { audio.coin(); renderer.addFloater(`+${earned} coins`, 1170, 700, '#ffe27a'); }
    else audio.error();
    return;
  }
  if (pointInRect(x, y, LAYOUT.pauseBtn)) { state.paused = true; audio.click(); return; }
  if (pointInRect(x, y, LAYOUT.muteBtn)) {
    const muted = audio.toggleMute();
    state.log.unshift(muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (pointInRect(x, y, LAYOUT.heartBtn)) { buyHeart(state); return; }

  // Seed slots.
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (pointInRect(x, y, hud.seedSlotRect(i))) {
      state.selectedSeed = CROP_ORDER[i];
      state.selectedTool = 'plant';
      audio.click();
      return;
    }
  }
  // Tool slots.
  const toolIds = ['plant', 'water', 'harvest', 'spray', 'clear'];
  for (let i = 0; i < toolIds.length; i++) {
    if (pointInRect(x, y, hud.toolSlotRect(i))) {
      state.selectedTool = toolIds[i];
      audio.click();
      return;
    }
  }

  // The garden itself.
  if (input.hoverPlot) applyToolToPlot(input.hoverPlot.col, input.hoverPlot.row);
}

function routeKeys(pressed) {
  if (pressed.has('Enter')) {
    if (state.phase === 'title') { audio.ensure(); audio.startMusic(); state.phase = 'play'; return; }
    else if (state.phase === 'summary') { state.phase = 'play'; return; }
    else if (state.over) { restart(); return; }
    // In play, Enter falls through and applies the tool to the hovered bed.
  }
  if (state.phase !== 'play' || state.over) {
    if (pressed.has(' ')) {
      if (state.phase === 'title') { audio.ensure(); audio.startMusic(); state.phase = 'play'; }
      else if (state.phase === 'summary') state.phase = 'play';
    }
    return;
  }
  if (pressed.has('p') || pressed.has('Escape')) { state.paused = !state.paused; return; }
  if (state.paused) return;
  if (pressed.has('m')) { audio.toggleMute(); return; }
  if (pressed.has(' ')) { endTheDay(); return; }
  // Seed hotkeys 1-6.
  for (const id of CROP_ORDER) {
    if (pressed.has(CROPS[id].key)) {
      state.selectedSeed = id;
      state.selectedTool = 'plant';
      audio.click();
    }
  }
  // Tool hotkeys.
  for (const [id, tool] of Object.entries(TOOLS)) {
    if (pressed.has(tool.key.toLowerCase())) {
      state.selectedTool = id;
      audio.click();
    }
  }
  // Compost the hovered bed.
  if (pressed.has('c') && input.hoverPlot) {
    if (compostPlot(state, input.hoverPlot.col, input.hoverPlot.row)) audio.plant();
    else audio.error();
  }
  // Arrow keys nudge the hovered bed (keyboard-only play).
  if (input.hoverPlot) {
    let { col, row } = input.hoverPlot;
    if (pressed.has('ArrowLeft')) col = Math.max(0, col - 1);
    if (pressed.has('ArrowRight')) col = Math.min(GARDEN.cols - 1, col + 1);
    if (pressed.has('ArrowUp')) row = Math.max(0, row - 1);
    if (pressed.has('ArrowDown')) row = Math.min(GARDEN.rows - 1, row + 1);
    input.hoverPlot = { col, row };
    const centre = plotScreenCentre(col, row);
    input.mouseX = centre.x;
    input.mouseY = centre.y;
  } else if (pressed.has('ArrowLeft') || pressed.has('ArrowRight') || pressed.has('ArrowUp') || pressed.has('ArrowDown')) {
    input.hoverPlot = { col: 0, row: 0 };
    const centre = plotScreenCentre(0, 0);
    input.mouseX = centre.x;
    input.mouseY = centre.y;
  }
  if (pressed.has('Enter') && input.hoverPlot) {
    applyToolToPlot(input.hoverPlot.col, input.hoverPlot.row);
  }
}

function restart() {
  const best = state.bestScore;
  state = newGame(20261201 + Math.floor(Math.random() * 1000));
  state.bestScore = best;
  rng = mulberry32(state.seed);
  state.weather = 'sunny';
  state.forecast = rollForecast(state, rng);
  state.prices = rollPrices(state, rng);
  state.phase = 'play';
}

function updateStatusLine() {
  const mature = state.plots.filter((p) => isMature(p)).length;
  const withered = state.plots.filter((p) => isWithered(p)).length;
  statusEl.textContent =
    `Willowmere — score ${state.score}, ${state.coins} coins, day ${state.day} of ${seasonName(state)}, ` +
    `${mature} ripe crops, ${withered} withered beds, ${state.hearts} hearts, ${state.energy} energy.`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const pressed = input.consumePressed();
  if (input.consumeClick()) routeClick();
  routeKeys(pressed);

  // Sparkle timers tick down so ripe crops shimmer.
  for (const plot of state.plots) {
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt * 0.4);
    else if (isMature(plot)) plot.sparkle = 0.6;
  }

  renderer.render(state, input, now, dt, hud);
  updateStatusLine();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
