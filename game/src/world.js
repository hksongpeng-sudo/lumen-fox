// The game's rules and state, with no drawing and no browser in it: the
// fox, its bolts, the wisps, sunseeds and powerups, spawning, collisions,
// score, combo, lives and waves. step() advances one fixed step and returns
// what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld
// returns, except the short-lived vectors the helpers return.
import { COMBO, DARTER, FIELD, LIVES, PLAYER, POOL, POWERUP, SEED, SPLITTER, WAVE, WISP } from './config.js';
import { range } from './random.js';

export const KIND_WISP = 0;
export const KIND_DARTER = 1;
export const KIND_SPLITTER = 2;
export const KIND_SEED = 3;
export const KIND_POWERUP = 4;

export const EVENT_SHOT = 1;
export const EVENT_KILL = 2;
export const EVENT_SEED = 4;
export const EVENT_HURT = 8;
export const EVENT_GRAZE = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;
export const EVENT_POWER = 128;
export const EVENT_DASH = 256;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function edgePoint(random) {
  const side = Math.floor(random() * 4);
  const margin = 40;
  if (side === 0) return { x: range(random, 0, FIELD.width), y: -margin };
  if (side === 1) return { x: range(random, 0, FIELD.width), y: FIELD.height + margin };
  if (side === 2) return { x: -margin, y: range(random, 0, FIELD.height) };
  return { x: FIELD.width + margin, y: range(random, 0, FIELD.height) };
}

export function createWorld(random) {
  const fox = {
    x: FIELD.width / 2, y: FIELD.height / 2 + 60,
    vx: 0, vy: 0, angle: -Math.PI / 2, radius: PLAYER.radius,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0, invulnerable: 0,
    shield: 0, rapid: 0, magnet: 0,
  };
  const wisps = [];
  const bolts = [];
  const seeds = [];
  const powerups = [];
  const particles = [];
  for (let i = 0; i < POOL.wisps; i++) wisps.push({ active: false, kind: KIND_WISP, x: 0, y: 0, vx: 0, vy: 0, radius: 0, hp: 1, speed: 0, wobble: 0, lungeTimer: 0, grazed: false, flash: 0 });
  for (let i = 0; i < POOL.bolts; i++) bolts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  for (let i = 0; i < POOL.seeds; i++) seeds.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, bob: 0 });
  for (let i = 0; i < POOL.powerups; i++) powerups.push({ active: false, kind: 0, x: 0, y: 0, life: 0 });
  for (let i = 0; i < POOL.particles; i++) particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff' });

  const state = {
    score: 0, best: 0, lives: LIVES, wave: 1,
    combo: 0, comboTimer: 0, kills: 0, seedsEaten: 0, grazes: 0,
    time: 0, over: false, waveActive: false, waveTimer: 1.2,
    spawnTimer: 0, toSpawn: 0, spawned: 0, bannerTimer: 0, bannerText: '',
  };

  function free(list) {
    for (let i = 0; i < list.length; i++) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let n = 0; n < count; n++) {
      const p = free(particles);
      if (!p) return;
      const a = random() * TAU;
      const s = range(random, speed * 0.3, speed);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.maxLife = range(random, 0.3, 0.7);
      p.life = p.maxLife;
      p.size = range(random, 2, 5);
      p.color = color;
    }
  }

  function spawnWisp(kind) {
    const w = free(wisps);
    if (!w) return;
    const p = edgePoint(random);
    const wave = state.wave;
    w.active = true;
    w.kind = kind;
    w.x = p.x; w.y = p.y;
    w.wobble = random() * TAU;
    w.lungeTimer = range(random, 1, DARTER.lungeInterval);
    w.grazed = false;
    w.flash = 0;
    if (kind === KIND_DARTER) {
      w.radius = DARTER.radius;
      w.speed = Math.min(DARTER.baseSpeed + DARTER.speedPerWave * wave, DARTER.maxSpeed);
      w.hp = 1;
    } else if (kind === KIND_SPLITTER) {
      w.radius = SPLITTER.radius;
      w.speed = Math.min(SPLITTER.baseSpeed + SPLITTER.speedPerWave * wave, SPLITTER.maxSpeed);
      w.hp = 3;
    } else {
      w.radius = WISP.radius;
      w.speed = Math.min(WISP.baseSpeed + WISP.speedPerWave * wave, WISP.maxSpeed);
      w.hp = 1;
    }
    w.vx = 0; w.vy = 0;
  }

  function spawnSeed(x, y) {
    const s = free(seeds);
    if (!s) return;
    s.active = true;
    s.x = x; s.y = y;
    s.vx = range(random, -30, 30); s.vy = range(random, -30, 30);
    s.life = SEED.lifetime;
    s.bob = random() * TAU;
  }

  function spawnPowerup(x, y) {
    const p = free(powerups);
    if (!p) return;
    p.active = true;
    p.kind = Math.floor(random() * 3);
    p.x = x; p.y = y;
    p.life = POWERUP.lifetime;
  }

  function startWave() {
    state.waveActive = true;
    state.spawnTimer = 0.4;
    state.spawned = 0;
    state.toSpawn = Math.min(WAVE.baseCount + WAVE.perWave * (state.wave - 1), WAVE.maxCount);
    state.bannerText = 'WAVE ' + state.wave;
    state.bannerTimer = 1.6;
  }

  function killWisp(w, award) {
    w.active = false;
    const base = w.kind === KIND_DARTER ? DARTER.score : w.kind === KIND_SPLITTER ? SPLITTER.score : WISP.score;
    const gained = award ? base + state.combo * COMBO.killBonus : 0;
    if (award) {
      state.score += gained;
      state.kills++;
      state.combo = Math.min(state.combo + 1, SEED.maxCombo);
      state.comboTimer = COMBO.window;
    }
    burst(w.x, w.y, w.kind === KIND_DARTER ? '#f472b6' : w.kind === KIND_SPLITTER ? '#38bdf8' : '#a78bfa', 14, 180);
    if (w.kind === KIND_SPLITTER) {
      spawnWispAt(w.x - 24, w.y, KIND_WISP);
      spawnWispAt(w.x + 24, w.y, KIND_WISP);
    }
    if (random() < POWERUP.dropChance) spawnPowerup(w.x, w.y);
    if (random() < 0.55) spawnSeed(w.x + range(random, -30, 30), w.y + range(random, -30, 30));
    return gained;
  }

  function spawnWispAt(x, y, kind) {
    const w = free(wisps);
    if (!w) return;
    w.active = true;
    w.kind = kind;
    w.x = x; w.y = y;
    w.radius = WISP.radius;
    w.speed = Math.min(WISP.baseSpeed + WISP.speedPerWave * state.wave, WISP.maxSpeed);
    w.hp = 1;
    w.wobble = random() * TAU;
    w.lungeTimer = 1;
    w.grazed = false;
    w.flash = 0;
    w.vx = 0; w.vy = 0;
  }

  function hurtFox() {
    if (fox.invulnerable > 0 || fox.dashTimer > 0) return 0;
    if (fox.shield > 0) {
      fox.shield = 0;
      fox.invulnerable = 1;
      burst(fox.x, fox.y, '#7dd3fc', 18, 220);
      return EVENT_HURT;
    }
    state.lives--;
    state.combo = 0;
    state.comboTimer = 0;
    fox.invulnerable = PLAYER.invulnerable;
    burst(fox.x, fox.y, '#ffb347', 26, 260);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HURT | EVENT_OVER;
    }
    return EVENT_HURT;
  }

  function reset() {
    state.score = 0; state.lives = LIVES; state.wave = 1;
    state.combo = 0; state.comboTimer = 0; state.kills = 0;
    state.seedsEaten = 0; state.grazes = 0; state.time = 0;
    state.over = false; state.waveActive = false; state.waveTimer = 1.2;
    state.spawnTimer = 0; state.toSpawn = 0; state.spawned = 0;
    state.bannerTimer = 0; state.bannerText = '';
    fox.x = FIELD.width / 2; fox.y = FIELD.height / 2 + 60;
    fox.vx = 0; fox.vy = 0; fox.angle = -Math.PI / 2;
    fox.fireTimer = 0; fox.dashTimer = 0; fox.dashCooldown = 0;
    fox.invulnerable = 0; fox.shield = 0; fox.rapid = 0; fox.magnet = 0;
    for (const w of wisps) w.active = false;
    for (const b of bolts) b.active = false;
    for (const s of seeds) s.active = false;
    for (const p of powerups) p.active = false;
    for (const p of particles) p.active = false;
  }

  function step(dt, move, aim, firing, dash) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;

    // --- fox movement: acceleration with friction, clamped to the garden ---
    fox.vx += move.x * PLAYER.accel * dt;
    fox.vy += move.y * PLAYER.accel * dt;
    const f = Math.pow(PLAYER.friction, dt * 60);
    fox.vx *= f; fox.vy *= f;
    const v = Math.hypot(fox.vx, fox.vy);
    const cap = fox.dashTimer > 0 ? PLAYER.dashSpeed : PLAYER.speed;
    if (v > cap) { fox.vx = (fox.vx / v) * cap; fox.vy = (fox.vy / v) * cap; }
    fox.x = Math.max(PLAYER.radius, Math.min(FIELD.width - PLAYER.radius, fox.x + fox.vx * dt));
    fox.y = Math.max(PLAYER.radius, Math.min(FIELD.height - PLAYER.radius, fox.y + fox.vy * dt));
    if (aim.inside) fox.angle = Math.atan2(aim.y - fox.y, aim.x - fox.x);
    if (fox.dashTimer > 0) fox.dashTimer -= dt;
    if (fox.dashCooldown > 0) fox.dashCooldown -= dt;
    if (fox.invulnerable > 0) fox.invulnerable -= dt;
    if (fox.shield > 0) fox.shield -= dt;
    if (fox.rapid > 0) fox.rapid -= dt;
    if (fox.magnet > 0) fox.magnet -= dt;
    if (dash && fox.dashCooldown <= 0 && fox.dashTimer <= 0 && (move.x !== 0 || move.y !== 0)) {
      fox.dashTimer = PLAYER.dashTime;
      fox.dashCooldown = PLAYER.dashCooldown;
      const dl = Math.hypot(move.x, move.y) || 1;
      fox.vx = (move.x / dl) * PLAYER.dashSpeed;
      fox.vy = (move.y / dl) * PLAYER.dashSpeed;
      events |= EVENT_DASH;
    }

    // --- firing: bolts fly toward the aim point ---
    fox.fireTimer -= dt;
    const interval = fox.rapid > 0 ? PLAYER.fireInterval * 0.5 : PLAYER.fireInterval;
    if (firing && fox.fireTimer <= 0) {
      const b = free(bolts);
      if (b) {
        b.active = true;
        const a = fox.angle;
        b.x = fox.x + Math.cos(a) * (PLAYER.radius + 8);
        b.y = fox.y + Math.sin(a) * (PLAYER.radius + 8);
        b.vx = Math.cos(a) * PLAYER.boltSpeed;
        b.vy = Math.sin(a) * PLAYER.boltSpeed;
        b.life = 1.1;
        fox.fireTimer = interval;
        events |= EVENT_SHOT;
      }
    }

    // --- waves: spawn the wave, then rest, then the next wave ---
    if (!state.waveActive) {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        startWave();
        events |= EVENT_WAVE;
      }
    } else if (state.spawned < state.toSpawn) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const roll = random();
        let kind = KIND_WISP;
        if (state.wave >= 3 && roll < 0.2) kind = KIND_DARTER;
        else if (state.wave >= 4 && roll < 0.38) kind = KIND_SPLITTER;
        spawnWisp(kind);
        state.spawned++;
        const gap = Math.max(WAVE.spawnInterval - state.wave * 0.06, WAVE.minSpawnInterval);
        state.spawnTimer = gap * range(random, 0.7, 1.3);
      }
    } else {
      let alive = 0;
      for (const w of wisps) if (w.active) alive++;
      if (alive === 0) {
        state.waveActive = false;
        state.wave++;
        state.waveTimer = WAVE.breather;
        state.score += 100 + state.wave * 25;
      }
    }
    if (state.bannerTimer > 0) state.bannerTimer -= dt;

    // --- wisps chase, wobble, darters lunge ---
    for (const w of wisps) {
      if (!w.active) continue;
      if (w.flash > 0) w.flash -= dt;
      w.wobble += dt * 2;
      const dx = fox.x - w.x;
      const dy = fox.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      let sp = w.speed;
      if (w.kind === KIND_DARTER) {
        w.lungeTimer -= dt;
        if (w.lungeTimer <= 0 && d < 260) {
          w.vx = (dx / d) * DARTER.lungeSpeed;
          w.vy = (dy / d) * DARTER.lungeSpeed;
          w.lungeTimer = DARTER.lungeInterval;
        } else if (w.lungeTimer <= 0) {
          w.lungeTimer = 0.6;
        }
      }
      const wob = w.kind === KIND_WISP ? Math.sin(w.wobble) * 26 : 0;
      const px = dx / d;
      const py = dy / d;
      w.vx += (px * sp + -py * wob - w.vx) * Math.min(1, dt * 3);
      w.vy += (py * sp + px * wob - w.vy) * Math.min(1, dt * 3);
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      // Graze: a wisp that comes close without touching feeds the combo.
      const grazeR = w.radius + COMBO.grazeRadius;
      if (!w.grazed && d < grazeR && d > w.radius + PLAYER.radius + 4) {
        w.grazed = true;
        state.grazes++;
        state.combo = Math.min(state.combo + 1, SEED.maxCombo);
        state.comboTimer = COMBO.window;
        state.score += COMBO.grazePoints;
        events |= EVENT_GRAZE;
      }
      // Touching the fox hurts, unless the fox is dashing or invulnerable.
      if (d < w.radius + PLAYER.radius - 2) {
        const hurt = hurtFox();
        events |= hurt;
        if (hurt & EVENT_OVER) return events;
        w.active = false;
        burst(w.x, w.y, '#a78bfa', 10, 160);
      }
    }

    // --- bolts fly and hit wisps ---
    for (const b of bolts) {
      if (!b.active) continue;
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        b.active = false;
        continue;
      }
      for (const w of wisps) {
        if (!w.active) continue;
        const rr = w.radius + 7;
        if (dist2(b.x, b.y, w.x, w.y) < rr * rr) {
          b.active = false;
          w.hp--;
          w.flash = 0.12;
          if (w.hp <= 0) killWisp(w, true);
          events |= EVENT_KILL;
          break;
        }
      }
    }

    // --- sunseeds drift, bob, and get eaten (magnet pulls them in) ---
    for (const s of seeds) {
      if (!s.active) continue;
      s.life -= dt;
      s.bob += dt * 3;
      if (s.life <= 0) { s.active = false; continue; }
      const dx = fox.x - s.x;
      const dy = fox.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (fox.magnet > 0 && d < 220) {
        s.vx += (dx / d) * 900 * dt;
        s.vy += (dy / d) * 900 * dt;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.98; s.vy *= 0.98;
      if (d < PLAYER.radius + SEED.radius + 6) {
        s.active = false;
        state.seedsEaten++;
        state.combo = Math.min(state.combo + SEED.comboStep, SEED.maxCombo);
        state.comboTimer = COMBO.window;
        state.score += SEED.points + state.combo * 5;
        burst(s.x, s.y, '#facc15', 8, 120);
        events |= EVENT_SEED;
      }
    }

    // --- powerups: shield, rapid fire, magnet ---
    for (const p of powerups) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      const d = Math.hypot(fox.x - p.x, fox.y - p.y);
      if (d < PLAYER.radius + POWERUP.radius + 6) {
        p.active = false;
        if (p.kind === 0) fox.shield = POWERUP.shieldTime;
        else if (p.kind === 1) fox.rapid = POWERUP.rapidTime;
        else fox.magnet = POWERUP.magnetTime;
        events |= EVENT_POWER;
      }
    }

    // --- combo drains when nothing is scored for a while ---
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // --- particles fade ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96; p.vy *= 0.96;
    }

    return events;
  }

  return {
    fox, wisps, bolts, seeds, powerups, particles, state,
    step, reset, startWave, spawnSeed,
  };
}
