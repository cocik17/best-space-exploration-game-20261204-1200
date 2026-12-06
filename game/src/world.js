// The game's rules and state, with no drawing and no browser in it: the ship,
// its inertia/thrust physics, the discovery sites, scanning, fuel,
// hull, hazards, the station shop, warping between the three star systems
// and win/lose. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about
// screens or sound. Nothing here uses Math.random or Date.now: all chance
// comes from the seeded RNG passed in.
//
// Three systems, one geometry: every system shares the star, station,
// nebula, belt and site positions from config.js, so the same flight rules
// play in each. Each system has its own asteroid belt and helium spots,
// generated once at creation from the seeded RNG; warping swaps which
// field the ship flies in. The flat SITES list holds all 30 sites; only
// the current system's sites can be revealed or scanned.
import {
  ASTEROIDS, FIELD, HELIUM, HELIUM_SPOTS, NEBULA, REWARD, SCAN,
  SHIP, SITES, STAR, STATION, SYSTEMS, UPGRADES, WARP,
} from './config.js';

export const EVENT_DISCOVER = 1;
export const EVENT_HIT = 2;
export const EVENT_PICKUP = 4;
export const EVENT_LOW_FUEL = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSE = 32;
export const EVENT_SCAN = 64;
export const EVENT_REVEAL = 128;
export const EVENT_DOCK = 256;
export const EVENT_WARP = 512;

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function fmtTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

export function createWorld(random) {
  const ship = {
    x: SHIP.startX, y: SHIP.startY, vx: 0, vy: 0, angle: SHIP.startAngle,
    thrusting: false, invulnerable: 0,
  };
  // One asteroid belt + helium field per system, all generated up front
  // from the seeded stream, so a warp only swaps the active field and the
  // same seed always rebuilds the same three systems.
  const fields = SYSTEMS.map(() => {
    const asteroids = [];
    for (let i = 0; i < ASTEROIDS.count; i += 1) {
      const a = (i / ASTEROIDS.count) * TAU + random() * 0.3;
      const r = ASTEROIDS.ringRadius + (random() - 0.5) * 70;
      asteroids.push({
        x: ASTEROIDS.centerX + Math.cos(a) * r,
        y: ASTEROIDS.centerY + Math.sin(a) * r * 0.78,
        vx: 0, vy: 0,
        radius: 9 + random() * 9,
        spin: random() * TAU,
        spinSpeed: (random() - 0.5) * 1.2,
        // Rocks orbit the belt centre, so the belt stays a belt instead of
        // scattering across the whole system as the mission goes on.
        orbitAngle: a,
        orbitAngle0: a,
        orbitRadius: r,
        orbitSpeed: (0.05 + random() * 0.08) * (random() > 0.5 ? 1 : -1),
        spin0: 0,
      });
      asteroids[asteroids.length - 1].spin0 = asteroids[asteroids.length - 1].spin;
    }
    const helium = HELIUM_SPOTS.map((spot) => ({
      x: spot[0], y: spot[1], active: true, phase: random() * TAU,
    }));
    return { asteroids, helium };
  });
  const particles = [];
  for (let i = 0; i < 140; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  }
  const sites = SITES.map((s) => ({
    id: s.id, system: s.system, kind: s.kind, style: s.style, name: s.name,
    x: s.x, y: s.y, radius: s.radius,
    color: s.color, color2: s.color2, desc: s.desc, hidden: s.hidden,
    discovered: false, revealed: !s.hidden,
  }));
  const upgrades = {};
  for (const u of UPGRADES) upgrades[u.id] = false;

  const state = {
    ship, asteroids: fields[0].asteroids, helium: fields[0].helium,
    particles, sites, upgrades,
    systemIndex: 0, visited: [true, false, false],
    fuel: 100, maxFuel: 100, hull: 100, maxHull: 100,
    kristal: 0, data: 0, missionTime: 0, elapsed: 0,
    discoveries: 0, score: 0,
    scanCooldown: 0, scanPulse: null, scanningId: null, scanProgress: 0,
    banner: null, bannerTime: 0,
    docked: false, shopOpen: false, outcome: null, outcomeReason: '',
    log: [], lowFuelWarned: false, flareWarned: false,
    stepCount: 0,
  };

  function log(text) {
    state.log.push({ time: fmtTime(state.missionTime), text });
    if (state.log.length > 60) state.log.splice(0, state.log.length - 60);
  }

  function scanRange() {
    return upgrades.scanner ? SCAN.rangeUpgraded : SCAN.range;
  }

  function warpCost() {
    return upgrades.warp ? WARP.costUpgraded : WARP.cost;
  }

  function spawnParticles(x, y, count, color, speed, life) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      const a = random() * TAU;
      const sp = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
      p.life = life * (0.6 + random() * 0.7);
      p.maxLife = p.life;
      p.size = 1.5 + random() * 2.5;
      p.color = color;
      made += 1;
    }
  }

  function damageHull(amount, cause) {
    if (ship.invulnerable > 0) return 0;
    const real = upgrades.shield ? amount / 2 : amount;
    state.hull = Math.max(0, state.hull - real);
    ship.invulnerable = 1;
    spawnParticles(ship.x, ship.y, 18, '#ff7a3c', 130, 0.6);
    log(cause + ' Hull -' + Math.round(real) + '.');
    if (state.hull <= 0) {
      state.outcome = 'lose';
      state.outcomeReason = 'SHIP DESTROYED';
      return EVENT_LOSE;
    }
    return EVENT_HIT;
  }

  function discover(site) {
    site.discovered = true;
    state.discoveries += 1;
    state.kristal += REWARD.kristal;
    state.data += REWARD.data;
    state.banner = 'NEW DISCOVERY — ' + site.name;
    state.bannerTime = 2;
    spawnParticles(site.x, site.y, 26, '#ffd23c', 120, 1);
    log('DISCOVERY: ' + site.name + ' (+' + REWARD.kristal + ' Crystals, +' + REWARD.data + ' Data)');
    log(site.desc);
    if (state.discoveries === SITES.length) {
      log('All sites found! Return to Kenanga Station!');
    }
    return EVENT_DISCOVER;
  }

  function buyUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def || upgrades[id] || !state.docked) return false;
    if (state.kristal < def.cost) {
      log('Not enough crystals for ' + def.name + ' (' + def.cost + ').');
      return false;
    }
    state.kristal -= def.cost;
    upgrades[id] = true;
    if (id === 'tank') {
      state.maxFuel = 160;
      state.fuel = 160;
    }
    if (id === 'shield') {
      state.maxHull = 150;
      state.hull = Math.min(state.maxHull, state.hull + 50);
    }
    log('Installed: ' + def.name + ' (-' + def.cost + ' Crystals).');
    return true;
  }

  function dock() {
    if (state.docked) return 0;
    state.docked = true;
    state.shopOpen = true;
    state.fuel = state.maxFuel;
    // A station services the whole ship, not just the tank: docking
    // repairs the hull to full, so a crew that flies home carefully
    // finishes the expedition in one piece instead of limping in
    // battered — and a hull lost between stations still ends the run.
    state.hull = state.maxHull;
    ship.vx = 0; ship.vy = 0;
    const stationName = SYSTEMS[state.systemIndex].stationName;
    log('Docked at ' + stationName + '. Fuel full, hull repaired.');
    // Home is Kenanga Station only: docking elsewhere with every site
    // found does not win — the expedition ends where it started.
    if (state.discoveries === SITES.length && state.systemIndex === 0) {
      state.outcome = 'win';
      state.outcomeReason = 'MISSION COMPLETE';
      const timeBonus = Math.max(0, 900 - Math.floor(state.missionTime));
      state.score = state.kristal + state.data * 10 + timeBonus;
      log('MISSION COMPLETE! Score ' + state.score + '.');
      return EVENT_DOCK | EVENT_WIN;
    }
    return EVENT_DOCK;
  }

  function undock() {
    state.docked = false;
    state.shopOpen = false;
  }

  // Warp to the next system in order (Kenanga → Nilam → Kirana → Kenanga).
  // Only while docked: the station's jump gate needs a moored ship. The
  // ship arrives near the target system's station, undocked, shop closed.
  function warp() {
    if (!state.docked) return 0;
    const cost = warpCost();
    if (state.fuel < cost) {
      log('Not enough fuel to warp (' + cost + ').');
      return 0;
    }
    const next = (state.systemIndex + 1) % SYSTEMS.length;
    state.fuel -= cost;
    state.systemIndex = next;
    state.visited[next] = true;
    state.asteroids = fields[next].asteroids;
    state.helium = fields[next].helium;
    ship.x = STATION.x;
    ship.y = STATION.y - 60;
    ship.vx = 0; ship.vy = 0;
    ship.angle = SHIP.startAngle;
    state.docked = false;
    state.shopOpen = false;
    state.scanningId = null;
    state.scanProgress = 0;
    state.scanPulse = null;
    spawnParticles(ship.x, ship.y, 26, '#4fd0e8', 120, 1);
    log('Warped to ' + SYSTEMS[next].name + ' CLUSTER.');
    return EVENT_WARP;
  }

  function reset() {
    ship.x = SHIP.startX; ship.y = SHIP.startY;
    ship.vx = 0; ship.vy = 0; ship.angle = SHIP.startAngle;
    ship.thrusting = false; ship.invulnerable = 0;
    for (const s of sites) {
      s.discovered = false;
      s.revealed = !s.hidden;
    }
    for (const f of fields) {
      for (const h of f.helium) h.active = true;
      for (const a of f.asteroids) {
        a.orbitAngle = a.orbitAngle0;
        a.spin = a.spin0;
        a.x = ASTEROIDS.centerX + Math.cos(a.orbitAngle) * a.orbitRadius;
        a.y = ASTEROIDS.centerY + Math.sin(a.orbitAngle) * a.orbitRadius * 0.78;
      }
    }
    for (const p of particles) p.active = false;
    for (const u of UPGRADES) upgrades[u.id] = false;
    state.systemIndex = 0;
    state.visited = [true, false, false];
    state.asteroids = fields[0].asteroids;
    state.helium = fields[0].helium;
    state.fuel = 100; state.maxFuel = 100;
    state.hull = 100; state.maxHull = 100;
    state.kristal = 0; state.data = 0;
    state.missionTime = 0; state.elapsed = 0;
    state.discoveries = 0; state.score = 0;
    state.scanCooldown = 0; state.scanPulse = null;
    state.scanningId = null; state.scanProgress = 0;
    state.banner = null; state.bannerTime = 0;
    state.docked = false; state.shopOpen = false;
    state.outcome = null; state.outcomeReason = '';
    state.log = [];
    state.lowFuelWarned = false; state.flareWarned = false;
    state.stepCount = 0;
    log('Mission started. Explore 3 star systems, find ' + SITES.length + ' sites.');
    log('Kenanga Station is home — dock (E) to refuel and repair.');
  }

  /**
   * One fixed step. ctrl: { thrust, turn (-1/0/1), brake, scan, dock, warp,
   * buy, mouse: {x, y, down} in logical field coordinates or null }.
   * When docked the ship does not move; E undocks, W warps to the next
   * system, 1..6 buys upgrades. With `harmless` set (the title screen's
   * backdrop) the world only drifts: the mission clock stays at 00:00 and
   * nothing can hurt or score.
   */
  function step(dt, ctrl, harmless) {
    let events = 0;
    if (state.outcome) return events;
    state.elapsed += dt;
    state.stepCount += 1;
    if (state.bannerTime > 0) state.bannerTime = Math.max(0, state.bannerTime - dt);
    if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Warp to the next system (docked only).
    if (ctrl.warp) events |= warp();

    // Dock / undock toggle.
    if (ctrl.dock) {
      if (state.docked) undock();
      else if (dist(ship.x, ship.y, STATION.x, STATION.y) <= STATION.dockRadius) {
        events |= dock();
        if (state.outcome) return events;
      }
    }
    // Shop purchases while docked.
    if (state.docked && ctrl.buy) buyUpgrade(ctrl.buy);

    // Asteroids orbit the belt centre on slow rings.
    for (const a of state.asteroids) {
      a.orbitAngle += a.orbitSpeed * dt;
      a.x = ASTEROIDS.centerX + Math.cos(a.orbitAngle) * a.orbitRadius;
      a.y = ASTEROIDS.centerY + Math.sin(a.orbitAngle) * a.orbitRadius * 0.78;
      a.spin += a.spinSpeed * dt;
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= (1 - dt * 1.5);
      p.vy *= (1 - dt * 1.5);
    }

    // Title-screen backdrop: drift only, mission clock stays at 00:00.
    if (harmless) return 0;
    state.missionTime += dt;

    if (!state.docked) {
      // Steering: turn, thrust, brake, or steer toward the mouse.
      let turn = ctrl.turn || 0;
      let thrust = !!ctrl.thrust;
      if (ctrl.mouse && ctrl.mouse.down) {
        const want = Math.atan2(ctrl.mouse.y - ship.y, ctrl.mouse.x - ship.x);
        const d = angleDiff(ship.angle, want);
        turn = d > 0.08 ? 1 : d < -0.08 ? -1 : 0;
        thrust = Math.abs(d) < 1.1 && dist(ship.x, ship.y, ctrl.mouse.x, ctrl.mouse.y) > 30;
      }
      ship.angle += turn * SHIP.turnSpeed * dt;
      if (ship.angle > Math.PI) ship.angle -= TAU;
      if (ship.angle < -Math.PI) ship.angle += TAU;
      ship.thrusting = false;
      if (thrust && state.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
        state.fuel = Math.max(0, state.fuel - SHIP.fuelDrain * dt);
        ship.thrusting = true;
        const bx = ship.x - Math.cos(ship.angle) * 16;
        const by = ship.y - Math.sin(ship.angle) * 16;
        spawnParticles(bx, by, 3, '#ffb03c', 60, 0.35);
      }
      if (ctrl.brake) {
        const f = Math.max(0, 1 - SHIP.brake * dt);
        ship.vx *= f;
        ship.vy *= f;
      }
      const dragF = Math.max(0, 1 - SHIP.drag * dt);
      ship.vx *= dragF;
      ship.vy *= dragF;
      const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
      const maxSpeed = SHIP.maxSpeed * (upgrades.turbo ? 1.4 : 1);
      if (speed > maxSpeed) {
        ship.vx = (ship.vx / speed) * maxSpeed;
        ship.vy = (ship.vy / speed) * maxSpeed;
      }
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      // The map is the whole system: bounce softly off its edges.
      if (ship.x < 30) { ship.x = 30; ship.vx = Math.abs(ship.vx) * 0.4; }
      if (ship.x > FIELD.width - 330) { ship.x = FIELD.width - 330; ship.vx = -Math.abs(ship.vx) * 0.4; }
      if (ship.y < HUD_TOP() + 8) { ship.y = HUD_TOP() + 8; ship.vy = Math.abs(ship.vy) * 0.4; }
      if (ship.y > FIELD.height - 12) { ship.y = FIELD.height - 12; ship.vy = -Math.abs(ship.vy) * 0.4; }

      // Fuel empty while adrift: stranded.
      if (state.fuel <= 0) {
        state.outcome = 'lose';
        state.outcomeReason = 'FUEL EMPTY';
        log('Fuel empty. KMP Cakrawala stranded in space.');
        return events | EVENT_LOSE;
      }
      if (state.fuel <= 25 && !state.lowFuelWarned) {
        state.lowFuelWarned = true;
        log('WARNING: Fuel at 25%! Find Helium Crystals or dock!');
        events |= EVENT_LOW_FUEL;
      }
      if (state.fuel > 30) state.lowFuelWarned = false;

      // Solar-flare zone around the star.
      const dStar = dist(ship.x, ship.y, STAR.x, STAR.y);
      if (dStar < STAR.flareRadius) {
        if (!state.flareWarned) {
          state.flareWarned = true;
          log('WARNING: Solar flare zone! Hull burning!');
        }
        const before = state.hull;
        state.hull = Math.max(0, state.hull - STAR.flareDamage * dt * (upgrades.shield ? 0.5 : 1));
        if (state.hull < before && state.stepCount % 30 === 0) {
          spawnParticles(ship.x, ship.y, 3, '#ff5a2a', 80, 0.5);
        }
        if (state.hull <= 0) {
          state.outcome = 'lose';
          state.outcomeReason = 'SHIP DESTROYED';
          log('Hull destroyed by the solar flare.');
          return events | EVENT_LOSE;
        }
      } else {
        state.flareWarned = false;
      }

      // Asteroid collisions.
      for (const a of state.asteroids) {
        if (dist(ship.x, ship.y, a.x, a.y) < SHIP.radius + a.radius) {
          const ev = damageHull(ASTEROIDS.damage, 'Asteroid hits the hull!');
          events |= ev;
          // Shove the ship clear so one rock cannot hit twice in a row.
          const push = Math.atan2(ship.y - a.y, ship.x - a.x);
          ship.x = a.x + Math.cos(push) * (SHIP.radius + a.radius + 2);
          ship.y = a.y + Math.sin(push) * (SHIP.radius + a.radius + 2);
          ship.vx += Math.cos(push) * 90;
          ship.vy += Math.sin(push) * 90;
          if (state.outcome) return events;
          break;
        }
      }

      // Helium pickups (Magnet doubles the pickup radius).
      const pickupRadius = SHIP.radius + (upgrades.magnet ? 32 : 16);
      for (const h of state.helium) {
        if (!h.active) continue;
        if (dist(ship.x, ship.y, h.x, h.y) < pickupRadius) {
          h.active = false;
          state.fuel = Math.min(state.maxFuel, state.fuel + HELIUM.fuel);
          state.kristal += HELIUM.kristal;
          spawnParticles(h.x, h.y, 14, '#4fd0e8', 100, 0.7);
          log('Helium Crystal collected! +' + HELIUM.fuel + ' fuel, +' + HELIUM.kristal + ' Crystals.');
          events |= EVENT_PICKUP;
        }
      }

      // Nebula reveal: hidden sites appear on the map when the ship is close.
      // Only this system's sites can be revealed here.
      for (const s of sites) {
        if (s.system !== state.systemIndex) continue;
        if (!s.revealed && !s.discovered && dist(ship.x, ship.y, s.x, s.y) <= SCAN.revealRadius) {
          s.revealed = true;
          log('Something spotted in the ' + SYSTEMS[state.systemIndex].nebulaName + ': ' + s.name + '!');
          events |= EVENT_REVEAL;
        }
      }

      // Scan pulse: Space fires a ring; a site in range starts a scan.
      if (ctrl.scan && state.scanCooldown <= 0 && !state.scanningId) {
        state.scanCooldown = SCAN.cooldown;
        state.scanPulse = { x: ship.x, y: ship.y, radius: 0, max: scanRange() };
        let target = null;
        let best = Infinity;
        for (const s of sites) {
          if (s.system !== state.systemIndex) continue;
          if (s.discovered) continue;
          // The autopilot may name the site it is steering for; a human
          // scan takes the nearest undiscovered site in range.
          if (ctrl.scanTarget && s.id !== ctrl.scanTarget) continue;
          const d = dist(ship.x, ship.y, s.x, s.y);
          if (d <= scanRange() + s.radius && d < best) { best = d; target = s; }
        }
        if (target) {
          state.scanningId = target.id;
          state.scanProgress = 0;
          events |= EVENT_SCAN;
        }
      }
    }

    // Scan pulse expands and fades.
    if (state.scanPulse) {
      state.scanPulse.radius += 260 * dt;
      if (state.scanPulse.radius >= state.scanPulse.max) state.scanPulse = null;
    }
    // A running scan completes only while the ship stays near the target.
    if (state.scanningId) {
      const target = sites.find((s) => s.id === state.scanningId);
      if (!target || target.discovered) {
        state.scanningId = null;
        state.scanProgress = 0;
      } else if (dist(ship.x, ship.y, target.x, target.y) > scanRange() + target.radius + 60) {
        state.scanningId = null;
        state.scanProgress = 0;
        log('Scan of ' + target.name + ' interrupted — too far away.');
      } else {
        state.scanProgress += dt;
        if (state.scanProgress >= SCAN.duration) {
          state.scanningId = null;
          state.scanProgress = 0;
          events |= discover(target);
        }
      }
    }

    return events;
  }

  function HUD_TOP() {
    return 78;
  }

  reset();
  return {
    state, reset, step, scanRange, warpCost, buyUpgrade, dock, undock, warp, fmtTime,
    score() {
      const timeBonus = Math.max(0, 900 - Math.floor(state.missionTime));
      return state.kristal + state.data * 10 + timeBonus;
    },
  };
}
