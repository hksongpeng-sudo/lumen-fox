// The screenshot scenes behind ?shot=title|play|wave|over. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (flee the nearest wisp, chase the nearest
// sunseed, fire at the nearest wisp), so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 34;
const OVER_LIMIT_SECONDS = 600;

/** The autopilot's steering for one step: away from the nearest wisp, toward the nearest seed. */
function autopilot(world) {
  const fox = world.fox;
  let threat = null;
  let threatD = Infinity;
  for (const w of world.wisps) {
    if (!w.active) continue;
    const d = Math.hypot(w.x - fox.x, w.y - fox.y);
    if (d < threatD) { threatD = d; threat = w; }
  }
  let seed = null;
  let seedD = Infinity;
  for (const s of world.seeds) {
    if (!s.active) continue;
    const d = Math.hypot(s.x - fox.x, s.y - fox.y);
    if (d < seedD) { seedD = d; seed = s; }
  }
  let x = 0;
  let y = 0;
  if (threat && threatD < 190) {
    // Flee away from the threat, but drift back toward the middle of the
    // garden instead of getting pinned in a corner.
    const awayX = (fox.x - threat.x) / threatD;
    const awayY = (fox.y - threat.y) / threatD;
    const homeX = (FIELD.width / 2 - fox.x) / (FIELD.width / 2);
    const homeY = (FIELD.height / 2 - fox.y) / (FIELD.height / 2);
    x = awayX + homeX * 1.2;
    y = awayY + homeY * 1.2;
  } else if (seed && seedD < 260) {
    x = seed.x > fox.x + 12 ? 1 : seed.x < fox.x - 12 ? -1 : 0;
    y = seed.y > fox.y + 12 ? 1 : seed.y < fox.y - 12 ? -1 : 0;
  } else {
    x = FIELD.width / 2 > fox.x + 12 ? 1 : FIELD.width / 2 < fox.x - 12 ? -1 : 0;
    y = FIELD.height / 2 > fox.y + 12 ? 1 : FIELD.height / 2 < fox.y - 12 ? -1 : 0;
  }
  const len = Math.hypot(x, y) || 1;
  const aim = threat || seed || { x: fox.x + 100, y: fox.y };
  return { move: { x: x / len, y: y / len }, aim: { x: aim.x, y: aim.y, inside: true } };
}

/**
 * Set `world` to the named scene (title, play, wave or over; any other name
 * is title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i++) {
      const pilot = autopilot(world);
      world.step(STEP, pilot.move, pilot.aim, false, false);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'over' ? OVER_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  // The over scene's pilot is careless: it only flees at the last moment,
  // so the wisps catch it, as they would a hurried player.
  const fleeAt = name === 'over' ? 70 : 190;
  for (let i = 0; i < limit / STEP; i++) {
    const pilot = autopilot(world);
    if (name === 'over') {
      const fox = world.fox;
      let threat = null;
      let threatD = Infinity;
      for (const w of world.wisps) {
        if (!w.active) continue;
        const d = Math.hypot(w.x - fox.x, w.y - fox.y);
        if (d < threatD) { threatD = d; threat = w; }
      }
      if (!threat || threatD > fleeAt) pilot.move = { x: 0, y: 0 };
      // After twenty seconds the pilot gives up entirely: it stops moving
      // as well as shooting, so the wisps close in and end the game.
      if (i >= 20 / STEP) pilot.move = { x: 0, y: 0 };
    }
    // The over scene's pilot shoots for the first twenty seconds to build a
    // score, then stops: the wisps close in and end the game, as they would
    // for a hurried player who stops shooting.
    const firing = name === 'over' ? i < 20 / STEP : true;
    if (world.step(STEP, pilot.move, pilot.aim, firing, false) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
