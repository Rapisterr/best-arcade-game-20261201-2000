// NOVA SWARM — the world: game states, wave director, collisions, scoring and
// the combo chain. It owns the rules; entities.js owns the movers.

import {
  COMBO, ENEMY_TYPES, PALETTE, PLAYER, POWERUPS, SCORE, VIEW_H, VIEW_W, WAVES,
} from './config.js';
import {
  enemyBullets, makeEnemy, makeFloatText, makeParticle, makePlayer, makePowerup,
  makeShard, playerBullets, updateBullet, updateEnemy, updateFloatText,
  updateParticle, updatePlayer, updatePowerup, updateShard,
} from './entities.js';
import { clamp, mulberry32, pick, range } from './random.js';

export const STATES = { TITLE: 'title', PLAYING: 'playing', WAVE_CLEAR: 'waveclear', GAME_OVER: 'gameover' };

const WAVE_ROSTER = ['drifter', 'drifter', 'weaver', 'drifter', 'weaver', 'dart', 'tank', 'weaver', 'dart', 'drifter', 'tank', 'weaver'];

export class World {
  constructor(sound) {
    this.sound = sound;
    this.rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
    this.reset();
  }

  reset() {
    this.state = STATES.TITLE;
    this.time = 0;
    this.score = 0;
    this.hiScore = Number(localStorage.getItem('novaswarm.hi') || 0);
    this.lives = 3;
    this.wave = 0;
    this.kills = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.mult = 1;
    this.bestCombo = 0;
    this.shake = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.newBest = false;
    this.player = null;
    this.enemies = [];
    this.bullets = [];
    this.shards = [];
    this.powerups = [];
    this.particles = [];
    this.floats = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.waveClearTimer = 0;
    this.sentinelWarned = false;
    this.ambient = [];
    for (let i = 0; i < 9; i++) {
      this.ambient.push(makeEnemy(pick(this.rng, ['drifter', 'weaver', 'dart']), range(this.rng, 60, 1220), range(this.rng, 90, 620), 1, this.rng));
    }
  }

  startGame() {
    this.reset();
    this.state = STATES.PLAYING;
    this.player = makePlayer();
    this.player.invuln = PLAYER.invulnTime;
    this.nextWave();
    this.sound.ensure();
  }

  nextWave() {
    this.wave += 1;
    const count = WAVES.baseCount + (this.wave - 1) * WAVES.perWave;
    this.spawnQueue = [];
    for (let i = 0; i < count; i++) {
      this.spawnQueue.push(WAVE_ROSTER[i % WAVE_ROSTER.length]);
    }
    if (this.wave % WAVES.sentinelEvery === 0) {
      this.spawnQueue.push('sentinel');
      this.banner = `WAVE ${this.wave} — SENTINEL INBOUND`;
      this.sound.sentinel();
    } else {
      this.banner = `WAVE ${this.wave}`;
    }
    this.bannerTimer = 2.2;
    this.spawnTimer = 0.4;
    this.sentinelWarned = false;
  }

  spawnOne() {
    const kind = this.spawnQueue.shift();
    if (!kind) return;
    const x = kind === 'sentinel' ? 640 : range(this.rng, 60, 1220);
    const y = kind === 'sentinel' ? -70 : range(this.rng, -90, -30);
    this.enemies.push(makeEnemy(kind, x, y, this.wave, this.rng));
  }

  addScore(base, x, y, label) {
    const gained = base * this.mult;
    this.score += gained;
    this.floats.push(makeFloatText(x, y, `+${gained}`, this.mult > 1 ? PALETTE.gold : PALETTE.text));
    if (label) this.floats.push(makeFloatText(x, y - 22, label, PALETTE.dim));
  }

  bumpCombo() {
    this.combo += 1;
    this.comboTimer = COMBO.window;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.mult = Math.min(COMBO.maxMult, 1 + Math.floor(this.combo / COMBO.step));
  }

  dropLoot(x, y, kind) {
    const n = kind === 'sentinel' ? 10 : kind === 'tank' ? 3 : 1;
    for (let i = 0; i < n; i++) this.shards.push(makeShard(x + range(this.rng, -14, 14), y + range(this.rng, -14, 14), this.rng));
    if (this.rng() < POWERUPS.dropChance) {
      this.powerups.push(makePowerup(x, y, pick(this.rng, ['spread', 'rapid', 'shield', 'bomb'])));
    }
  }

  killEnemy(e, idx) {
    this.enemies.splice(idx, 1);
    this.kills += 1;
    this.bumpCombo();
    this.addScore(e.score, e.x, e.y);
    this.particles.push(...makeParticle(e.x, e.y, e.color, e.kind === 'sentinel' ? 60 : 22, 320, this.rng));
    this.particles.push(...makeParticle(e.x, e.y, '#ffffff', 8, 160, this.rng, 0.4));
    this.dropLoot(e.x, e.y, e.kind);
    this.sound.enemyDie();
    if (e.kind === 'sentinel') {
      this.shake = 14;
      this.floats.push(makeFloatText(e.x, e.y - 40, 'SENTINEL DOWN!', PALETTE.gold));
    }
  }

  hurtPlayer() {
    if (!this.player || this.player.invuln > 0) return;
    if (this.player.shieldTimer > 0) {
      this.player.shieldTimer = 0;
      this.player.invuln = 1.2;
      this.particles.push(...makeParticle(this.player.x, this.player.y, PALETTE.player, 26, 300, this.rng));
      this.sound.hurt();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.mult = 1;
    this.comboTimer = 0;
    this.shake = 16;
    this.particles.push(...makeParticle(this.player.x, this.player.y, PALETTE.player, 46, 380, this.rng, 0.9));
    this.sound.hurt();
    if (this.lives <= 0) {
      this.player.alive = false;
      this.state = STATES.GAME_OVER;
      this.newBest = this.score > this.hiScore;
      if (this.newBest) {
        this.hiScore = this.score;
        localStorage.setItem('novaswarm.hi', String(this.score));
      }
      this.sound.gameOver();
    } else {
      this.player.invuln = PLAYER.invulnTime;
      this.player.x = 640;
      this.player.y = 560;
      this.player.vx = 0;
      this.player.vy = 0;
    }
  }

  useBomb() {
    this.shake = 18;
    this.particles.push(...makeParticle(640, 360, '#ffffff', 80, 520, this.rng, 1.0));
    this.particles.push(...makeParticle(640, 360, PALETTE.gold, 60, 420, this.rng, 0.9));
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.kind === 'sentinel') {
        e.hp -= 8;
        e.flash = 1;
      } else {
        this.killEnemy(e, i);
      }
    }
    this.bullets = this.bullets.filter((b) => b.friendly);
  }

  applyPowerup(kind) {
    const p = this.player;
    if (kind === 'spread') p.spreadTimer = POWERUPS.duration;
    if (kind === 'rapid') p.rapidTimer = POWERUPS.duration;
    if (kind === 'shield') p.shieldTimer = POWERUPS.duration;
    if (kind === 'bomb') this.useBomb();
    this.floats.push(makeFloatText(p.x, p.y - 34, kind.toUpperCase() + (kind === 'bomb' ? '!' : ' UP'), PALETTE.green));
    this.sound.powerup();
  }

  update(input, dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.particles = this.particles.filter((pt) => updateParticle(pt, dt));
    this.floats = this.floats.filter((f) => updateFloatText(f, dt));
    for (const a of this.ambient) updateEnemy(a, dt, this.time, { x: 640, y: 360 }, () => {});
    if (this.state === STATES.TITLE) return;
    if (this.state === STATES.GAME_OVER) return;

    const p = this.player;
    if (this.state === STATES.WAVE_CLEAR) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        this.state = STATES.PLAYING;
        this.nextWave();
      }
    }

    // Spawning.
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = WAVES.spawnInterval;
        this.spawnOne();
      }
    }

    // Player.
    if (p.alive) {
      const wantFire = input.firing;
      if (updatePlayer(p, input, dt, wantFire && this.state === STATES.PLAYING)) {
        this.bullets.push(...playerBullets(p));
        this.shotsFired += p.spreadTimer > 0 ? 3 : 1;
        this.sound.shoot();
      }
    }

    // Combo decay.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.mult = 1;
      }
    }

    // Enemies.
    const spawnShot = (e) => this.bullets.push(...enemyBullets(e, p));
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!updateEnemy(e, dt, this.time, p, spawnShot)) {
        // Escaped past the bottom: it costs a life only if it slipped by armed.
        this.enemies.splice(i, 1);
        if (e.y > 700 && p.alive) this.hurtPlayer();
      }
    }

    // Bullets.
    this.bullets = this.bullets.filter((b) => updateBullet(b, dt));
    for (const b of this.bullets) {
      if (b.dead) continue;
      if (b.friendly) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          const rr = e.radius + b.radius;
          if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < rr * rr) {
            b.dead = true;
            this.shotsHit += 1;
            e.hp -= 1;
            e.flash = 1;
            this.particles.push(...makeParticle(b.x, b.y, e.color, 4, 140, this.rng, 0.35));
            if (e.hp <= 0) this.killEnemy(e, i);
            break;
          }
        }
      } else if (p.alive) {
        const rr = p.radius * 0.8 + b.radius;
        if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < rr * rr) {
          b.dead = true;
          this.hurtPlayer();
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);

    // Enemy rams the player.
    if (p.alive) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const rr = e.radius * 0.85 + p.radius * 0.85;
        if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < rr * rr) {
          this.killEnemy(e, i);
          this.hurtPlayer();
          break;
        }
      }
    }

    // Shards.
    this.shards = this.shards.filter((s) => updateShard(s, dt, p));
    for (const s of this.shards) {
      if (s.dead) continue;
      const rr = s.radius + p.radius;
      if (p.alive && (s.x - p.x) ** 2 + (s.y - p.y) ** 2 < rr * rr) {
        s.dead = true;
        this.addScore(s.value, s.x, s.y);
        this.sound.shard();
      }
    }
    this.shards = this.shards.filter((s) => !s.dead);

    // Power-ups.
    this.powerups = this.powerups.filter((u) => updatePowerup(u, dt));
    for (const u of this.powerups) {
      if (u.dead) continue;
      const rr = u.radius + p.radius;
      if (p.alive && (u.x - p.x) ** 2 + (u.y - p.y) ** 2 < rr * rr) {
        u.dead = true;
        this.applyPowerup(u.kind);
      }
    }
    this.powerups = this.powerups.filter((u) => !u.dead);

    // Wave cleared?
    if (this.state === STATES.PLAYING && this.spawnQueue.length === 0 && this.enemies.length === 0 && p.alive) {
      this.state = STATES.WAVE_CLEAR;
      this.waveClearTimer = 2.4;
      this.score += SCORE.waveClear;
      this.banner = `WAVE ${this.wave} CLEAR  +${SCORE.waveClear}`;
      this.bannerTimer = 2.4;
      this.sound.waveClear();
    }
  }
}

export function accuracy(w) {
  return w.shotsFired === 0 ? 0 : Math.round((w.shotsHit / w.shotsFired) * 100);
}
