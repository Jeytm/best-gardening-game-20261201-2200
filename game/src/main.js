// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and season over.
//
// ?seed=N fixes the garden's randomness. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, STEP, TOTAL_DAYS, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_DAY, EVENT_DIE, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON, EVENT_SELL, EVENT_WATER, EVENT_WILT } from './world.js';
import { ACTION_CLICK, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SELL, createInput, plotHit, toolbarHit } from './input.js';
import { playSound } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, endDayRect, sellRect, shopSlots, toolbarSlots } from './render.js';
import { stageShot } from './shots.js';
import { cropById, seasonForDay } from './crops.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** Map a client point to canvas pixels, honouring the letterboxed fit. */
function toCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (VIEW.width / rect.width),
    y: (clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** A lively garden behind the title screen (a fresh game starts empty). */
function demoGarden() {
  const state = world.state;
  const pattern = ['wortel', 'tomat', 'cabai', 'jagung', 'labu', 'wortel'];
  for (let index = 0; index < state.plots.length; index += 1) {
    const cropId = pattern[index % pattern.length];
    const crop = cropById(cropId);
    const plot = state.plots[index];
    plot.crop = cropId;
    plot.progress = [0, 1, 2, crop.growDays, 1, 3][index % 6];
    plot.moisture = index % 3 === 0 ? 0 : index % 3;
    plot.dryDays = 0;
    plot.wilted = false;
    plot.wiltDays = 0;
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { x: -1, y: -1 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, toCanvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  demoGarden();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce('Berkebun! Tanam benih, siram tiap hari, panen dan jual.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    playSound(world.state.won ? 'win' : 'day', world.state.muted);
    announce(world.state.won ? `Panen raya! ${world.state.coins} koin.` : `Musim berakhir. ${world.state.coins} koin.`);
  }

  function soundFor(events) {
    if (events & EVENT_PLANT) playSound('plant', world.state.muted);
    if (events & EVENT_WATER) playSound('water', world.state.muted);
    if (events & EVENT_HARVEST) playSound('harvest', world.state.muted);
    if (events & EVENT_SELL) playSound('sell', world.state.muted);
    if (events & EVENT_BUY) playSound('buy', world.state.muted);
    if (events & EVENT_DAY) playSound('day', world.state.muted);
    if (events & EVENT_WILT) playSound('wilt', world.state.muted);
  }

  function endDay() {
    const dayBefore = world.state.day;
    const events = world.endDay();
    const state = world.state;
    if (state.over) {
      endGame();
      return;
    }
    const season = seasonForDay(state.day);
    const favourite = CROPS.filter((crop) => crop.favourite === season.id).map((crop) => crop.name).join(' & ');
    state.banner = {
      text: events & EVENT_SEASON ? `${season.name}!` : `Hari ${state.day}`,
      sub: events & EVENT_SEASON ? `${favourite} panen emas — harga jual ×2` : 'Tanaman tumbuh. Siram yang masih kering!',
      until: state.time + 2.2,
    };
    soundFor(events);
    announce(`Hari ${state.day} dari ${TOTAL_DAYS}. ${dayBefore < state.day ? '' : ''}`);
  }

  function usePlot(index) {
    const state = world.state;
    let events = 0;
    if (state.selected.kind === 'seed') events = world.plant(index);
    else if (state.selected.id === 'can') events = world.water(index);
    else if (state.selected.id === 'glove') events = world.harvest(index);
    else if (state.selected.id === 'shovel') events = world.clearPlot(index);
    soundFor(events);
  }

  function handleClick(point) {
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut berkebun.');
      return;
    }
    if (screen === SCREEN_OVER) {
      world.reset();
      screen = SCREEN_PLAY;
      announce('Musim baru! Tanam benih, siram tiap hari, panen dan jual.');
      return;
    }
    // Play screen: toolbar, shop, sell and end-day buttons, then the beds.
    const slot = toolbarHit(point.x, point.y, toolbarSlots());
    if (slot) {
      if (slot.kind === 'tool') world.selectTool(slot.id);
      else world.selectSeed(slot.id);
      return;
    }
    const shop = toolbarHit(point.x, point.y, shopSlots());
    if (shop) {
      soundFor(world.buySeed(shop.id));
      return;
    }
    const sell = sellRect();
    if (point.x >= sell.x && point.x < sell.x + sell.w && point.y >= sell.y && point.y < sell.y + sell.h) {
      soundFor(world.sellBasket());
      return;
    }
    const end = endDayRect();
    if (point.x >= end.x && point.x < end.x + end.w && point.y >= end.y && point.y < end.y + end.h) {
      endDay();
      return;
    }
    const index = plotHit(point.x, point.y);
    if (index >= 0) usePlot(index);
  }

  function step(dt) {
    const state = world.state;
    state.time += dt;
    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 320 * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const floater of state.floaters) {
      floater.y -= 34 * dt;
      floater.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const selection = input.takeSelection();
    if (selection) {
      if (selection.kind === 'tool') world.selectTool(selection.id);
      else world.selectSeed(selection.id);
    }
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) world.state.muted = !world.state.muted;
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut berkebun.');
    }
    if (actions & ACTION_SELL && screen === SCREEN_PLAY) soundFor(world.sellBasket());
    if (actions & ACTION_END_DAY) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_PLAY) endDay();
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) {
        world.reset();
        screen = SCREEN_PLAY;
      }
    }
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      world.reset();
      screen = SCREEN_PLAY;
    }
    if (actions & ACTION_CLICK) {
      const point = input.takeClick();
      if (point) handleClick(point);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) step(dt);
    renderer.draw(world.state, screen, best, input.hover());
  }

  // Leaving the tab pauses a running game rather than letting days pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Kebun Pelangi. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
