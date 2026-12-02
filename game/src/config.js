// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 20,
  speed: 340,
  accel: 2600,
  friction: 0.86,
  fireInterval: 0.16,
  boltSpeed: 720,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerable: 1.6,
};

export const LIVES = 3;

export const WISP = {
  radius: 18,
  baseSpeed: 62,
  speedPerWave: 9,
  maxSpeed: 210,
  touchDamage: 1,
  score: 50,
};

export const DARTER = {
  radius: 13,
  baseSpeed: 150,
  speedPerWave: 10,
  maxSpeed: 320,
  lungeSpeed: 430,
  lungeInterval: 2.4,
  score: 90,
};

export const SPLITTER = {
  radius: 26,
  baseSpeed: 46,
  speedPerWave: 5,
  maxSpeed: 120,
  score: 120,
};

export const SEED = {
  radius: 11,
  points: 25,
  comboStep: 1,
  maxCombo: 12,
  lifetime: 14,
};

export const WAVE = {
  /** Seconds of calm between one wave's last wisp and the next wave's banner. */
  breather: 2.5,
  /** Wisps in wave n, before the wave's extra kinds are added. */
  baseCount: 5,
  perWave: 3,
  maxCount: 26,
  spawnInterval: 0.9,
  minSpawnInterval: 0.32,
};

export const COMBO = {
  /** Seconds without scoring before the combo meter drains away. */
  window: 4,
  /** Points added per combo step when a wisp is shot. */
  killBonus: 10,
  /** Points for a graze: passing within the graze ring without being touched. */
  grazePoints: 15,
  grazeRadius: 54,
};

export const POWERUP = {
  radius: 14,
  lifetime: 10,
  dropChance: 0.16,
  shieldTime: 8,
  rapidTime: 8,
  magnetTime: 10,
};

export const POOL = { wisps: 48, bolts: 96, seeds: 24, particles: 320, powerups: 8 };

export const PALETTE = {
  backdrop: '#0a0d1f',
  garden: '#10142e',
  hedge: '#18224a',
  fox: '#ffb347',
  foxBelly: '#fff3d6',
  bolt: '#ffe066',
  wisp: '#8b5cf6',
  wispCore: '#c4b5fd',
  darter: '#f472b6',
  splitter: '#38bdf8',
  seed: '#facc15',
  seedGlow: '#fef08a',
  heart: '#fb7185',
  text: '#f4f1ff',
  muted: '#9d97c7',
  panel: '#171c3d',
  danger: '#ff5d73',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lumen-fox.best';
