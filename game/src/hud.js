// The heads-up display: health and energy bars, the quest panel with its
// distance readout, the circular minimap, the full parchment map (M), the
// title and victory screens, and the quest-complete banner. The minimap and
// the full map draw a miniature of the real ground, so the route, the
// landmarks and the hero's position always match the world.

import { WORLD, LANDMARKS, QUESTS } from './config.js';
import { roundRect } from './render.js';
import { clamp } from './random.js';

function panel(g, x, y, w, h, alpha = 0.72) {
  g.fillStyle = `rgba(13,28,42,${alpha})`;
  roundRect(g, x, y, w, h, 16); g.fill();
  g.strokeStyle = 'rgba(255,217,130,0.5)';
  g.lineWidth = 2;
  roundRect(g, x, y, w, h, 16); g.stroke();
}

function bar(g, x, y, w, fraction, color, label, valueText) {
  g.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(g, x, y, w, 17, 8); g.fill();
  g.fillStyle = color;
  if (fraction > 0.01) { roundRect(g, x + 2, y + 2, (w - 4) * clamp(fraction, 0, 1), 13, 6); g.fill(); }
  g.font = '800 12.5px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillStyle = '#ffffff';
  g.fillText(`${label}  ${valueText}`, x + 9, y + 13.5);
}

// The minimap: a round window of the pre-painted ground around the hero,
// with landmark dots, the golden route and a north compass.
function drawMinimap(g, state, cx, cy, radius) {
  const { ground, player, routeTarget } = state;
  const span = 1500; // world units across the minimap
  g.save();
  g.beginPath(); g.arc(cx, cy, radius, 0, 6.29); g.clip();
  g.fillStyle = '#1d6f9f';
  g.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  g.drawImage(
    ground,
    (player.x - span / 2) / 2, (player.y - span / 2) / 2, span / 2, span / 2,
    cx - radius, cy - radius, radius * 2, radius * 2,
  );
  const toMap = (x, y) => [
    cx + (x - player.x) / span * radius * 2,
    cy + (y - player.y) / span * radius * 2,
  ];
  if (routeTarget) {
    const [tx, ty] = toMap(routeTarget.x, routeTarget.y);
    g.strokeStyle = '#ffbe28'; g.lineWidth = 3.4; g.setLineDash([2, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(tx, ty); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#ffbe28';
    g.beginPath(); g.arc(clamp(tx, cx - radius + 12, cx + radius - 12), clamp(ty, cy - radius + 12, cy + radius - 12), 7, 0, 6.29); g.fill();
    g.fillStyle = '#7a4d00';
    g.font = '900 11px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('!', clamp(tx, cx - radius + 12, cx + radius - 12), clamp(ty, cy - radius + 12, cy + radius - 12) + 4);
  }
  for (const l of LANDMARKS) {
    const [mx, my] = toMap(l.x, l.y);
    if (Math.hypot(mx - cx, my - cy) > radius - 8) continue;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(mx, my, 3.6, 0, 6.29); g.fill();
    g.strokeStyle = 'rgba(20,40,60,0.8)'; g.lineWidth = 1.6; g.stroke();
  }
  // The hero as a white arrow turned toward the walk direction.
  g.save();
  g.translate(cx, cy);
  g.rotate(player.angle);
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#17324a'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(11, 0); g.lineTo(-7, -7); g.lineTo(-3, 0); g.lineTo(-7, 7);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle = 'rgba(255,217,130,0.85)';
  g.lineWidth = 3.4;
  g.beginPath(); g.arc(cx, cy, radius, 0, 6.29); g.stroke();
  g.fillStyle = '#17324a';
  g.beginPath(); g.arc(cx, cy - radius, 13, 0, 6.29); g.fill();
  g.strokeStyle = 'rgba(255,217,130,0.9)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffe9a8';
  g.font = '900 14px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText('N', cx, cy - radius + 5);
  g.font = '700 12px system-ui, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('M — map', cx, cy + radius + 19);
}

export function drawHud(g, state, view) {
  const p = state.player;
  // Top-left: portrait, health, energy, coins and gems.
  panel(g, 18, 16, 304, 118);
  g.fillStyle = '#2e7d8c';
  g.beginPath(); g.arc(58, 58, 30, 0, 6.29); g.fill();
  g.strokeStyle = '#ffd982'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#f2c49b';
  g.beginPath(); g.arc(58, 52, 15, 0, 6.29); g.fill();
  g.fillStyle = '#4a3226';
  g.beginPath(); g.arc(58, 47, 15, Math.PI, 6.29); g.fill();
  g.fillStyle = '#26313d';
  g.beginPath(); g.arc(52, 53, 2.2, 0, 6.29); g.fill();
  g.beginPath(); g.arc(64, 53, 2.2, 0, 6.29); g.fill();
  g.fillStyle = '#ffffff';
  g.font = '900 19px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('Wren of Solmere', 98, 44);
  bar(g, 98, 54, 206, p.health / 100, '#e4572e', 'HP', `${Math.ceil(p.health)}/100`);
  bar(g, 98, 77, 206, p.energy / 100, '#57c96b', 'EN', `${Math.ceil(p.energy)}/100`);
  g.font = '800 16px system-ui, sans-serif';
  g.fillStyle = '#ffd166';
  g.beginPath(); g.arc(40, 112, 9, 0, 6.29); g.fill();
  g.fillStyle = '#ffe9a8';
  g.fillText(`× ${state.coins}`, 54, 118);
  g.fillStyle = '#4cc9f0';
  g.beginPath();
  g.moveTo(140, 100); g.lineTo(150, 112); g.lineTo(140, 124); g.lineTo(130, 112);
  g.closePath(); g.fill();
  g.fillStyle = '#cdeffb';
  g.fillText(`× ${state.gems}`, 156, 118);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = '700 14px system-ui, sans-serif';
  g.fillText(state.clockText, 226, 118);

  // Top-centre: the current quest, its progress and the distance to go.
  const quest = QUESTS[state.questIndex];
  if (quest && state.mode === 'playing') {
    const w = Math.min(560, view.w - 700);
    const x = view.w / 2 - w / 2;
    panel(g, x, 16, w, 92);
    g.textAlign = 'center';
    g.fillStyle = '#ffd982';
    g.font = '900 13px system-ui, sans-serif';
    g.fillText(`QUEST ${state.questIndex + 1} OF ${QUESTS.length}`, view.w / 2, 40);
    g.fillStyle = '#ffffff';
    g.font = '900 23px system-ui, sans-serif';
    g.fillText(quest.title, view.w / 2, 68);
    g.font = '600 15.5px system-ui, sans-serif';
    g.fillStyle = 'rgba(255,255,255,0.92)';
    const progress = state.questProgressText ? `  ·  ${state.questProgressText}` : '';
    const distance = state.routeDistance !== null ? `  ·  ${Math.round(state.routeDistance)} m` : '';
    g.fillText(`${quest.text}${progress}${distance}`, view.w / 2, 93);
  }

  drawMinimap(g, state, view.w - 128, 128, 104);

  // Bottom-left: controls reminder; bottom-right: speed and ride state.
  panel(g, 18, view.h - 66, 566, 50, 0.55);
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.font = '700 14.5px system-ui, sans-serif'; g.textAlign = 'left';
  g.fillText('WASD move · Shift sprint · E ride / talk · Space or click sword · M map · N sound · P pause', 34, view.h - 35);

  if (p.vehicle || p.speed > 8) {
    panel(g, view.w - 238, view.h - 86, 220, 70, 0.62);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = '900 30px system-ui, sans-serif';
    g.fillText(`${Math.round(p.speed / 9)} km/h`, view.w - 128, view.h - 46);
    g.font = '700 13.5px system-ui, sans-serif';
    g.fillStyle = '#ffd982';
    g.fillText(p.vehicle ? `Riding ${p.vehicle.label} — E to hop off` : 'On foot', view.w - 128, view.h - 26);
  }

  // Context prompt ("Press E to ride…") and villager speech.
  if (state.prompt) {
    g.font = '800 17px system-ui, sans-serif';
    const w = g.measureText(state.prompt).width + 44;
    panel(g, view.w / 2 - w / 2, view.h - 128, w, 44, 0.8);
    g.fillStyle = '#ffffff'; g.textAlign = 'center';
    g.fillText(state.prompt, view.w / 2, view.h - 100);
  }
  if (state.speech) {
    const s = state.speech;
    g.font = '700 16.5px system-ui, sans-serif';
    const w = Math.max(g.measureText(s.line).width, g.measureText(s.name).width) + 48;
    panel(g, view.w / 2 - w / 2, view.h - 216, w, 72, 0.85);
    g.textAlign = 'center';
    g.fillStyle = '#ffd982';
    g.font = '900 14px system-ui, sans-serif';
    g.fillText(s.name.toUpperCase(), view.w / 2, view.h - 188);
    g.fillStyle = '#ffffff';
    g.font = '600 17px system-ui, sans-serif';
    g.fillText(`“${s.line}”`, view.w / 2, view.h - 160);
  }

  // Quest-complete / announcement banner across the middle.
  if (state.banner) {
    const a = clamp(state.banner.time, 0, 1);
    g.globalAlpha = a;
    const w = 560, x = view.w / 2 - w / 2, y = view.h * 0.235;
    panel(g, x, y, w, 92, 0.88);
    g.textAlign = 'center';
    g.fillStyle = '#ffd982';
    g.font = '900 15px system-ui, sans-serif';
    g.fillText(state.banner.kicker, view.w / 2, y + 31);
    g.fillStyle = '#ffffff';
    g.font = '900 28px system-ui, sans-serif';
    g.fillText(state.banner.title, view.w / 2, y + 65);
    g.globalAlpha = 1;
  }
}

// The full parchment map: the whole world, every landmark named, the golden
// route drawn end to end and the hero marked where they stand.
export function drawFullMap(g, state, view) {
  g.fillStyle = 'rgba(8,18,30,0.72)';
  g.fillRect(0, 0, view.w, view.h);
  const mapW = Math.min(view.w - 140, (view.h - 150) * (WORLD.w / WORLD.h));
  const mapH = mapW * (WORLD.h / WORLD.w);
  const x0 = view.w / 2 - mapW / 2, y0 = view.h / 2 - mapH / 2 + 16;
  g.fillStyle = '#e9d8ae';
  roundRect(g, x0 - 26, y0 - 62, mapW + 52, mapH + 104, 20); g.fill();
  g.strokeStyle = '#a97e46'; g.lineWidth = 4;
  roundRect(g, x0 - 26, y0 - 62, mapW + 52, mapH + 104, 20); g.stroke();
  g.fillStyle = '#5d4028';
  g.font = '900 30px Georgia, serif'; g.textAlign = 'center';
  g.fillText('The Wilds of Solmere', view.w / 2, y0 - 24);
  g.save();
  roundRect(g, x0, y0, mapW, mapH, 12); g.clip();
  g.drawImage(state.ground, x0, y0, mapW, mapH);
  const toMap = (x, y) => [x0 + x / WORLD.w * mapW, y0 + y / WORLD.h * mapH];
  if (state.routeTarget) {
    const [px, py] = toMap(state.player.x, state.player.y);
    const [tx, ty] = toMap(state.routeTarget.x, state.routeTarget.y);
    g.strokeStyle = '#e08a00'; g.lineWidth = 4.4; g.setLineDash([3, 11]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#ffbe28';
    g.beginPath(); g.arc(tx, ty, 12, 0, 6.29); g.fill();
    g.strokeStyle = '#7a4d00'; g.lineWidth = 2.6; g.stroke();
    g.fillStyle = '#7a4d00';
    g.font = '900 16px system-ui, sans-serif';
    g.fillText('!', tx, ty + 6);
  }
  for (const l of LANDMARKS) {
    const [mx, my] = toMap(l.x, l.y);
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(mx, my, 5.5, 0, 6.29); g.fill();
    g.strokeStyle = '#5d4028'; g.lineWidth = 2.2; g.stroke();
    g.font = '800 14.5px system-ui, sans-serif';
    const w = g.measureText(l.label).width + 14;
    g.fillStyle = 'rgba(255,250,235,0.88)';
    roundRect(g, mx - w / 2, my - 34, w, 21, 9); g.fill();
    g.fillStyle = '#43301c';
    g.fillText(l.label, mx, my - 19);
  }
  const [hx, hy] = toMap(state.player.x, state.player.y);
  g.save();
  g.translate(hx, hy);
  g.rotate(state.player.angle);
  g.fillStyle = '#c0392b';
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(15, 0); g.lineTo(-10, -10); g.lineTo(-4, 0); g.lineTo(-10, 10);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.restore();
  g.strokeStyle = '#a97e46'; g.lineWidth = 3;
  roundRect(g, x0, y0, mapW, mapH, 12); g.stroke();
  g.fillStyle = '#5d4028';
  g.font = '700 15.5px system-ui, sans-serif';
  g.fillText('Golden dashes: your quest route · red arrow: you · press M or click to close', view.w / 2, y0 + mapH + 32);
}

export function drawTitle(g, state, view) {
  const grad = g.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(8,24,44,0.25)');
  grad.addColorStop(0.55, 'rgba(8,24,44,0.08)');
  grad.addColorStop(1, 'rgba(8,24,44,0.62)');
  g.fillStyle = grad;
  g.fillRect(0, 0, view.w, view.h);
  g.textAlign = 'center';
  g.fillStyle = 'rgba(10,26,42,0.55)';
  const title = 'SOLMERE WILDS';
  g.font = '900 92px Georgia, serif';
  g.fillText(title, view.w / 2 + 4, 138 + 4);
  g.fillStyle = '#ffe9a8';
  g.fillText(title, view.w / 2, 138);
  g.font = 'italic 700 25px Georgia, serif';
  g.fillStyle = '#ffffff';
  g.fillText('An open world of ports, pine forests, desert ruins and a snowy peak', view.w / 2, 182);
  const lines = [
    'Explore on foot, ride Bram the horse or drive the dune cart.',
    'Follow the golden route through eight quests to the Sunken Crown.',
    '',
    'WASD / arrows — move        Shift — sprint        E — ride & talk',
    'Space / click — sword        M — full map        P — pause',
  ];
  const w = 760, x = view.w / 2 - w / 2, y = view.h - 330;
  panel(g, x, y, w, 196, 0.78);
  g.font = '600 19.5px system-ui, sans-serif';
  lines.forEach((line, i) => {
    g.fillStyle = i < 2 ? '#ffffff' : 'rgba(255,233,168,0.95)';
    g.fillText(line, view.w / 2, y + 44 + i * 31);
  });
  const pulse = 1 + Math.sin(state.time * 3.2) * 0.03;
  g.save();
  g.translate(view.w / 2, view.h - 86);
  g.scale(pulse, pulse);
  g.fillStyle = '#e4572e';
  roundRect(g, -190, -34, 380, 68, 34); g.fill();
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 3.4;
  roundRect(g, -190, -34, 380, 68, 34); g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '900 27px system-ui, sans-serif';
  g.fillText('▶  START THE ADVENTURE', 0, 10);
  g.restore();
}

export function drawVictory(g, state, view) {
  g.fillStyle = 'rgba(8,20,36,0.55)';
  g.fillRect(0, 0, view.w, view.h);
  const w = 780, x = view.w / 2 - w / 2, y = view.h / 2 - 240;
  panel(g, x, y, w, 480, 0.9);
  g.textAlign = 'center';
  g.font = '64px system-ui, sans-serif';
  g.fillText('👑', view.w / 2, y + 96);
  g.fillStyle = '#ffe9a8';
  g.font = '900 52px Georgia, serif';
  g.fillText('The Sunken Crown is yours!', view.w / 2, y + 168);
  g.fillStyle = '#ffffff';
  g.font = '600 20.5px system-ui, sans-serif';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  const lines = [
    'The Stone Warden crumbles, the crystal shrines sing,',
    'and every road in Solmere is safe again — thanks to you.',
    '',
    `Quests finished: ${QUESTS.length} of ${QUESTS.length}      Coins gathered: ${state.coins}`,
    `Gems found: ${state.gems} of ${state.world.gems.length}      Creatures driven off: ${state.defeated}`,
    `Journey time: ${mins}:${String(secs).padStart(2, '0')}`,
  ];
  lines.forEach((line, i) => g.fillText(line, view.w / 2, y + 224 + i * 34));
  g.fillStyle = '#e4572e';
  roundRect(g, view.w / 2 - 210, y + 396, 420, 60, 30); g.fill();
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 3;
  roundRect(g, view.w / 2 - 210, y + 396, 420, 60, 30); g.stroke();
  g.fillStyle = '#ffffff';
  g.font = '900 23px system-ui, sans-serif';
  g.fillText('KEEP EXPLORING  (Enter)', view.w / 2, y + 434);
}
