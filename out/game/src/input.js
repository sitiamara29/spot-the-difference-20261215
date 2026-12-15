import { CONFIG } from './config.js';

export class InputManager {
  constructor(canvas, onGuess, onHint, onKeyAction) {
    this.canvas = canvas;
    this.onGuess = onGuess;
    this.onHint = onHint;
    this.onKeyAction = onKeyAction;

    // Keyboard cursor state
    this.cursor = {
      x: CONFIG.PANEL_WIDTH / 2,
      y: CONFIG.PANEL_HEIGHT / 2,
      panel: 'right' // 'left' or 'right'
    };
    this.keyboardNavActive = false;

    this.initListeners();
  }

  initListeners() {
    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      // Determine which panel was clicked
      const p1Left = CONFIG.PANEL_OFFSET_X;
      const p1Right = CONFIG.PANEL_OFFSET_X + CONFIG.PANEL_WIDTH;
      const p2Left = CONFIG.PANEL_OFFSET_X + CONFIG.PANEL_WIDTH + CONFIG.PANEL_GAP;
      const p2Right = p2Left + CONFIG.PANEL_WIDTH;
      const top = CONFIG.PANEL_OFFSET_Y;
      const bottom = CONFIG.PANEL_OFFSET_Y + CONFIG.PANEL_HEIGHT;

      if (clientY >= top && clientY <= bottom) {
        if (clientX >= p1Left && clientX <= p1Right) {
          // Clicked left panel -> translate coordinate to right panel coordinate space for check
          const localX = clientX - p1Left;
          const localY = clientY - top;
          this.onGuess(localX, localY);
        } else if (clientX >= p2Left && clientX <= p2Right) {
          // Clicked right panel
          const localX = clientX - p2Left;
          const localY = clientY - top;
          this.onGuess(localX, localY);
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      this.keyboardNavActive = true;
      const step = 15;

      switch (e.key) {
        case 'ArrowUp':
          this.cursor.y = Math.max(20, this.cursor.y - step);
          e.preventDefault();
          break;
        case 'ArrowDown':
          this.cursor.y = Math.min(CONFIG.PANEL_HEIGHT - 20, this.cursor.y + step);
          e.preventDefault();
          break;
        case 'ArrowLeft':
          this.cursor.x = Math.max(20, this.cursor.x - step);
          e.preventDefault();
          break;
        case 'ArrowRight':
          this.cursor.x = Math.min(CONFIG.PANEL_WIDTH - 20, this.cursor.x + step);
          e.preventDefault();
          break;
        case 'Tab':
          this.cursor.panel = this.cursor.panel === 'right' ? 'left' : 'right';
          e.preventDefault();
          break;
        case 'Enter':
        case ' ':
          this.onGuess(this.cursor.x, this.cursor.y);
          e.preventDefault();
          break;
        case 'h':
        case 'H':
          this.onHint();
          e.preventDefault();
          break;
      }
      if (this.onKeyAction) this.onKeyAction();
    });
  }

  getCursor() {
    return this.keyboardNavActive ? this.cursor : null;
  }
}
