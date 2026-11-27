// Keyboard and mouse state with edge detection: held() for continuous
// keys, pressed() for the single frame a key went down.
import { KEYS } from './config.js';

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.justPressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.onFirstGesture = null;

    window.addEventListener('keydown', (e) => {
      if (KEYS.jump.includes(e.code) || KEYS.slide.includes(e.code) || e.code === 'Space') {
        e.preventDefault();
      }
      if (!e.repeat) this.justPressed.add(e.code);
      this.held.add(e.code);
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.clicked = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
  }

  isHeld(codes) {
    return codes.some((c) => this.held.has(c));
  }

  wasPressed(codes) {
    return codes.some((c) => this.justPressed.has(c));
  }

  endFrame() {
    this.justPressed.clear();
    this.mouse.clicked = false;
  }
}
