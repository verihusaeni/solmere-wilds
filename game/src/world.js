// Building the world of Solmere: biomes, water, roads, forests, the town,
// coins, creatures and villagers. Pure data generation — no DOM, no drawing —
// so render.js can pre-paint the ground once and main.js can simulate on top.

import { WORLD, LANDMARKS, ROADS, VEHICLES, VILLAGERS, landmarkById } from './config.js';
import { makeRandom, makeNoise, clamp, dist } from './random.js';

// Where the water and the special ground live, as soft-edged ellipses.
const LAKE = { x: 1500, y: 1780, rx: 430, ry: 300 };
const OASIS = { x: 3000, y: 1450, rx: 190, ry: 140 };
const SEA_EDGE = 300; // the western shore: everything left of this is sea

const ellipseField = (e, x, y) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2;

// The river runs from the snowy north-east down to Mirror Lake.
export const RIVER = [
  [2920, 560], [2620, 780], [2320, 980], [2080, 1220], [1900, 1480], [1720, 1660],
];

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 0; i < RIVER.length - 1; i += 1) {
    best = Math.min(best, distanceToSegment(x, y, ...RIVER[i], ...RIVER[i + 1]));
  }
  return best;
}

export function roadSegments() {
  return ROADS.map(([a, b]) => {
    const A = landmarkById(a), B = landmarkById(b);
    return [A.x, A.y, B.x, B.y];
  });
}

export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const s of roadSegments()) best = Math.min(best, distanceToSegment(x, y, ...s));
  return best;
}

// One biome name per point; the ground painter and the creature spawner share it.
export function makeBiomeField(seed) {
  const noise = makeNoise(seed);
  return function biomeAt(x, y) {
    const n = noise(x / 420, y / 420);
    if (x < SEA_EDGE + Math.sin(y / 260) * 60 + n * 90) return 'sea';
    if (ellipseField(LAKE, x, y) < 1) return 'lake';
    if (ellipseField(OASIS, x, y) < 0.55) return 'oasis';
    if (distanceToRiver(x, y) < 46) return 'river';
    const shore = ellipseField(LAKE, x, y) < 1.35 || x < SEA_EDGE + 190;
    if (shore) return 'sand';
    if (x > 2120 && y < 640 + n * 320) return n > 0.42 ? 'snow' : 'pine-snow';
    if (x > 2280 - n * 340 && y > 1120) return n > 0.55 ? 'dune' : 'desert';
    if (x < 1350 && y < 950) return n > 0.45 ? 'pine' : 'meadow-dark';
    if (n > 0.72) return 'meadow-dark';
    if (n < 0.28) return 'meadow-light';
    return 'meadow';
  };
}

export const isWater = (biome) => biome === 'sea' || biome === 'lake' || biome === 'river' || biome === 'oasis';

// Town houses around Port Solmere, plus the special landmark buildings.
function buildBuildings(rng) {
  const buildings = [];
  const roofs = ['#c94f38', '#2e7d8c', '#d9a441', '#7a5aa0', '#4f8f5a', '#b85c7a'];
  const port = landmarkById('port');
  for (let i = 0; i < 26; i += 1) {
    const angle = rng.range(0, Math.PI * 2);
    const radius = rng.range(90, 330);
    const x = port.x + Math.cos(angle) * radius;
    const y = port.y + Math.sin(angle) * radius * 0.72;
    if (x < 470) continue;
    buildings.push({
      kind: 'house', x, y, w: rng.range(64, 104), h: rng.range(52, 80),
      roof: rng.pick(roofs), wall: rng.pick(['#f3e5cf', '#eed9b8', '#e8dcc8', '#f6ecd9']),
    });
  }
  buildings.push({ kind: 'lighthouse', ...pick(landmarkById('lighthouse')), w: 54, h: 54 });
  buildings.push({ kind: 'windmill', ...pick(landmarkById('windmill')), w: 70, h: 70 });
  buildings.push({ kind: 'shrine', ...pick(landmarkById('shrine')), w: 90, h: 90 });
  buildings.push({ kind: 'peak-shrine', ...pick(landmarkById('peak')), w: 96, h: 96 });
  buildings.push({ kind: 'ruins', ...pick(landmarkById('ruins')), w: 300, h: 220 });
  buildings.push({ kind: 'camp', ...pick(landmarkById('camp')), w: 150, h: 110 });
  buildings.push({ kind: 'harbor', ...pick(landmarkById('harbor')), w: 220, h: 90 });
  return buildings;
}
const pick = (l) => ({ x: l.x, y: l.y });

// Trees, rocks, cacti, flowers and grass tufts, scattered by biome and kept
// off the roads and out of the water so the route always stays readable.
function scatterFeatures(rng, biomeAt) {
  const features = [];
  const solid = [];
  for (let i = 0; i < 2600; i += 1) {
    const x = rng.range(60, WORLD.w - 60);
    const y = rng.range(60, WORLD.h - 60);
    const biome = biomeAt(x, y);
    if (isWater(biome)) continue;
    const nearRoad = distanceToRoad(x, y) < 58;
    const nearPlace = LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 95);
    if (biome === 'pine' || biome === 'pine-snow') {
      if (!nearRoad && rng.chance(0.85)) {
        features.push({ kind: 'pine', x, y, s: rng.range(0.8, 1.5), snow: biome === 'pine-snow' });
        solid.push({ x, y, r: 13 });
      }
    } else if (biome === 'desert' || biome === 'dune') {
      if (rng.chance(0.17)) features.push({ kind: 'cactus', x, y, s: rng.range(0.7, 1.3) });
      else if (rng.chance(0.25)) { features.push({ kind: 'rock', x, y, s: rng.range(0.6, 1.4) }); solid.push({ x, y, r: 16 }); }
    } else if (biome === 'snow') {
      if (rng.chance(0.35)) { features.push({ kind: 'rock', x, y, s: rng.range(0.8, 1.8), snow: true }); solid.push({ x, y, r: 18 }); }
    } else if (!nearRoad && !nearPlace && rng.chance(0.42)) {
      features.push({ kind: 'tree', x, y, s: rng.range(0.8, 1.45), hue: rng.pick(['#4f9e4d', '#63b356', '#3e8f57', '#7ab648']) });
      solid.push({ x, y, r: 13 });
    } else if (rng.chance(0.5)) {
      features.push({ kind: rng.chance(0.4) ? 'flowers' : 'grass', x, y, s: rng.range(0.7, 1.3),
        hue: rng.pick(['#ff8fab', '#ffd166', '#c77dff', '#ffffff']) });
    }
  }
  // Mountain silhouettes ringing the snowy north-east.
  for (let i = 0; i < 26; i += 1) {
    const x = rng.range(2250, 3520), y = rng.range(90, 620);
    if (dist(x, y, 2920, 480) < 240) continue;
    features.push({ kind: 'mountain', x, y, s: rng.range(1.4, 2.6) });
    solid.push({ x, y: y + 30, r: 70 });
  }
  return { features, solid };
}

function scatterCoins(rng, biomeAt) {
  const coins = [];
  // A generous trail along every road, plus rings at the landmarks.
  for (const [ax, ay, bx, by] of roadSegments()) {
    const steps = Math.floor(dist(ax, ay, bx, by) / 150);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const x = ax + (bx - ax) * t + rng.range(-46, 46);
      const y = ay + (by - ay) * t + rng.range(-46, 46);
      if (!isWater(biomeAt(x, y))) coins.push({ x, y, taken: false, phase: rng.range(0, 6.28) });
    }
  }
  for (const l of LANDMARKS) {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const x = l.x + Math.cos(a) * 120, y = l.y + Math.sin(a) * 100;
      if (!isWater(biomeAt(x, y))) coins.push({ x, y, taken: false, phase: rng.range(0, 6.28) });
    }
  }
  return coins;
}

function spawnCreatures(rng, biomeAt) {
  const creatures = [];
  const spots = [
    ['slime', 900, 900], ['slime', 1300, 1500], ['slime', 1700, 1100], ['slime', 1100, 1900],
    ['wolf', 700, 450], ['wolf', 950, 650], ['wolf', 1400, 520], ['wolf', 2300, 700],
    ['scorpion', 2550, 1600], ['scorpion', 2850, 2050], ['scorpion', 3100, 1750], ['scorpion', 2400, 1950],
    ['slime', 2050, 1450], ['wolf', 2650, 550],
  ];
  for (const [kind, x, y] of spots) {
    creatures.push({
      kind, x: x + rng.range(-60, 60), y: y + rng.range(-60, 60),
      homeX: x, homeY: y, angle: rng.range(0, 6.28), wander: rng.range(0, 3),
      health: null, flash: 0, knockX: 0, knockY: 0, alive: true,
    });
  }
  const ruins = landmarkById('ruins');
  creatures.push({
    kind: 'warden', x: ruins.x, y: ruins.y - 40, homeX: ruins.x, homeY: ruins.y - 40,
    angle: 0, wander: 0, health: null, flash: 0, knockX: 0, knockY: 0, alive: true, boss: true,
  });
  return creatures;
}

export function buildWorld(seed) {
  const rng = makeRandom(seed);
  const biomeAt = makeBiomeField(seed);
  const buildings = buildBuildings(rng);
  const { features, solid } = scatterFeatures(rng, biomeAt);
  const colliders = [...solid];
  for (const b of buildings) {
    if (b.kind === 'house') colliders.push({ x: b.x, y: b.y + 8, r: Math.max(b.w, b.h) * 0.42 });
    if (b.kind === 'lighthouse' || b.kind === 'windmill') colliders.push({ x: b.x, y: b.y, r: 34 });
  }
  const villagers = VILLAGERS.map((v, i) => {
    const home = landmarkById(v.home);
    return { ...v, x: home.x + (i % 3 - 1) * 90, y: home.y + 70 + (i % 2) * 60,
      homeX: home.x, homeY: home.y + 80, angle: 0, wander: i, walkPhase: 0 };
  });
  return {
    seed, biomeAt, buildings, features, colliders,
    coins: scatterCoins(rng, biomeAt),
    creatures: spawnCreatures(rng, biomeAt),
    villagers,
    vehicles: VEHICLES.map((v) => ({ ...v, angle: -0.4, rider: false })),
    gems: LANDMARKS.slice(3, 10).map((l, i) => ({
      x: l.x + 150, y: l.y - 90, taken: false, phase: i, hue: ['#ff5d8f', '#4cc9f0', '#ffd166'][i % 3],
    })),
  };
}
