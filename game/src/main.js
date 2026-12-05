// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between title, play, paused,
// win and lose screens; M toggles the full-screen star map over play.
//
// ?seed=N fixes the world. ?shot=start|play|discover|end (with &seed=N)
// stages that scene instead of running the loop, paints it synchronously so
// a plain headless --screenshot captures it, and sets window.__shotReady.
// Any uncaught error is written into document.title and #status as "ERR: ..."
// so a console-error check can see it.
import { BEST_KEY, SITES, STEP, SYSTEMS } from './config.js';
import { createRandom } from './random.js';
import { EVENT_DISCOVER, EVENT_HIT, EVENT_LOSE, EVENT_PICKUP, EVENT_WARP, EVENT_WIN, createWorld } from './world.js';
import {
  ACTION_BUY1, ACTION_BUY2, ACTION_BUY3, ACTION_BUY4, ACTION_BUY5, ACTION_BUY6,
  ACTION_CONFIRM, ACTION_DOCK, ACTION_MAP, ACTION_MUTE, ACTION_PAUSE,
  ACTION_SCAN, ACTION_WARP, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_LOSE, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
window.onerror = (message) => {
  const text = 'ERR: ' + message;
  document.title = text;
  if (status) status.textContent = text;
};

const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas, seed);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  renderer.draw(world.state, scene.screen, scene.best);
  renderer.draw(world.state, scene.screen, scene.best);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas, (px, py) => {
    const view = renderer.view();
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let mapOpen = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    mapOpen = false;
    audio.unlock();
    announce('Playing. Find ' + SITES.length + ' sites across ' + SYSTEMS.length + ' star systems.');
  }

  function endGame(win) {
    screen = win ? SCREEN_WIN : SCREEN_LOSE;
    mapOpen = false;
    if (win) {
      if (world.state.score > best) {
        best = world.state.score;
        saveBest(best);
      }
      audio.win();
      announce('Mission complete! Score ' + world.state.score + '.');
    } else {
      audio.lose();
      announce('Mission failed: ' + world.state.outcomeReason + '.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_MAP) {
      if (screen === SCREEN_PLAY) {
        mapOpen = !mapOpen;
        announce(mapOpen ? 'Star map open.' : 'Star map closed.');
      }
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN) startGame();
      else if (screen === SCREEN_LOSE) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        mapOpen = false;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Resuming.');
      }
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_SCAN) world.step(0, { scan: true, dock: false });
      if (actions & ACTION_DOCK) world.step(0, { dock: true });
      if (actions & ACTION_WARP) world.step(0, { warp: true });
      if (actions & ACTION_BUY1) world.step(0, { buy: 'tank' });
      if (actions & ACTION_BUY2) world.step(0, { buy: 'scanner' });
      if (actions & ACTION_BUY3) world.step(0, { buy: 'shield' });
      if (actions & ACTION_BUY4) world.step(0, { buy: 'warp' });
      if (actions & ACTION_BUY5) world.step(0, { buy: 'magnet' });
      if (actions & ACTION_BUY6) world.step(0, { buy: 'turbo' });
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, {}, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const mouse = input.mouse();
    const events = world.step(STEP, {
      thrust: input.thrust(),
      turn: input.turn(),
      brake: input.brake(),
      scan: false,
      dock: false,
      buy: null,
      mouse: mouse.down ? mouse : null,
    });
    audio.setThrust(world.state.ship.thrusting ? 1 : 0);
    if (events & EVENT_DISCOVER) audio.discovery();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_WARP) audio.warp();
    if (events & EVENT_HIT) {
      audio.hit();
      announce('Hull ' + Math.round(world.state.hull) + '.');
    }
    // The outcome can also be set by a zero-dt action step (dock-to-win),
    // so read it from state, not only from this step's events.
    if (world.state.outcome === 'win') endGame(true);
    else if (world.state.outcome === 'lose') endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, mapOpen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      mapOpen = false;
      announce('Paused.');
    }
  });

  announce('Space Explorer. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
