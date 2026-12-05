// Every tuning number, colour and definition in one place.
// The playfield is a fixed 1280x900 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
//
// THREE STAR SYSTEMS, ONE LAYOUT. Every system is the same tuned geometry
// (star, station, nebula, belt, helium spots, site slots) with its own
// names, colours and descriptions: SYSTEMS holds the three instances, and
// SITES is the flat list of all 30 (so SITES.length is the mission total
// and every count in the game derives from it). No per-system code exists
// anywhere else: the world, renderer and autopilot all read SYSTEMS and
// SITES, and switch system by index.
export const FIELD = { width: 1280, height: 900 };
export const STEP = 1 / 60;
export const BEST_KEY = 'space-explorer.best';

// HUD bar at the top, log panel on the right; the star map lives in between.
export const HUD = { height: 78 };
export const LOGPANEL = { x: 964, y: 86, width: 300, height: 798 };

export const SHIP = {
  radius: 14,
  thrustAccel: 300,
  turnSpeed: 3.4,
  maxSpeed: 340,
  drag: 0.12,
  brake: 3.2,
  fuelDrain: 0.9,
  startX: 170,
  startY: 660,
  startAngle: -Math.PI / 2,
};

// The shared layout: identical geometry in every system, tuned once.
export const SYSTEM_LAYOUT = {
  star: { x: 480, y: 450, radius: 55, flareRadius: 170, flareDamage: 8 },
  station: { x: 170, y: 720, radius: 26, dockRadius: 92, winRadius: 92 },
  nebula: { x: 845, y: 300, radius: 210 },
  belt: { count: 14, centerX: 640, centerY: 400, ringRadius: 95, damage: 12 },
  heliumSpots: [
    [560, 330], [700, 330], [580, 470], [720, 470],
    [480, 300], [760, 600], [300, 450], [900, 560],
    [150, 320], [330, 800],
  ],
};

// Geometry aliases: the star, station, nebula, belt and helium spots sit in
// the same place in every system, so code that only needs positions reads
// these; anything that differs per system reads SYSTEMS instead.
export const STAR = SYSTEM_LAYOUT.star;
export const STATION = SYSTEM_LAYOUT.station;
export const NEBULA = SYSTEM_LAYOUT.nebula;
export const ASTEROIDS = SYSTEM_LAYOUT.belt;
export const HELIUM_SPOTS = SYSTEM_LAYOUT.heliumSpots;

// One slot per discovery site: position, kind, drawing style and whether it
// hides in the nebula. The three systems fill the same ten slots with their
// own worlds, so the route, the flare danger and the scan ranges play the
// same in every system.
const SLOTS = [
  { slot: 'samudra', kind: 'planet', style: 'ocean', x: 250, y: 290, radius: 34, hidden: false },
  { slot: 'katala', kind: 'planet', style: 'desert', x: 360, y: 630, radius: 30, hidden: false },
  { slot: 'rimba', kind: 'planet', style: 'forest', x: 630, y: 240, radius: 36, hidden: false },
  { slot: 'bara', kind: 'planet', style: 'lava', x: 615, y: 545, radius: 30, hidden: false },
  { slot: 'eska', kind: 'planet', style: 'ice', x: 830, y: 170, radius: 32, hidden: true },
  { slot: 'puspa', kind: 'planet', style: 'ring', x: 870, y: 710, radius: 38, hidden: true },
  { slot: 'melati', kind: 'derelict', style: 'wreck', x: 855, y: 430, radius: 18, hidden: true },
  { slot: 'safir', kind: 'planet', style: 'bands', x: 140, y: 150, radius: 32, hidden: false },
  { slot: 'lumut', kind: 'planet', style: 'marsh', x: 180, y: 480, radius: 30, hidden: false },
  { slot: 'senja', kind: 'planet', style: 'dusk', x: 420, y: 820, radius: 30, hidden: false },
];

// The three systems, in warp order. Each entry fills the ten slots above
// in order, so site i of a system always sits in SLOTS[i].
const SYSTEM_DEFS = [
  {
    id: 'kenanga', name: 'KENANGA', starName: 'KENANGA',
    starBody: ['#fff6c8', '#ffc23c', '#ff7a1e'],
    starGlow: ['rgba(255, 220, 120, 0.95)', 'rgba(255, 160, 60, 0.55)', 'rgba(255, 120, 40, 0)'],
    stationName: 'KENANGA STATION', nebulaName: 'NILAM MIST',
    nebulaHues: ['120, 80, 220', '60, 140, 220'],
    sites: [
      { name: 'PLANET SAMUDRA', color: '#2f7fd0', color2: '#7ec8f2', desc: 'Blue Samudra — vast oceans cover almost its entire surface.' },
      { name: 'PLANET KATALA', color: '#c98f4a', color2: '#e8c07a', desc: 'Katala desert — sandstorms swallow ancient craters.' },
      { name: 'PLANET RIMBA', color: '#2e9e4f', color2: '#8fd07a', desc: 'Rimba forest — green canopy covers an uncharted continent.' },
      { name: 'PLANET BARA', color: '#d84a1e', color2: '#f2a03c', desc: 'Burning Bara — lava flows near the Kenanga star\'s flare zone.' },
      { name: 'PLANET ESKA', color: '#cfe8f5', color2: '#ffffff', desc: 'Frozen Eska — pale blue glaciers at the system\'s edge.' },
      { name: 'PLANET PUSPA', color: '#8a5fd0', color2: '#4fd0c0', desc: 'Puspa, the farthest garden — rich in crystals, farthest from home.' },
      { name: 'WRECK OF SS MELATI', color: '#9aa5b1', color2: '#d7dee6', desc: 'The SS Melati wreck — its final log still lies in the ruins.' },
      { name: 'PLANET SAFIR', color: '#3b5bdb', color2: '#8fb8ff', desc: 'Deep-blue Safir — a thin ring band glitters at its poles.' },
      { name: 'PLANET LUMUT', color: '#7a9e2e', color2: '#c8e07a', desc: 'Lumut marsh — yellow-green marsh covers its lowlands.' },
      { name: 'PLANET SENJA', color: '#d04a6e', color2: '#f2a0b8', desc: 'Pink Senja — its sky always looks like sunset.' },
    ],
  },
  {
    id: 'nilam', name: 'NILAM', starName: 'NILAM',
    starBody: ['#e8fff6', '#4fd0c0', '#1e7fd0'],
    starGlow: ['rgba(140, 240, 220, 0.95)', 'rgba(60, 180, 220, 0.55)', 'rgba(40, 120, 255, 0)'],
    stationName: 'NILAM STATION', nebulaName: 'EMERALD MIST',
    nebulaHues: ['40, 200, 140', '20, 140, 200'],
    sites: [
      { name: 'PLANET OMBAK', color: '#1e7fa8', color2: '#7ed8f2', desc: 'Ombak ocean — waves roll across a world without shores.' },
      { name: 'PLANET TOPAS', color: '#c9a24a', color2: '#f2d07a', desc: 'Topas desert — golden dunes hide topaz crystals.' },
      { name: 'PLANET ZAMRUD', color: '#1e9e5a', color2: '#7ad08a', desc: 'Zamrud jungle — emerald canopy over a living continent.' },
      { name: 'PLANET DELIMA', color: '#c22e3c', color2: '#f27a6a', desc: 'Burning Delima — ruby lava runs under a cracked crust.' },
      { name: 'PLANET MUTIARA', color: '#dceef5', color2: '#ffffff', desc: 'Frozen Mutiara — pearl glaciers at the system\'s edge.' },
      { name: 'PLANET INTAN', color: '#8a5fd0', color2: '#c8a8ff', desc: 'Intan, the farthest jewel — crystal fields, farthest from home.' },
      { name: 'WRECK OF SS CEMPAKA', color: '#9aa5b1', color2: '#d7dee6', desc: 'The SS Cempaka wreck — its final log still lies in the ruins.' },
      { name: 'PLANET BAYU', color: '#4a6fd0', color2: '#8fb8ff', desc: 'Stormy Bayu — winds race around its pale bands.' },
      { name: 'PLANET KALA', color: '#5a7a2e', color2: '#a8c86a', desc: 'Kala marsh — dark moss covers its lowlands.' },
      { name: 'PLANET ARUNIKA', color: '#d07a2e', color2: '#f2c08a', desc: 'Dawn Arunika — its sky always looks like sunrise.' },
    ],
  },
  {
    id: 'kirana', name: 'KIRANA', starName: 'KIRANA',
    starBody: ['#fff0f8', '#e88ac0', '#8a4fd0'],
    starGlow: ['rgba(255, 180, 220, 0.95)', 'rgba(200, 120, 255, 0.55)', 'rgba(140, 80, 255, 0)'],
    stationName: 'KIRANA STATION', nebulaName: 'VIOLET VEIL',
    nebulaHues: ['160, 80, 220', '220, 80, 180'],
    sites: [
      { name: 'PLANET TIRTA', color: '#2f6fd0', color2: '#7ec8f2', desc: 'Tirta ocean — sacred blue water covers the whole world.' },
      { name: 'PLANET CENDANA', color: '#b08a4a', color2: '#e8c07a', desc: 'Cendana desert — sandalwood dunes under twin moons.' },
      { name: 'PLANET LESTARI', color: '#2e8e4f', color2: '#8fd07a', desc: 'Lestari preserve — an untouched green continent.' },
      { name: 'PLANET FAJAR', color: '#d84a1e', color2: '#f2a03c', desc: 'Burning Fajar — dawn lava flows near the flare zone.' },
      { name: 'PLANET PURNAMA', color: '#e8e0f5', color2: '#ffffff', desc: 'Pale Purnama — a full-moon world of white glaciers.' },
      { name: 'PLANET KENCANA', color: '#c98f2e', color2: '#ffd23c', desc: 'Kencana, the farthest garden — golden fields, farthest from home.' },
      { name: 'WRECK OF SS ARUNA', color: '#9aa5b1', color2: '#d7dee6', desc: 'The SS Aruna wreck — its final log still lies in the ruins.' },
      { name: 'PLANET MAWAR', color: '#d04a6e', color2: '#f2a0b8', desc: 'Rose Mawar — pink bands circle a gentle world.' },
      { name: 'PLANET NUSA', color: '#6a9e3e', color2: '#c8e07a', desc: 'Nusa marsh — green islands dot its shallow seas.' },
      { name: 'PLANET ANGGREK', color: '#8a5fd0', color2: '#d0a8f2', desc: 'Orchid Anggrek — violet dusk never leaves its sky.' },
    ],
  },
];

export const SYSTEMS = SYSTEM_DEFS;

// Flat list of all 30 discovery sites, in warp order (Kenanga 10, Nilam
// 10, Kirana 10). Every count in the game derives from SITES.length.
export const SITES = SYSTEMS.flatMap((sys, system) => sys.sites.map((s, i) => ({
  id: sys.id + '-' + SLOTS[i].slot,
  system,
  kind: SLOTS[i].kind,
  style: SLOTS[i].style,
  name: s.name,
  x: SLOTS[i].x,
  y: SLOTS[i].y,
  radius: SLOTS[i].radius,
  color: s.color,
  color2: s.color2,
  desc: s.desc,
  hidden: SLOTS[i].hidden,
})));

export const SCAN = { range: 220, rangeUpgraded: 352, duration: 1.5, cooldown: 3, revealRadius: 250 };

// Warp between systems: dock at any station, press W. Warp Drive halves
// the fuel cost.
export const WARP = { cost: 30, costUpgraded: 15 };

export const UPGRADES = [
  { id: 'tank', key: '1', name: 'LARGE TANK', cost: 40, desc: 'Max fuel 100 → 160' },
  { id: 'scanner', key: '2', name: 'LONG-RANGE SCANNER', cost: 30, desc: 'Scan range +60%' },
  { id: 'shield', key: '3', name: 'HULL SHIELD', cost: 50, desc: 'Hull +50, damage halved' },
  { id: 'warp', key: '4', name: 'WARP DRIVE', cost: 35, desc: 'Warp fuel cost 30 → 15' },
  { id: 'magnet', key: '5', name: 'MAGNET', cost: 25, desc: 'Helium pickup radius doubled' },
  { id: 'turbo', key: '6', name: 'TURBO THRUST', cost: 45, desc: 'Max speed +40%' },
];

export const REWARD = { kristal: 15, data: 20 };
export const HELIUM = { fuel: 20, kristal: 5 };

export const PALETTE = {
  backdrop: '#04060f',
  space: '#070b1d',
  panel: 'rgba(10, 16, 36, 0.92)',
  panelBorder: '#2a3a6b',
  text: '#eef2ff',
  muted: '#9aa8cc',
  gold: '#ffd23c',
  cyan: '#4fd0e8',
  green: '#5ee88a',
  red: '#ff5a4e',
  orange: '#ff9a3c',
  fuel: '#ffb03c',
  hull: '#5ee88a',
  banner: '#ffd23c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
