import { CONFIG, COLORS } from './config.js';

// Seeded pseudo-random number generator for deterministic procedural scenes
class PRNG {
  constructor(seed) {
    this.seed = seed;
  }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
  range(min, max) {
    return min + this.next() * (max - min);
  }
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }
  choice(arr) {
    return arr[this.int(0, arr.length - 1)];
  }
}

export function generateLevel(levelIndex) {
  const seed = 1000 + levelIndex * 42;
  const rng = new PRNG(seed);
  
  // Base scene elements generator
  const elements = generateBaseScene(rng, levelIndex);
  
  // Generate 7 distinct differences
  const diffTypes = ['color', 'missing', 'position', 'added', 'size', 'shape', 'count'];
  const differences = [];
  const usedTypes = new Set();
  
  for (let i = 0; i < CONFIG.DIFFERENCES_PER_LEVEL; i++) {
    const elemIndex = rng.int(0, elements.length - 1);
    const targetElem = elements[elemIndex];
    
    let type = rng.choice(diffTypes);
    if (usedTypes.size < diffTypes.length && usedTypes.has(type)) {
      const available = diffTypes.filter(t => !usedTypes.has(t));
      type = rng.choice(available);
    }
    usedTypes.add(type);
    
    const diff = createDifference(rng, type, targetElem, i);
    differences.push(diff);
  }
  
  return {
    level: levelIndex,
    elements,
    differences
  };
}

function generateBaseScene(rng, levelIndex) {
  const elements = [];
  
  // Ground hills & terrain layers
  elements.push({ id: 'ground_back', type: 'hill', x: 275, y: 550, w: 550, h: 180, color: '#1f382b' });
  elements.push({ id: 'ground_front', type: 'hill', x: 275, y: 620, w: 550, h: 150, color: '#162e22' });

  // Stream / magical pond
  elements.push({ id: 'stream', type: 'stream', x: 275, y: 640, w: 140, h: 70, color: COLORS.WATER });

  // Majestic glowing trees
  for (let i = 0; i < 4; i++) {
    const tx = 75 + i * 135 + rng.range(-12, 12);
    const ty = 390 + rng.range(-25, 25);
    elements.push({ id: `tree_trunk_${i}`, type: 'trunk', x: tx, y: ty, w: 32, h: 190, color: COLORS.TRUNK });
    elements.push({ id: `tree_foliage_${i}`, type: 'foliage', x: tx, y: ty - 85, w: 95, h: 115, color: levelIndex === 2 ? '#3a7a5a' : COLORS.FOLIAGE });
  }

  // Bioluminescent mushrooms
  for (let i = 0; i < 6; i++) {
    const mx = 50 + i * 90 + rng.range(-8, 8);
    const my = 640 + rng.range(-15, 15);
    elements.push({ id: `shroom_${i}`, type: 'mushroom', x: mx, y: my, w: 26, h: 30, color: COLORS.MUSHROOM });
  }

  // Glowing hanging lanterns & spores
  for (let i = 0; i < 5; i++) {
    const lx = 80 + i * 105 + rng.range(-15, 15);
    const ly = 230 + rng.range(-35, 35);
    elements.push({ id: `lantern_${i}`, type: 'lantern', x: lx, y: ly, w: 24, h: 24, color: COLORS.LANTERN_GLOW });
  }

  // Magical glowing crystals
  for (let i = 0; i < 4; i++) {
    const rx = 40 + i * 130 + rng.range(-10, 10);
    const ry = 570 + rng.range(-25, 25);
    elements.push({ id: `crystal_${i}`, type: 'crystal', x: rx, y: ry, w: 22, h: 26, color: '#33ccff' });
  }

  // Forest spirit / sprite
  elements.push({ id: 'spirit', type: 'spirit', x: 280, y: 470, w: 38, h: 44, color: '#ff66dd' });

  return elements;
}

function createDifference(rng, type, elem, index) {
  const x = elem.x + rng.range(-8, 8);
  const y = elem.y + rng.range(-8, 8);
  const radius = 32;

  const diffObj = {
    id: `diff_${index}`,
    type,
    elementId: elem.id,
    x,
    y,
    radius,
    mod: {}
  };

  switch (type) {
    case 'color':
      diffObj.mod = { color: '#ff33bb' };
      break;
    case 'missing':
      diffObj.mod = { visible: false };
      break;
    case 'added':
      diffObj.mod = { extra: true };
      break;
    case 'position':
      diffObj.mod = { dx: rng.choice([-40, 40]), dy: rng.choice([-30, 30]) };
      break;
    case 'size':
      diffObj.mod = { scale: rng.choice([0.55, 1.6]) };
      break;
    case 'shape':
      diffObj.mod = { shapeVariant: 1 };
      break;
    case 'count':
      diffObj.mod = { countDelta: 1 };
      break;
    default:
      diffObj.mod = { color: '#ffff33' };
      break;
  }

  return diffObj;
}
