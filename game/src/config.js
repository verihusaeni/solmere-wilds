// Solmere Wilds — world constants, named landmarks and the eight-quest story route.
// Everything here is data: the simulation (world.js, main.js) and the drawing code
// (render.js, hud.js) read these tables, so the map, the route and the quests agree.

export const WORLD = { w: 3600, h: 2600, tile: 40 };

// The named places of Solmere. `kind` picks the building the renderer draws there,
// `label` is what the minimap, the full map and the floating signposts call it.
export const LANDMARKS = [
  { id: 'port',    x: 820,  y: 1420, kind: 'town',       label: 'Port Solmere' },
  { id: 'lighthouse', x: 430, y: 1780, kind: 'lighthouse', label: 'Gullwing Lighthouse' },
  { id: 'windmill', x: 1180, y: 1050, kind: 'windmill',  label: 'Miller’s Windmill' },
  { id: 'forest',  x: 760,  y: 520,  kind: 'grove',      label: 'Whisperpine Forest' },
  { id: 'shrine',  x: 1560, y: 640,  kind: 'shrine',     label: 'Crystal Shrine' },
  { id: 'lake',    x: 1500, y: 1720, kind: 'lake',       label: 'Mirror Lake' },
  { id: 'bridge',  x: 1980, y: 1300, kind: 'bridge',     label: 'Old Stone Bridge' },
  { id: 'ruins',   x: 2720, y: 1900, kind: 'ruins',      label: 'Sunken Crown Ruins' },
  { id: 'oasis',   x: 3000, y: 1450, kind: 'oasis',      label: 'Amber Oasis' },
  { id: 'peak',    x: 2920, y: 480,  kind: 'peak',       label: 'Frostpeak Shrine' },
  { id: 'camp',    x: 2260, y: 820,  kind: 'camp',       label: 'Trapper’s Camp' },
  { id: 'harbor',  x: 620,  y: 1620, kind: 'harbor',     label: 'Solmere Harbor' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Roads join the landmarks; the golden quest route is drawn along the straight
// bearing to the current target so it always reads clearly on screen and minimap.
export const ROADS = [
  ['lighthouse', 'harbor'], ['harbor', 'port'], ['port', 'windmill'],
  ['windmill', 'forest'], ['windmill', 'shrine'], ['port', 'lake'],
  ['lake', 'bridge'], ['shrine', 'camp'], ['camp', 'peak'],
  ['bridge', 'oasis'], ['oasis', 'ruins'], ['bridge', 'camp'],
];

// Eight quests, in order. `type` is what main.js checks: reach a place, gather
// coins, defeat creatures, ride a vehicle, or face the Warden at the ruins.
export const QUESTS = [
  { type: 'reach',  target: 'windmill', title: 'A Letter for the Miller',
    text: 'Follow the golden route north to Miller’s Windmill.' },
  { type: 'coins',  count: 8, title: 'Coins for the Ferry',
    text: 'Collect 8 gold coins scattered along the roads.' },
  { type: 'reach',  target: 'shrine', title: 'The Crystal Shrine',
    text: 'Cross Whisperpine and touch the Crystal Shrine.' },
  { type: 'ride',   title: 'Wheels of the Wilds',
    text: 'Find a horse or the dune cart and ride it (press E).' },
  { type: 'defeat', count: 5, title: 'Trouble on the Road',
    text: 'Drive off 5 wild creatures with your sword (Space / click).' },
  { type: 'reach',  target: 'peak', title: 'Frostpeak Shrine',
    text: 'Climb to the snowy Frostpeak Shrine in the north-east.' },
  { type: 'reach',  target: 'oasis', title: 'Amber Oasis',
    text: 'Cross the Old Stone Bridge to the Amber Oasis.' },
  { type: 'warden', title: 'The Sunken Crown',
    text: 'Enter the ruins and defeat the Stone Warden!' },
];

export const PLAYER = {
  walkSpeed: 235, sprintSpeed: 355, radius: 16, maxHealth: 100, maxEnergy: 100,
};

export const VEHICLES = [
  { kind: 'horse', x: 980, y: 1280, label: 'Bram the Horse', speed: 430, color: '#8a5a33' },
  { kind: 'cart',  x: 700, y: 1560, label: 'Dune Cart',      speed: 520, color: '#c94f38' },
  { kind: 'horse', x: 2350, y: 760, label: 'Snowmane',       speed: 450, color: '#e8e2d4' },
  { kind: 'cart',  x: 2620, y: 1720, label: 'Ruins Buggy',   speed: 540, color: '#2e7d8c' },
];

export const CREATURE_KINDS = {
  slime:    { health: 30, speed: 62,  damage: 7,  color: '#57c96b', label: 'Moss Slime' },
  wolf:     { health: 45, speed: 118, damage: 10, color: '#7d8794', label: 'Pine Wolf' },
  scorpion: { health: 40, speed: 92,  damage: 12, color: '#d99a3d', label: 'Dune Scorpion' },
  warden:   { health: 220, speed: 74, damage: 16, color: '#8d94a6', label: 'Stone Warden' },
};

export const VILLAGERS = [
  { name: 'Mira the Fisher', color: '#e07a5f', home: 'harbor', line: 'Mirror Lake glitters at dawn, friend.' },
  { name: 'Old Tobin',       color: '#6d8ea0', home: 'port',   line: 'The golden route never lies. Follow it!' },
  { name: 'Pell the Miller', color: '#d9b45b', home: 'windmill', line: 'Mind the wolves in Whisperpine.' },
  { name: 'Sister Wren',     color: '#9b7ec4', home: 'shrine', line: 'The crystal hums when the Warden stirs…' },
  { name: 'Koda the Trapper', color: '#7a9e5f', home: 'camp',  line: 'Snowmane runs fastest on the high road.' },
  { name: 'Captain Yara',    color: '#c94f38', home: 'port',   line: 'A cart beats walking to the ruins, trust me.' },
];
