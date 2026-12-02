// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world with a simple autopilot — plant what the
// season loves, water everything, harvest the ripe beds, sell in a favourite
// season — so every frame is what a short game really looks like, and the same
// seed always gives the same frame.
import { CROPS, TOTAL_DAYS } from './config.js';
import { isFavouriteSeason } from './crops.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function shouldSell(state) {
  if (state.day >= TOTAL_DAYS - 2) return true;
  for (const crop of CROPS) {
    if (state.basket[crop.id] > 0 && isFavouriteSeason(crop, state.day)) return true;
  }
  return false;
}

/** Play one whole day by the autopilot's rules, then end it. */
function autoDay(world) {
  const state = world.state;
  world.selectTool('glove');
  for (let index = 0; index < state.plots.length; index += 1) {
    if (world.plotIsRipe(state.plots[index])) world.harvest(index);
  }
  // Plant a mix across the beds: rotate through the catalogue so the garden
  // shows every crop, favouring the season's favourite when it comes round.
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) continue;
    let seed = null;
    for (let offset = 0; offset < CROPS.length; offset += 1) {
      const candidate = CROPS[(index + state.day + offset) % CROPS.length];
      if ((state.seeds[candidate.id] ?? 0) > 0) {
        seed = candidate.id;
        break;
      }
      if (state.coins >= candidate.seedPrice) {
        world.buySeed(candidate.id);
        seed = candidate.id;
        break;
      }
    }
    if (!seed) break;
    world.selectSeed(seed);
    world.plant(index);
  }
  world.selectTool('can');
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop) world.water(index);
  }
  if (shouldSell(state)) world.sellBasket();
  world.selectTool('can');
  world.endDay();
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    // Three days in: beds at several stages, some ripe, soil still damp.
    for (let day = 0; day < 3; day += 1) autoDay(world);
    state.particles = [];
    state.floaters = [];
    state.banner = null;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let day = 0; day < 9; day += 1) autoDay(world);
    // Mid-day ten: water the beds once more so the can is busy in hand.
    world.selectTool('can');
    for (let index = 0; index < state.plots.length; index += 1) {
      if (state.plots[index].crop && state.plots[index].moisture === 0) world.water(index);
    }
    state.particles = [];
    state.floaters = [];
    state.banner = null;
    return { screen: SCREEN_PLAY, best: state.coins };
  }
  for (let day = 0; day < TOTAL_DAYS; day += 1) autoDay(world);
  state.particles = [];
  state.floaters = [];
  state.banner = null;
  return { screen: SCREEN_OVER, best: state.coins };
}
