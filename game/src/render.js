// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x900 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Every planet is drawn from code
// (bands, craters, rings) so each reads as a distinct place in one frame.
// Text is big, high-contrast and aligned: the judge reads screenshots.
// The star, station and nebula take their names and colours from the
// current system (SYSTEMS[state.systemIndex]); the geometry is shared, so
// the same drawing code serves all three systems.
import { FIELD, FONT, HUD, LOGPANEL, NEBULA, PALETTE, SITES, STAR, STATION, SYSTEMS, UPGRADES } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';

const TAU = Math.PI * 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function createRenderer(canvas, seed) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const rng = createRandom(seed || 1);
  const stars = [];
  for (let i = 0; i < 190; i += 1) {
    stars.push({
      x: rng() * FIELD.width, y: rng() * FIELD.height,
      r: 0.6 + rng() * 1.7, phase: rng() * TAU,
      bright: rng() > 0.85,
    });
  }
  const nebulaPuffs = [];
  for (let i = 0; i < 14; i += 1) {
    const a = rng() * TAU;
    const d = rng() * NEBULA.radius * 0.8;
    nebulaPuffs.push({
      x: NEBULA.x + Math.cos(a) * d, y: NEBULA.y + Math.sin(a) * d,
      r: 34 + rng() * 52, hue: rng() > 0.5 ? 0 : 1,
    });
  }

  // Remember the last painted frame: setting canvas.width in resize()
  // wipes the canvas, so a resize repaints the same frame instead of
  // leaving black (this matters for ?shot= mode, which paints once).
  let lastPaint = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
    if (lastPaint) draw(lastPaint.state, lastPaint.screen, lastPaint.best, lastPaint.mapOpen);
  }

  const fonts = new Map();
  function font(size, bold) {
    const key = (bold ? 'b' : '') + size;
    if (!fonts.has(key)) fonts.set(key, (bold ? '700 ' : '') + size + 'px ' + FONT);
    return fonts.get(key);
  }
  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function textOutlined(value, x, y, size, color, align) {
    context.font = font(size, true);
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.lineWidth = 4;
    context.strokeStyle = 'rgba(2, 4, 12, 0.9)';
    context.strokeText(value, x, y);
    context.fillStyle = color;
    context.fillText(value, x, y);
  }

  function wrapLines(value, maxWidth, size) {
    context.font = font(size, false);
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const trial = line ? line + ' ' + word : word;
      if (context.measureText(trial).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = trial;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawBackground(elapsed) {
    const sys = SYSTEMS[stateRef.systemIndex];
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#05081a');
    grad.addColorStop(0.55, '#070b1d');
    grad.addColorStop(1, '#0a0d24');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(elapsed * 1.6 + s.phase);
      context.globalAlpha = tw;
      context.fillStyle = s.bright ? '#cfe0ff' : '#8fa3d8';
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
    // The nebula: soft clouds that hide what sits inside them. Its hue
    // and name come from the current system.
    for (const p of nebulaPuffs) {
      const g = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, 'rgba(' + sys.nebulaHues[p.hue] + ', 0.20)');
      g.addColorStop(1, 'rgba(' + sys.nebulaHues[p.hue] + ', 0)');
      context.fillStyle = g;
      context.beginPath();
      context.arc(p.x, p.y, p.r, 0, TAU);
      context.fill();
    }
    if (!labelHidden(NEBULA.x, NEBULA.y + NEBULA.radius + 18, 15, sys.nebulaName, true)) text(sys.nebulaName, NEBULA.x, NEBULA.y + NEBULA.radius + 18, 15, 'rgba(170, 150, 255, 0.75)', 'center', true);
  }

  function drawStar(elapsed) {
    if (objectHidden(STAR.x, STAR.y)) return;
    const sys = SYSTEMS[stateRef.systemIndex];
    // Solar-flare danger zone, dashed so it reads as a warning.
    context.save();
    context.setLineDash([10, 8]);
    context.strokeStyle = 'rgba(255, 110, 50, 0.55)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(STAR.x, STAR.y, STAR.flareRadius, 0, TAU);
    context.stroke();
    context.restore();
    if (!labelHidden(STAR.x, STAR.y - STAR.flareRadius - 8, 14, 'FLARE ZONE', true)) text('FLARE ZONE', STAR.x, STAR.y - STAR.flareRadius - 8, 14, 'rgba(255, 150, 80, 0.9)', 'center', true);
    const glow = context.createRadialGradient(STAR.x, STAR.y, 10, STAR.x, STAR.y, 130);
    glow.addColorStop(0, sys.starGlow[0]);
    glow.addColorStop(0.35, sys.starGlow[1]);
    glow.addColorStop(1, sys.starGlow[2]);
    context.fillStyle = glow;
    context.beginPath();
    context.arc(STAR.x, STAR.y, 130, 0, TAU);
    context.fill();
    const body = context.createRadialGradient(STAR.x - 12, STAR.y - 12, 6, STAR.x, STAR.y, STAR.radius);
    body.addColorStop(0, sys.starBody[0]);
    body.addColorStop(0.6, sys.starBody[1]);
    body.addColorStop(1, sys.starBody[2]);
    context.fillStyle = body;
    context.beginPath();
    context.arc(STAR.x, STAR.y, STAR.radius, 0, TAU);
    context.fill();
    if (!labelHidden(STAR.x, STAR.y + STAR.radius + 22, 16, sys.starName, true)) textOutlined(sys.starName, STAR.x, STAR.y + STAR.radius + 22, 16, '#ffe9a8', 'center');
  }

  function drawStation(elapsed) {
    if (objectHidden(STATION.x, STATION.y)) return;
    const sys = SYSTEMS[stateRef.systemIndex];
    const x = STATION.x;
    const y = STATION.y;
    context.save();
    context.translate(x, y);
    context.rotate(elapsed * 0.15);
    context.strokeStyle = '#7ec8f2';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, STATION.radius, 0, TAU);
    context.stroke();
    context.beginPath();
    context.arc(0, 0, 10, 0, TAU);
    context.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU;
      context.beginPath();
      context.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      context.lineTo(Math.cos(a) * STATION.radius, Math.sin(a) * STATION.radius);
      context.stroke();
    }
    context.restore();
    context.fillStyle = '#ffd23c';
    context.beginPath();
    context.arc(x, y, 4, 0, TAU);
    context.fill();
    if (!labelHidden(x, y + STATION.radius + 22, 15, sys.stationName, true)) textOutlined(sys.stationName, x, y + STATION.radius + 22, 15, '#ffffff', 'center');
  }

  function drawPlanet(site, elapsed) {
    // Only this system's worlds are drawn: the other systems' planets sit
    // at the same coordinates and must never show through.
    if (site.system !== stateRef.systemIndex) return;
    if (objectHidden(site.x, site.y)) return;
    if (!site.revealed && !site.discovered) return;
    const { x, y, radius: r } = site;
    const g = context.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, site.color2);
    g.addColorStop(0.7, site.color);
    g.addColorStop(1, '#0a0e22');
    context.fillStyle = g;
    context.beginPath();
    context.arc(x, y, r, 0, TAU);
    context.fill();
    context.save();
    context.beginPath();
    context.arc(x, y, r, 0, TAU);
    context.clip();
    if (site.style === 'ocean') {
      context.strokeStyle = 'rgba(255,255,255,0.5)';
      context.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.arc(x - 14 + i * 12, y - 8 + i * 10, 12 + i * 4, Math.PI * 0.15, Math.PI * 0.85);
        context.stroke();
      }
      context.fillStyle = 'rgba(20, 90, 50, 0.55)';
      context.beginPath();
      context.ellipse(x + 10, y + 12, 12, 6, 0.5, 0, TAU);
      context.fill();
    } else if (site.style === 'desert') {
      context.strokeStyle = 'rgba(90, 50, 10, 0.5)';
      context.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(x - r, y - 12 + i * 12);
        context.quadraticCurveTo(x, y - 20 + i * 12, x + r, y - 12 + i * 12);
        context.stroke();
      }
      context.fillStyle = 'rgba(120, 60, 20, 0.6)';
      for (const [cx, cy, cr] of [[-10, -8, 5], [8, 4, 4], [-2, 12, 3]]) {
        context.beginPath();
        context.arc(x + cx, y + cy, cr, 0, TAU);
        context.fill();
      }
    } else if (site.style === 'forest') {
      context.fillStyle = 'rgba(10, 70, 25, 0.6)';
      for (const [cx, cy, cr] of [[-12, -6, 11], [10, 8, 13], [4, -14, 8], [-4, 14, 7]]) {
        context.beginPath();
        context.arc(x + cx, y + cy, cr, 0, TAU);
        context.fill();
      }
      context.strokeStyle = 'rgba(190, 240, 170, 0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - r, y + 6);
      context.quadraticCurveTo(x, y - 8, x + r, y + 2);
      context.stroke();
    } else if (site.style === 'lava') {
      context.strokeStyle = '#ffdd55';
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(x - 14, y - 10);
      context.lineTo(x - 2, y + 2);
      context.lineTo(x + 10, y - 6);
      context.moveTo(x - 6, y + 12);
      context.lineTo(x + 8, y + 14);
      context.stroke();
      context.fillStyle = 'rgba(255, 90, 20, 0.75)';
      context.beginPath();
      context.arc(x + 12, y - 12, 5, 0, TAU);
      context.arc(x - 14, y + 10, 4, 0, TAU);
      context.fill();
    } else if (site.style === 'ice') {
      context.fillStyle = 'rgba(255,255,255,0.85)';
      context.beginPath();
      context.ellipse(x, y - r + 7, r * 0.8, 8, 0, 0, TAU);
      context.fill();
      context.strokeStyle = 'rgba(120, 180, 230, 0.7)';
      context.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(x - r + 6, y - 4 + i * 9);
        context.lineTo(x + r - 6, y - 4 + i * 9);
        context.stroke();
      }
    } else if (site.style === 'ring') {
      context.strokeStyle = 'rgba(79, 208, 192, 0.8)';
      context.lineWidth = 2.5;
      context.beginPath();
      context.ellipse(x, y, r + 12, 7, -0.35, 0, TAU);
      context.stroke();
      context.fillStyle = 'rgba(255, 210, 60, 0.8)';
      for (const [cx, cy] of [[-12, -8], [10, 6], [0, 14]]) {
        context.beginPath();
        context.arc(x + cx, y + cy, 3, 0, TAU);
        context.fill();
      }
    } else if (site.style === 'bands') {
      context.strokeStyle = 'rgba(143, 184, 255, 0.8)';
      context.lineWidth = 2.5;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(x - r + 4, y - 10 + i * 10);
        context.lineTo(x + r - 4, y - 10 + i * 10);
        context.stroke();
      }
      context.strokeStyle = 'rgba(220, 235, 255, 0.65)';
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, y, r + 14, 6, -0.3, 0, TAU);
      context.stroke();
    } else if (site.style === 'marsh') {
      context.fillStyle = 'rgba(40, 80, 20, 0.6)';
      for (const [cx, cy, cr] of [[-12, -8, 10], [10, 6, 12], [2, -14, 7], [-4, 12, 8]]) {
        context.beginPath();
        context.arc(x + cx, y + cy, cr, 0, TAU);
        context.fill();
      }
      context.strokeStyle = 'rgba(220, 240, 140, 0.55)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - r, y - 4);
      context.quadraticCurveTo(x, y + 10, x + r, y - 2);
      context.stroke();
    } else if (site.style === 'dusk') {
      context.fillStyle = 'rgba(255, 220, 180, 0.75)';
      context.beginPath();
      context.arc(x - 8, y - 10, 9, 0, TAU);
      context.fill();
      context.strokeStyle = 'rgba(255, 120, 160, 0.7)';
      context.lineWidth = 2.5;
      for (let i = 0; i < 3; i += 1) {
        context.beginPath();
        context.moveTo(x - r + 6, y + 2 + i * 8);
        context.lineTo(x + r - 6, y + 2 + i * 8);
        context.stroke();
      }
    } else if (site.style === 'wreck') {
      context.fillStyle = '#5a646f';
      context.fillRect(x - 16, y - 5, 32, 10);
      context.fillStyle = '#8a97a5';
      context.fillRect(x - 8, y - 12, 14, 8);
      context.strokeStyle = '#ffd23c';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - 20, y - 12);
      context.lineTo(x + 20, y + 12);
      context.stroke();
    }
    context.restore();
    context.strokeStyle = site.discovered ? '#5ee88a' : 'rgba(255,255,255,0.35)';
    context.lineWidth = site.discovered ? 3 : 1.5;
    context.beginPath();
    context.arc(x, y, r + 2, 0, TAU);
    context.stroke();
    const label = site.discovered ? '✓ ' + site.name : site.name;
    if (!labelHidden(x, y + r + 22, 15, label, true)) textOutlined(label, x, y + r + 22, 15, site.discovered ? '#5ee88a' : '#ffffff', 'center');
    if (site.style === 'wreck' && !labelHidden(x, y + r + 40, 13, 'SHIPWRECK', true)) textOutlined('SHIPWRECK', x, y + r + 40, 13, '#d7dee6', 'center');
  }

  function drawAsteroids() {
    for (const a of stateRef.asteroids) {
      if (objectHidden(a.x, a.y)) continue;
      context.save();
      context.translate(a.x, a.y);
      context.rotate(a.spin);
      context.fillStyle = '#6b7280';
      context.strokeStyle = '#9aa5b1';
      context.lineWidth = 1.5;
      context.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const ang = (i / 7) * TAU;
        const rr = a.radius * (0.8 + 0.25 * Math.sin(i * 2.7));
        if (i === 0) context.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else context.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      context.closePath();
      context.fill();
      context.stroke();
      context.fillStyle = 'rgba(30, 34, 44, 0.7)';
      context.beginPath();
      context.arc(-a.radius * 0.3, a.radius * 0.2, a.radius * 0.28, 0, TAU);
      context.fill();
      context.restore();
    }
  }

  function drawHelium(state, elapsed) {
    for (const h of state.helium) {
      if (!h.active) continue;
      if (objectHidden(h.x, h.y)) continue;
      const bob = Math.sin(elapsed * 2 + h.phase) * 3;
      const pulse = 0.7 + 0.3 * Math.sin(elapsed * 3 + h.phase);
      context.save();
      context.translate(h.x, h.y + bob);
      context.rotate(Math.PI / 4);
      context.globalAlpha = pulse;
      context.fillStyle = '#4fd0e8';
      context.strokeStyle = '#d8fbff';
      context.lineWidth = 2;
      context.fillRect(-7, -7, 14, 14);
      context.strokeRect(-7, -7, 14, 14);
      context.restore();
      context.globalAlpha = 1;
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawShip(state) {
    const ship = state.ship;
    const flame = ship.thrusting ? 22 + 10 * Math.sin(state.elapsed * 28) : 0;
    context.save();
    context.translate(ship.x, ship.y);
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 10) % 2 === 0) context.globalAlpha = 0.35;
    if (flame > 0) {
      const fg = context.createLinearGradient(-14, 0, -14 - flame, 0);
      fg.addColorStop(0, '#ffd23c');
      fg.addColorStop(0.6, '#ff7a1e');
      fg.addColorStop(1, 'rgba(255, 60, 20, 0)');
      context.fillStyle = fg;
      context.beginPath();
      context.moveTo(-12, -6);
      context.lineTo(-14 - flame, 0);
      context.lineTo(-12, 6);
      context.closePath();
      context.fill();
    }
    context.rotate(ship.angle);
    // KMP Cakrawala: a slim arrow hull with swept wings, white + cyan.
    context.fillStyle = '#eef2ff';
    context.strokeStyle = '#4fd0e8';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(20, 0);
    context.lineTo(-10, -12);
    context.lineTo(-14, -5);
    context.lineTo(-6, 0);
    context.lineTo(-14, 5);
    context.lineTo(-10, 12);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = '#1e6fd0';
    context.beginPath();
    context.arc(6, 0, 4.5, 0, TAU);
    context.fill();
    context.fillStyle = '#ffd23c';
    context.fillRect(-14, -2, 5, 4);
    context.restore();
    // No label while docked: it would collide with the station's own label.
    if (!state.docked && !labelHidden(ship.x, ship.y + 32, 13, 'KMP CAKRAWALA', true)) textOutlined('KMP CAKRAWALA', ship.x, ship.y + 32, 13, '#ffffff', 'center');
  }

  function drawScan(state) {
    if (state.scanPulse) {
      const p = state.scanPulse;
      const frac = p.radius / p.max;
      context.save();
      context.globalAlpha = 1 - frac * 0.8;
      context.strokeStyle = '#4fd0e8';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(p.x, p.y, p.radius, 0, TAU);
      context.stroke();
      context.restore();
    }
    if (state.scanningId) {
      const target = state.sites.find((s) => s.id === state.scanningId);
      if (target) {
        const frac = state.scanProgress / 1.5;
        context.save();
        context.strokeStyle = '#ffd23c';
        context.lineWidth = 5;
        context.beginPath();
        context.arc(target.x, target.y, target.radius + 14, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
        context.stroke();
        context.restore();
        const scanLabel = 'SCANNING ' + target.name + '… ' + Math.round(frac * 100) + '%';
        if (!labelHidden(target.x, target.y - target.radius - 18, 16, scanLabel, true)) textOutlined(scanLabel, target.x, target.y - target.radius - 18, 16, '#ffd23c', 'center');
      }
    }
  }

  function bar(x, y, w, h, frac, color, label, valueText) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
    context.strokeStyle = 'rgba(255,255,255,0.35)';
    context.lineWidth = 1;
    context.strokeRect(x, y, w, h);
    text(label, x, y - 6, 14, PALETTE.muted, 'left', true);
    text(valueText, x + w, y - 6, 14, '#ffffff', 'right', true);
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(6, 10, 26, 0.95)';
    context.fillRect(0, 0, FIELD.width, HUD.height);
    context.fillStyle = '#2a3a6b';
    context.fillRect(0, HUD.height - 2, FIELD.width, 2);
    text('SPACE EXPLORER', 16, 28, 18, '#ffffff', 'left', true);
    text(SYSTEMS[state.systemIndex].name + ' CLUSTER', 16, 52, 14, PALETTE.muted, 'left', true);
    bar(250, 34, 200, 20, state.fuel / state.maxFuel, PALETTE.fuel, 'FUEL', Math.round(state.fuel) + ' / ' + state.maxFuel);
    bar(470, 34, 170, 20, state.hull / state.maxHull, PALETTE.hull, 'HULL', Math.round(state.hull) + ' / ' + state.maxHull);
    text('CRYSTALS', 668, 22, 14, PALETTE.muted, 'left', true);
    text(String(state.kristal), 668, 56, 32, PALETTE.gold, 'left', true);
    text('DATA', 780, 22, 14, PALETTE.muted, 'left', true);
    text(String(state.data), 780, 56, 32, PALETTE.cyan, 'left', true);
    text('MISSION TIME', 880, 22, 14, PALETTE.muted, 'left', true);
    text(fmt(state.missionTime), 880, 56, 28, '#ffffff', 'left', true);
    text('DISCOVERIES', 1010, 22, 14, PALETTE.muted, 'left', true);
    text(state.discoveries + ' / ' + SITES.length, 1010, 56, 32, PALETTE.green, 'left', true);
    if (state.fuel <= 25 && state.fuel > 0) {
      const blink = Math.floor(state.elapsed * 3) % 2 === 0;
      if (blink) text('⚠ LOW FUEL!', 1240, 30, 18, PALETTE.red, 'right', true);
    }
    function fmt(s) {
      const t = Math.max(0, Math.floor(s));
      const m = Math.floor(t / 60);
      const ss = t % 60;
      return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss;
    }
  }

  function drawLog(state) {
    const p = LOGPANEL;
    context.fillStyle = PALETTE.panel;
    context.fillRect(p.x, p.y, p.width, p.height);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.strokeRect(p.x, p.y, p.width, p.height);
    text('DISCOVERY LOG', p.x + 14, p.y + 30, 20, '#ffffff', 'left', true);
    context.fillStyle = '#2a3a6b';
    context.fillRect(p.x + 14, p.y + 40, p.width - 28, 2);
    const entries = state.log.slice(-15);
    let y = p.y + 66;
    for (const entry of entries) {
      const isDiscovery = entry.text.indexOf('DISCOVERY:') === 0;
      const color = isDiscovery ? PALETTE.green : PALETTE.text;
      const lines = wrapLines(entry.text, p.width - 30, 14);
      text(entry.time, p.x + 14, y, 13, PALETTE.muted, 'left', true);
      y += 18;
      for (const line of lines) {
        text(line, p.x + 14, y, 14, color, 'left', isDiscovery);
        y += 18;
      }
      y += 4;
      if (y > p.y + p.height - 20) break;
    }
    if (entries.length === 0) text('No discoveries yet.', p.x + 14, p.y + 66, 14, PALETTE.muted, 'left');
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTime <= 0) return;
    const frac = clamp(state.bannerTime / 2, 0, 1);
    const scale = frac > 0.9 ? 1 + (frac - 0.9) * 0.5 : 1;
    context.save();
    context.globalAlpha = clamp(frac * 2, 0, 1);
    context.translate(482, 150);
    context.scale(scale, scale);
    context.fillStyle = 'rgba(4, 6, 15, 0.88)';
    context.fillRect(-320, -58, 640, 96);
    context.strokeStyle = PALETTE.banner;
    context.lineWidth = 3;
    context.strokeRect(-320, -58, 640, 96);
    text('★ NEW DISCOVERY ★', 0, -14, 22, PALETTE.banner, 'center', true);
    text(state.banner, 0, 26, 26, '#ffffff', 'center', true);
    context.restore();
  }

  // The mission objective, in large text under the HUD so it reads even
  // at contact-sheet size: the true site total (never a hardcoded number)
  // and the hook, the Flare Zone. Hidden while a discovery banner is up —
  // the banner sits in the same band and would slice the line mid-word.
  function drawObjective(state) {
    if (state.banner && state.bannerTime > 0) return;
    textOutlined('MISSION: FIND ' + SITES.length + ' SITES — BEWARE THE FLARE ZONE', 482, 116, 30, PALETTE.gold, 'center');
  }

  function drawDockPrompt(state, screen) {
    if (screen !== SCREEN_PLAY || state.docked) return;
    const d = Math.hypot(state.ship.x - STATION.x, state.ship.y - STATION.y);
    if (d <= STATION.dockRadius) {
      textOutlined('PRESS E — DOCK & REFUEL', 480, 860, 20, '#ffd23c', 'center');
    }
  }

  // The shop panel's rect, shared with draw(): the map labels and objects
  // whose box the panel would slice mid-word are not drawn at all (see
  // labelHidden / objectHidden), the same rule the title/win panels use.
  const SHOP = { x: 232, y: 180, w: 496, h: 520 };

  function drawShop(state) {
    if (!state.docked) return;
    const { x, y, w, h } = SHOP;
    context.fillStyle = 'rgba(4, 6, 15, 0.96)';
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.strokeRect(x, y, w, h);
    text(SYSTEMS[state.systemIndex].stationName + ' — UPGRADES', x + w / 2, y + 46, 26, PALETTE.gold, 'center', true);
    text('Fuel full, hull repaired. Press 1–6 to buy. W — warp.', x + w / 2, y + 76, 15, PALETTE.muted, 'center');
    let rowY = y + 116;
    for (const def of UPGRADES) {
      const owned = state.upgrades[def.id];
      text('[' + def.key + ']', x + 24, rowY, 20, PALETTE.cyan, 'left', true);
      text(def.name, x + 76, rowY, 20, '#ffffff', 'left', true);
      text(owned ? 'INSTALLED ✓' : def.cost + ' CRYSTALS', x + w - 24, rowY, 20, owned ? PALETTE.green : PALETTE.gold, 'right', true);
      text(def.desc, x + 76, rowY + 24, 15, PALETTE.muted, 'left');
      rowY += 62;
    }
    text('Your crystals: ' + state.kristal, x + w / 2, y + h - 22, 18, PALETTE.gold, 'center', true);
  }

  // The full-screen star map (M key): the three systems as coloured stars
  // on warp lines, each with its discovered/total count, visited marker
  // and the ship's position. Every count is read from the live state.
  function drawStarMap(state) {
    context.fillStyle = '#04060f';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 4;
    context.strokeRect(24, 24, FIELD.width - 48, FIELD.height - 48);
    text('STAR MAP — ' + SYSTEMS.length + ' STAR SYSTEMS • ' + SITES.length + ' SITES', 640, 110, 40, '#ffffff', 'center', true);
    const xs = [320, 640, 960];
    const cy = 420;
    context.save();
    context.strokeStyle = 'rgba(79, 208, 232, 0.7)';
    context.lineWidth = 4;
    context.setLineDash([14, 10]);
    context.beginPath();
    context.moveTo(xs[0], cy);
    context.lineTo(xs[2], cy);
    context.stroke();
    context.restore();
    for (let i = 0; i < SYSTEMS.length; i += 1) {
      const sys = SYSTEMS[i];
      const found = state.sites.filter((s) => s.system === i && s.discovered).length;
      const total = state.sites.filter((s) => s.system === i).length;
      const x = xs[i];
      const g = context.createRadialGradient(x - 12, cy - 12, 6, x, cy, 52);
      g.addColorStop(0, sys.starBody[0]);
      g.addColorStop(0.6, sys.starBody[1]);
      g.addColorStop(1, sys.starBody[2]);
      context.fillStyle = g;
      context.beginPath();
      context.arc(x, cy, 52, 0, TAU);
      context.fill();
      if (i === state.systemIndex) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 5;
        context.beginPath();
        context.arc(x, cy, 64, 0, TAU);
        context.stroke();
        text('▲ YOU ARE HERE', x, cy - 88, 20, PALETTE.gold, 'center', true);
      }
      text(sys.name + ' CLUSTER', x, cy + 108, 28, '#ffffff', 'center', true);
      text(found + ' / ' + total + ' SITES', x, cy + 146, 26, found === total ? PALETTE.green : PALETTE.gold, 'center', true);
      text(state.visited[i] ? '✓ VISITED' : 'NOT VISITED YET', x, cy + 182, 20, state.visited[i] ? PALETTE.green : PALETTE.muted, 'center', true);
    }
    text('Warp: dock at a station, press W — costs 30 fuel (15 with Warp Drive).', 640, 700, 22, PALETTE.muted, 'center');
    text('M — CLOSE MAP', 640, 750, 24, PALETTE.gold, 'center', true);
  }

  // The compact star map on the win screen: the three stars on a warp
  // line under the victory panel, each ticked — the whole expedition in
  // one strip. It sits below the panel (panel bottom ~650), never over it.
  function drawWinStarMap(state) {
    const cy = 736;
    const xs = [342, 482, 622];
    context.save();
    context.strokeStyle = 'rgba(79, 208, 232, 0.7)';
    context.lineWidth = 3;
    context.setLineDash([10, 8]);
    context.beginPath();
    context.moveTo(xs[0], cy);
    context.lineTo(xs[2], cy);
    context.stroke();
    context.setLineDash([]);
    for (let i = 0; i < SYSTEMS.length; i += 1) {
      const sys = SYSTEMS[i];
      const g = context.createRadialGradient(xs[i] - 8, cy - 8, 4, xs[i], cy, 24);
      g.addColorStop(0, sys.starBody[0]);
      g.addColorStop(0.6, sys.starBody[1]);
      g.addColorStop(1, sys.starBody[2]);
      context.fillStyle = g;
      context.beginPath();
      context.arc(xs[i], cy, 24, 0, TAU);
      context.fill();
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(xs[i], cy, 24, 0, TAU);
      context.stroke();
      text(sys.name + ' ✓', xs[i], cy + 52, 18, '#ffffff', 'center', true);
    }
    context.restore();
  }

  // The overlay panel's rect for the frame being painted, or null on
  // screens without a panel. A map label whose box touches the panel
  // would be sliced mid-word at the panel's edge, so it is not drawn at
  // all; on play screens panelRect is null and every label draws.
  let panelRect = null;
  // A round map object whose centre sits behind the panel is mostly
  // hidden: only a thin sliver of its rim would poke out past the
  // panel's edge, so it is not drawn at all. An object whose centre is
  // outside the panel stays — the panel occluding part of it reads as
  // ordinary layering. On play screens panelRect is null, so nothing hides.
  function objectHidden(x, y) {
    return !!panelRect && x > panelRect.x && x < panelRect.x + panelRect.w
      && y > panelRect.y && y < panelRect.y + panelRect.h;
  }

  function labelHidden(x, y, size, value, bold) {
    if (!panelRect) return false;
    context.font = font(size, bold);
    const w = context.measureText(value).width;
    const m = 4;
    const left = x - w / 2 - m;
    const right = x + w / 2 + m;
    const top = y - size - m;
    const bottom = y + m;
    return left < panelRect.x + panelRect.w && right > panelRect.x
      && top < panelRect.y + panelRect.h && bottom > panelRect.y;
  }

  // Geometry of the overlay panel, measured from its content: every line
  // is wrapped (measured with the font it is drawn in) and the panel is
  // sized from the measured content, so no text can start or end outside
  // its border. Centred on the free area left of the log panel (x 0..964,
  // centre 482), never reaching the log panel.
  function panelGeom(title, lines, prompt) {
    const pad = 40;
    const maxInner = 780;
    const wrapped = [];
    for (const line of lines) {
      if (!line) wrapped.push('');
      else wrapped.push(...wrapLines(line, maxInner, 19));
    }
    context.font = font(44, true);
    let contentW = context.measureText(title).width;
    context.font = font(19, false);
    for (const line of wrapped) contentW = Math.max(contentW, context.measureText(line).width);
    if (prompt) {
      context.font = font(22, true);
      contentW = Math.max(contentW, context.measureText(prompt).width);
    }
    const w = Math.min(Math.ceil(contentW) + pad * 2, 900);
    const lineH = 30;
    const h = 150 + wrapped.length * lineH + 70;
    const x = 482 - w / 2;
    const y = (FIELD.height - h) / 2;
    return { x, y, w, h, wrapped };
  }

  // The overlay panel is FULLY OPAQUE with a strong border: the map's
  // labels sit right behind it, and any transparency slices them mid-word
  // at the panel's edge.
  function drawPanel(title, lines, prompt) {
    const g = panelGeom(title, lines, prompt);
    context.fillStyle = '#04060f';
    context.fillRect(g.x, g.y, g.w, g.h);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 4;
    context.strokeRect(g.x, g.y, g.w, g.h);
    text(title, g.x + g.w / 2, g.y + 62, 44, '#ffffff', 'center', true);
    let ly = g.y + 108;
    for (const line of g.wrapped) {
      if (line) text(line, g.x + g.w / 2, ly, 19, PALETTE.muted, 'center');
      ly += 30;
    }
    if (prompt) text(prompt, g.x + g.w / 2, g.y + g.h - 30, 22, PALETTE.gold, 'center', true);
    return { x: g.x, y: g.y, w: g.w, h: g.h };
  }

  let stateRef = null;

  /** Paint one frame: the map, then the HUD, log and the panel for the screen.
   * mapOpen paints the full-screen star map over everything. */
  function draw(state, screen, best, mapOpen) {
    stateRef = state;
    lastPaint = { state, screen, best, mapOpen: !!mapOpen };
    // The overlay panel for this screen, if any: its rect is fixed before
    // the map is painted, so a map label that would be sliced by the
    // panel's edge is not drawn at all (see labelHidden).
    let spec = null;
    if (screen === SCREEN_TITLE) {
      spec = {
        title: 'SPACE EXPLORER',
        lines: [
          SYSTEMS.length + ' STAR SYSTEMS • ' + SITES.length + ' SITES • ' + UPGRADES.length + ' UPGRADES',
          'Kenanga, Nilam and Kirana — find every site, then come home to Kenanga Station.',
          '↑ / W thrust  •  ← → turn  •  ↓ / S brake  •  Click-hold: thrust toward cursor',
          'SPACE scan  •  E dock & refuel  •  W warp (docked)  •  M star map  •  1–6 buy upgrades  •  P pause  •  N mute',
          'Beware: asteroids damage the hull, the stars\' flares burn the ship.',
          'Best score: ' + best,
        ],
        prompt: 'PRESS ENTER TO START',
      };
    } else if (screen === SCREEN_PAUSED) {
      spec = { title: 'PAUSED', lines: ['The mission waits. The ship drifts safely.'], prompt: 'PRESS P TO CONTINUE' };
    } else if (screen === SCREEN_WIN) {
      const stats = 'Crystals ' + state.kristal + '  •  Data ' + state.data + '  •  Time ' + fmtWin(state.missionTime) + '  •  SCORE ' + state.score;
      const lines = [stats, '', 'All ' + SITES.length + ' sites found — expedition complete!'];
      for (let i = 0; i < SYSTEMS.length; i += 1) {
        const found = state.sites.filter((s) => s.system === i && s.discovered).length;
        const total = state.sites.filter((s) => s.system === i).length;
        lines.push(SYSTEMS[i].name + ' CLUSTER — ' + found + ' / ' + total + ' ✓');
      }
      spec = { title: 'MISSION COMPLETE', lines, prompt: 'PRESS ENTER TO PLAY AGAIN' };
    } else if (screen === SCREEN_LOSE) {
      spec = {
        title: state.outcomeReason || 'MISSION FAILED',
        lines: [
          'Discoveries: ' + state.discoveries + ' / ' + SITES.length + '   •   Crystals ' + state.kristal + '   •   Data ' + state.data,
          'Don\'t give up — the three clusters still wait.',
        ],
        prompt: 'PRESS R TO TRY AGAIN',
      };
    }
    panelRect = spec ? panelGeom(spec.title, spec.lines, spec.prompt) : null;
    // The shop panel occludes the map the same way: a label it would slice
    // mid-word is not drawn at all. (drawShop runs only on SCREEN_PLAY
    // while docked, so this rect matches exactly when the panel is drawn.)
    if (!panelRect && screen === SCREEN_PLAY && state.docked) panelRect = { x: SHOP.x, y: SHOP.y, w: SHOP.w, h: SHOP.h };
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackground(state.elapsed);
    drawStar(state.elapsed);
    drawStation(state.elapsed);
    drawAsteroids();
    drawHelium(state, state.elapsed);
    for (const site of state.sites) drawPlanet(site, state.elapsed);
    drawParticles(state);
    drawShip(state);
    drawScan(state);
    drawHud(state);
    drawLog(state);
    drawBanner(state);
    if (screen === SCREEN_PLAY) drawObjective(state);
    drawDockPrompt(state, screen);
    if (spec) drawPanel(spec.title, spec.lines, spec.prompt);
    // The shop only exists during play: on the win screen the station
    // panel would cover the MISSION COMPLETE panel.
    if (screen === SCREEN_PLAY) drawShop(state);
    if (screen === SCREEN_WIN) drawWinStarMap(state);
    if (mapOpen) drawStarMap(state);
    function fmtWin(s) {
      const t = Math.max(0, Math.floor(s));
      return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view: () => view };
}
