import { CONFIG, COLORS } from './config.js';

export function renderGame(ctx, gameState, particles, cursor) {
  // Clear canvas with deep mystic gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  bgGrad.addColorStop(0, '#120d1a');
  bgGrad.addColorStop(1, '#1a1426');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  const p1X = CONFIG.PANEL_OFFSET_X;
  const p2X = CONFIG.PANEL_OFFSET_X + CONFIG.PANEL_WIDTH + CONFIG.PANEL_GAP;
  const topY = CONFIG.PANEL_OFFSET_Y;

  // Draw Left Panel (Original)
  drawPanel(ctx, p1X, topY, CONFIG.PANEL_WIDTH, CONFIG.PANEL_HEIGHT, 'Original Grove', '#1e182c', gameState, false);

  // Draw Right Panel (Modified with differences)
  drawPanel(ctx, p2X, topY, CONFIG.PANEL_WIDTH, CONFIG.PANEL_HEIGHT, 'Bioluminescent Variations', '#231c33', gameState, true);

  // Draw elegant center divider with glowing accents
  ctx.save();
  const divGrad = ctx.createLinearGradient(CONFIG.CANVAS_WIDTH/2, topY, CONFIG.CANVAS_WIDTH/2, topY + CONFIG.PANEL_HEIGHT);
  divGrad.addColorStop(0, 'rgba(88, 166, 255, 0)');
  divGrad.addColorStop(0.5, 'rgba(88, 166, 255, 0.4)');
  divGrad.addColorStop(1, 'rgba(88, 166, 255, 0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(CONFIG.CANVAS_WIDTH / 2, topY - 20);
  ctx.lineTo(CONFIG.CANVAS_WIDTH / 2, topY + CONFIG.PANEL_HEIGHT + 20);
  ctx.stroke();
  ctx.restore();

  // Draw markers for found differences on both panels
  drawMarkers(ctx, gameState, p1X, p2X, topY);

  // Draw particles
  particles.draw(ctx);

  // Draw keyboard navigation cursor if active
  if (cursor) {
    const activePanelX = cursor.panel === 'right' ? p2X : p1X;
    const cx = activePanelX + cursor.x;
    const cy = topY + cursor.y;

    ctx.save();
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPanel(ctx, ox, oy, w, h, label, bgColor, gameState, isModified) {
  ctx.save();
  // Panel background & glowing border
  ctx.fillStyle = bgColor;
  ctx.roundRect ? ctx.roundRect(ox, oy, w, h, 14) : ctx.rect(ox, oy, w, h);
  ctx.fill();
  ctx.strokeStyle = isModified ? '#3b2d54' : '#2b243d';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Clip to panel
  ctx.beginPath();
  ctx.rect(ox, oy, w, h);
  ctx.clip();

  // Translate to panel local space
  ctx.save();
  ctx.translate(ox, oy);

  // Render scene elements
  const levelData = gameState.levelData;
  if (levelData && levelData.elements) {
    for (const elem of levelData.elements) {
      renderElement(ctx, elem, isModified, levelData.differences);
    }
  }

  // Panel Label Badge
  ctx.fillStyle = 'rgba(18, 13, 26, 0.85)';
  ctx.roundRect ? ctx.roundRect(16, 16, 175, 34, 8) : ctx.fillRect(16, 16, 175, 34);
  ctx.fill();
  ctx.strokeStyle = '#3b2d54';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#c9d1d9';
  ctx.font = 'bold 13px system-ui';
  ctx.fillText(label, 26, 38);

  ctx.restore();
  ctx.restore();
}

function renderElement(ctx, elem, isModified, differences) {
  let mod = {};
  let isMissing = false;

  for (const diff of differences) {
    if (diff.elementId === elem.id) {
      if (isModified) {
        if (diff.type === 'missing' && diff.mod.visible === false) {
          isMissing = true;
        }
        if (diff.type === 'color') {
          mod.color = diff.mod.color;
        }
        if (diff.type === 'position') {
          mod.dx = diff.mod.dx;
          mod.dy = diff.mod.dy;
        }
        if (diff.type === 'size') {
          mod.scale = diff.mod.scale;
        }
      }
    }
  }

  if (isMissing) return;

  ctx.save();
  let x = elem.x + (mod.dx || 0);
  let y = elem.y + (mod.dy || 0);
  let color = mod.color || elem.color;
  let scale = mod.scale || 1.0;

  ctx.translate(x, y);
  if (scale !== 1.0) {
    ctx.scale(scale, scale);
  }

  switch (elem.type) {
    case 'hill':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, elem.w / 2, elem.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'stream':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-elem.w/2, -elem.h/2, elem.w, elem.h, 20) : ctx.rect(-elem.w/2, -elem.h/2, elem.w, elem.h);
      ctx.fill();
      ctx.strokeStyle = COLORS.WATER_LIGHT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-elem.w/3, -12);
      ctx.quadraticCurveTo(0, 12, elem.w/3, -6);
      ctx.stroke();
      break;

    case 'trunk':
      ctx.fillStyle = color;
      ctx.fillRect(-elem.w/2, -elem.h/2, elem.w, elem.h);
      ctx.strokeStyle = '#25150a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -40); ctx.lineTo(-6, 40);
      ctx.moveTo(6, -20); ctx.lineTo(6, 60);
      ctx.stroke();
      break;

    case 'foliage':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, elem.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.FOLIAGE_LIGHT;
      ctx.beginPath();
      ctx.arc(-16, -16, 16, 0, Math.PI * 2);
      ctx.arc(16, 12, 13, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'mushroom':
      ctx.fillStyle = '#eedddd';
      ctx.fillRect(-4, 0, 8, 18);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, elem.w / 2, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.MUSHROOM_SPOT;
      ctx.beginPath();
      ctx.arc(-6, -9, 3.5, 0, Math.PI * 2);
      ctx.arc(6, -7, 3, 0, Math.PI * 2);
      ctx.arc(0, -14, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'lantern':
      ctx.strokeStyle = '#666677';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -45);
      ctx.lineTo(0, 0);
      ctx.stroke();
      
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, elem.w * 1.8);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(255,170,68,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, elem.w * 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, elem.w / 2, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'crystal':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -elem.h/2);
      ctx.lineTo(elem.w/2, elem.h/4);
      ctx.lineTo(0, elem.h/2);
      ctx.lineTo(-elem.w/2, elem.h/4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -elem.h/2);
      ctx.lineTo(elem.w/4, 0);
      ctx.lineTo(0, elem.h/4);
      ctx.closePath();
      ctx.fill();
      break;

    case 'spirit':
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -6, elem.w/2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#120d1a';
      ctx.beginPath();
      ctx.arc(-7, -9, 3.5, 0, Math.PI * 2);
      ctx.arc(7, -9, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
  }

  ctx.restore();
}

function drawMarkers(ctx, gameState, p1X, p2X, topY) {
  const levelData = gameState.levelData;
  if (!levelData || !levelData.differences) return;

  for (let i = 0; i < levelData.differences.length; i++) {
    const diff = levelData.differences[i];
    if (gameState.foundDifferences.has(diff.id)) {
      const x = diff.x;
      const y = diff.y;
      const r = CONFIG.MARKER_RADIUS;

      drawMarkerCircle(ctx, p1X + x, topY + y, r, '#238636', '#56d364');
      drawMarkerCircle(ctx, p2X + x, topY + y, r, '#238636', '#56d364');
    }
  }

  if (gameState.activeHint) {
    const hint = gameState.activeHint;
    const r = CONFIG.HINT_RADIUS;
    const t = (Date.now() % 1000) / 1000;
    const pulseR = r + Math.sin(t * Math.PI * 2) * 10;

    ctx.save();
    ctx.strokeStyle = '#f85149';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(p1X + hint.x, topY + hint.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p2X + hint.x, topY + hint.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawMarkerCircle(ctx, x, y, r, fillColor, strokeColor) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 7); ctx.lineTo(x + 7, y + 7);
  ctx.moveTo(x + 7, y - 7); ctx.lineTo(x - 7, y + 7);
  ctx.stroke();
  ctx.restore();
}
