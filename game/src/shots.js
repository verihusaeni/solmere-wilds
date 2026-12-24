// Deterministic screenshot scenes (?shot=cover|map|cart|warden&seed=7).
// Each scene stages a genuine moment of the game — same generated world,
// same simulation, same drawing — by placing the hero, the camera, the
// quest and the time of day, exactly as a player could reach them.

import { landmarkById } from './config.js';

export function stageShotScene(state, name, announce) {
  state.staged = true;
  const p = state.player;
  const place = (x, y, angle, camX, camY, zoom) => {
    p.x = x; p.y = y; p.angle = angle;
    state.camera.x = camX; state.camera.y = camY; state.camera.zoom = zoom;
  };
  const mount = (kind, nearX) => {
    const vehicle = state.world.vehicles.find(
      (v) => v.kind === kind && Math.abs(v.x - nearX) < 900,
    ) || state.world.vehicles[0];
    vehicle.rider = true;
    vehicle.x = p.x; vehicle.y = p.y; vehicle.angle = p.angle;
    p.vehicle = vehicle;
    p.speed = vehicle.speed;
  };

  if (name === 'cover') {
    // Morning above Port Solmere: town, harbor, windmill, lake shore and the
    // golden route to the first quest, Bram the horse waiting beside Wren.
    state.mode = 'playing';
    state.dayPhase = 0.36;
    state.questIndex = 0;
    state.coins = 6;
    place(880, 1330, -0.75, 1090, 1240, 0.6);
  } else if (name === 'map') {
    // The full parchment map mid-journey, route drawn to Frostpeak Shrine.
    state.mode = 'playing';
    state.dayPhase = 0.42;
    state.questIndex = 5;
    state.coins = 34;
    state.gems = 2;
    const camp = landmarkById('camp');
    place(camp.x - 60, camp.y + 90, -0.5, camp.x, camp.y, 1.0);
    state.mapOpen = true;
  } else if (name === 'cart') {
    // Sunset in the desert: driving the Ruins Buggy past cacti and scorpions
    // toward the Sunken Crown Ruins on the final quest.
    state.mode = 'playing';
    state.dayPhase = 0.715;
    state.questIndex = 7;
    state.coins = 57;
    state.gems = 3;
    state.defeated = 9;
    place(2330, 1690, 0.38, 2500, 1755, 0.85);
    mount('cart', 2620);
  } else if (name === 'warden') {
    // Night at the ruins: sword out against the half-beaten Stone Warden,
    // lighthouse-dark sky, fireflies and the quest banner up.
    state.mode = 'playing';
    state.dayPhase = 0.705;
    state.questIndex = 7;
    state.coins = 64;
    state.gems = 4;
    state.defeated = 11;
    const ruins = landmarkById('ruins');
    place(ruins.x - 120, ruins.y + 120, -1.05, ruins.x - 20, ruins.y + 30, 0.95);
    p.swing = 0.16;
    for (const c of state.world.creatures) {
      if (!c.boss && Math.hypot(c.homeX - ruins.x, c.homeY - ruins.y) < 700) c.alive = false;
    }
    const warden = state.world.creatures.find((c) => c.boss);
    if (warden) { warden.health = 118; }
  } else {
    state.mode = 'title';
    state.dayPhase = 0.38;
    place(1010, 1265, -0.7, 1240, 1180, 0.58);
  }
  // Let the HUD readouts settle on the staged quest before the first frame.
  state.banner = state.banner && { ...state.banner, time: 3.4 };
}
