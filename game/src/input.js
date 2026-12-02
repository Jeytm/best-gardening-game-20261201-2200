// Mouse and keyboard: clicks land on plots, the toolbar and the buttons;
// keys pick tools and seeds, end the day and sell the basket.
import { CROPS, KEYS, TOOLS } from './config.js';
import { plotAt } from './world.js';

export const ACTION_NONE = 0;
export const ACTION_CLICK = 1;
export const ACTION_END_DAY = 2;
export const ACTION_SELL = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_CONFIRM = 32;
export const ACTION_RESTART = 64;

/** Build the input reader for `canvas`; `toCanvas` maps a client point to canvas pixels. */
export function createInput(canvas, toCanvas) {
  let actions = ACTION_NONE;
  let click = null;
  let hover = { x: -1, y: -1 };
  // Selection keys are queued on keydown: a quick tap must survive until the
  // next frame reads it, even when keyup already fired.
  let queuedSelection = null;

  function queueSelection(key) {
    for (let i = 0; i < CROPS.length; i += 1) {
      if (key === String(i + 1)) {
        queuedSelection = { kind: 'seed', id: CROPS[i].id };
        return;
      }
    }
    if (key === TOOLS.can.key.toLowerCase()) queuedSelection = { kind: 'tool', id: 'can' };
    else if (key === TOOLS.glove.key.toLowerCase()) queuedSelection = { kind: 'tool', id: 'glove' };
    else if (key === TOOLS.shovel.key.toLowerCase()) queuedSelection = { kind: 'tool', id: 'shovel' };
  }

  canvas.addEventListener('pointermove', (event) => {
    const point = toCanvas(event.clientX, event.clientY);
    hover = point;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toCanvas(event.clientX, event.clientY);
    hover = point;
    click = point;
    actions |= ACTION_CLICK;
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1 };
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    queueSelection(key);
    if (key === KEYS.endDay) {
      actions |= ACTION_END_DAY;
      event.preventDefault();
    } else if (key === KEYS.sell) actions |= ACTION_SELL;
    else if (key === KEYS.pause) actions |= ACTION_PAUSE;
    else if (key === KEYS.mute) actions |= ACTION_MUTE;
    else if (key === 'enter') actions |= ACTION_CONFIRM;
    else if (key === KEYS.restart) actions |= ACTION_RESTART;
  });

  return {
    /** The actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = ACTION_NONE;
      return taken;
    },
    /** The click point since the last call, then cleared. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    hover() {
      return hover;
    },
    /** A seed/tool key pressed since the last call: '1'..'5', 'q', 'e' or 'x'. */
    takeSelection() {
      const taken = queuedSelection;
      queuedSelection = null;
      return taken;
    },
  };
}

/** Which toolbar slot (tool or seed) a canvas point falls on, or null. */
export function toolbarHit(x, y, toolbar) {
  for (const slot of toolbar) {
    if (x >= slot.x && x < slot.x + slot.w && y >= slot.y && y < slot.y + slot.h) return slot;
  }
  return null;
}

/** The plot index under a canvas point, or -1. */
export function plotHit(x, y) {
  return plotAt(x, y);
}
