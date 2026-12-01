// render.js — everything Willowmere draws on its canvas: the sky and hills,
// the garden beds with crops at every stage of growth, the watering can that
// follows the mouse, particles, weather and the little garden critters.
// All art is drawn in code; there are no image files to load.

import { CROPS, GARDEN, PALETTE, WEATHER } from './config.js';
import { isMature, isWithered, seasonName } from './state.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const floaters = []; // floating "+12" style text

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSky(state, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, 800);
    const season = seasonName(state);
    if (season === 'Winter') { grad.addColorStop(0, '#cfe4f7'); grad.addColorStop(1, '#eef6fb'); }
    else if (season === 'Autumn') { grad.addColorStop(0, '#ffd9a0'); grad.addColorStop(1, '#fff3d6'); }
    else { grad.addColorStop(0, PALETTE.skyTop); grad.addColorStop(1, PALETTE.skyBottom); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 800);

    // Sun and slow clouds.
    const sunX = 1150, sunY = 62;
    ctx.fillStyle = '#ffd94d';
    ellipse(sunX, sunY, 30, 30);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ellipse(sunX, sunY, 46, 46);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((time * 6 + i * 420) % 1500) - 120;
      const cy = 46 + i * 26;
      ellipse(cx, cy, 52, 16);
      ellipse(cx + 34, cy + 6, 38, 13);
      ellipse(cx - 36, cy + 7, 34, 12);
    }
    // Rolling hills behind the garden.
    ctx.fillStyle = '#8ccb6d';
    ctx.beginPath();
    ctx.moveTo(0, 132); ctx.quadraticCurveTo(320, 96, 640, 128);
    ctx.quadraticCurveTo(960, 158, 1280, 118); ctx.lineTo(1280, 160); ctx.lineTo(0, 160);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#79c25f';
    ctx.beginPath();
    ctx.moveTo(0, 150); ctx.quadraticCurveTo(420, 122, 860, 146);
    ctx.quadraticCurveTo(1100, 158, 1280, 140); ctx.lineTo(1280, 170); ctx.lineTo(0, 170);
    ctx.closePath(); ctx.fill();
  }

  function drawLawn() {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 150, 1280, 650);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137) % 1280) + 8;
      const y = 170 + ((i * 89) % 610);
      ctx.fillRect(x, y, 3, 7);
    }
  }

  function drawMarginDecor(time) {
    // A wooden fence along the left and right lawn margins.
    ctx.fillStyle = '#8a6a45';
    for (const fx of [18, 1244]) {
      for (let i = 0; i < 9; i++) {
        const y = 170 + i * 56;
        ctx.fillRect(fx, y, 18, 34);
        ctx.beginPath();
        ctx.moveTo(fx, y);
        ctx.lineTo(fx + 9, y - 8);
        ctx.lineTo(fx + 18, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(fx - 2, 180, 22, 6);
      ctx.fillRect(fx - 2, 420, 22, 6);
    }
    // A little pond with lily pads in the right margin.
    ctx.fillStyle = '#6fb7e8';
    ellipse(1160, 250, 74, 46);
    ctx.fillStyle = '#4a90d9';
    ellipse(1160, 256, 60, 34);
    ctx.fillStyle = '#3f9e3a';
    ellipse(1130, 240, 14, 6);
    ellipse(1185, 262, 12, 5);
    ellipse(1162, 232, 10, 4);
    ctx.fillStyle = '#ff9ecf';
    ellipse(1130, 236, 4, 4);
    ellipse(1185, 258, 4, 4);
    // Wildflowers scattered on the left margin.
    const flowerColours = ['#ff6b9d', '#ffd23e', '#b388ff', '#ffffff'];
    for (let i = 0; i < 10; i++) {
      const fx = 60 + (i % 3) * 44 + Math.sin(i * 7) * 8;
      const fy = 200 + Math.floor(i / 3) * 120 + (i * 37) % 40;
      ctx.strokeStyle = '#2f7d2c';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 14); ctx.stroke();
      ctx.fillStyle = flowerColours[i % flowerColours.length];
      ellipse(fx, fy - 18, 6, 6);
      ctx.fillStyle = '#ff9d00';
      ellipse(fx, fy - 18, 2.5, 2.5);
    }
    // A scarecrow guarding the right margin.
    const sx = 1160, sy = 480;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 34, sy - 62); ctx.lineTo(sx + 34, sy - 62); ctx.stroke();
    ctx.fillStyle = '#c14e1d';
    ellipse(sx, sy - 62, 34, 12);
    ctx.fillStyle = '#ffd23e';
    ellipse(sx, sy - 92, 14, 13);
    ctx.fillStyle = '#8a6a45';
    ellipse(sx - 16, sy - 92, 14, 4);
    ellipse(sx + 16, sy - 92, 14, 4);
  }

  function soilColour(plot) {
    if (plot.moisture >= 70) return PALETTE.soilWet;
    if (plot.moisture >= 35) return PALETTE.soil;
    return PALETTE.soilDry;
  }

  function drawPlant(plot, x, y, size, time) {
    if (!plot.crop) return;
    const crop = CROPS[plot.crop];
    const c = crop.colours;
    const cx = x + size / 2;
    const base = y + size - 14;
    const sway = Math.sin(time / 700 + x * 0.05) * 2;

    if (plot.stage === 5) {
      // Withered: grey, drooping stalks.
      ctx.strokeStyle = '#8d7d6b';
      ctx.lineWidth = 3;
      for (const off of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx + off, base);
        ctx.quadraticCurveTo(cx + off + 6, base - 22, cx + off - 4, base - 34);
        ctx.stroke();
      }
      ctx.fillStyle = '#a89a86';
      ellipse(cx, base - 38, 12, 5);
      return;
    }

    if (plot.stage === 1) {
      // Seed mound: fresh-turned soil with pale green seed tips poking out.
      ctx.fillStyle = '#3d2b1a';
      ellipse(cx - 12, base - 4, 9, 5);
      ellipse(cx + 10, base - 3, 8, 5);
      ellipse(cx, base - 7, 9, 5);
      ctx.strokeStyle = '#a5d84f';
      ctx.lineWidth = 2.5;
      for (const off of [-12, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(cx + off, base - 8);
        ctx.lineTo(cx + off, base - 15);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9f2a0';
      ellipse(cx - 12, base - 16, 3, 3);
      ellipse(cx, base - 16, 3, 3);
      ellipse(cx + 10, base - 16, 3, 3);
      return;
    }

    // Stem.
    ctx.strokeStyle = c.stem;
    ctx.lineWidth = 4;
    const height = plot.stage === 2 ? 18 : plot.stage === 3 ? 34 : 46;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + sway, base - height / 2, cx + sway * 1.5, base - height);
    ctx.stroke();

    // Leaves.
    ctx.fillStyle = c.leaf;
    const leafY = base - height * 0.55;
    ctx.save();
    ctx.translate(cx - 8, leafY);
    ctx.rotate(-0.6);
    ellipse(0, 0, 13, 6);
    ctx.restore();
    ctx.save();
    ctx.translate(cx + 8, leafY + 4);
    ctx.rotate(0.6);
    ellipse(0, 0, 13, 6);
    ctx.restore();

    if (plot.stage === 2) return; // sprout: stem and leaves only

    // Bud / bloom / fruit at the top.
    const topX = cx + sway * 1.5;
    const topY = base - height;
    if (plot.stage === 3) {
      ctx.fillStyle = c.bloom;
      ctx.globalAlpha = 0.85;
      ellipse(topX, topY, 8, 8);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.leaf;
      ellipse(topX - 7, topY + 4, 7, 4);
      ellipse(topX + 7, topY + 4, 7, 4);
      return;
    }

    // Mature: a full bloom or fruit, with a soft glow when ready.
    if (plot.sparkle > 0) {
      const pulse = 0.35 + 0.25 * Math.sin(time / 180);
      ctx.fillStyle = `rgba(255, 240, 150, ${pulse})`;
      ellipse(topX, topY, 26, 26);
    }
    if (crop.id === 'emberpumpkin') {
      ctx.fillStyle = c.bloom;
      ellipse(topX, topY + 4, 20, 16);
      ctx.strokeStyle = '#c14e1d';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(topX - 8, topY - 8); ctx.quadraticCurveTo(topX - 4, topY + 8, topX - 8, topY + 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(topX + 8, topY - 8); ctx.quadraticCurveTo(topX + 4, topY + 8, topX + 8, topY + 16); ctx.stroke();
      ctx.strokeStyle = c.stem;
      ctx.beginPath(); ctx.moveTo(topX, topY - 10); ctx.quadraticCurveTo(topX + 2, topY - 18, topX + 6, topY - 20); ctx.stroke();
    } else if (crop.id === 'goldencorn') {
      ctx.fillStyle = c.bloom;
      rr(topX - 9, topY - 26, 18, 34, 8);
      ctx.fill();
      ctx.strokeStyle = '#d9a400';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(topX + i * 5, topY - 24); ctx.lineTo(topX + i * 5, topY + 6); ctx.stroke();
      }
      ctx.fillStyle = c.leaf;
      ellipse(topX - 12, topY + 2, 12, 5);
      ellipse(topX + 12, topY + 2, 12, 5);
    } else if (crop.id === 'frostturnip' || crop.id === 'starcarrot') {
      ctx.fillStyle = c.bloom;
      ellipse(topX, topY + 6, 13, 11);
      ctx.fillStyle = c.leaf;
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(topX + i * 8, topY - 4);
        ctx.rotate(i * 0.5);
        ellipse(0, -6, 4, 9);
        ctx.restore();
      }
    } else {
      // Blooming flowers: petals around a bright centre.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ctx.fillStyle = c.bloom;
        ellipse(topX + Math.cos(a) * 11, topY + Math.sin(a) * 11, 8, 8);
      }
      ctx.fillStyle = crop.id === 'moonberry' ? '#fff3b0' : '#ff9d00';
      ellipse(topX, topY, 7, 7);
      if (crop.id === 'moonberry') {
        ctx.fillStyle = c.bloom;
        ellipse(topX - 14, topY + 10, 5, 5);
        ellipse(topX + 13, topY + 12, 5, 5);
        ellipse(topX + 2, topY + 16, 5, 5);
      }
    }

    // Compost sparkle: little golden flecks above a fed bed.
    if (plot.composted) {
      ctx.fillStyle = '#ffe27a';
      ellipse(topX - 16, topY - 22, 2.5, 2.5);
      ellipse(topX + 18, topY - 16, 2, 2);
    }
  }

  function drawPests(plot, x, y, time) {
    if (!plot.pest) return;
    const cx = x + GARDEN.plotSize / 2;
    const base = y + GARDEN.plotSize - 18;
    for (let i = 0; i < 4; i++) {
      const px = cx - 26 + i * 17 + Math.sin(time / 240 + i * 2) * 4;
      const py = base - 26 - (i % 2) * 12;
      ctx.fillStyle = '#2b1c12';
      ellipse(px, py, 5, 4);
      ctx.fillStyle = '#7a4a21';
      ellipse(px - 2, py - 2, 2, 2);
      ctx.strokeStyle = '#2b1c12';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px - 5, py - 3); ctx.lineTo(px - 9, py - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + 5, py - 3); ctx.lineTo(px + 9, py - 7); ctx.stroke();
    }
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('! APHIDS !', cx, y + 16);
  }

  function drawPlot(state, plot, index, time, hover) {
    const col = index % GARDEN.cols;
    const row = Math.floor(index / GARDEN.cols);
    const x = GARDEN.originX + col * (GARDEN.plotSize + GARDEN.gap);
    const y = GARDEN.originY + row * (GARDEN.plotSize + GARDEN.gap);
    const size = GARDEN.plotSize;

    // Bed frame and soil.
    ctx.fillStyle = PALETTE.bedEdge;
    rr(x - 4, y - 4, size + 8, size + 8, 12);
    ctx.fill();
    ctx.fillStyle = soilColour(plot);
    rr(x, y, size, size, 9);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (size / 3) * i);
      ctx.lineTo(x + size - 8, y + (size / 3) * i);
      ctx.stroke();
    }
    // Moisture dots.
    if (plot.crop && plot.moisture < 30) {
      ctx.fillStyle = 'rgba(255, 120, 60, 0.9)';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧 dry', x + size - 6, y + 18);
    }
    drawPlant(plot, x, y, size, time);
    drawPests(plot, x, y, time);
    // Mature glow ring.
    if (isMature(plot) && !plot.pest) {
      ctx.strokeStyle = 'rgba(255, 240, 150, 0.9)';
      ctx.lineWidth = 3;
      rr(x + 2, y + 2, size - 4, size - 4, 8);
      ctx.stroke();
    }
    // Hover highlight.
    if (hover && hover.col === col && hover.row === row) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      rr(x - 4, y - 4, size + 8, size + 8, 12);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      rr(x, y, size, size, 9);
      ctx.fill();
    }
  }

  function drawWateringCan(x, y, tool, watering) {
    if (tool !== 'water') return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(watering ? -0.5 : -0.15);
    // Can body.
    ctx.fillStyle = '#4a90d9';
    rr(-26, -14, 44, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#3570b0';
    rr(-26, 8, 44, 8, 4);
    ctx.fill();
    // Spout.
    ctx.strokeStyle = '#3570b0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, -6); ctx.lineTo(38, -22); ctx.stroke();
    ctx.fillStyle = '#7fb3e8';
    ellipse(40, -24, 7, 5);
    // Handle.
    ctx.strokeStyle = '#3570b0';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-26, -8); ctx.quadraticCurveTo(-40, -2, -28, 12); ctx.stroke();
    ctx.restore();
    // Droplets while watering.
    if (watering) {
      ctx.fillStyle = 'rgba(120, 190, 255, 0.9)';
      for (let i = 0; i < 6; i++) {
        const dx = 30 + i * 6;
        const dy = 4 + ((i * 13) % 26);
        ellipse(x + dx, y + dy, 3, 5);
      }
    }
  }

  function drawWeatherOverlay(state, time) {
    const w = WEATHER[state.weather];
    if (state.weather === 'rainy' || state.weather === 'storm') {
      ctx.strokeStyle = 'rgba(140, 190, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 46; i++) {
        const x = ((i * 173 + time * 0.35) % 1400) - 60;
        const y = ((i * 251 + time * 0.9) % 820) - 20;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22); ctx.stroke();
      }
      if (state.weather === 'storm') {
        ctx.fillStyle = 'rgba(60, 60, 90, 0.10)';
        ctx.fillRect(0, 0, 1280, 800);
      }
    }
    if (state.weather === 'sunny') {
      ctx.fillStyle = 'rgba(255, 240, 160, 0.05)';
      ctx.fillRect(0, 0, 1280, 800);
    }
  }

  function drawCritters(time) {
    // A bee wanders the garden; a butterfly drifts over the beds.
    const bx = 300 + Math.sin(time / 2400) * 260;
    const by = 210 + Math.sin(time / 900) * 24;
    ctx.fillStyle = '#ffcf3d';
    ellipse(bx, by, 7, 5);
    ctx.fillStyle = '#2b1c12';
    ctx.fillRect(bx - 2, by - 5, 3, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ellipse(bx - 4, by - 8, 6, 3);
    ellipse(bx + 4, by - 8, 6, 3);
    const fx = 900 + Math.sin(time / 3100) * 180;
    const fy = 260 + Math.cos(time / 1300) * 30;
    const flap = Math.sin(time / 120) * 0.5;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(flap * 0.4);
    ctx.fillStyle = '#ff9ecf';
    ellipse(-7, 0, 9, 6);
    ellipse(7, 0, 9, 6);
    ctx.restore();
  }

  function addParticles(kind, x, y) {
    const colours = {
      plant: ['#7ec850', '#3f9e3a', '#a5d84f'],
      water: ['#7fb3e8', '#4a90d9', '#bfe0ff'],
      harvest: ['#ffd23e', '#ff9d00', '#fff3b0'],
      spray: ['#c9f2c0', '#ffffff', '#8fd45a'],
      coin: ['#f5c542', '#ffe27a'],
    }[kind] || ['#ffffff'];
    for (let i = 0; i < 14; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 160,
        vy: -40 - Math.random() * 120,
        life: 0.7 + Math.random() * 0.4,
        max: 1.1,
        size: 3 + Math.random() * 4,
        colour: colours[i % colours.length],
      });
    }
  }

  function addFloater(text, x, y, colour = '#ffffff') {
    floaters.push({ text, x, y, life: 1.2, colour });
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      ctx.globalAlpha = Math.min(1, p.life / 0.5);
      ctx.fillStyle = p.colour;
      ellipse(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) { floaters.splice(i, 1); continue; }
      f.y -= 30 * dt;
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  return {
    render(state, input, time, dt, ui) {
      ctx.clearRect(0, 0, 1280, 800);
      drawSky(state, time);
      drawLawn();
      drawMarginDecor(time);
      for (let i = 0; i < state.plots.length; i++) {
        drawPlot(state, state.plots[i], i, time, input.hoverPlot);
      }
      drawCritters(time);
      drawParticles(dt);
      drawWeatherOverlay(state, time);
      drawWateringCan(input.mouseX, input.mouseY, state.selectedTool, input.mouseDown);
      ui.drawHud(state, input, time);
      ui.drawOverlays(state, input, time);
    },
    addParticles,
    addFloater,
    ctx,
  };
}
