// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=title|play|wave|over (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_HURT, EVENT_KILL, EVENT_OVER, EVENT_SEED, EVENT_GRAZE, EVENT_WAVE, EVENT_POWER, EVENT_SHOT, EVENT_DASH } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_DASH, ACTION_MUTE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let best = readBest();
world.state.best = best;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A best score that cannot be stored is never worth breaking the game over.
  }
}

function announce(text) {
  status.textContent = text;
}

function playSound(events) {
  if (events & EVENT_SHOT) audio.shoot();
  if (events & EVENT_KILL) audio.pop();
  if (events & EVENT_SEED) audio.seed();
  if (events & EVENT_GRAZE) audio.graze();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_POWER) audio.power();
  if (events & EVENT_DASH) audio.dash();
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_OVER) {
    audio.over();
    audio.stopMusic();
  }
}

function startGame() {
  audio.unlock();
  audio.startMusic();
  world.reset();
  world.state.best = best;
  screen = SCREEN_PLAY;
  announce('Playing. Wave 1. Collect sunseeds and shoot the gloom wisps.');
}

function toTitle() {
  world.reset();
  world.state.best = best;
  screen = SCREEN_TITLE;
  audio.stopMusic();
  announce('Lumen Fox. Press Enter to play.');
}

function gameOver() {
  screen = SCREEN_OVER;
  if (world.state.score > best) {
    best = world.state.score;
    world.state.best = best;
    saveBest();
  }
  announce('Game over. Final score ' + world.state.score + '. Best ' + best + '. Press R to play again.');
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(MAX_FRAME, (now - (frame.last || now)) / 1000 || 0);
  frame.last = now;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused. Press P to keep playing.');
    }
  } else if (screen === SCREEN_PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  } else if (screen === SCREEN_OVER) {
    if (actions & ACTION_CONFIRM) startGame();
  }
  if (screen === SCREEN_PLAY) {
    let left = dt;
    while (left > 0) {
      const step = Math.min(STEP, left);
      const events = world.step(
        step,
        input.steer(),
        input.aim(),
        input.isFiring(),
        Boolean(actions & ACTION_DASH),
      );
      playSound(events);
      if (events & EVENT_OVER) {
        gameOver();
        break;
      }
      left -= step;
    }
  } else if (screen === SCREEN_TITLE) {
    // The title screen idles the garden behind the panel: wisps drift in
    // and the fox wanders, so the title is alive, not a still image.
    let left = dt;
    while (left > 0) {
      const step = Math.min(STEP, left);
      const pilot = { x: Math.sin(world.state.time * 0.4), y: Math.cos(world.state.time * 0.3) };
      const len = Math.hypot(pilot.x, pilot.y) || 1;
      world.step(step, { x: pilot.x / len, y: pilot.y / len }, { x: 640, y: 300, inside: false }, false, false);
      left -= step;
    }
  }
  renderer.render(world, screen, dt);
}

// A staged screenshot: paint the scene twice (so fonts and the first frame
// settle) and tell the screenshot tool the frame is ready.
if (shot) {
  const staged = stageShot(shot, world);
  world.state.best = staged.best;
  screen = staged.screen;
  renderer.render(world, screen, STEP);
  renderer.render(world, screen, STEP);
  window.__shotReady = true;
  if (screen === SCREEN_OVER) announce('Game over. Final score ' + world.state.score + '.');
} else {
  requestAnimationFrame(frame);
}
