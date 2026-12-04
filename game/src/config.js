// Every tuning number, colour and definition in one place.
// The playfield is a fixed 1280x900 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 900 };
export const STEP = 1 / 60;
export const BEST_KEY = 'penjelajah-antariksa.best';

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

export const STAR = { x: 480, y: 450, radius: 55, flareRadius: 170, flareDamage: 8 };
export const STATION = { x: 170, y: 720, radius: 26, dockRadius: 92, winRadius: 92 };

export const SCAN = { range: 220, rangeUpgraded: 352, duration: 1.5, cooldown: 3, revealRadius: 250 };

// One entry per discovery site. `hidden` sites sit inside the nebula and are
// not drawn on the map until the ship comes within SCAN.revealRadius.
export const SITES = [
  { id: 'samudra', kind: 'planet', name: 'PLANET SAMUDRA', x: 250, y: 290, radius: 34, color: '#2f7fd0', color2: '#7ec8f2', desc: 'Samudra biru — lautan luas menutupi hampir seluruh permukaannya.', hidden: false },
  { id: 'katala', kind: 'planet', name: 'PLANET KATALA', x: 360, y: 630, radius: 30, color: '#c98f4a', color2: '#e8c07a', desc: 'Gurun Katala — badai pasir menelan kawah-kawah tua.', hidden: false },
  { id: 'rimba', kind: 'planet', name: 'PLANET RIMBA', x: 630, y: 240, radius: 36, color: '#2e9e4f', color2: '#8fd07a', desc: 'Hutan Rimba — kanopi hijau menutupi benua yang tak terpetakan.', hidden: false },
  { id: 'bara', kind: 'planet', name: 'PLANET BARA', x: 615, y: 545, radius: 30, color: '#d84a1e', color2: '#f2a03c', desc: 'Bara membara — lava mengalir di dekat zona suar bintang Kenanga.', hidden: false },
  { id: 'eska', kind: 'planet', name: 'PLANET ESKA', x: 830, y: 170, radius: 32, color: '#cfe8f5', color2: '#ffffff', desc: 'Eska membeku — gletser biru pucat di ujung sistem.', hidden: true },
  { id: 'puspa', kind: 'planet', name: 'PLANET PUSPA', x: 870, y: 710, radius: 38, color: '#8a5fd0', color2: '#4fd0c0', desc: 'Puspa, taman terjauh — kaya kristal, paling jauh dari rumah.', hidden: true },
  { id: 'melati', kind: 'derelict', name: 'KAPAL KARAM SS MELATI', x: 855, y: 430, radius: 18, color: '#9aa5b1', color2: '#d7dee6', desc: 'Bangkai SS Melati — log terakhirnya masih tersimpan di reruntuhan.', hidden: true },
  { id: 'safir', kind: 'planet', name: 'PLANET SAFIR', x: 140, y: 150, radius: 32, color: '#3b5bdb', color2: '#8fb8ff', desc: 'Safir biru tua — sabuk cincin tipis berkilau di kutubnya.', hidden: false },
  { id: 'lumut', kind: 'planet', name: 'PLANET LUMUT', x: 180, y: 480, radius: 30, color: '#7a9e2e', color2: '#c8e07a', desc: 'Lumut rawa — rawa hijau kekuningan menutupi dataran rendahnya.', hidden: false },
  { id: 'senja', kind: 'planet', name: 'PLANET SENJA', x: 420, y: 820, radius: 30, color: '#d04a6e', color2: '#f2a0b8', desc: 'Senja merah muda — langitnya selalu seperti matahari terbenam.', hidden: false },
];

export const NEBULA = { x: 845, y: 300, radius: 210 };

export const ASTEROIDS = { count: 14, centerX: 640, centerY: 400, ringRadius: 95, damage: 12 };

// Helium pickups drifting near the belt and across the map: +fuel, +kristal.
export const HELIUM_SPOTS = [
  [560, 330], [700, 330], [580, 470], [720, 470],
  [480, 300], [760, 600], [300, 450], [900, 560],
  [150, 320], [330, 800],
];

export const UPGRADES = [
  { id: 'tank', key: '1', name: 'TANGKI BESAR', cost: 40, desc: 'Bahan bakar maks 100 → 160' },
  { id: 'scanner', key: '2', name: 'PEMINDAI JAUH', cost: 30, desc: 'Jangkauan pindai +60%' },
  { id: 'shield', key: '3', name: 'PELINDUNG LAMBUNG', cost: 50, desc: 'Lambung +50, kerusakan separuh' },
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
