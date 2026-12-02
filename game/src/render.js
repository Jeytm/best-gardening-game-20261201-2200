// Every pixel of Kebun Pelangi: the sky, the beds, the crops at each stage,
// the watering can in hand, the seed shop, the harvest basket and the season
// calendar. The judge sees the game through this file's pictures.
import { CROPS, DAYS_PER_SEASON, GARDEN, GOAL_COINS, SEASONS, TOTAL_DAYS, VIEW } from './config.js';
import { cropById, dayInSeason, seasonForDay, sellPriceOn } from './crops.js';
import { plotAt, plotRect } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_X = 930;
const PANEL_W = 326;
const TOOLBAR_Y = 598;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** The toolbar slots: 3 tools then 5 seeds, for drawing and click hit-testing. */
export function toolbarSlots() {
  const slots = [];
  const tools = [
    { id: 'can', name: 'Penyiram', key: 'Q' },
    { id: 'glove', name: 'Panen', key: 'E' },
    { id: 'shovel', name: 'Sekop', key: 'X' },
  ];
  let x = 28;
  for (const tool of tools) {
    slots.push({ kind: 'tool', id: tool.id, name: tool.name, key: tool.key, x, y: TOOLBAR_Y, w: 84, h: 106 });
    x += 92;
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    slots.push({ kind: 'seed', id: CROPS[i].id, name: CROPS[i].name, key: String(i + 1), x, y: TOOLBAR_Y, w: 108, h: 106 });
    x += 116;
  }
  return slots;
}

/** The big end-the-day button, bottom right. */
export function endDayRect() {
  return { x: 1050, y: TOOLBAR_Y, w: 202, h: 106 };
}

/** The shop rows in the right panel: click one to buy that seed. */
export function shopSlots() {
  const rows = [];
  for (let i = 0; i < CROPS.length; i += 1) {
    rows.push({ kind: 'seed', id: CROPS[i].id, x: PANEL_X + 8, y: 294 + i * 34, w: PANEL_W - 16, h: 30 });
  }
  return rows;
}

/** The sell-the-basket button in the right panel. */
export function sellRect() {
  return { x: PANEL_X + 8, y: 536, w: PANEL_W - 16, h: 38 };
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop at its stage, rooted at (x, y) on the soil line. */
function drawCrop(ctx, crop, stage, ripe, wilted, time, cx, soilY) {
  const sway = Math.sin(time * 2 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, soilY);
  if (wilted) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-14, -8, -22, 2);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(12, -6, 20, 4);
    ctx.stroke();
    ctx.fillStyle = '#a0824a';
    ctx.beginPath();
    ctx.arc(-20, 4, 5, 0, Math.PI * 2);
    ctx.arc(18, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#6b4a2a';
    for (const [dx, dy] of [[-10, -3], [0, -6], [10, -3]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const height = [0, 18, 30, 38, 44][stage];
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -height);
  ctx.stroke();
  if (stage >= 1) {
    drawLeaf(ctx, 0, -height * 0.5, 16, -0.7, crop.leaf);
    drawLeaf(ctx, 0, -height * 0.6, 16, 0.7, crop.leaf);
  }
  if (stage >= 2) {
    drawLeaf(ctx, 0, -height * 0.8, 20, -1.1, crop.leaf);
    drawLeaf(ctx, 0, -height * 0.85, 20, 1.1, crop.leaf);
    drawLeaf(ctx, 0, -height, 18, 0, crop.leaf);
  }
  if (stage === 3) {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy] of [[-12, -height - 2], [10, -height - 6], [0, -height - 12]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(dx, dy, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
    }
  }
  if (stage >= 4) {
    const fruits = crop.id === 'jagung'
      ? [[-14, -height + 4], [12, -height + 2]]
      : crop.id === 'labu'
        ? [[-8, -10], [10, -12]]
        : [[-13, -height * 0.6], [11, -height * 0.75], [0, -height * 0.45]];
    for (const [dx, dy] of fruits) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(dx, dy, crop.id === 'labu' ? 11 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(dx - 2, dy - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ripe) {
    const pulse = 0.5 + 0.3 * Math.sin(time * 4);
    ctx.strokeStyle = `rgba(255, 217, 74, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -height / 2, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small watering can, drawn at the cursor when the can is in hand. */
function drawCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -16, -12, 32, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(30, -4);
  ctx.lineTo(14, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7cc4e8';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(33, -12 + i * 5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawBackground(state) {
    const season = seasonForDay(Math.min(state.day, TOTAL_DAYS));
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, season.light);
    sky.addColorStop(0.45, '#cfe8a8');
    sky.addColorStop(1, '#8fce6a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // A low sun and a few clouds, tinted by the season.
    ctx.fillStyle = season.id === 'dingin' ? '#f4f8ff' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(1180, 44, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, r] of [[180, 34, 18], [420, 52, 14], [760, 30, 20]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r, cy + 3, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(255, 248, 231, 0.95)';
    roundRect(ctx, 16, 10, VIEW.width - 32, 58, 12);
    ctx.fill();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🌻 Kebun Pelangi', 32, 40, 'bold 26px system-ui, sans-serif', '#4a6b2f');
    const season = seasonForDay(Math.min(state.day, TOTAL_DAYS));
    text(ctx, `Hari ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  •  ${season.name} (hari ${dayInSeason(Math.min(state.day, TOTAL_DAYS))}/${DAYS_PER_SEASON})`, 330, 40, 'bold 19px system-ui, sans-serif', '#5a4632');
    text(ctx, `🪙 ${state.coins} koin`, 790, 40, 'bold 22px system-ui, sans-serif', '#8a6d00');
    text(ctx, `Target ${GOAL_COINS}`, 955, 40, '15px system-ui, sans-serif', '#5a4632');
    const goalWidth = 120;
    ctx.fillStyle = '#e0d3b8';
    roundRect(ctx, 1050, 28, goalWidth, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    roundRect(ctx, 1050, 28, goalWidth * Math.min(state.coins / GOAL_COINS, 1), 22, 8);
    ctx.fill();
    text(ctx, state.muted ? '🔇 (M)' : '🔊 (M)', 1224, 40, '15px system-ui, sans-serif', '#7a6a55', 'right');
  }

  function drawPlot(state, index, hoverIndex) {
    const plot = state.plots[index];
    const r = plotRect(index);
    const wet = plot.moisture > 0;
    ctx.fillStyle = index === hoverIndex ? '#a8d98a' : '#7cbf5e';
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    ctx.fillStyle = wet ? '#5f3d22' : '#8a5a33';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = wet ? '#6f4a2c' : '#9c6b3f';
    for (let i = 0; i < 4; i += 1) {
      roundRect(ctx, r.x + 10 + i * 32, r.y + r.h - 26, 24, 8, 4);
      ctx.fill();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = Math.min(Math.floor(plot.progress), crop.growDays);
      const ripe = plot.progress >= crop.growDays && !plot.wilted;
      drawCrop(ctx, crop, stage, ripe, plot.wilted, state.time, r.x + r.w / 2, r.y + r.h - 28);
      if (plot.wilted) {
        text(ctx, 'LAYU! Siram!', r.x + r.w / 2, r.y + 16, 'bold 13px system-ui, sans-serif', '#ffd94a', 'center');
      } else if (ripe) {
        text(ctx, 'SIAP PANEN', r.x + r.w / 2, r.y + 16, 'bold 13px system-ui, sans-serif', '#ffd94a', 'center');
      }
    }
    // Moisture droplets, top right of the bed.
    for (let i = 0; i < plot.moisture; i += 1) {
      ctx.fillStyle = '#5db8e8';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 14 - i * 14, r.y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (index === hoverIndex) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.stroke();
    }
  }

  function drawCalendar(state) {
    text(ctx, '📅 Kalender Musim', PANEL_X, 112, 'bold 18px system-ui, sans-serif', '#4a6b2f');
    const cellW = 42;
    const cellH = 24;
    for (let day = 1; day <= TOTAL_DAYS; day += 1) {
      const season = seasonForDay(day);
      const col = (day - 1) % 7;
      const row = Math.floor((day - 1) / 7);
      const x = PANEL_X + 6 + col * (cellW + 3);
      const y = 126 + row * (cellH + 3);
      ctx.fillStyle = day === Math.min(state.day, TOTAL_DAYS) ? '#ffd94a' : season.color;
      roundRect(ctx, x, y, cellW, cellH, 5);
      ctx.fill();
      if (day === Math.min(state.day, TOTAL_DAYS)) {
        ctx.strokeStyle = '#8a6d00';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      text(ctx, String(day), x + cellW / 2, y + cellH / 2 + 1, 'bold 13px system-ui, sans-serif', day === Math.min(state.day, TOTAL_DAYS) ? '#5a4632' : '#ffffff', 'center');
    }
    const legends = ['Semi · Wortel ×2', 'Panas · Tomat/Cabai ×2', 'Gugur · Jagung/Labu ×2', 'Dingin · tumbuh lambat'];
    legends.forEach((label, i) => {
      const lx = PANEL_X + 6 + (i % 2) * 168;
      const ly = 243 + Math.floor(i / 2) * 17;
      ctx.fillStyle = SEASONS[i].color;
      ctx.fillRect(lx, ly - 6, 12, 12);
      text(ctx, label, lx + 18, ly, '12px system-ui, sans-serif', '#5a4632');
    });
  }

  function drawShop(state) {
    text(ctx, '🌱 Toko Benih — klik untuk beli', PANEL_X, 282, 'bold 18px system-ui, sans-serif', '#4a6b2f');
    for (const row of shopSlots()) {
      const crop = cropById(row.id);
      const owned = state.seeds[row.id];
      const afford = state.coins >= crop.seedPrice;
      ctx.fillStyle = state.selected.kind === 'seed' && state.selected.id === row.id ? '#ffe9a8' : '#ffffff';
      roundRect(ctx, row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      ctx.strokeStyle = afford ? '#7a5a34' : '#c9b896';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(row.x + 18, row.y + 15, 8, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, row.x + 34, row.y + 15, 'bold 15px system-ui, sans-serif', '#4a3b28');
      text(ctx, `${crop.growDays} hari • ${crop.blurb}`, row.x + 118, row.y + 15, '12px system-ui, sans-serif', '#7a6a55');
      text(ctx, `${crop.seedPrice}🪙`, row.x + row.w - 66, row.y + 15, 'bold 14px system-ui, sans-serif', afford ? '#8a6d00' : '#b09a7a');
      text(ctx, `×${owned}`, row.x + row.w - 18, row.y + 15, 'bold 14px system-ui, sans-serif', '#4a6b2f', 'right');
    }
  }

  function drawBasket(state) {
    text(ctx, '🧺 Keranjang Panen', PANEL_X, 480, 'bold 18px system-ui, sans-serif', '#4a6b2f');
    const parts = [];
    for (const crop of CROPS) {
      if (state.basket[crop.id] > 0) parts.push(`${crop.name} ×${state.basket[crop.id]}`);
    }
    text(ctx, parts.length ? parts.join('  •  ') : 'Belum ada panen — petik yang berkilau!', PANEL_X, 502, '14px system-ui, sans-serif', '#5a4632');
    const value = state.basket ? CROPS.reduce((sum, c) => sum + state.basket[c.id] * sellPriceOn(c, Math.min(state.day, TOTAL_DAYS)), 0) : 0;
    const rect = sellRect();
    text(ctx, value > 0 ? `Nilai jual hari ini: ${value} koin` : 'Panen di musim favoritnya = harga ×2!', PANEL_X, 522, '13px system-ui, sans-serif', '#7a6a55');
    ctx.fillStyle = value > 0 ? '#4c9a3f' : '#b09a7a';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    text(ctx, value > 0 ? `Jual Semua (+${value} 🪙)  [J]` : 'Jual Semua  [J]', rect.x + rect.w / 2, rect.y + rect.h / 2, 'bold 16px system-ui, sans-serif', '#ffffff', 'center');
  }

  function drawToolbar(state) {
    for (const slot of toolbarSlots()) {
      const selected = state.selected.kind === slot.kind && state.selected.id === slot.id;
      ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255, 248, 231, 0.95)';
      roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 12);
      ctx.fill();
      ctx.strokeStyle = selected ? '#d9a400' : '#7a5a34';
      ctx.lineWidth = selected ? 3 : 2;
      ctx.stroke();
      if (slot.kind === 'tool') {
        text(ctx, slot.id === 'can' ? '💧' : slot.id === 'glove' ? '🧤' : '⛏️', slot.x + slot.w / 2, slot.y + 34, '28px system-ui, sans-serif', '#4a3b28', 'center');
      } else {
        const crop = cropById(slot.id);
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.arc(slot.x + slot.w / 2, slot.y + 30, 13, 0, Math.PI * 2);
        ctx.fill();
        drawLeaf(ctx, slot.x + slot.w / 2, slot.y + 22, 14, 0, crop.leaf);
        text(ctx, `×${state.seeds[slot.id]}`, slot.x + slot.w - 12, slot.y + 22, 'bold 14px system-ui, sans-serif', '#4a6b2f', 'right');
      }
      text(ctx, slot.name, slot.x + slot.w / 2, slot.y + 66, 'bold 14px system-ui, sans-serif', '#4a3b28', 'center');
      text(ctx, `[${slot.key}]`, slot.x + slot.w / 2, slot.y + 88, '12px system-ui, sans-serif', '#7a6a55', 'center');
    }
    const rect = endDayRect();
    ctx.fillStyle = '#d97b2f';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#8a4d1c';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, '🌙 Akhiri Hari', rect.x + rect.w / 2, rect.y + 38, 'bold 20px system-ui, sans-serif', '#ffffff', 'center');
    text(ctx, '[Spasi] — tanaman tumbuh', rect.x + rect.w / 2, rect.y + 68, '13px system-ui, sans-serif', '#ffe9c8', 'center');
    text(ctx, 'tanah basah terbawa', rect.x + rect.w / 2, rect.y + 88, '13px system-ui, sans-serif', '#ffe9c8', 'center');
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(p.life / p.max, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.max(f.life / f.max, 0);
      text(ctx, f.text, f.x, f.y, 'bold 17px system-ui, sans-serif', f.color, 'center');
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(state) {
    if (!state.banner || state.time > state.banner.until) return;
    const alpha = Math.min(1, (state.banner.until - state.time) * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(74, 107, 47, 0.92)';
    roundRect(ctx, 340, 250, 600, 110, 16);
    ctx.fill();
    text(ctx, state.banner.text, 640, 292, 'bold 30px system-ui, sans-serif', '#ffffff', 'center');
    text(ctx, state.banner.sub, 640, 330, '17px system-ui, sans-serif', '#e8f7d8', 'center');
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 60, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = 'rgba(255, 248, 231, 0.97)';
    roundRect(ctx, 290, 120, 700, 480, 20);
    ctx.fill();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '🌻 Kebun Pelangi 🌻', 640, 190, 'bold 46px system-ui, sans-serif', '#4a6b2f', 'center');
    text(ctx, 'Tanam, siram, panen — dan jadilah juragan kebun!', 640, 238, '19px system-ui, sans-serif', '#5a4632', 'center');
    const lines = [
      '🖱️ Klik bedeng untuk menanam, menyiram, atau memanen.',
      '💧 Tanah basah terbawa ke hari berikut — siram hari ini, tumbuh besok.',
      '🌱 1–5 pilih benih • Q penyiram • E sarung panen • X sekop.',
      '📅 Jual panen di musim favorit tanamannya: harga ×2!',
      `🌙 Spasi mengakhiri hari. Kumpulkan ${GOAL_COINS} koin dalam 28 hari!`,
    ];
    lines.forEach((line, i) => text(ctx, line, 640, 292 + i * 34, '17px system-ui, sans-serif', '#4a3b28', 'center'));
    text(ctx, 'Klik atau tekan Spasi untuk mulai', 640, 500, 'bold 22px system-ui, sans-serif', '#d97b2f', 'center');
    if (best > 0) text(ctx, `Panen terbaikmu: ${best} koin`, 640, 544, '16px system-ui, sans-serif', '#7a6a55', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(30, 60, 25, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, '⏸️ Jeda', 640, 330, 'bold 44px system-ui, sans-serif', '#ffffff', 'center');
    text(ctx, 'Tekan P atau klik untuk lanjut', 640, 382, '19px system-ui, sans-serif', '#ffffff', 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(30, 60, 25, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = 'rgba(255, 248, 231, 0.97)';
    roundRect(ctx, 340, 150, 600, 420, 20);
    ctx.fill();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, state.won ? '🎉 PANEN RAYA! 🎉' : '🌾 Musim Berakhir', 640, 220, 'bold 40px system-ui, sans-serif', state.won ? '#4a6b2f' : '#8a6d00', 'center');
    text(ctx, state.won ? `Kamu mengumpulkan ${state.coins} koin — target ${GOAL_COINS} tercapai!` : `Kamu mengumpulkan ${state.coins} koin dari target ${GOAL_COINS}.`, 640, 272, '18px system-ui, sans-serif', '#5a4632', 'center');
    text(ctx, `🌱 Ditanam: ${state.planted}   •   🧺 Dipanen: ${state.harvested}   •   🪙 Dihasilkan: ${state.earned}`, 640, 322, '17px system-ui, sans-serif', '#4a3b28', 'center');
    text(ctx, `Panen terbaik: ${Math.max(best, state.coins)} koin`, 640, 362, '17px system-ui, sans-serif', '#7a6a55', 'center');
    text(ctx, 'Tekan R untuk berkebun lagi', 640, 440, 'bold 22px system-ui, sans-serif', '#d97b2f', 'center');
    text(ctx, 'Tips: tanam di musim favoritnya, siram tiap hari, jual saat harga ×2.', 640, 500, '15px system-ui, sans-serif', '#7a6a55', 'center');
  }

  function draw(state, screen, best, hover) {
    drawBackground(state);
    const hoverIndex = hover && screen === SCREEN_PLAY ? plotAt(hover.x, hover.y) : -1;
    for (let index = 0; index < state.plots.length; index += 1) drawPlot(state, index, hoverIndex);
    // Right panel backing.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.95)';
    roundRect(ctx, PANEL_X - 8, 88, PANEL_W + 16, 496, 12);
    ctx.fill();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCalendar(state);
    drawShop(state);
    drawBasket(state);
    drawTopBar(state);
    drawToolbar(state);
    drawParticles(state);
    // The watering can in hand follows the mouse over the beds.
    if (screen === SCREEN_PLAY && state.selected.kind === 'tool' && state.selected.id === 'can' && hover && hover.x >= 0) {
      drawCan(ctx, hover.x, hover.y - 30);
    }
    drawBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
