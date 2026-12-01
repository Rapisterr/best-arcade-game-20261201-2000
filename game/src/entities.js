// NOVA SWARM — the things that fly, explode and sparkle: the player ship, the
// enemy roster, bullets, shards, power-ups and particles. Pure data + update
// steps; rendering lives in render.js.

import { ENEMY_TYPES, PALETTE, PLAYER, SCORE } from './config.js';
import { clamp, dist2, range } from './random.js';

export function makePlayer() {
  return {
    x: 640, y: 560, vx: 0, vy: 0, radius: PLAYER.radius,
    angle: -Math.PI / 2, tilt: 0, fireTimer: 0, invuln: 0,
    spreadTimer: 0, rapidTimer: 0, shieldTimer: 0, alive: true,
  };
}

export function makeEnemy(type, x, y, wave, rng) {
  const t = ENEMY_TYPES[type];
  const hpBoost = type === 'sentinel' ? Math.floor(wave / 5) * 4 : 0;
  return {
    kind: type, x, y, vx: 0, vy: t.speed * range(rng, 0.85, 1.15),
    radius: t.radius, hp: t.hp + hpBoost, maxHp: t.hp + hpBoost,
    color: t.color, sides: t.sides, score: SCORE[type] ?? 100,
    seed: rng() * Math.PI * 2, fireTimer: range(rng, 1.2, 2.4),
    flash: 0, spin: range(rng, -1.2, 1.2), rot: rng() * Math.PI * 2,
  };
}

export function makeBullet(x, y, vx, vy, friendly) {
  return { x, y, vx, vy, friendly, radius: friendly ? 5 : 7, dead: false, life: 2.2 };
}

export function makeShard(x, y, rng) {
  return {
    x, y, vx: range(rng, -60, 60), vy: range(rng, 30, 90),
    radius: 7, value: SCORE.shard, spin: range(rng, -3, 3), rot: rng() * Math.PI * 2,
    life: 9, dead: false,
  };
}

export function makePowerup(x, y, kind) {
  return { x, y, vy: 55, radius: 15, kind, life: 11, dead: false, bob: 0 };
}

export function makeParticle(x, y, color, count, speed, rng, life = 0.7) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const s = range(rng, speed * 0.25, speed);
    out.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      radius: range(rng, 1.5, 4.5), color, life: range(rng, life * 0.5, life),
      maxLife: life, drag: 0.92, dead: false,
    });
  }
  return out;
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1, dead: false };
}

// --- player ---

export function updatePlayer(p, input, dt, fire) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  p.vx += ax * PLAYER.accel * dt;
  p.vy += ay * PLAYER.accel * dt;
  // Pointer steering: the ship chases the pointer when it was moved recently.
  if (input.pointer.active && !input.pointer.down) {
    const dx = input.pointer.x - p.x;
    const dy = input.pointer.y - p.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      p.vx += clamp(dx * 6, -PLAYER.accel, PLAYER.accel) * dt;
      p.vy += clamp(dy * 6, -PLAYER.accel, PLAYER.accel) * dt;
    }
  }
  p.vx *= Math.pow(0.0015, dt);
  p.vy *= Math.pow(0.0015, dt);
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > PLAYER.speed) {
    p.vx = (p.vx / sp) * PLAYER.speed;
    p.vy = (p.vy / sp) * PLAYER.speed;
  }
  p.x = clamp(p.x + p.vx * dt, 24, 1256);
  p.y = clamp(p.y + p.vy * dt, 90, 696);
  p.tilt = clamp(p.vx / PLAYER.speed, -1, 1) * 0.35;
  p.angle = -Math.PI / 2 + p.tilt * 0.4;
  p.fireTimer -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.spreadTimer = Math.max(0, p.spreadTimer - dt);
  p.rapidTimer = Math.max(0, p.rapidTimer - dt);
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  if (fire && p.fireTimer <= 0) {
    p.fireTimer = p.rapidTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
    return true;
  }
  return false;
}

export function playerBullets(p) {
  const out = [makeBullet(p.x, p.y - 20, 0, -PLAYER.bulletSpeed, true)];
  if (p.spreadTimer > 0) {
    out.push(makeBullet(p.x - 10, p.y - 8, -140, -PLAYER.bulletSpeed * 0.92, true));
    out.push(makeBullet(p.x + 10, p.y - 8, 140, -PLAYER.bulletSpeed * 0.92, true));
  }
  return out;
}

// --- enemies ---

export function updateEnemy(e, dt, t, player, spawnShot) {
  e.flash = Math.max(0, e.flash - dt * 6);
  e.rot += e.spin * dt;
  if (e.kind === 'drifter') {
    e.y += e.vy * dt;
    e.x += Math.sin(t * 1.4 + e.seed) * 34 * dt;
  } else if (e.kind === 'weaver') {
    e.y += e.vy * dt;
    e.x += Math.sin(t * 3.1 + e.seed) * 150 * dt;
  } else if (e.kind === 'dart') {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.vx = (dx / d) * 240;
    e.vy = (dy / d) * 240;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
  } else if (e.kind === 'tank') {
    e.y += e.vy * dt;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && e.y > 40 && e.y < 480) {
      e.fireTimer = 2.6;
      spawnShot(e);
    }
  } else if (e.kind === 'sentinel') {
    e.y += Math.min(e.vy, 26) * dt;
    if (e.y > 150) e.y = 150 + Math.sin(t * 0.9 + e.seed) * 34;
    e.x += Math.sin(t * 0.7 + e.seed) * 60 * dt;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && e.y > 60) {
      e.fireTimer = 1.5;
      spawnShot(e);
    }
  }
  return e.y < 780 && e.x > -80 && e.x < 1360;
}

export function enemyBullets(e, player) {
  const out = [];
  if (e.kind === 'sentinel') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + e.rot * 0.2;
      out.push(makeBullet(e.x, e.y, Math.cos(a) * 200, Math.sin(a) * 200, false));
    }
  } else {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    out.push(makeBullet(e.x, e.y + e.radius * 0.5, (dx / d) * 260, (dy / d) * 260, false));
  }
  return out;
}

// --- pickups & particles ---

export function updateShard(s, dt, player) {
  s.life -= dt;
  const d2 = dist2(s.x, s.y, player.x, player.y);
  if (d2 < 130 * 130) {
    const d = Math.sqrt(d2) || 1;
    s.vx += ((player.x - s.x) / d) * 900 * dt;
    s.vy += ((player.y - s.y) / d) * 900 * dt;
  } else {
    s.vx *= 0.98;
    s.vy = s.vy * 0.98 + 20 * dt;
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.rot += s.spin * dt;
  return s.life > 0;
}

export function updatePowerup(u, dt) {
  u.life -= dt;
  u.bob += dt;
  u.y += u.vy * dt;
  return u.life > 0 && u.y < 740;
}

export function updateParticle(pt, dt) {
  pt.life -= dt;
  pt.x += pt.vx * dt;
  pt.y += pt.vy * dt;
  pt.vx *= pt.drag;
  pt.vy *= pt.drag;
  return pt.life > 0;
}

export function updateBullet(b, dt) {
  b.life -= dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  return b.life > 0 && b.x > -20 && b.x < 1300 && b.y > -30 && b.y < 750;
}

export function updateFloatText(f, dt) {
  f.life -= dt;
  f.y -= 42 * dt;
  return f.life > 0;
}

export { PALETTE };
