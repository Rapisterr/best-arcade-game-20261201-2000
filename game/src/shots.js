// NOVA SWARM — staged scenes for the screenshots. Each one builds a real,
// fully simulated-looking world state from a fixed seed and renders it through
// the same render() the live game uses, so every screenshot is a true render
// of this game's own code. `?shot=start|play|frenzy|end&seed=1`.

import { PALETTE } from './config.js';
import { makeEnemy, makeFloatText, makeParticle, makePowerup, makeShard } from './entities.js';
import { mulberry32, pick, range } from './random.js';
import { STATES, World } from './world.js';

const NO_SOUND = {
  ensure() {}, shoot() {}, enemyDie() {}, shard() {}, powerup() {},
  hurt() {}, waveClear() {}, gameOver() {}, sentinel() {},
};

function baseWorld(seed) {
  const w = new World(NO_SOUND);
  w.rng = mulberry32(seed);
  w.time = 3.2;
  return w;
}

function scatterEnemies(w, count, kinds, yMin, yMax) {
  for (let i = 0; i < count; i++) {
    const kind = pick(w.rng, kinds);
    const e = makeEnemy(kind, range(w.rng, 70, 1210), range(w.rng, yMin, yMax), w.wave, w.rng);
    w.enemies.push(e);
  }
}

function scatterShards(w, count) {
  for (let i = 0; i < count; i++) {
    w.shards.push(makeShard(range(w.rng, 120, 1160), range(w.rng, 200, 560), w.rng));
  }
}

function burst(w, x, y, color, n) {
  w.particles.push(...makeParticle(x, y, color, n, 320, w.rng));
}

export function buildShot(kind, seed = 1) {
  const w = baseWorld(seed);
  if (kind === 'start') {
    w.state = STATES.TITLE;
    w.hiScore = 48250;
    w.ambient = [];
    for (let i = 0; i < 9; i++) {
      w.ambient.push(makeEnemy(pick(w.rng, ['drifter', 'weaver', 'dart']), range(w.rng, 60, 1220), range(w.rng, 90, 620), 1, w.rng));
    }
    return w;
  }

  // A live game in progress: reuse the real start path, then stage the scene.
  w.startGame();
  w.sound = NO_SOUND;
  w.player.invuln = 0;
  w.time = 3.2;
  w.banner = '';
  w.bannerTimer = 0;

  if (kind === 'play') {
    w.wave = 3;
    w.score = 12450;
    w.hiScore = 48250;
    w.lives = 3;
    w.combo = 23;
    w.mult = 5;
    w.comboTimer = 1.9;
    w.bestCombo = 23;
    w.kills = 61;
    scatterEnemies(w, 15, ['drifter', 'weaver', 'dart', 'tank'], 100, 420);
    scatterShards(w, 8);
    for (let i = 0; i < 7; i++) {
      w.bullets.push({ x: range(w.rng, 480, 800), y: range(w.rng, 180, 480), vx: 0, vy: -780, friendly: true, radius: 5, dead: false, life: 2 });
    }
    w.bullets.push({ x: 700, y: 300, vx: -90, vy: 240, friendly: false, radius: 7, dead: false, life: 2 });
    burst(w, 520, 260, PALETTE.weaver, 18);
    burst(w, 830, 200, PALETTE.drifter, 14);
    w.floats.push(makeFloatText(520, 240, '+750', PALETTE.gold));
    w.powerups.push(makePowerup(900, 300, 'rapid'));
    return w;
  }

  if (kind === 'frenzy') {
    w.wave = 6;
    w.score = 48900;
    w.hiScore = 48900;
    w.lives = 2;
    w.combo = 41;
    w.mult = 8;
    w.comboTimer = 2.2;
    w.bestCombo = 41;
    w.kills = 148;
    const sentinel = makeEnemy('sentinel', 640, 170, 6, w.rng);
    sentinel.hp = 11;
    sentinel.maxHp = 24;
    w.enemies.push(sentinel);
    scatterEnemies(w, 12, ['tank', 'dart', 'weaver', 'drifter'], 220, 460);
    scatterShards(w, 10);
    for (let i = 0; i < 9; i++) {
      w.bullets.push({ x: range(w.rng, 420, 860), y: range(w.rng, 200, 470), vx: 0, vy: -780, friendly: true, radius: 5, dead: false, life: 2 });
    }
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      w.bullets.push({ x: 640, y: 170, vx: Math.cos(ang) * 200, vy: Math.sin(ang) * 200, friendly: false, radius: 7, dead: false, life: 2 });
    }
    burst(w, 640, 170, PALETTE.sentinel, 40);
    burst(w, 420, 330, PALETTE.tank, 22);
    burst(w, 880, 300, PALETTE.dart, 16);
    w.floats.push(makeFloatText(640, 120, 'SENTINEL DOWN!', PALETTE.gold));
    w.powerups.push(makePowerup(320, 420, 'spread'));
    w.banner = 'WAVE 6 — SENTINEL INBOUND';
    w.bannerTimer = 1.4;
    return w;
  }

  if (kind === 'end') {
    w.wave = 7;
    w.score = 52340;
    w.hiScore = 52340;
    w.lives = 0;
    w.combo = 0;
    w.mult = 1;
    w.bestCombo = 23;
    w.kills = 186;
    w.shotsFired = 940;
    w.shotsHit = 712;
    w.newBest = true;
    w.state = STATES.GAME_OVER;
    w.player.alive = false;
    scatterEnemies(w, 6, ['drifter', 'weaver'], 100, 380);
    burst(w, 640, 560, PALETTE.player, 40);
    burst(w, 640, 560, '#ffffff', 16);
    return w;
  }

  return w;
}
