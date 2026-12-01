// hud.js — the interface around the beds: the top bar with score, the season
// calendar, hearts and energy; the bottom bar with the seed and harvest
// inventory and the tools; the title, day-summary and game-over screens.
// It also owns the clickable button rectangles the main loop routes clicks to.

import { CROPS, CROP_ORDER, ECONOMY, TOOLS, WEATHER, YEAR } from './config.js';
import {
  basketCount, basketValue, isMature, isWithered, plotAt, seasonGoal,
  seasonName, stageName,
} from './state.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  bottomBar: { x: 0, y: 690, w: 1280, h: 110 },
  endDayBtn: { x: 1080, y: 700, w: 180, h: 44 },
  sellBtn: { x: 1080, y: 748, w: 180, h: 44 },
  pauseBtn: { x: 1216, y: 10, w: 52, h: 44 },
  muteBtn: { x: 1156, y: 10, w: 52, h: 44 },
  heartBtn: { x: 1080, y: 10, w: 66, h: 44 },
};

function seedSlotRect(i) {
  return { x: 16 + i * 128, y: 708, w: 120, h: 82 };
}
function toolSlotRect(i) {
  return { x: 800 + i * 52, y: 708, w: 48, h: 44 };
}

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(255, 248, 231, 0.96)';
    rr(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = '#3d2b1f';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function hearts(x, y, count, max) {
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    let s = '';
    for (let i = 0; i < max; i++) s += i < count ? '❤' : '♡';
    ctx.fillStyle = '#e04040';
    ctx.fillText(s, x, y);
  }

  function drawCalendar(state) {
    // The season strip: four seasons, each 7 days; the current day is marked.
    const x0 = 470, y0 = 12, segW = 62, segH = 40;
    const seasonColours = ['#8fd45a', '#ffd23e', '#ff8c42', '#a8d8f0'];
    const seasonShort = ['SPR', 'SUM', 'AUT', 'WIN'];
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let s = 0; s < 4; s++) {
      const x = x0 + s * (segW + 6);
      ctx.fillStyle = seasonColours[s];
      rr(x, y0, segW, segH, 7);
      ctx.fill();
      if (s === state.seasonIndex) {
        ctx.strokeStyle = '#2e2118';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = '#2e2118';
      ctx.fillText(seasonShort[s], x + segW / 2, y0 + 15);
      // Day pips inside the season block.
      for (let d = 1; d <= 7; d++) {
        const px = x + 6 + (d - 1) * 8;
        const done = s < state.seasonIndex || (s === state.seasonIndex && d < state.day);
        const current = s === state.seasonIndex && d === state.day;
        ctx.fillStyle = current ? '#e04040' : done ? '#2e2118' : 'rgba(46,33,24,0.35)';
        ctx.beginPath();
        ctx.arc(px, y0 + 30, current ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    // The season name and day live in the highlighted segment above;
    // the weather chip carries today's forecast.
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.92)';
    ctx.fillRect(0, 0, 1280, 64);
    // Score, top and centre of the screen.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 16, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`🪙 ${state.coins} coins`, 16, 52);
    // Season goal progress.
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`Season goal ${state.earnedThisSeason}/${seasonGoal(state)}`, 210, 30);
    const goalW = 130;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(210, 38, goalW, 9, 4); ctx.fill();
    ctx.fillStyle = '#8fd45a';
    rr(210, 38, goalW * Math.min(1, state.earnedThisSeason / seasonGoal(state)), 9, 4); ctx.fill();
    drawCalendar(state);
    // Weather chip.
    const w = WEATHER[state.weather];
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(760, 10, 130, 44, 9); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${w.icon} ${w.name}`, 770, 30);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`then ${WEATHER[state.forecast[0]].name}`, 770, 47);
    // Hearts in the top-right corner.
    hearts(906, 32, state.hearts, ECONOMY.maxHearts);
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`⚡ ${state.energy} energy`, 906, 52);
    // Buttons.
    panel(LAYOUT.muteBtn.x, LAYOUT.muteBtn.y, LAYOUT.muteBtn.w, LAYOUT.muteBtn.h);
    ctx.fillStyle = '#2e2118';
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔊', LAYOUT.muteBtn.x + 26, LAYOUT.muteBtn.y + 30);
    panel(LAYOUT.pauseBtn.x, LAYOUT.pauseBtn.y, LAYOUT.pauseBtn.w, LAYOUT.pauseBtn.h);
    ctx.fillText('⏸', LAYOUT.pauseBtn.x + 26, LAYOUT.pauseBtn.y + 30);
  }

  function drawSeedSlot(state, i, time) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const r = seedSlotRect(i);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#fff3c4' : 'rgba(255, 248, 231, 0.96)';
    rr(r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e07840' : '#3d2b1f';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = crop.colours.bloom;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + 22, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(crop.name, r.x + r.w / 2, r.y + 44);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText(`${crop.growDays}d · 🪙${crop.seedCost} · sells ${state.prices[id]}`, r.x + r.w / 2, r.y + 60);
    ctx.fillStyle = crop.season === seasonName(state) ? '#2e7d32' : '#8a7a66';
    ctx.fillText(crop.season === seasonName(state) ? `★ ${crop.season} bonus` : crop.season, r.x + r.w / 2, r.y + 76);
    ctx.fillStyle = '#8a7a66';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`[${crop.key}]`, r.x + 6, r.y + 14);
  }

  function drawToolSlot(state, i) {
    const ids = ['plant', 'water', 'harvest', 'spray', 'clear'];
    const tool = TOOLS[ids[i]];
    const r = toolSlotRect(i);
    const selected = state.selectedTool === ids[i];
    ctx.fillStyle = selected ? '#ffe9b0' : 'rgba(255, 248, 231, 0.96)';
    rr(r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e07840' : '#3d2b1f';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    const icons = { plant: '🌱', water: '🚿', harvest: '🧺', spray: '💨', clear: '🪏' };
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(icons[ids[i]], r.x + r.w / 2, r.y + 30);
    ctx.fillStyle = '#8a7a66';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(`[${tool.key}]`, r.x + r.w / 2, r.y + 42);
  }

  function drawBottomBar(state, time) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.92)';
    ctx.fillRect(0, 690, 1280, 110);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SEEDS — pick one, then click a bed', 16, 704);
    for (let i = 0; i < CROP_ORDER.length; i++) drawSeedSlot(state, i, time);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('TOOLS', 800, 704);
    for (let i = 0; i < 5; i++) drawToolSlot(state, i);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    const tool = TOOLS[state.selectedTool];
    ctx.fillText(tool.hint, 800, 768);
    ctx.fillText(`Selected seed: ${CROPS[state.selectedSeed].name}`, 800, 786);
    // Basket count and value live on the Sell button, beside the market price.
    const count = basketCount(state);
    // End Day and Sell buttons.
    ctx.fillStyle = '#e07840';
    rr(LAYOUT.endDayBtn.x, LAYOUT.endDayBtn.y, LAYOUT.endDayBtn.w, LAYOUT.endDayBtn.h, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌙 End Day [Space]', LAYOUT.endDayBtn.x + 90, LAYOUT.endDayBtn.y + 28);
    ctx.fillStyle = count > 0 ? '#2e7d32' : '#6b6b6b';
    rr(LAYOUT.sellBtn.x, LAYOUT.sellBtn.y, LAYOUT.sellBtn.w, LAYOUT.sellBtn.h, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`💰 Sell basket (${basketValue(state)})`, LAYOUT.sellBtn.x + 90, LAYOUT.sellBtn.y + 28);
    // Hover tooltip for the bed under the mouse.
    // (Drawn by main.js through drawTooltip; kept here for layout only.)
  }

  function drawTooltip(state, input) {
    if (!input.hoverPlot) return;
    const plot = plotAt(state, input.hoverPlot.col, input.hoverPlot.row);
    if (!plot) return;
    const lines = [];
    if (!plot.crop) lines.push('Empty bed — plant a seed here');
    else {
      lines.push(`${CROPS[plot.crop].name} · ${stageName(plot)}`);
      lines.push(`Moisture ${Math.round(plot.moisture)}%${plot.moisture < 30 ? ' — thirsty!' : ''}`);
      if (plot.pest) lines.push('⚠ Aphids! Use the spray [R]');
      if (isMature(plot)) lines.push(`Ripe! Harvest for ${state.prices[plot.crop]} coins`);
      if (isWithered(plot)) lines.push('Withered — clear with the trowel [T]');
      if (plot.composted) lines.push('Composted — grows faster');
    }
    const w = 230, h = lines.length * 18 + 12;
    let x = input.mouseX + 18;
    let y = input.mouseY + 18;
    if (x + w > 1270) x = input.mouseX - w - 18;
    if (y + h > 780) y = input.mouseY - h - 18;
    ctx.fillStyle = 'rgba(30, 22, 14, 0.92)';
    rr(x, y, w, h, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    lines.forEach((line, i) => ctx.fillText(line, x + 10, y + 20 + i * 18));
  }

  function drawLog(state) {
    ctx.textAlign = 'left';
    ctx.font = '13px system-ui, sans-serif';
    state.log.slice(0, 3).forEach((line, i) => {
      ctx.fillStyle = `rgba(30, 22, 14, ${0.85 - i * 0.25})`;
      const w = ctx.measureText(line).width + 16;
      rr(16, 70 + i * 22, w, 19, 6);
      ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.fillText(line, 24, 70 + i * 22 + 13);
    });
  }

  function drawTitle(state, time) {
    ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
    ctx.fillRect(0, 0, 1280, 800);
    panel(290, 120, 700, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText('🌻 Willowmere 🌻', 640, 190);
    ctx.fillStyle = '#2e2118';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A garden of four seasons', 640, 224);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#5a4632';
    const lines = [
      'Plant seeds in the beds, water them, and harvest before they wither.',
      'Aphids love ripe crops — spray them the same day, or lose a heart.',
      'Sell your harvest at the market. Prices move every day, and the',
      'season\'s favourite crop pays double. Meet each season\'s goal to earn',
      'a bonus. Survive all four seasons — Winter ends the year.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 262 + i * 22));
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('HOW TO PLAY', 640, 396);
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = '#5a4632';
    const controls = [
      'Click a bed with a tool · 1–6 pick a seed · Q W E R T pick a tool',
      'Space ends the day · C composts a bed (6 coins) · P pause · M mute',
      'Best score so far: ' + state.bestScore,
    ];
    controls.forEach((line, i) => ctx.fillText(line, 640, 420 + i * 22));
    // Pulsing start prompt.
    const pulse = 0.6 + 0.4 * Math.sin(time / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#e07840';
    rr(520, 500, 240, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('▶  Click to start', 640, 534);
    ctx.globalAlpha = 1;
  }

  function drawDaySummary(state, time) {
    const s = state.daySummary;
    if (!s) return;
    ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
    ctx.fillRect(0, 0, 1280, 800);
    panel(390, 170, 500, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2e2118';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`Day ${state.yearDay} ends — ${WEATHER[s.weather].icon} ${WEATHER[s.weather].name}`, 640, 220);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#5a4632';
    ctx.fillText(`Season earnings ${s.earned}/${s.goal} coins`, 640, 252);
    if (s.goalMet) {
      ctx.fillStyle = '#2e7d32';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.fillText('★ Season goal met! +40 coins ★', 640, 280);
    }
    ctx.fillStyle = '#5a4632';
    ctx.font = '14px system-ui, sans-serif';
    s.events.forEach((ev, i) => ctx.fillText('• ' + ev, 640, 312 + i * 24));
    const pulse = 0.6 + 0.4 * Math.sin(time / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#e07840';
    rr(520, 500, 240, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('Continue ▶', 640, 530);
    ctx.globalAlpha = 1;
  }

  function drawGameOver(state, time) {
    ctx.fillStyle = 'rgba(30, 40, 20, 0.62)';
    ctx.fillRect(0, 0, 1280, 800);
    panel(340, 130, 600, 500);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.won ? '#2e7d32' : '#b03a2e';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(state.won ? '🌻 A Year in Bloom! 🌻' : '🥀 The Garden Rests', 640, 200);
    ctx.fillStyle = '#2e2118';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(state.overReason, 640, 238);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#e07840';
    ctx.fillText(`FINAL SCORE: ${state.score}`, 640, 300);
    ctx.fillStyle = '#5a4632';
    ctx.font = '15px system-ui, sans-serif';
    const stats = [
      `Coins earned: ${state.earnedTotal} · Harvests: ${state.harvests} · Seeds planted: ${state.planted}`,
      `Pests cleared: ${state.pestsCleared} · Beds watered: ${state.watered}`,
      `Season goals met: ${state.seasonGoalsMet}/4 · Hearts left: ${state.hearts}`,
      `Best score: ${state.bestScore}${state.score >= state.bestScore && state.score > 0 ? '  ★ NEW BEST! ★' : ''}`,
    ];
    stats.forEach((line, i) => ctx.fillText(line, 640, 340 + i * 26));
    const pulse = 0.6 + 0.4 * Math.sin(time / 300);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#2e7d32';
    rr(500, 500, 280, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('↻  Play again [Enter]', 640, 534);
    ctx.globalAlpha = 1;
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(30, 40, 20, 0.55)';
    ctx.fillRect(0, 0, 1280, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('⏸ Paused', 640, 380);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Press P or click anywhere to keep gardening', 640, 420);
  }

  return {
    drawHud(state, input, time) {
      drawTopBar(state);
      drawBottomBar(state, time);
      drawLog(state);
      drawTooltip(state, input);
    },
    drawOverlays(state, input, time) {
      if (state.phase === 'title') drawTitle(state, time);
      else if (state.phase === 'summary') drawDaySummary(state, time);
      else if (state.over) drawGameOver(state, time);
      else if (state.paused) drawPaused(state);
    },
    seedSlotRect,
    toolSlotRect,
  };
}
