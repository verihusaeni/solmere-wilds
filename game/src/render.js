// Drawing Solmere: the ground is pre-painted once onto an offscreen canvas
// (biomes, water, roads, bridges), then each frame draws that ground, the
// golden quest route, and every building, tree, creature and character in
// y-order so the world reads with real depth. Pure canvas, no image assets.

import { WORLD, LANDMARKS, CREATURE_KINDS } from './config.js';
import { roadSegments, RIVER, isWater } from './world.js';
import { clamp } from './random.js';

const BIOME_COLORS = {
  sea: '#1d6f9f', lake: '#2b93c4', river: '#35a3cf', oasis: '#2b93c4',
  sand: '#ecd9a0', meadow: '#79c25e', 'meadow-light': '#8fd06e', 'meadow-dark': '#5da653',
  pine: '#4c9455', 'pine-snow': '#7fae8d', snow: '#eef4f8',
  desert: '#eec27a', dune: '#f4d48d',
};

// Paint the whole 3600x2600 ground at half scale once; frames blit the view.
export function paintGround(world) {
  const scale = 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.w * scale;
  canvas.height = WORLD.h * scale;
  const g = canvas.getContext('2d');
  g.scale(scale, scale);
  const tile = WORLD.tile;
  for (let y = 0; y < WORLD.h; y += tile) {
    for (let x = 0; x < WORLD.w; x += tile) {
      const biome = world.biomeAt(x + tile / 2, y + tile / 2);
      g.fillStyle = BIOME_COLORS[biome] || '#79c25e';
      g.fillRect(x - 1, y - 1, tile + 2, tile + 2);
    }
  }
  // Soft biome mottling so the ground never looks like flat tiles.
  for (let i = 0; i < 900; i += 1) {
    const x = (i * 613) % WORLD.w, y = (i * 389) % WORLD.h;
    const biome = world.biomeAt(x, y);
    if (isWater(biome)) continue;
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.beginPath(); g.ellipse(x, y, 60 + (i % 5) * 22, 30 + (i % 3) * 14, i, 0, 6.29); g.fill();
  }
  // Sandy shore rim around the lake and oasis.
  g.strokeStyle = 'rgba(236,217,160,0.9)';
  g.lineWidth = 26;
  g.beginPath(); g.ellipse(1500, 1780, 430, 300, 0, 0, 6.29); g.stroke();
  g.beginPath(); g.ellipse(3000, 1450, 190, 140, 0, 0, 6.29); g.stroke();
  // The river, with pale banks.
  for (const [width, color] of [[74, '#d9e8c8'], [56, BIOME_COLORS.river]]) {
    g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    RIVER.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();
  }
  // Dirt roads between the landmarks: dark edge, pale centre, dashed middle.
  for (const pass of [[46, '#b98d54'], [36, '#dcbc82']]) {
    g.strokeStyle = pass[1]; g.lineWidth = pass[0]; g.lineCap = 'round';
    for (const [ax, ay, bx, by] of roadSegments()) {
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    }
  }
  g.strokeStyle = 'rgba(255,244,214,0.65)'; g.lineWidth = 4; g.setLineDash([26, 30]);
  for (const [ax, ay, bx, by] of roadSegments()) {
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  }
  g.setLineDash([]);
  // Old Stone Bridge deck over the river crossing.
  g.save();
  g.translate(1980, 1300); g.rotate(-0.62);
  g.fillStyle = '#9aa3ad'; roundRect(g, -105, -28, 210, 56, 10); g.fill();
  g.fillStyle = '#7d8794';
  for (let i = -2; i <= 2; i += 1) g.fillRect(i * 42 - 3, -28, 6, 56);
  g.fillStyle = '#6b7480'; g.fillRect(-105, -34, 210, 9); g.fillRect(-105, 25, 210, 9);
  g.restore();
  return canvas;
}

export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function shadow(g, x, y, rx, ry) {
  g.fillStyle = 'rgba(20,40,25,0.28)';
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill();
}

// ---- scenery pieces -------------------------------------------------------

function drawTree(g, f) {
  const s = f.s;
  shadow(g, f.x + 8, f.y + 6, 30 * s, 11 * s);
  g.fillStyle = '#7a5230';
  g.fillRect(f.x - 4 * s, f.y - 16 * s, 8 * s, 20 * s);
  for (const [dx, dy, r] of [[0, -44, 30], [-20, -28, 21], [20, -28, 21]]) {
    g.fillStyle = f.hue;
    g.beginPath(); g.arc(f.x + dx * s, f.y + dy * s, r * s, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath(); g.arc(f.x + (dx - 8) * s, f.y + (dy - 9) * s, r * 0.45 * s, 0, 6.29); g.fill();
  }
}

function drawPine(g, f) {
  const s = f.s;
  shadow(g, f.x + 7, f.y + 5, 24 * s, 9 * s);
  g.fillStyle = '#6b4630';
  g.fillRect(f.x - 3.5 * s, f.y - 12 * s, 7 * s, 16 * s);
  const greens = f.snow ? ['#3f7d5c', '#4c8f6a', '#5da37a'] : ['#2f6e46', '#388255', '#439664'];
  greens.forEach((color, i) => {
    const w = (34 - i * 8) * s, top = f.y - (34 + i * 24) * s;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(f.x - w, top + 30 * s); g.lineTo(f.x, top); g.lineTo(f.x + w, top + 30 * s);
    g.closePath(); g.fill();
  });
  if (f.snow) {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.moveTo(f.x - 9 * s, f.y - 76 * s); g.lineTo(f.x, f.y - 92 * s);
    g.lineTo(f.x + 9 * s, f.y - 76 * s); g.closePath(); g.fill();
  }
}

function drawFeature(g, f, time) {
  if (f.kind === 'tree') drawTree(g, f);
  else if (f.kind === 'pine') drawPine(g, f);
  else if (f.kind === 'mountain') {
    const s = f.s;
    g.fillStyle = '#8d99a8';
    g.beginPath();
    g.moveTo(f.x - 90 * s, f.y + 40 * s); g.lineTo(f.x, f.y - 110 * s); g.lineTo(f.x + 90 * s, f.y + 40 * s);
    g.closePath(); g.fill();
    g.fillStyle = '#a7b4c2';
    g.beginPath();
    g.moveTo(f.x, f.y - 110 * s); g.lineTo(f.x + 90 * s, f.y + 40 * s); g.lineTo(f.x + 18 * s, f.y + 40 * s);
    g.closePath(); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(f.x - 26 * s, f.y - 68 * s); g.lineTo(f.x, f.y - 110 * s); g.lineTo(f.x + 26 * s, f.y - 68 * s);
    g.lineTo(f.x + 8 * s, f.y - 78 * s); g.lineTo(f.x - 6 * s, f.y - 66 * s);
    g.closePath(); g.fill();
  } else if (f.kind === 'rock') {
    const s = f.s;
    shadow(g, f.x + 5, f.y + 5, 22 * s, 8 * s);
    g.fillStyle = f.snow ? '#c3cedb' : '#98a0a8';
    g.beginPath();
    g.moveTo(f.x - 20 * s, f.y + 8 * s); g.lineTo(f.x - 10 * s, f.y - 14 * s);
    g.lineTo(f.x + 8 * s, f.y - 18 * s); g.lineTo(f.x + 20 * s, f.y + 8 * s);
    g.closePath(); g.fill();
    if (f.snow) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(f.x, f.y - 14 * s, 11 * s, 5 * s, 0, 0, 6.29); g.fill(); }
  } else if (f.kind === 'cactus') {
    const s = f.s;
    shadow(g, f.x + 6, f.y + 4, 16 * s, 6 * s);
    g.fillStyle = '#3f9e63';
    roundRect(g, f.x - 7 * s, f.y - 52 * s, 14 * s, 54 * s, 7 * s); g.fill();
    roundRect(g, f.x - 22 * s, f.y - 38 * s, 10 * s, 24 * s, 5 * s); g.fill();
    roundRect(g, f.x + 12 * s, f.y - 44 * s, 10 * s, 28 * s, 5 * s); g.fill();
    g.fillStyle = '#ff8fab';
    g.beginPath(); g.arc(f.x, f.y - 54 * s, 5 * s, 0, 6.29); g.fill();
  } else if (f.kind === 'flowers') {
    g.fillStyle = f.hue;
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.7 + f.x;
      g.beginPath(); g.arc(f.x + Math.cos(a) * 12 * f.s, f.y + Math.sin(a) * 7 * f.s, 3.4, 0, 6.29); g.fill();
    }
  } else if (f.kind === 'grass') {
    g.strokeStyle = 'rgba(46,110,52,0.7)'; g.lineWidth = 2.4;
    const sway = Math.sin(time * 1.6 + f.x * 0.05) * 2;
    for (let i = -1; i <= 1; i += 1) {
      g.beginPath();
      g.moveTo(f.x + i * 6, f.y);
      g.quadraticCurveTo(f.x + i * 7 + sway, f.y - 10 * f.s, f.x + i * 9 + sway * 1.6, f.y - 15 * f.s);
      g.stroke();
    }
  }
}

// ---- buildings ------------------------------------------------------------

function drawHouse(g, b, night) {
  shadow(g, b.x + 10, b.y + b.h / 2, b.w * 0.55, 14);
  g.fillStyle = b.wall;
  g.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.fillRect(b.x - b.w / 2, b.y + b.h / 2 - 10, b.w, 10);
  // Roof: a bold gable with a ridge line and chimney.
  g.fillStyle = b.roof;
  g.beginPath();
  g.moveTo(b.x - b.w / 2 - 9, b.y - b.h / 2 + 4);
  g.lineTo(b.x, b.y - b.h / 2 - 34);
  g.lineTo(b.x + b.w / 2 + 9, b.y - b.h / 2 + 4);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath();
  g.moveTo(b.x, b.y - b.h / 2 - 34);
  g.lineTo(b.x + b.w / 2 + 9, b.y - b.h / 2 + 4);
  g.lineTo(b.x, b.y - b.h / 2 + 4);
  g.closePath(); g.fill();
  g.fillStyle = '#8a6a52';
  g.fillRect(b.x + b.w / 4, b.y - b.h / 2 - 30, 11, 20);
  // Door and glowing windows.
  g.fillStyle = '#6b4630';
  roundRect(g, b.x - 9, b.y + b.h / 2 - 30, 18, 30, 7); g.fill();
  g.fillStyle = night > 0.35 ? '#ffd166' : '#bfe3f2';
  g.fillRect(b.x - b.w / 2 + 10, b.y - 6, 15, 15);
  g.fillRect(b.x + b.w / 2 - 25, b.y - 6, 15, 15);
  g.strokeStyle = 'rgba(90,60,40,0.6)'; g.lineWidth = 2;
  g.strokeRect(b.x - b.w / 2 + 10, b.y - 6, 15, 15);
  g.strokeRect(b.x + b.w / 2 - 25, b.y - 6, 15, 15);
}

function drawBuilding(g, b, time, night) {
  if (b.kind === 'house') { drawHouse(g, b, night); return; }
  if (b.kind === 'lighthouse') {
    shadow(g, b.x + 12, b.y + 26, 40, 13);
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = i % 2 ? '#e4572e' : '#f6f1e7';
      const w = 46 - i * 5;
      g.fillRect(b.x - w / 2, b.y + 24 - (i + 1) * 34, w, 34);
    }
    g.fillStyle = '#33414f';
    g.fillRect(b.x - 17, b.y - 128, 34, 18);
    g.beginPath(); g.moveTo(b.x - 22, b.y - 128); g.lineTo(b.x, b.y - 152); g.lineTo(b.x + 22, b.y - 128);
    g.closePath(); g.fill();
    const glow = 0.55 + Math.sin(time * 2.2) * 0.25 + night * 0.4;
    g.fillStyle = `rgba(255,209,102,${clamp(glow, 0, 1)})`;
    g.beginPath(); g.arc(b.x, b.y - 119, 9, 0, 6.29); g.fill();
    if (night > 0.25) {
      const a = time * 0.5;
      const grad = g.createRadialGradient(b.x, b.y - 119, 10, b.x, b.y - 119, 330);
      grad.addColorStop(0, 'rgba(255,220,130,0.35)');
      grad.addColorStop(1, 'rgba(255,220,130,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(b.x, b.y - 119);
      g.arc(b.x, b.y - 119, 330, a - 0.16, a + 0.16);
      g.closePath(); g.fill();
    }
  } else if (b.kind === 'windmill') {
    shadow(g, b.x + 12, b.y + 30, 46, 14);
    g.fillStyle = '#e8dcc8';
    g.beginPath();
    g.moveTo(b.x - 30, b.y + 34); g.lineTo(b.x - 19, b.y - 72);
    g.lineTo(b.x + 19, b.y - 72); g.lineTo(b.x + 30, b.y + 34);
    g.closePath(); g.fill();
    g.fillStyle = '#b85c38';
    g.beginPath(); g.moveTo(b.x - 25, b.y - 70); g.lineTo(b.x, b.y - 100); g.lineTo(b.x + 25, b.y - 70);
    g.closePath(); g.fill();
    g.fillStyle = '#6b4630';
    roundRect(g, b.x - 10, b.y + 2, 20, 32, 8); g.fill();
    g.save();
    g.translate(b.x, b.y - 66);
    g.rotate(time * 0.45);
    for (let i = 0; i < 4; i += 1) {
      g.rotate(Math.PI / 2);
      g.fillStyle = '#f6ecd9';
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(9, -14); g.lineTo(13, -78); g.lineTo(2, -80);
      g.closePath(); g.fill();
      g.strokeStyle = '#8a6a52'; g.lineWidth = 2.5; g.stroke();
    }
    g.restore();
    g.fillStyle = '#33414f';
    g.beginPath(); g.arc(b.x, b.y - 66, 7, 0, 6.29); g.fill();
  } else if (b.kind === 'shrine' || b.kind === 'peak-shrine') {
    shadow(g, b.x, b.y + 34, 58, 16);
    g.fillStyle = b.kind === 'peak-shrine' ? '#dfe9f2' : '#cfd8dc';
    g.beginPath(); g.ellipse(b.x, b.y + 26, 62, 20, 0, 0, 6.29); g.fill();
    for (const dx of [-44, 44]) {
      g.fillStyle = '#9fb3c8';
      g.fillRect(b.x + dx - 8, b.y - 46, 16, 72);
      g.fillStyle = '#7d97b0';
      g.fillRect(b.x + dx - 12, b.y - 56, 24, 12);
    }
    const pulse = 1 + Math.sin(time * 2.4) * 0.07;
    const hue = b.kind === 'peak-shrine' ? '#7dd3fc' : '#c77dff';
    g.save();
    g.translate(b.x, b.y - 34 + Math.sin(time * 1.8) * 5);
    g.scale(pulse, pulse);
    g.fillStyle = hue;
    g.beginPath();
    g.moveTo(0, -52); g.lineTo(24, -8); g.lineTo(10, 34); g.lineTo(-10, 34); g.lineTo(-24, -8);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.55)';
    g.beginPath();
    g.moveTo(0, -52); g.lineTo(10, -8); g.lineTo(2, 30); g.lineTo(-8, -8);
    g.closePath(); g.fill();
    g.restore();
  } else if (b.kind === 'ruins') {
    // Broken colonnade and a fallen crown arch around the Warden's court.
    g.fillStyle = 'rgba(160,130,84,0.5)';
    g.beginPath(); g.ellipse(b.x, b.y + 40, 190, 96, 0, 0, 6.29); g.fill();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const x = b.x + Math.cos(a) * 165, y = b.y + Math.sin(a) * 82;
      const hgt = 52 + ((i * 37) % 70);
      shadow(g, x + 6, y + 8, 24, 8);
      g.fillStyle = '#d8c49a';
      g.fillRect(x - 13, y - hgt, 26, hgt);
      g.fillStyle = '#bfa87c';
      g.fillRect(x - 17, y - hgt - 10, 34, 12);
      g.fillRect(x - 17, y - 8, 34, 10);
      g.fillStyle = 'rgba(120,95,60,0.5)';
      g.fillRect(x - 3, y - hgt, 4, hgt);
    }
    g.strokeStyle = '#c9a86a'; g.lineWidth = 13;
    g.beginPath(); g.arc(b.x, b.y - 58, 74, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.fillStyle = '#ffd166';
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI * (1.14 + i * 0.18);
      const x = b.x + Math.cos(a) * 74, y = b.y - 58 + Math.sin(a) * 74;
      g.beginPath(); g.arc(x, y, 8, 0, 6.29); g.fill();
    }
  } else if (b.kind === 'camp') {
    for (const [dx, dy, color] of [[-52, 6, '#c97b4a'], [34, -16, '#7a9e5f'], [58, 34, '#b85c7a']]) {
      shadow(g, b.x + dx, b.y + dy + 24, 40, 11);
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(b.x + dx - 42, b.y + dy + 26);
      g.lineTo(b.x + dx, b.y + dy - 44);
      g.lineTo(b.x + dx + 42, b.y + dy + 26);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath();
      g.moveTo(b.x + dx - 13, b.y + dy + 26);
      g.lineTo(b.x + dx, b.y + dy - 8);
      g.lineTo(b.x + dx + 13, b.y + dy + 26);
      g.closePath(); g.fill();
    }
    const flicker = 1 + Math.sin(time * 11) * 0.14;
    g.fillStyle = '#ff9f43';
    g.beginPath(); g.ellipse(b.x - 4, b.y + 42, 13 * flicker, 18 * flicker, 0, 0, 6.29); g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath(); g.ellipse(b.x - 4, b.y + 46, 7, 10 * flicker, 0, 0, 6.29); g.fill();
  } else if (b.kind === 'harbor') {
    // Wooden pier and two bobbing sailboats on the shore.
    g.fillStyle = '#9a7448';
    g.fillRect(b.x - 190, b.y - 12, 200, 26);
    g.fillStyle = '#7d5c36';
    for (let i = 0; i < 6; i += 1) g.fillRect(b.x - 184 + i * 34, b.y - 12, 5, 26);
    for (const [dx, dy, sail] of [[-250, -58, '#f6f1e7'], [-268, 66, '#ffd166']]) {
      const bob = Math.sin(time * 1.7 + dx) * 4;
      g.fillStyle = '#8a5a33';
      g.beginPath();
      g.moveTo(b.x + dx - 42, b.y + dy + bob);
      g.lineTo(b.x + dx + 42, b.y + dy + bob);
      g.lineTo(b.x + dx + 26, b.y + dy + 20 + bob);
      g.lineTo(b.x + dx - 26, b.y + dy + 20 + bob);
      g.closePath(); g.fill();
      g.strokeStyle = '#5d4028'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(b.x + dx, b.y + dy + bob); g.lineTo(b.x + dx, b.y + dy - 66 + bob); g.stroke();
      g.fillStyle = sail;
      g.beginPath();
      g.moveTo(b.x + dx + 3, b.y + dy - 64 + bob);
      g.lineTo(b.x + dx + 3, b.y + dy - 6 + bob);
      g.lineTo(b.x + dx + 38, b.y + dy - 6 + bob);
      g.closePath(); g.fill();
    }
  }
}

// ---- characters -----------------------------------------------------------

// A little cloaked traveller with a bobbing walk cycle; used for the hero and,
// with different colours, for every villager.
export function drawPerson(g, x, y, opts) {
  const { cloak, skin = '#f2c49b', hair = '#4a3226', angle = 0, walkPhase = 0, moving = false, scale = 1 } = opts;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * 3.4 : Math.sin(walkPhase * 0.4) * 0.8;
  const lean = moving ? Math.sin(walkPhase) * 0.06 : 0;
  shadow(g, x, y + 4, 17 * scale, 6.5 * scale);
  g.save();
  g.translate(x, y - bob);
  g.scale(scale, scale);
  g.rotate(lean);
  // Boots stepping under the cloak.
  const step = moving ? Math.sin(walkPhase) * 8 : 0;
  g.fillStyle = '#4a3628';
  roundRect(g, -11 + step * 0.4, 8, 9, 10, 3); g.fill();
  roundRect(g, 3 - step * 0.4, 8, 9, 10, 3); g.fill();
  // Cloak body.
  g.fillStyle = cloak;
  g.beginPath();
  g.moveTo(-14, 14);
  g.quadraticCurveTo(-16, -16, 0, -20);
  g.quadraticCurveTo(16, -16, 14, 14);
  g.quadraticCurveTo(0, 19, -14, 14);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath();
  g.moveTo(-14, 14);
  g.quadraticCurveTo(-16, -16, 0, -20);
  g.quadraticCurveTo(-4, -2, -3, 15);
  g.closePath(); g.fill();
  // Belt and satchel.
  g.fillStyle = '#6b4630';
  g.fillRect(-12, 2, 24, 5);
  g.fillStyle = '#a9743f';
  roundRect(g, 7, 5, 11, 12, 3); g.fill();
  // Head, hair and a determined face turned toward the walk direction.
  g.fillStyle = skin;
  g.beginPath(); g.arc(0, -27, 11.5, 0, 6.29); g.fill();
  g.fillStyle = hair;
  g.beginPath(); g.arc(0, -30, 11.5, Math.PI * 0.95, Math.PI * 2.05); g.fill();
  g.fillRect(-11.5, -32, 4, 12);
  g.fillRect(7.5, -32, 4, 12);
  const lookX = clamp(Math.cos(angle) * 3.4, -3.4, 3.4);
  const lookY = clamp(Math.sin(angle) * 2, -1, 2.4);
  g.fillStyle = '#26313d';
  g.beginPath(); g.arc(-4 + lookX, -26 + lookY, 1.7, 0, 6.29); g.fill();
  g.beginPath(); g.arc(4 + lookX, -26 + lookY, 1.7, 0, 6.29); g.fill();
  g.strokeStyle = '#8a5a44'; g.lineWidth = 1.6;
  g.beginPath(); g.arc(lookX, -21.5 + lookY, 3.4, 0.25, Math.PI - 0.25); g.stroke();
  g.restore();
}

function drawCreature(g, c, time) {
  const spec = CREATURE_KINDS[c.kind];
  const flash = c.flash > 0;
  const body = flash ? '#ffffff' : spec.color;
  if (c.kind === 'slime') {
    const squash = 1 + Math.sin(time * 6 + c.homeX) * 0.13;
    shadow(g, c.x, c.y + 8, 22, 8);
    g.fillStyle = body;
    g.beginPath(); g.ellipse(c.x, c.y, 24 * squash, 19 / squash, 0, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath(); g.ellipse(c.x - 8, c.y - 8, 8, 5, -0.5, 0, 6.29); g.fill();
    g.fillStyle = '#1d3320';
    g.beginPath(); g.arc(c.x - 7, c.y - 2, 2.6, 0, 6.29); g.fill();
    g.beginPath(); g.arc(c.x + 7, c.y - 2, 2.6, 0, 6.29); g.fill();
    g.fillStyle = '#2f7d46';
    g.beginPath(); g.ellipse(c.x, c.y - 19 / squash, 5, 7, 0.4, 0, 6.29); g.fill();
  } else if (c.kind === 'wolf') {
    const dir = Math.cos(c.angle) >= 0 ? 1 : -1;
    const trot = Math.sin(time * 10 + c.homeX) * 4;
    shadow(g, c.x, c.y + 12, 30, 9);
    g.save(); g.translate(c.x, c.y); g.scale(dir, 1);
    g.fillStyle = body;
    roundRect(g, -26, -14, 50, 24, 11); g.fill();
    g.beginPath(); g.arc(27, -16, 13, 0, 6.29); g.fill();
    g.beginPath(); g.moveTo(34, -12); g.lineTo(48, -7); g.lineTo(34, -3); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(18, -26); g.lineTo(23, -38); g.lineTo(29, -25); g.closePath(); g.fill();
    g.strokeStyle = body; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-25, -10); g.quadraticCurveTo(-40, -16, -44, -4 + trot); g.stroke();
    g.lineWidth = 6;
    for (const [lx, ph] of [[-17, 0], [15, 1]]) {
      g.beginPath(); g.moveTo(lx, 8); g.lineTo(lx + Math.sin(time * 10 + ph * 3.1) * 6, 20); g.stroke();
    }
    g.fillStyle = '#c0392b';
    g.beginPath(); g.arc(30, -18, 2.4, 0, 6.29); g.fill();
    g.restore();
  } else if (c.kind === 'scorpion') {
    shadow(g, c.x, c.y + 10, 28, 9);
    g.save(); g.translate(c.x, c.y); g.rotate(c.angle);
    g.strokeStyle = body; g.lineWidth = 5; g.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(-8 + i * 10, side * 8);
        g.lineTo(-14 + i * 12, side * 24);
        g.stroke();
      }
    }
    g.fillStyle = body;
    g.beginPath(); g.ellipse(0, 0, 26, 15, 0, 0, 6.29); g.fill();
    g.beginPath(); g.arc(28, -14, 10, 0, 6.29); g.fill();
    g.beginPath(); g.arc(28, 14, 10, 0, 6.29); g.fill();
    g.strokeStyle = body; g.lineWidth = 8;
    g.beginPath();
    g.moveTo(-24, 0);
    g.quadraticCurveTo(-46, -6, -42, -30);
    g.stroke();
    g.fillStyle = '#8c5a1d';
    g.beginPath(); g.moveTo(-42, -30); g.lineTo(-34, -44); g.lineTo(-30, -28); g.closePath(); g.fill();
    g.fillStyle = '#40260a';
    g.beginPath(); g.arc(18, -4, 2.4, 0, 6.29); g.fill();
    g.beginPath(); g.arc(18, 4, 2.4, 0, 6.29); g.fill();
    g.restore();
  } else if (c.kind === 'warden') {
    // The Stone Warden: a hulking crowned guardian of stacked rock.
    const breathe = Math.sin(time * 1.6) * 2;
    shadow(g, c.x, c.y + 30, 52, 16);
    g.fillStyle = flash ? '#ffffff' : '#79828f';
    roundRect(g, c.x - 34, c.y - 58 + breathe, 68, 88, 16); g.fill();
    g.fillStyle = flash ? '#fff' : '#8d97a5';
    roundRect(g, c.x - 26, c.y - 52 + breathe, 52, 40, 12); g.fill();
    g.fillStyle = flash ? '#fff' : '#66707d';
    roundRect(g, c.x - 58, c.y - 44 + breathe, 24, 66, 11); g.fill();
    roundRect(g, c.x + 34, c.y - 44 + breathe, 24, 66, 11); g.fill();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.moveTo(c.x - 24, c.y - 78 + breathe);
    g.lineTo(c.x - 24, c.y - 98 + breathe); g.lineTo(c.x - 8, c.y - 84 + breathe);
    g.lineTo(c.x, c.y - 104 + breathe); g.lineTo(c.x + 8, c.y - 84 + breathe);
    g.lineTo(c.x + 24, c.y - 98 + breathe); g.lineTo(c.x + 24, c.y - 78 + breathe);
    g.closePath(); g.fill();
    g.fillStyle = '#ff5d47';
    g.beginPath(); g.arc(c.x - 11, c.y - 62 + breathe, 4.4, 0, 6.29); g.fill();
    g.beginPath(); g.arc(c.x + 11, c.y - 62 + breathe, 4.4, 0, 6.29); g.fill();
    g.fillStyle = '#4cc9f0';
    g.beginPath();
    g.moveTo(c.x, c.y - 34 + breathe); g.lineTo(c.x + 10, c.y - 16 + breathe);
    g.lineTo(c.x, c.y + 2 + breathe); g.lineTo(c.x - 10, c.y - 16 + breathe);
    g.closePath(); g.fill();
  }
  // Health bar once a creature has been hurt.
  if (c.health !== null && c.health < spec.health && c.alive) {
    const w = c.boss ? 110 : 46;
    g.fillStyle = 'rgba(20,26,34,0.65)';
    roundRect(g, c.x - w / 2, c.y - (c.boss ? 128 : 46), w, 8, 4); g.fill();
    g.fillStyle = c.boss ? '#ff5d47' : '#7ee081';
    roundRect(g, c.x - w / 2 + 1.5, c.y - (c.boss ? 128 : 46) + 1.5, (w - 3) * clamp(c.health / spec.health, 0, 1), 5, 2.5); g.fill();
  }
}

function drawVehicle(g, v, time) {
  const dir = Math.cos(v.angle) >= 0 ? 1 : -1;
  if (v.kind === 'horse') {
    const gallop = v.rider ? Math.sin(time * 13) * 5 : Math.sin(time * 1.4 + v.x) * 1.5;
    shadow(g, v.x, v.y + 18, 42, 12);
    g.save(); g.translate(v.x, v.y); g.scale(dir, 1);
    g.strokeStyle = v.color; g.lineWidth = 8; g.lineCap = 'round';
    for (const [lx, ph] of [[-24, 0], [-14, 2.4], [20, 3.4], [30, 1.2]]) {
      g.beginPath();
      g.moveTo(lx, 8);
      g.lineTo(lx + Math.sin(time * (v.rider ? 13 : 1.4) + ph) * (v.rider ? 10 : 2), 26);
      g.stroke();
    }
    g.fillStyle = v.color;
    roundRect(g, -38, -18 + gallop * 0.3, 76, 30, 14); g.fill();
    g.save();
    g.translate(34, -16 + gallop * 0.3);
    g.rotate(-0.55);
    roundRect(g, -9, -34, 18, 40, 8); g.fill();
    g.restore();
    g.beginPath(); g.ellipse(56, -38 + gallop * 0.3, 17, 10, 0.5, 0, 6.29); g.fill();
    g.beginPath(); g.moveTo(40, -48 + gallop * 0.3); g.lineTo(46, -60 + gallop * 0.3); g.lineTo(50, -46 + gallop * 0.3); g.closePath(); g.fill();
    // Mane, tail, saddle and bridle.
    g.strokeStyle = '#4a3226'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(30, -44 + gallop * 0.3); g.quadraticCurveTo(22, -24, 28, -8); g.stroke();
    g.beginPath(); g.moveTo(-38, -14); g.quadraticCurveTo(-54, 2 + gallop, -48, 22); g.stroke();
    g.fillStyle = '#c94f38';
    roundRect(g, -14, -24 + gallop * 0.3, 30, 13, 5); g.fill();
    g.fillStyle = '#26313d';
    g.beginPath(); g.arc(56, -42 + gallop * 0.3, 2.6, 0, 6.29); g.fill();
    g.restore();
  } else {
    // The dune cart: a cheerful buggy with big wheels and a striped canopy.
    shadow(g, v.x, v.y + 20, 48, 13);
    g.save(); g.translate(v.x, v.y); g.scale(dir, 1);
    const spin = v.rider ? time * 9 : 0.6;
    for (const wx of [-30, 30]) {
      g.fillStyle = '#26313d';
      g.beginPath(); g.arc(wx, 16, 17, 0, 6.29); g.fill();
      g.strokeStyle = '#d8dee6'; g.lineWidth = 3.4;
      for (let i = 0; i < 3; i += 1) {
        const a = spin + i * 2.09;
        g.beginPath();
        g.moveTo(wx - Math.cos(a) * 13, 16 - Math.sin(a) * 13);
        g.lineTo(wx + Math.cos(a) * 13, 16 + Math.sin(a) * 13);
        g.stroke();
      }
      g.fillStyle = '#ffd166';
      g.beginPath(); g.arc(wx, 16, 5, 0, 6.29); g.fill();
    }
    g.fillStyle = v.color;
    roundRect(g, -46, -12, 92, 26, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(g, -46, -12, 92, 9, 5); g.fill();
    g.fillStyle = '#33414f';
    roundRect(g, -20, -26, 38, 18, 6); g.fill();
    g.strokeStyle = '#6b4630'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-34, -10); g.lineTo(-34, -44); g.stroke();
    g.beginPath(); g.moveTo(24, -10); g.lineTo(24, -44); g.stroke();
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = i % 2 ? '#f6f1e7' : v.color;
      g.fillRect(-40 + i * 18, -52, 18, 11);
    }
    g.fillStyle = '#ffe9a8';
    g.beginPath(); g.arc(47, 0, 6, 0, 6.29); g.fill();
    g.restore();
  }
}

// ---- the frame ------------------------------------------------------------

export function drawWorld(g, state, view) {
  const { world, ground, camera, time, night } = state;
  const zoom = camera.zoom;
  const viewW = view.w / zoom, viewH = view.h / zoom;
  const left = camera.x - viewW / 2, top = camera.y - viewH / 2;

  g.save();
  g.scale(zoom, zoom);
  g.translate(-left, -top);
  // Sea fills anything beyond the painted ground.
  g.fillStyle = '#1d6f9f';
  g.fillRect(left - 40, top - 40, viewW + 80, viewH + 80);
  g.drawImage(ground, 0, 0, WORLD.w, WORLD.h);

  // Animated sparkle on the water inside the view.
  g.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 90; i += 1) {
    const x = left + ((i * 977 + Math.floor(time * 30) * 13) % Math.max(1, Math.floor(viewW)));
    const y = top + ((i * 613) % Math.max(1, Math.floor(viewH)));
    if (isWater(world.biomeAt(x, y))) {
      g.beginPath(); g.ellipse(x, y, 12 + (i % 4) * 5, 2.6, 0, 0, 6.29); g.fill();
    }
  }

  // The golden quest route: animated dashes from the hero to the target.
  if (state.routeTarget && state.mode === 'playing') {
    const p = state.player, t = state.routeTarget;
    g.strokeStyle = 'rgba(255,190,40,0.95)';
    g.lineWidth = 6 / Math.sqrt(zoom);
    g.lineCap = 'round';
    g.setLineDash([4, 26]);
    g.lineDashOffset = -time * 90;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(t.x, t.y); g.stroke();
    g.setLineDash([]);
    const pulse = 1 + Math.sin(time * 4) * 0.16;
    g.strokeStyle = '#ffbe28'; g.lineWidth = 5;
    g.beginPath(); g.arc(t.x, t.y, 44 * pulse, 0, 6.29); g.stroke();
    g.fillStyle = '#ffbe28';
    g.beginPath();
    const bobY = Math.sin(time * 4) * 7;
    g.moveTo(t.x, t.y - 66 + bobY);
    g.lineTo(t.x - 15, t.y - 96 + bobY);
    g.lineTo(t.x + 15, t.y - 96 + bobY);
    g.closePath(); g.fill();
    g.fillStyle = '#7a4d00';
    g.font = '900 26px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('!', t.x, t.y - 76 + bobY);
  }

  // Coins and gems.
  for (const coin of world.coins) {
    if (coin.taken || coin.x < left - 40 || coin.x > left + viewW + 40 || coin.y < top - 40 || coin.y > top + viewH + 40) continue;
    const bobY = Math.sin(time * 3 + coin.phase) * 3;
    const squeeze = Math.abs(Math.cos(time * 2.6 + coin.phase)) * 0.75 + 0.25;
    g.fillStyle = '#f7b731';
    g.beginPath(); g.ellipse(coin.x, coin.y + bobY, 11 * squeeze, 11, 0, 0, 6.29); g.fill();
    g.fillStyle = '#ffe08a';
    g.beginPath(); g.ellipse(coin.x, coin.y + bobY, 6.5 * squeeze, 6.5, 0, 0, 6.29); g.fill();
  }
  for (const gem of world.gems) {
    if (gem.taken) continue;
    const bobY = Math.sin(time * 2.4 + gem.phase) * 5;
    g.fillStyle = gem.hue;
    g.beginPath();
    g.moveTo(gem.x, gem.y - 20 + bobY); g.lineTo(gem.x + 13, gem.y + bobY);
    g.lineTo(gem.x, gem.y + 20 + bobY); g.lineTo(gem.x - 13, gem.y + bobY);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.beginPath();
    g.moveTo(gem.x, gem.y - 20 + bobY); g.lineTo(gem.x + 6, gem.y + bobY); g.lineTo(gem.x, gem.y + 12 + bobY);
    g.closePath(); g.fill();
  }

  // Everything with height, sorted by y for depth.
  const drawables = [];
  for (const f of world.features) {
    if (f.x > left - 160 && f.x < left + viewW + 160 && f.y > top - 200 && f.y < top + viewH + 160) {
      drawables.push({ y: f.y, draw: () => drawFeature(g, f, time) });
    }
  }
  for (const b of world.buildings) {
    drawables.push({ y: b.y + (b.h || 0) / 2, draw: () => drawBuilding(g, b, time, night) });
  }
  for (const v of world.vehicles) {
    if (!v.rider) drawables.push({ y: v.y + 14, draw: () => drawVehicle(g, v, time) });
  }
  for (const person of world.villagers) {
    drawables.push({
      y: person.y,
      draw: () => {
        drawPerson(g, person.x, person.y, {
          cloak: person.color, angle: person.angle,
          walkPhase: person.walkPhase, moving: person.moving,
        });
        g.font = '700 15px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillStyle = 'rgba(20,30,40,0.55)';
        const w = g.measureText(person.name).width + 16;
        roundRect(g, person.x - w / 2, person.y - 66, w, 21, 10); g.fill();
        g.fillStyle = '#ffffff';
        g.fillText(person.name, person.x, person.y - 51);
      },
    });
  }
  for (const c of world.creatures) {
    if (c.alive) drawables.push({ y: c.y + 10, draw: () => drawCreature(g, c, time) });
  }
  const p = state.player;
  drawables.push({
    y: p.y + (p.vehicle ? 16 : 0),
    draw: () => {
      if (p.vehicle) {
        drawVehicle(g, p.vehicle, time);
        drawPerson(g, p.x, p.y - 26, {
          cloak: '#2e7d8c', angle: p.angle, walkPhase: 0, moving: false, scale: 0.94,
        });
      } else {
        drawPerson(g, p.x, p.y, {
          cloak: '#2e7d8c', angle: p.angle, walkPhase: p.walkPhase, moving: p.moving,
        });
        // The hero's sword, swung in an arc when attacking.
        if (p.swing > 0) {
          const swingAngle = p.angle - 1.5 + (0.28 - p.swing) / 0.28 * 3;
          g.strokeStyle = 'rgba(255,255,255,0.75)';
          g.lineWidth = 15;
          g.beginPath(); g.arc(p.x, p.y - 12, 62, swingAngle - 0.5, swingAngle); g.stroke();
          g.strokeStyle = '#d8dee6'; g.lineWidth = 5; g.lineCap = 'round';
          g.beginPath();
          g.moveTo(p.x + Math.cos(swingAngle) * 20, p.y - 12 + Math.sin(swingAngle) * 20);
          g.lineTo(p.x + Math.cos(swingAngle) * 78, p.y - 12 + Math.sin(swingAngle) * 78);
          g.stroke();
        } else {
          g.strokeStyle = '#c8d2dc'; g.lineWidth = 4.5; g.lineCap = 'round';
          const hx = p.x + Math.cos(p.angle) * 17, hy = p.y - 8 + Math.sin(p.angle) * 10;
          g.beginPath(); g.moveTo(hx, hy);
          g.lineTo(hx + Math.cos(p.angle + 0.7) * 34, hy + Math.sin(p.angle + 0.7) * 34);
          g.stroke();
        }
      }
      if (p.hurtFlash > 0) {
        g.strokeStyle = `rgba(255,70,60,${p.hurtFlash * 2.4})`;
        g.lineWidth = 4;
        g.beginPath(); g.arc(p.x, p.y - 14, 34, 0, 6.29); g.stroke();
      }
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Floating particles: petals by day, fireflies by night, snow on the peak.
  for (const particle of state.particles) {
    g.fillStyle = particle.color;
    g.globalAlpha = clamp(particle.life, 0, 1);
    g.beginPath(); g.arc(particle.x, particle.y, particle.r, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;

  // Landmark nameplates for places near the view, so screenshots read the map.
  g.textAlign = 'center';
  for (const l of LANDMARKS) {
    if (l.x < left - 200 || l.x > left + viewW + 200 || l.y < top - 160 || l.y > top + viewH + 160) continue;
    g.font = '800 19px system-ui, sans-serif';
    const w = g.measureText(l.label).width + 24;
    const y = l.y - (l.kind === 'town' ? 210 : 118);
    g.fillStyle = 'rgba(16,32,46,0.62)';
    roundRect(g, l.x - w / 2, y, w, 29, 14); g.fill();
    g.fillStyle = '#ffe9a8';
    g.fillText(l.label, l.x, y + 21);
  }
  g.restore();

  // Day-night wash and vignette over the whole frame.
  if (night > 0.02) {
    g.fillStyle = `rgba(10,18,54,${night * 0.44})`;
    g.fillRect(0, 0, view.w, view.h);
  }
  if (state.dusk > 0.02) {
    g.fillStyle = `rgba(255,120,50,${state.dusk * 0.16})`;
    g.fillRect(0, 0, view.w, view.h);
  }
  const vignette = g.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(6,14,24,0.34)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, view.w, view.h);
}
