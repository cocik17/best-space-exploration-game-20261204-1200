// The screenshot scenes behind ?shot=start|play|discover|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a deterministic autopilot (seek the next undiscovered site on
// the expedition route, brake near it, scan, collect helium when low,
// dock-refuel at the station, warp to the next system when the route
// leaves this one), so the frame is what a short game really looks like
// and the same seed always gives the same frame. The autopilot is exported
// so the node unit test can drive the same code to a win.
import { SCAN, SITES, STAR, STATION, SYSTEMS, UPGRADES } from './config.js';
import { EVENT_DISCOVER, EVENT_LOSE, EVENT_WIN } from './world.js';
import { SCREEN_LOSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const TAU = Math.PI * 2;

// The expedition route, in order: Kenanga's 10, then Nilam's 10, then
// Kirana's 10. Inside each system the near planets come first, then the
// volcanic world, the new near-start worlds, the dusk world, the derelict
// in the nebula, the ice world, and finally the farthest garden — the
// same slot order in every system, so flying it in order is what makes
// the staged screenshots read. The cover catches the route late: the
// 23rd discovery, forest planet Lestari in Kirana, mid-scan — the
// 24th–26th Kirana targets were probed and rejected, because during
// their scans the ship sits inside the star's flare zone (Fajar), on a
// screen edge (Mawar), or under a colliding label (Anggrek).
const SLOT_ORDER = [1, 0, 2, 8, 7, 3, 9, 6, 4, 5];
const ROUTE = SYSTEMS.flatMap((sys, i) => SLOT_ORDER.map((slot) => SITES[i * 10 + slot].id));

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

/** The next undiscovered site on the expedition route, or null. */
function nextSite(world) {
  for (const id of ROUTE) {
    const s = world.state.sites.find((site) => site.id === id);
    if (s && !s.discovered) return s;
  }
  return null;
}

/**
 * One control frame for the autopilot. It never touches the DOM; it only
 * reads world.state and returns the same ctrl object world.step takes.
 */
export function autopilot(world, opts) {
  const state = world.state;
  const ship = state.ship;
  const ctrl = { thrust: false, turn: 0, brake: false, scan: false, dock: false, warp: false, buy: null, mouse: null };

  // Docked: buy what we can afford (in shop order), then warp on if the
  // route's next site is in another system, else undock and fly on.
  if (state.docked) {
    for (const def of UPGRADES) {
      if (!state.upgrades[def.id] && state.kristal >= def.cost) { ctrl.buy = def.id; return ctrl; }
    }
    const next = nextSite(world);
    // All sites found and not home yet: warp toward Kenanga.
    if (!next && state.systemIndex !== 0) { ctrl.warp = true; return ctrl; }
    if (next && next.system !== state.systemIndex) { ctrl.warp = true; return ctrl; }
    ctrl.dock = true;
    return ctrl;
  }

  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);

  // Pick a destination: helium when nearly dry, the station when low, else
  // the next undiscovered site on the expedition route — or the station
  // when that site is in another system, so the ship can warp to it.
  // A scan in progress keeps its target. opts.dockNow (the staged shop
  // shot) heads for the station instead of the route, once any scan in
  // progress has finished.
  let target = null;
  let targetKind = 'site';
  if (state.scanningId) {
    target = state.sites.find((s) => s.id === state.scanningId) || null;
  }
  if (!target && opts && opts.dockNow) {
    target = STATION;
    targetKind = 'station';
  }
  if (!target) {
    const next = nextSite(world);
    if (next && next.system !== state.systemIndex) {
      target = STATION;
      targetKind = 'station';
    }
  }
  // All sites found and not home yet: head for this system's station so
  // the ship can warp home (Kenanga is the next system after Kirana).
  if (!target && !nextSite(world) && state.systemIndex !== 0) {
    target = STATION;
    targetKind = 'station';
  }
  if (!target && state.fuel < 25) {
    let best = Infinity;
    for (const h of state.helium) {
      if (!h.active) continue;
      const d = dist(ship.x, ship.y, h.x, h.y);
      if (d < best && d < 450) { best = d; target = h; targetKind = 'helium'; }
    }
  }
  if (!target && state.fuel < 35) {
    target = STATION;
    targetKind = 'station';
  }
  if (!target) {
    const next = nextSite(world);
    if (next) { target = next; targetKind = 'site'; }
  }
  if (!target) {
    target = STATION;
    targetKind = 'station';
  }

  // Approach point: for a planet, stop on the far side from the star so the
  // ship never has to cross the solar-flare zone to scan it.
  let tx = target.x;
  let ty = target.y;
  if (targetKind === 'site') {
    const dx = target.x - STAR.x;
    const dy = target.y - STAR.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    tx = target.x + (dx / len) * 150;
    ty = target.y + (dy / len) * 150;
  }

  const dTarget = dist(ship.x, ship.y, tx, ty);
  let want = Math.atan2(ty - ship.y, tx - ship.x);

  // Asteroid avoidance: flee the nearest rock inside 120 px.
  let rock = null;
  let rockDist = Infinity;
  for (const a of state.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < rockDist) { rockDist = d; rock = a; }
  }
  if (rock && rockDist < 120 && !state.scanningId) {
    want = Math.atan2(ship.y - rock.y, ship.x - rock.x);
  }

  const diff = angleDiff(ship.angle, want);
  ctrl.turn = diff > 0.12 ? 1 : diff < -0.12 ? -1 : 0;

  // Thrust toward the destination; brake when close and fast, hold still
  // while a scan runs.
  if (state.scanningId) {
    if (speed > 70) ctrl.brake = true;
    else if (dTarget > 40 && Math.abs(diff) < 0.8) ctrl.thrust = true;
  } else if (targetKind === 'station' && dTarget < 40) {
    if (speed > 50) ctrl.brake = true;
  } else if (dTarget < 90) {
    if (speed > 55) ctrl.brake = true;
    else if (Math.abs(diff) < 0.7) ctrl.thrust = true;
  } else if (Math.abs(diff) < 0.7) {
    ctrl.thrust = true;
  }

  // Dock when close to the station and we came here to refuel, to warp, or
  // to win.
  if (targetKind === 'station' && dTarget <= STATION.dockRadius - 12) ctrl.dock = true;

  // Scan: fire only when the route target itself is in range, so the pilot
  // never discovers a site out of order while flying past it.
  if (!state.scanningId && state.scanCooldown <= 0 && targetKind === 'site') {
    const range = world.scanRange();
    const d = dist(ship.x, ship.y, target.x, target.y);
    if (d <= range * 0.85) {
      ctrl.scan = true;
      ctrl.scanTarget = target.id;
    }
  }
  return ctrl;
}

/** Drive the autopilot for up to `maxSeconds`; stop early when `done` says so.
 * `pilot` overrides the driver (the shop shot steers for the station). */
function runPilot(world, maxSeconds, done, pilot) {
  const drive = pilot || autopilot;
  const step = 1 / 60;
  const limit = Math.floor(maxSeconds / step);
  for (let i = 0; i < limit; i += 1) {
    const events = world.step(step, drive(world));
    if (events & EVENT_LOSE) break;
    if (events & EVENT_WIN) break;
    if (done && done(world.state, events)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const step = 1 / 60;
  if (name !== 'play' && name !== 'discover' && name !== 'end' && name !== 'shop') {
    for (let i = 0; i < 180; i += 1) world.step(step, {}, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'shop') {
    // Two phases. First fly the route until twelve discoveries are banked
    // (180+ kristal — enough for several upgrades with some left over).
    // Then steer straight for the station and dock: while docked the
    // autopilot buys what it can afford, so the frame shows the shop open
    // with several upgrades installed and kristal left over. The plain
    // autopilot almost never docks mid-route — helium keeps the tank full
    // — so the forced dock run is what makes this shot exist at all.
    // The stop needs four upgrades installed, or three with kristal to
    // spare: with twelve discoveries banked both are reached at the
    // Nilam dock, and the frame never waits on an exact kristal count.
    runPilot(world, 600, (state) => state.discoveries >= 12);
    runPilot(world, 600, (state) => {
      if (!state.docked || state.discoveries < 12) return false;
      const owned = UPGRADES.filter((u) => state.upgrades[u.id]).length;
      return owned >= 4 || (owned >= 3 && state.kristal > 0);
    }, (w) => autopilot(w, { dockNow: true }));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'play') {
    // The cover is a LATE-GAME frame, not the opening: the autopilot
    // flies the whole Kenanga and Nilam legs and well into Kirana, and
    // the frame stops mid-scan of forest planet Lestari — the 23rd of 30
    // discoveries, 22 banked — with the ship thrusting beside it, scan
    // progress past 40% and the Kirana cluster in the HUD. The stop also
    // requires the ship clear of the star's flare zone (over 200 px
    // away), so the frame never shows the ship flying through the star.
    // Same mechanism as before (a fresh world, the real autopilot, a
    // fixed stop), only the stop moved from 2 discoveries to 22.
    runPilot(world, 900, (state) => {
      const rimba = state.sites.find((s) => s.id === 'kirana-rimba');
      return state.discoveries === 22
        && state.scanningId === 'kirana-rimba'
        && state.scanProgress > 0.4
        && state.ship.thrusting
        && Math.hypot(state.ship.x - rimba.x, state.ship.y - rimba.y) < 260
        && Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y) > 200;
    });
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'discover') {
    // The discovery must happen IN THE KIRANA SYSTEM: the autopilot flies
    // Kenanga's and Nilam's whole routes, warps, then scans Kirana's first
    // site, so the frame proves the multi-system depth (KIRANA CLUSTER in
    // the HUD, the 21st discovery on the counter, a Kirana world in the
    // banner).
    runPilot(world, 3600, (state, events) => (
      (events & EVENT_DISCOVER) && state.systemIndex === 2 && state.bannerTime > 1.7
    ));
    // Let the ship fly on toward the next site for 1.25 s, so it is clear
    // of the banner and visibly thrusting, while the banner is still fresh.
    for (let i = 0; i < 75; i += 1) world.step(step, autopilot(world));
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // end: play to the win (or a loss, which still shows a real end screen).
  runPilot(world, 3600, (state) => state.outcome === 'win' || state.outcome === 'lose');
  return { screen: world.state.outcome === 'win' ? SCREEN_WIN : SCREEN_LOSE, best: world.state.score };
}
