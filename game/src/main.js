import { CONFIG } from './config.js';
import { generateLevel } from './world.js';
import { InputManager } from './input.js';
import { AudioManager, ParticleSystem } from './effects.js';
import { renderGame } from './render.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');

    this.currentLevel = 1;
    this.score = 0;
    this.timeLeft = CONFIG.LEVEL_TIME_LIMITS[0];
    this.timerInterval = null;
    this.gameState = 'title'; // 'title', 'playing', 'gameover'

    this.levelData = null;
    this.foundDifferences = new Set();
    this.activeHint = null;
    this.lastHintTime = 0;

    this.audio = new AudioManager();
    this.particles = new ParticleSystem();

    this.input = new InputManager(
      this.canvas,
      (x, y) => this.handleGuess(x, y),
      () => this.handleHint(),
      () => this.requestRender()
    );

    this.initUI();
    this.startRenderLoop();
  }

  initUI() {
    const btnStart = document.getElementById('btn-start');
    btnStart.addEventListener('click', () => {
      this.startGame();
    });

    const btnNext = document.getElementById('btn-next');
    btnNext.addEventListener('click', () => {
      this.nextLevel();
    });

    const btnRestart = document.getElementById('btn-restart');
    btnRestart.addEventListener('click', () => {
      this.resetGame();
    });

    const btnHint = document.getElementById('btn-hint');
    btnHint.addEventListener('click', () => {
      this.handleHint();
    });
  }

  startGame() {
    document.getElementById('screen-title').classList.add('hidden');
    this.currentLevel = 1;
    this.score = 0;
    this.loadLevel(this.currentLevel);
  }

  loadLevel(levelNum) {
    this.currentLevel = levelNum;
    this.levelData = generateLevel(levelNum);
    this.foundDifferences.clear();
    this.activeHint = null;
    this.timeLeft = CONFIG.LEVEL_TIME_LIMITS[levelNum - 1] || 120;
    this.gameState = 'playing';

    document.getElementById('screen-gameover').classList.add('hidden');
    this.updateHUD();

    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      if (this.gameState === 'playing') {
        this.timeLeft--;
        document.getElementById('hud-timer').textContent = this.timeLeft;
        if (this.timeLeft <= 0) {
          this.endGame(false);
        }
      }
    }, 1000);
  }

  nextLevel() {
    if (this.currentLevel < CONFIG.TOTAL_LEVELS) {
      this.loadLevel(this.currentLevel + 1);
    } else {
      this.resetGame();
    }
  }

  resetGame() {
    document.getElementById('screen-gameover').classList.add('hidden');
    document.getElementById('screen-title').classList.remove('hidden');
    this.gameState = 'title';
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  handleGuess(x, y) {
    if (this.gameState !== 'playing' || !this.levelData) return;

    let hit = false;
    for (const diff of this.levelData.differences) {
      if (!this.foundDifferences.has(diff.id)) {
        const dx = x - diff.x;
        const dy = y - diff.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist <= CONFIG.CLICK_TOLERANCE) {
          this.foundDifferences.add(diff.id);
          hit = true;
          this.score += 150 + this.timeLeft * 2;
          this.audio.playBleep('success');
          this.particles.spawnBurst(diff.x, diff.y, CONFIG.PANEL_OFFSET_X);
          this.particles.spawnBurst(diff.x, diff.y, CONFIG.PANEL_OFFSET_X + CONFIG.PANEL_WIDTH + CONFIG.PANEL_GAP);
          this.activeHint = null; // clear hint on success
          break;
        }
      }
    }

    if (!hit) {
      this.audio.playBleep('error');
      this.score = Math.max(0, this.score - 50);
    }

    this.updateHUD();

    // Check if level completed
    if (this.foundDifferences.size >= this.levelData.differences.length) {
      this.endGame(true);
    }
  }

  handleHint() {
    if (this.gameState !== 'playing' || !this.levelData) return;
    const now = Date.now();
    if (now - this.lastHintTime < CONFIG.HINT_COOLDOWN) {
      this.audio.playBleep('error');
      return;
    }

    // Find first unfound difference
    const unfound = this.levelData.differences.find(d => !this.foundDifferences.has(d.id));
    if (unfound) {
      this.activeHint = { x: unfound.x, y: unfound.y };
      this.lastHintTime = now;
      this.audio.playBleep('hint');
      this.score = Math.max(0, this.score - 200);
      this.updateHUD();
    }
  }

  updateHUD() {
    document.getElementById('hud-level.textContent') || (document.getElementById('hud-level').textContent = `${this.currentLevel}/${CONFIG.TOTAL_LEVELS}`);
    document.getElementById('hud-remaining').textContent = CONFIG.DIFFERENCES_PER_LEVEL - this.foundDifferences.size;
    document.getElementById('hud-score').textContent = this.score;
    document.getElementById('hud-timer').textContent = this.timeLeft;
  }

  endGame(won) {
    this.gameState = 'gameover';
    if (this.timerInterval) clearInterval(this.timerInterval);

    const overlay = document.getElementById('screen-gameover');
    const title = document.getElementById('gameover-title');
    const desc = document.getElementById('gameover-desc');
    const stats = document.getElementById('final-stats');
    const btnNext = document.getElementById('btn-next');
    const btnRestart = document.getElementById('btn-restart');

    overlay.classList.remove('hidden');

    if (won) {
      this.audio.playBleep('win');
      if (this.currentLevel < CONFIG.TOTAL_LEVELS) {
        title.textContent = `Level ${this.currentLevel} Complete!`;
        desc.textContent = 'Wonderful observation! Ready for the next magical grove?';
        btnNext.style.display = 'inline-block';
        btnRestart.style.display = 'none';
      } else {
        title.textContent = 'Victory! Grove Master!';
        desc.textContent = 'You successfully discovered all differences across every magical grove!';
        btnNext.style.display = 'none';
        btnRestart.style.display = 'inline-block';
      }
      stats.textContent = `Final Score: ${this.score}`;
    } else {
      title.textContent = "Time's Up!";
      desc.textContent = 'The magical grove faded before you found all differences.';
      btnNext.style.display = 'none';
      btnRestart.style.display = 'inline-block';
      stats.textContent = `Score Reached: ${this.score}`;
    }
  }

  startRenderLoop() {
    const render = () => {
      this.particles.update();
      renderGame(this.ctx, {
        levelData: this.levelData,
        foundDifferences: this.foundDifferences,
        activeHint: this.activeHint
      }, this.particles, this.input.getCursor());

      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  }

  requestRender() {
    // handled by continuous requestAnimationFrame loop
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new Game();
});
