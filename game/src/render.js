// Everything the eye sees: the night garden, the fox, the wisps, the bolts,
// the sunseeds, the particles, and every screen — title, play HUD, paused
// and game over. The renderer only reads the world, it never changes it.
// The playfield is a fixed 1280x720 logical area scaled to the canvas.
import { FIELD, PALETTE, FONT, COMBO } from './config.js';
import { KIND_DARTER, KIND_SPLITTER } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const TAU = Math.PI * 2;

function starfield(random, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.7,
      r: 0.6 + random() * 1.8,
      tw: random() * TAU,
    });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = starfield(Math.random, 110);
  let time = 0;

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.backdrop);
    g.addColorStop(0.6, PALETTE.garden);
    g.addColorStop(1, '#0d1126');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Twinkling stars.
    for (const s of stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.4 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dbeafe';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A big low moon, and soft hedge arcs along the bottom.
    const moon = ctx.createRadialGradient(1120, 90, 10, 1120, 90, 90);
    moon.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    moon.addColorStop(0.35, 'rgba(254, 240, 138, 0.25)');
    moon.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(1000, 0, 240, 220);
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(1120, 90, 34, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.hedge;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.quadraticCurveTo(x + 40, FIELD.height - 46, x + 80, FIELD.height);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawFox(fox) {
    ctx.save();
    ctx.translate(fox.x, fox.y);
    if (fox.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    // Glow.
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 54);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, TAU);
    ctx.fill();
    // Shield ring.
    if (fox.shield > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, TAU);
      ctx.stroke();
    }
    ctx.rotate(fox.angle);
    // Tail: a flame-shaped sweep behind.
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.quadraticCurveTo(-34, -16, -42, 0);
    ctx.quadraticCurveTo(-34, 16, -8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.quadraticCurveTo(-28, -8, -32, 0);
    ctx.quadraticCurveTo(-28, 8, -10, 6);
    ctx.closePath();
    ctx.fill();
    // Ears.
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.moveTo(8, -12); ctx.lineTo(16, -26); ctx.lineTo(22, -8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 12); ctx.lineTo(16, 26); ctx.lineTo(22, 8);
    ctx.closePath();
    ctx.fill();
    // Body.
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.foxBelly;
    ctx.beginPath();
    ctx.arc(6, 0, 12, 0, TAU);
    ctx.fill();
    // Snout and eye.
    ctx.fillStyle = PALETTE.fox;
    ctx.beginPath();
    ctx.moveTo(14, -8); ctx.lineTo(30, 0); ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(8, -7, 3.2, 0, TAU);
    ctx.arc(8, 7, 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Dash cooldown arc under the fox.
    if (fox.dashCooldown > 0) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fox.x, fox.y + 30, 8, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - fox.dashCooldown / 1.1));
      ctx.stroke();
    }
  }

  function drawWisp(w) {
    ctx.save();
    ctx.translate(w.x, w.y);
    const color = w.kind === KIND_DARTER ? '#f472b6' : w.kind === KIND_SPLITTER ? '#38bdf8' : PALETTE.wisp;
    const core = w.kind === KIND_DARTER ? '#fbcfe8' : w.kind === KIND_SPLITTER ? '#bae6fd' : PALETTE.wispCore;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, w.radius + 22);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius + 22, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = w.flash > 0 ? '#ffffff' : color;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius, 0, TAU);
    ctx.fill();
    // Spikes.
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    const spikes = w.kind === KIND_SPLITTER ? 10 : 8;
    for (let i = 0; i < spikes; i++) {
      const a = (i / spikes) * TAU + w.wobble * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * w.radius * 0.9, Math.sin(a) * w.radius * 0.9);
      ctx.lineTo(Math.cos(a) * (w.radius + 9), Math.sin(a) * (w.radius + 9));
      ctx.stroke();
    }
    // Eyes: angry slits that track the fox.
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(-6, -4, 3.4, 0, TAU);
    ctx.arc(6, -4, 3.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-6, -4, 1.6, 0, TAU);
    ctx.arc(6, -4, 1.6, 0, TAU);
    ctx.fill();
    if (w.kind === KIND_SPLITTER) {
      ctx.strokeStyle = core;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, w.radius * 0.55, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSeed(s) {
    const bob = Math.sin(s.bob) * 3;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.8)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.seed;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * TAU;
      const a2 = a + TAU / 10;
      ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a2) * 5.5, Math.sin(a2) * 5.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.seedGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(p) {
    const label = p.kind === 0 ? 'S' : p.kind === 1 ? 'R' : 'M';
    const color = p.kind === 0 ? '#7dd3fc' : p.kind === 1 ? '#fda4af' : '#86efac';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.life < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(time * 6)) : 1;
    ctx.fillStyle = '#171c3d';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 1);
    ctx.restore();
  }

  function drawBolt(b) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    const g = ctx.createLinearGradient(-14, 0, 10, 0);
    g.addColorStop(0, 'rgba(255, 224, 102, 0)');
    g.addColorStop(1, PALETTE.bolt);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(8, 0, 3.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHearts(lives, maxLives) {
    for (let i = 0; i < maxLives; i++) {
      const x = 44 + i * 34;
      const y = 40;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = i < lives ? PALETTE.heart : 'rgba(251, 113, 133, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-11, -3, -6, -12, 0, -5);
      ctx.bezierCurveTo(6, -12, 11, -3, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawHud(world) {
    const s = world.state;
    // Top bar: lives left, score centre, wave right.
    ctx.fillStyle = 'rgba(10, 13, 31, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    drawHearts(s.lives, 3);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('LIVES', 30, 22);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('SCORE  ' + s.score.toLocaleString('en-US'), FIELD.width / 2, 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('WAVE ' + s.wave, FIELD.width - 30, 32);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 13px ' + FONT;
    ctx.fillText('BEST ' + Math.max(s.best, s.score).toLocaleString('en-US'), FIELD.width - 30, 52);
    // Combo meter under the score.
    if (s.combo > 1) {
      const w = 180;
      const frac = Math.max(0, s.comboTimer / COMBO.window);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(FIELD.width / 2 - w / 2, 54, w, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(FIELD.width / 2 - w / 2, 54, w * frac, 6);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('COMBO x' + s.combo, FIELD.width / 2, 78);
    }
    // Active powerup timers, bottom-left.
    let py = FIELD.height - 24;
    ctx.textAlign = 'left';
    ctx.font = '600 14px ' + FONT;
    if (world.fox.shield > 0) { ctx.fillStyle = '#7dd3fc'; ctx.fillText('SHIELD ' + Math.ceil(world.fox.shield) + 's', 24, py); py -= 20; }
    if (world.fox.rapid > 0) { ctx.fillStyle = '#fda4af'; ctx.fillText('RAPID ' + Math.ceil(world.fox.rapid) + 's', 24, py); py -= 20; }
    if (world.fox.magnet > 0) { ctx.fillStyle = '#86efac'; ctx.fillText('MAGNET ' + Math.ceil(world.fox.magnet) + 's', 24, py); py -= 20; }
    // Wave banner.
    if (s.bannerTimer > 0) {
      const a = Math.min(1, s.bannerTimer);
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 54px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(s.bannerText, FIELD.width / 2, 220);
      ctx.globalAlpha = 1;
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(10, 13, 31, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(world) {
    panel(290, 130, 700, 460);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 72px ' + FONT;
    ctx.fillText('LUMEN FOX', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 21px ' + FONT;
    ctx.fillText('A little fox of light. A garden full of gloom.', FIELD.width / 2, 288);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('Move  WASD / arrows      Aim  mouse      Shoot  click / Space', FIELD.width / 2, 336);
    ctx.fillText('Dash  Shift / right-click      Pause  P      Mute  M', FIELD.width / 2, 364);
    ctx.fillText('Eat sunseeds, graze the wisps for combo,', FIELD.width / 2, 404);
    ctx.fillText('and do not let the gloom touch you.', FIELD.width / 2, 430);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 500);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('BEST  ' + world.state.best.toLocaleString('en-US'), FIELD.width / 2, 544);
    if (world.state.best > 0) ctx.fillText('Can you beat it?', FIELD.width / 2, 568);
  }

  function drawPaused() {
    panel(440, 250, 400, 200);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 40px ' + FONT;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + FONT;
    ctx.fillText('Press P or click to keep playing', FIELD.width / 2, 372);
  }

  function drawOver(world) {
    const s = world.state;
    panel(340, 150, 600, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('GAME OVER', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('FINAL SCORE  ' + s.score.toLocaleString('en-US'), FIELD.width / 2, 310);
    ctx.fillStyle = s.score >= s.best && s.score > 0 ? '#fde68a' : PALETTE.muted;
    ctx.font = '20px ' + FONT;
    ctx.fillText(s.score >= s.best && s.score > 0 ? 'NEW BEST!' : 'BEST  ' + s.best.toLocaleString('en-US'), FIELD.width / 2, 348);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('Waves cleared: ' + (s.wave - 1) + '    Wisps popped: ' + s.kills + '    Seeds eaten: ' + s.seedsEaten, FIELD.width / 2, 396);
    ctx.fillText('Grazes: ' + s.grazes, FIELD.width / 2, 424);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillText('PRESS R OR ENTER TO PLAY AGAIN', FIELD.width / 2, 486);
  }

  function render(world, screen, dt) {
    time += dt;
    fit();
    drawBackground();
    for (const s of world.seeds) if (s.active) drawSeed(s);
    for (const p of world.powerups) if (p.active) drawPowerup(p);
    for (const w of world.wisps) if (w.active) drawWisp(w);
    for (const b of world.bolts) if (b.active) drawBolt(b);
    drawParticles(world.particles);
    if (screen !== SCREEN_TITLE) drawFox(world.fox);
    drawHud(world);
    if (screen === SCREEN_TITLE) drawTitle(world);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(world);
  }

  return { render, fit };
}
