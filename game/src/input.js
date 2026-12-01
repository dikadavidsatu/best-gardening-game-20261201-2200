// input.js — keyboard and mouse as one control object for Willowmere.
// The canvas is scaled to the window, so every pointer position is mapped
// back into the game's 1280x800 logical space before anyone uses it.

import { GARDEN } from './config.js';

export const VIEW = { width: 1280, height: 800 };

export function createInput(canvas) {
  const input = {
    mouseX: -100,
    mouseY: -100,
    mouseDown: false,
    clicked: false,       // set on pointerdown, consumed by the loop
    hoverPlot: null,      // { col, row } or null
    keys: new Set(),
    pressed: new Set(),   // keys pressed since the last consume
  };

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function updateHover(x, y) {
    input.mouseX = x;
    input.mouseY = y;
    const col = Math.floor((x - GARDEN.originX) / (GARDEN.plotSize + GARDEN.gap));
    const row = Math.floor((y - GARDEN.originY) / (GARDEN.plotSize + GARDEN.gap));
    const inX = x >= GARDEN.originX && x < GARDEN.originX + GARDEN.cols * (GARDEN.plotSize + GARDEN.gap) - GARDEN.gap;
    const inY = y >= GARDEN.originY && y < GARDEN.originY + GARDEN.rows * (GARDEN.plotSize + GARDEN.gap) - GARDEN.gap;
    const localX = x - GARDEN.originX - col * (GARDEN.plotSize + GARDEN.gap);
    const localY = y - GARDEN.originY - row * (GARDEN.plotSize + GARDEN.gap);
    const insidePlot = localX >= 0 && localX < GARDEN.plotSize && localY >= 0 && localY < GARDEN.plotSize;
    input.hoverPlot = inX && inY && insidePlot ? { col, row } : null;
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    updateHover(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    updateHover(p.x, p.y);
    input.mouseDown = true;
    input.clicked = true;
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('pointerleave', () => { input.hoverPlot = null; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    input.keys.add(key);
    input.pressed.add(key);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    input.keys.delete(key);
  });

  // The loop calls this once a frame; keys pressed this frame are reported once.
  input.consumePressed = function consumePressed() {
    const out = new Set(input.pressed);
    input.pressed.clear();
    return out;
  };
  input.consumeClick = function consumeClick() {
    const was = input.clicked;
    input.clicked = false;
    return was;
  };
  return input;
}

// Map a logical point to a named UI button, for the click router in main.js.
export function pointInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
