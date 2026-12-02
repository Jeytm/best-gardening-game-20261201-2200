// Kebun Pelangi's world: the beds, the soil, the coins and the calendar.
// Every rule lives here; the renderer only paints what this holds.
import {
  CROPS, DRY_DAYS_TO_WILT, GARDEN, GOAL_COINS, MAX_MOISTURE, START_COINS,
  TOTAL_DAYS, WILTED_DAYS_TO_DIE,
} from './config.js';
import { cropById, growthPerWateredDay, isFavouriteSeason, sellPriceOn } from './crops.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SELL = 8;
export const EVENT_DAY = 16;
export const EVENT_WILT = 32;
export const EVENT_DIE = 64;
export const EVENT_BUY = 128;
export const EVENT_SEASON = 256;

/** The rectangle of plot `index`, in canvas pixels. */
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plot + GARDEN.gap),
    y: GARDEN.y + row * (GARDEN.plotHeight + GARDEN.gap),
    w: GARDEN.plot,
    h: GARDEN.plotHeight,
  };
}

/** The plot under canvas point (x, y), or -1. */
export function plotAt(x, y) {
  for (let index = 0; index < GARDEN.cols * GARDEN.rows; index += 1) {
    const r = plotRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 0, dryDays: 0, wilted: false, wiltDays: 0 };
}

/** A fresh world: some starter seeds, empty beds, day 1 of spring. */
export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    seeds: { wortel: 3, tomat: 2, cabai: 0, jagung: 0, labu: 0 },
    basket: { wortel: 0, tomat: 0, cabai: 0, jagung: 0, labu: 0 },
    plots: [],
    selected: { kind: 'tool', id: 'can' },
    harvested: 0,
    earned: 0,
    planted: 0,
    over: false,
    won: false,
    muted: false,
    time: 0,
    banner: null,
    particles: [],
    floaters: [],
    random,
  };
  for (let index = 0; index < GARDEN.cols * GARDEN.rows; index += 1) state.plots.push(emptyPlot());
  return { state, reset, plant, water, harvest, clearPlot, buySeed, sellBasket, endDay, plotIsRipe, basketValue, basketCount, selectTool, selectSeed, selectedLabel, spawnSplash, spawnSparkle, addFloater };
}

function reset() {
  const fresh = createWorld(this.state.random).state;
  const keepRandom = this.state.random;
  Object.assign(this.state, fresh);
  this.state.random = keepRandom;
}

/** The visible growth stage of a plot (0 seed .. growDays ripe). */
function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  return Math.min(Math.floor(plot.progress), crop.growDays);
}

function plotIsRipe(plot) {
  if (!plot.crop || plot.wilted) return false;
  return plot.progress >= cropById(plot.crop).growDays;
}

function spawnSplash(x, y) {
  for (let i = 0; i < 14; i += 1) {
    this.state.particles.push({
      x, y,
      vx: (this.state.random() - 0.5) * 160,
      vy: -40 - this.state.random() * 120,
      life: 0.5 + this.state.random() * 0.3,
      max: 0.8,
      color: '#5db8e8', size: 2 + this.state.random() * 3,
    });
  }
}

function spawnSparkle(x, y, color) {
  for (let i = 0; i < 10; i += 1) {
    this.state.particles.push({
      x, y,
      vx: (this.state.random() - 0.5) * 120,
      vy: -30 - this.state.random() * 90,
      life: 0.6 + this.state.random() * 0.3,
      max: 0.9,
      color, size: 2 + this.state.random() * 2,
    });
  }
}

function addFloater(x, y, text, color) {
  this.state.floaters.push({ x, y, text, color, life: 1.2, max: 1.2 });
}

/** Plant the selected seed in plot `index`. Returns its event, or EVENT_NONE. */
function plant(index) {
  const state = this.state;
  const plot = state.plots[index];
  if (!plot || plot.crop) return EVENT_NONE;
  const selected = state.selected;
  if (selected.kind !== 'seed') return EVENT_NONE;
  if ((state.seeds[selected.id] ?? 0) <= 0) return EVENT_NONE;
  state.seeds[selected.id] -= 1;
  plot.crop = selected.id;
  plot.progress = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.wilted = false;
  plot.wiltDays = 0;
  state.planted += 1;
  const r = plotRect(index);
  this.spawnSparkle(r.x + r.w / 2, r.y + r.h / 2, '#8fd35f');
  return EVENT_PLANT;
}

/** Water plot `index` with the can. Returns its event, or EVENT_NONE. */
function water(index) {
  const state = this.state;
  const plot = state.plots[index];
  if (!plot || !plot.crop) return EVENT_NONE;
  const wasWilted = plot.wilted;
  plot.moisture = MAX_MOISTURE;
  plot.dryDays = 0;
  if (wasWilted) {
    plot.wilted = false;
    plot.wiltDays = 0;
  }
  const r = plotRect(index);
  this.spawnSplash(r.x + r.w / 2, r.y + r.h / 2);
  return EVENT_WATER;
}

/** Harvest a ripe plot into the basket. Returns its event, or EVENT_NONE. */
function harvest(index) {
  const state = this.state;
  const plot = state.plots[index];
  if (!plot || !this.plotIsRipe(plot)) return EVENT_NONE;
  const crop = cropById(plot.crop);
  state.basket[plot.crop] += 1;
  state.harvested += 1;
  const r = plotRect(index);
  this.spawnSparkle(r.x + r.w / 2, r.y + r.h / 2, '#ffd94a');
  this.addFloater(r.x + r.w / 2, r.y + 18, `+1 ${crop.name}`, '#ffd94a');
  state.plots[index] = emptyPlot();
  return EVENT_HARVEST;
}

/** Clear a plot with the shovel (dead, wilted or standing crop). */
function clearPlot(index) {
  const state = this.state;
  const plot = state.plots[index];
  if (!plot || !plot.crop) return EVENT_NONE;
  state.plots[index] = emptyPlot();
  return EVENT_PLANT;
}

/** Buy one seed of `cropId` when the coins cover it. */
function buySeed(cropId) {
  const state = this.state;
  const crop = cropById(cropId);
  if (!crop || state.coins < crop.seedPrice) return EVENT_NONE;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.selected = { kind: 'seed', id: cropId };
  return EVENT_BUY;
}

/** The coins the whole basket sells for today (favourite-season prices apply). */
function basketValue() {
  const state = this.state;
  let total = 0;
  for (const crop of CROPS) total += state.basket[crop.id] * sellPriceOn(crop, state.day);
  return total;
}

function basketCount() {
  return Object.values(this.state.basket).reduce((sum, n) => sum + n, 0);
}

/** Sell the whole basket at today's prices. Returns its event, or EVENT_NONE. */
function sellBasket() {
  const state = this.state;
  const total = this.basketValue();
  if (total <= 0) return EVENT_NONE;
  state.coins += total;
  state.earned += total;
  for (const crop of CROPS) state.basket[crop.id] = 0;
  this.addFloater(1110, 300, `+${total} koin`, '#ffd94a');
  return EVENT_SELL;
}

/**
 * End the day: watered crops grow (soil carries between days — one watering
 * covers two), dry crops stall and then wilt, wilted crops left dry die.
 * Returns the events the day produced.
 */
function endDay() {
  const state = this.state;
  if (state.over) return EVENT_NONE;
  let events = EVENT_DAY;
  const seasonBefore = Math.floor((state.day - 1) / 7);
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.moisture > 0) {
      plot.progress += growthPerWateredDay(crop, state.day);
      plot.moisture -= 1;
      plot.dryDays = 0;
      if (plot.wilted) {
        plot.wilted = false;
        plot.wiltDays = 0;
      }
    } else {
      plot.dryDays += 1;
      if (!plot.wilted && plot.dryDays >= DRY_DAYS_TO_WILT) {
        plot.wilted = true;
        plot.wiltDays = 0;
        events |= EVENT_WILT;
      } else if (plot.wilted) {
        plot.wiltDays += 1;
        if (plot.wiltDays >= WILTED_DAYS_TO_DIE) {
          plot.crop = null;
          plot.progress = 0;
          plot.wilted = false;
          plot.wiltDays = 0;
          events |= EVENT_DIE;
        }
      }
    }
  }
  state.day += 1;
  const seasonAfter = Math.floor((state.day - 1) / 7);
  if (seasonAfter !== seasonBefore && state.day <= TOTAL_DAYS) events |= EVENT_SEASON;
  if (state.day > TOTAL_DAYS) {
    // The season is over: the basket sells itself at the last day's prices.
    const total = this.basketValue();
    if (total > 0) {
      state.coins += total;
      state.earned += total;
      for (const crop of CROPS) state.basket[crop.id] = 0;
    }
    state.over = true;
    state.won = state.coins >= GOAL_COINS;
  }
  return events;
}

function selectTool(id) {
  this.state.selected = { kind: 'tool', id };
}

function selectSeed(id) {
  this.state.selected = { kind: 'seed', id };
}

/** What the hand holds right now, for the HUD ("Di tangan: …"). */
function selectedLabel() {
  const selected = this.state.selected;
  if (selected.kind === 'seed') {
    const crop = cropById(selected.id);
    return `Benih ${crop.name} (${this.state.seeds[selected.id]} di tas)`;
  }
  if (selected.id === 'can') return 'Penyiram';
  if (selected.id === 'glove') return 'Sarung Panen';
  return 'Sekop';
}
