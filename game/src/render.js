// NOVA SWARM — everything the eye sees: the neon starfield, the ships, the
// bullets, the HUD and the title / wave / game-over screens. One canvas, one
// fixed 1280x720 view, scaled to the window.

import { PALETTE, VIEW_H, VIEW_W } from './config.js';
import { STATES, accuracy } from './world.js';
import { clamp, mulberry32 } from './random.js';

const STARS = (() => {
  const rng = mulberry32(1337);
  const layers = [[], [], []];
  for (let i = 0; i < 150; i++) {
    const layer = i % 3;
    layers[layer].push({
      x: rng() * VIEW_W, y: rng() * VIEW_H,
      r: 0.6 + layer * 0.7 + rng() * 0.8,
      tw: rng() * Math.PI * 2, speed: 12 + layer * 26,
    });
  }
  return layers;
})();

const NEBULAE = [
  { x: 220, y: 150, r: 260, c: 'rgba(139, 92, 255, 0.16)' },
  { x: 1080, y: 520, r: 300, c: 'rgba(46, 230, 255, 0.12)' },
  { x: 760, y: 90, r: 200, c: 'rgba(255, 45, 149, 0.10)' },
];

function poly(ctx, x, y, radius, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function glowCircle(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, scale, color, flame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.scale(scale, scale);
  if (flame) {
    ctx.fillStyle = 'rgba(255, 176, 32, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 24 + flame * 6);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(14, 12);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-14, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === 'sentinel') {
    glowCircle(ctx, 0, 0, e.radius * 1.7, e.color, 0.35);
  }
  ctx.rotate(e.rot);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  poly(ctx, 0, 0, e.radius, e.sides, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  poly(ctx, 0, 0, e.radius * 0.55, e.sides, Math.PI / e.sides);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, e.radius * 0.14), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (e.kind === 'sentinel' && e.maxHp > 1) {
    const w = 150;
    const x = clamp(e.x - w / 2, 20, VIEW_W - w - 20);
    const y = e.y - e.radius - 26;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 2, y - 2, w + 4, 10);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(x, y, w * (e.hp / e.maxHp), 6);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SENTINEL', e.x, y - 8);
  }
}

function drawHud(ctx, w) {
  const p = w.player;
  ctx.textBaseline = 'alphabetic';
  // Top bar.
  ctx.fillStyle = 'rgba(3, 5, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = 'rgba(46, 230, 255, 0.35)';
  ctx.fillRect(0, 64, VIEW_W, 2);

  // Lives, top-left corner as little ships.
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHIPS', 24, 26);
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 30;
    const y = 46;
    ctx.save();
    ctx.globalAlpha = i < w.lives ? 1 : 0.22;
    ctx.translate(x, y);
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Score, dead centre at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(w.score).padStart(6, '0'), VIEW_W / 2, 54);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`HI ${String(Math.max(w.hiScore, w.score)).padStart(6, '0')}`, VIEW_W / 2, 86);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW_W - 24, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(w.wave).padStart(2, '0'), VIEW_W - 24, 54);

  // Combo meter under the wave.
  if (w.mult > 1) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`COMBO x${w.mult}`, VIEW_W - 24, 92);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ctx.fillRect(VIEW_W - 124, 100, 100, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(VIEW_W - 124, 100, 100 * (w.comboTimer / 2.5), 5);
  }

  // Active power-up timers, bottom-left.
  if (p) {
    const timers = [];
    if (p.spreadTimer > 0) timers.push(['SPREAD', p.spreadTimer, PALETTE.player]);
    if (p.rapidTimer > 0) timers.push(['RAPID', p.rapidTimer, PALETTE.gold]);
    if (p.shieldTimer > 0) timers.push(['SHIELD', p.shieldTimer, PALETTE.green]);
    ctx.textAlign = 'left';
    timers.forEach(([label, t, color], i) => {
      const y = VIEW_H - 24 - i * 22;
      ctx.fillStyle = color;
      ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(label, 24, y);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(96, y - 10, 90, 6);
      ctx.fillStyle = color;
      ctx.fillRect(96, y - 10, 90 * (t / 9), 6);
    });
  }

  // Wave banner.
  if (w.bannerTimer > 0 && w.banner) {
    const a = clamp(w.bannerTimer, 0, 1);
    ctx.globalAlpha = Math.min(1, a * 1.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 24;
    ctx.fillText(w.banner, VIEW_W / 2, 220);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of NEBULAE) glowCircle(ctx, n.x, n.y, n.r, n.c, 1);
  for (let l = 0; l < 3; l++) {
    for (const s of STARS[l]) {
      const y = (s.y + t * s.speed) % VIEW_H;
      const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = l === 2 ? '#cfe9ff' : '#8fa3c8';
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Faint perspective grid at the bottom, for depth.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16) * VIEW_W;
    ctx.moveTo(x, VIEW_H);
    ctx.lineTo(VIEW_W / 2 + (x - VIEW_W / 2) * 0.25, 480);
  }
  for (let i = 0; i < 5; i++) {
    const y = 520 + i * 48;
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
  }
  ctx.stroke();
}

function drawEntities(ctx, w) {
  for (const s of w.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = PALETTE.shard;
    ctx.shadowColor = PALETTE.shard;
    ctx.shadowBlur = 10;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  for (const u of w.powerups) {
    const bob = Math.sin(u.bob * 4) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    glowCircle(ctx, 0, 0, 26, PALETTE.green, 0.4);
    ctx.fillStyle = 'rgba(3, 20, 8, 0.9)';
    ctx.strokeStyle = PALETTE.green;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.green;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.kind[0].toUpperCase(), 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }
  for (const e of w.enemies) drawEnemy(ctx, e);
  if (w.player && w.player.alive) {
    const p = w.player;
    const blink = p.invuln > 0 && Math.floor(w.time * 12) % 2 === 0;
    if (!blink) {
      if (p.shieldTimer > 0) {
        ctx.strokeStyle = 'rgba(125, 255, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 30 + Math.sin(w.time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawShip(ctx, p.x, p.y, p.angle, 1, PALETTE.player, 0.6 + 0.4 * Math.sin(w.time * 30));
    }
  }
  for (const b of w.bullets) {
    ctx.save();
    if (b.friendly) {
      ctx.strokeStyle = PALETTE.bullet;
      ctx.shadowColor = PALETTE.bullet;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y + 8);
      ctx.lineTo(b.x, b.y - 8);
      ctx.stroke();
    } else {
      glowCircle(ctx, b.x, b.y, 12, PALETTE.enemyShot, 0.6);
      ctx.fillStyle = PALETTE.enemyShot;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const pt of w.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of w.floats) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, w) {
  ctx.textAlign = 'center';
  const bob = Math.sin(w.time * 1.6) * 8;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = PALETTE.player;
  ctx.shadowBlur = 34;
  ctx.fillText('NOVA', VIEW_W / 2, 250 + bob);
  ctx.fillStyle = PALETTE.sentinel;
  ctx.shadowColor = PALETTE.sentinel;
  ctx.fillText('SWARM', VIEW_W / 2, 340 + bob);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('BLAST THE SWARM  •  CHAIN THE COMBO  •  SURVIVE THE WAVES', VIEW_W / 2, 392 + bob);
  const pulse = 0.6 + 0.4 * Math.sin(w.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— PRESS ENTER OR CLICK TO PLAY —', VIEW_W / 2, 470);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('MOVE  WASD / ARROWS / MOUSE      FIRE  SPACE or HOLD CLICK      BOMB  B power-up      MUTE  M', VIEW_W / 2, 540);
  ctx.fillText('SHARDS feed your combo — x8 pays eight times the points. Every 5th wave a SENTINEL arrives.', VIEW_W / 2, 568);
  if (w.hiScore > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`HI-SCORE  ${String(w.hiScore).padStart(6, '0')}`, VIEW_W / 2, 620);
  }
  drawShip(ctx, 640, 640, -Math.PI / 2, 1.4, PALETTE.player, 0.8);
}

function drawGameOver(ctx, w) {
  ctx.fillStyle = 'rgba(2, 3, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 84px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', VIEW_W / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(w.score).padStart(6, '0'), VIEW_W / 2, 368);
  if (w.newBest) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW HI-SCORE! ★', VIEW_W / 2, 408);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${w.wave}   •   ${w.kills} KILLS   •   BEST COMBO x${Math.min(8, 1 + Math.floor(w.bestCombo / 5))} (${w.bestCombo} chain)   •   ACCURACY ${accuracy(w)}%`, VIEW_W / 2, 460);
  const pulse = 0.6 + 0.4 * Math.sin(w.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— PRESS R TO FLY AGAIN —', VIEW_W / 2, 530);
  ctx.globalAlpha = 1;
}

export function render(ctx, w) {
  ctx.save();
  if (w.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  drawBackground(ctx, w.time);
  if (w.state === STATES.TITLE) {
    for (const a of w.ambient) drawEnemy(ctx, a);
    drawTitle(ctx, w);
  } else {
    drawEntities(ctx, w);
    drawHud(ctx, w);
    if (w.state === STATES.GAME_OVER) drawGameOver(ctx, w);
  }
  ctx.restore();
}
