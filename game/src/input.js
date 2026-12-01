// NOVA SWARM — keyboard and mouse input. Tracks held keys, edge-triggered
// presses, and the pointer position so the ship can be steered either way.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.pointer = { x: 640, y: 560, active: false, down: false };
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };
    this._onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - r.left) / r.width) * 1280;
      this.pointer.y = ((e.clientY - r.top) / r.height) * 720;
      this.pointer.active = true;
    };
    this._onDown = (e) => {
      this._onMove(e);
      this.pointer.down = true;
    };
    this._onUp = () => {
      this.pointer.down = false;
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointermove', this._onMove);
    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
  }

  // True only on the frame the key went down.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  get up() { return this.keys.has('ArrowUp') || this.keys.has('KeyW'); }
  get down() { return this.keys.has('ArrowDown') || this.keys.has('KeyS'); }
  get left() { return this.keys.has('ArrowLeft') || this.keys.has('KeyA'); }
  get right() { return this.keys.has('ArrowRight') || this.keys.has('KeyD'); }
  get firing() {
    return this.keys.has('Space') || this.keys.has('KeyZ') || this.keys.has('KeyJ') || this.pointer.down;
  }
  get anyKey() { return this.pressed.size > 0; }

  endFrame() {
    this.pressed.clear();
  }
}
