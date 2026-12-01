// NOVA SWARM — bootstrap and the main loop. Fixed 1280x720 view, scaled to the
// window; `?shot=` renders one staged scene for screenshots instead of playing.

import { VIEW_H, VIEW_W } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { render } from './render.js';
import { buildShot } from './shots.js';
import { STATES, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shotKind = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

if (shotKind) {
  // Screenshot mode: one deterministic frame, no loop, no audio.
  const world = buildShot(shotKind, shotSeed);
  render(ctx, world);
  announce(`NOVA SWARM screenshot: ${shotKind}`);
} else {
  const sound = new SoundBank();
  const input = new Input(canvas);
  const world = new World(sound);
  let last = performance.now();
  let paused = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.wasPressed('KeyM')) {
      sound.muted = !sound.muted;
      announce(sound.muted ? 'Sound muted' : 'Sound on');
    }
    if (input.wasPressed('KeyP') && world.state === STATES.PLAYING) {
      paused = !paused;
      announce(paused ? 'Paused' : 'Resumed');
    }
    if (world.state === STATES.TITLE && (input.wasPressed('Enter') || input.wasPressed('Space') || input.pointer.down)) {
      sound.ensure();
      world.startGame();
      announce('Wave 1. Good hunting.');
    } else if (world.state === STATES.GAME_OVER && (input.wasPressed('KeyR') || input.wasPressed('Enter'))) {
      sound.ensure();
      world.startGame();
      announce('Wave 1. Good hunting.');
    }

    if (!paused) world.update(input, dt);
    render(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
