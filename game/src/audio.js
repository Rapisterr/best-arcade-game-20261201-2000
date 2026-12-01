// NOVA SWARM — synthesized sound effects. No audio files: every zap, boom and
// jingle is built with the Web Audio API, so the game ships zero assets.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuf = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        const len = this.ctx.sampleRate * 0.5;
        this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this._noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  shoot() { this._tone(880, 0.09, 'square', 0.05, 320); }
  enemyDie() { this._noise(0.22, 0.16, 1800); this._tone(220, 0.18, 'sawtooth', 0.08, 60); }
  shard() { this._tone(1320, 0.07, 'sine', 0.07, 1760); }
  powerup() {
    this._tone(523, 0.09, 'triangle', 0.1);
    setTimeout(() => this._tone(784, 0.12, 'triangle', 0.1), 70);
  }
  hurt() { this._noise(0.35, 0.22, 900); this._tone(160, 0.3, 'sawtooth', 0.12, 40); }
  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(f, 0.14, 'triangle', 0.1), i * 90));
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this._tone(f, 0.25, 'triangle', 0.11), i * 160));
  }
  sentinel() { this._tone(98, 0.5, 'sawtooth', 0.12, 49); }
}
