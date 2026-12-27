import { PALETTE } from '../config/constants.js';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function registerCanvasTexture(scene, key, canvas) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

function buildGrassTile(scene) {
  const { canvas, ctx } = createCanvas(48, 48);
  ctx.fillStyle = PALETTE.grassBase;
  ctx.fillRect(0, 0, 48, 48);

  // Subtle dark patches for cozy ground texture
  const patches = [
    [4, 6, 12, 8],
    [28, 12, 14, 10],
    [10, 30, 16, 9],
    [32, 34, 10, 8],
  ];
  ctx.fillStyle = PALETTE.grassDark;
  for (const [x, y, w, h] of patches) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();
  }

  // Tiny grass blades
  ctx.fillStyle = PALETTE.grassLight;
  const blades = [
    [9, 18], [12, 16], [22, 9], [39, 25], [18, 41], [43, 8], [6, 39], [29, 29],
  ];
  for (const [x, y] of blades) {
    ctx.fillRect(x, y, 2, 4);
    ctx.fillRect(x + 2, y + 1, 1, 3);
  }

  registerCanvasTexture(scene, 'tile-grass', canvas);
}

function buildStoneTile(scene) {
  const { canvas, ctx } = createCanvas(48, 48);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(0, 0, 48, 48);

  const stones = [
    [2, 2, 21, 20],
    [25, 2, 21, 20],
    [2, 24, 14, 22],
    [18, 24, 28, 22],
  ];

  for (const [x, y, w, h] of stones) {
    ctx.fillStyle = PALETTE.stoneBase;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 3);
    ctx.fill();

    // Warm bevel top highlight
    ctx.fillStyle = PALETTE.stoneLight;
    ctx.fillRect(x + 2, y + 1, w - 4, 2);

    // Subtle bottom shadow
    ctx.fillStyle = '#3f4156';
    ctx.fillRect(x + 2, y + h - 3, w - 4, 2);
  }

  registerCanvasTexture(scene, 'tile-stone', canvas);
}

function buildWoodTile(scene) {
  const { canvas, ctx } = createCanvas(48, 48);
  ctx.fillStyle = '#332422';
  ctx.fillRect(0, 0, 48, 48);

  for (let i = 0; i < 4; i++) {
    const y = i * 12;
    ctx.fillStyle = i % 2 === 0 ? '#4d3530' : '#452f2a';
    ctx.fillRect(0, y + 1, 48, 10);
    ctx.fillStyle = '#5e423b';
    ctx.fillRect(0, y + 1, 48, 2);
  }
  registerCanvasTexture(scene, 'tile-wood', canvas);
}

function buildWaterTile(scene) {
  const { canvas, ctx } = createCanvas(48, 48);
  ctx.fillStyle = PALETTE.waterDeep;
  ctx.fillRect(0, 0, 48, 48);

  ctx.fillStyle = PALETTE.waterMid;
  ctx.fillRect(4, 8, 20, 4);
  ctx.fillRect(22, 24, 22, 4);
  ctx.fillRect(2, 38, 18, 4);

  ctx.fillStyle = PALETTE.waterHighlight;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(7, 9, 10, 2);
  ctx.fillRect(27, 25, 11, 2);
  ctx.globalAlpha = 1;

  registerCanvasTexture(scene, 'tile-water', canvas);
}

function buildGlowTextures(scene) {
  const configs = [
    { key: 'glow-warm', size: 180, inner: 'rgba(255, 210, 128, 0.55)', mid: 'rgba(255, 150, 74, 0.22)' },
    { key: 'glow-red', size: 140, inner: 'rgba(255, 116, 84, 0.48)', mid: 'rgba(224, 56, 48, 0.18)' },
    { key: 'glow-sakura', size: 160, inner: 'rgba(255, 198, 224, 0.26)', mid: 'rgba(217, 118, 161, 0.10)' },
  ];

  for (const { key, size, inner, mid } of configs) {
    const { canvas, ctx } = createCanvas(size, size);
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.45, mid);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    registerCanvasTexture(scene, key, canvas);
  }
}

function buildShadowTexture(scene) {
  const { canvas, ctx } = createCanvas(64, 32);
  const grad = ctx.createRadialGradient(32, 16, 3, 32, 16, 28);
  grad.addColorStop(0, 'rgba(8, 10, 20, 0.58)');
  grad.addColorStop(1, 'rgba(8, 10, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 32);
  registerCanvasTexture(scene, 'shadow-soft', canvas);
}

function buildPetalTexture(scene) {
  const { canvas, ctx } = createCanvas(12, 12);
  ctx.translate(6, 6);
  ctx.rotate(-0.4);
  ctx.fillStyle = PALETTE.sakuraLight;
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sakuraMid;
  ctx.beginPath();
  ctx.ellipse(-1.2, 0.5, 2.2, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  registerCanvasTexture(scene, 'petal', canvas);
}

function buildLanternRed(scene) {
  const { canvas, ctx } = createCanvas(36, 48);

  // Rope top
  ctx.fillStyle = '#261b18';
  ctx.fillRect(17, 0, 2, 9);

  // Outer body
  const grad = ctx.createRadialGradient(18, 22, 2, 18, 22, 16);
  grad.addColorStop(0, '#fff2ba');
  grad.addColorStop(0.45, '#ff8e52');
  grad.addColorStop(0.85, PALETTE.lanternRed);
  grad.addColorStop(1, '#a91e1a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(18, 23, 11, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle horizontal ribs
  ctx.strokeStyle = 'rgba(92, 16, 16, 0.35)';
  ctx.lineWidth = 1;
  for (let y = 14; y <= 32; y += 4) {
    ctx.beginPath();
    ctx.moveTo(9, y);
    ctx.quadraticCurveTo(18, y + 2, 27, y);
    ctx.stroke();
  }

  // Top & bottom black caps
  ctx.fillStyle = '#1f181a';
  ctx.beginPath();
  ctx.roundRect(11, 7, 14, 4, 2);
  ctx.roundRect(12, 35, 12, 4, 2);
  ctx.fill();

  // Tassel
  ctx.fillStyle = '#e8c468';
  ctx.fillRect(17, 39, 2, 6);

  registerCanvasTexture(scene, 'lantern-red', canvas);
}

function buildStoneLantern(scene) {
  const { canvas, ctx } = createCanvas(44, 62);

  // Ground shadow
  ctx.fillStyle = 'rgba(6, 8, 16, 0.45)';
  ctx.beginPath();
  ctx.ellipse(22, 55, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pedestal base
  ctx.fillStyle = '#5c5f6e';
  ctx.beginPath();
  ctx.roundRect(11, 46, 22, 9, 2);
  ctx.fill();
  ctx.fillStyle = '#75798a';
  ctx.fillRect(13, 47, 18, 2);

  // Pillar
  ctx.fillStyle = '#686b7a';
  ctx.fillRect(17, 30, 10, 17);
  ctx.fillStyle = '#828699';
  ctx.fillRect(18, 30, 3, 16);

  // Middle platform
  ctx.fillStyle = '#555866';
  ctx.beginPath();
  ctx.roundRect(10, 26, 24, 6, 2);
  ctx.fill();

  // Firebox (warm paper glow)
  ctx.fillStyle = '#474a57';
  ctx.fillRect(12, 16, 20, 11);
  ctx.fillStyle = '#ffdf8c';
  ctx.fillRect(15, 18, 14, 7);
  ctx.fillStyle = '#fff6cf';
  ctx.fillRect(18, 19, 8, 5);

  // Curved stone roof
  ctx.fillStyle = '#5b5e6d';
  ctx.beginPath();
  ctx.moveTo(4, 18);
  ctx.quadraticCurveTo(22, 4, 40, 18);
  ctx.lineTo(36, 20);
  ctx.lineTo(8, 20);
  ctx.closePath();
  ctx.fill();

  // Roof highlight & finial
  ctx.fillStyle = '#848899';
  ctx.beginPath();
  ctx.moveTo(7, 17);
  ctx.quadraticCurveTo(22, 6, 37, 17);
  ctx.stroke();

  ctx.fillStyle = '#75798a';
  ctx.beginPath();
  ctx.arc(22, 8, 3.5, 0, Math.PI * 2);
  ctx.fill();

  registerCanvasTexture(scene, 'lantern-stone', canvas);
}

function buildToriiGate(scene) {
  const { canvas, ctx } = createCanvas(236, 176);

  // Pillar base shadows
  ctx.fillStyle = 'rgba(5, 8, 16, 0.5)';
  ctx.beginPath();
  ctx.ellipse(46, 162, 18, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(190, 162, 18, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone bases
  ctx.fillStyle = '#2d2d38';
  ctx.fillRect(34, 142, 24, 20);
  ctx.fillRect(178, 142, 24, 20);

  // Main pillars (hashira)
  for (const x of [36, 180]) {
    ctx.fillStyle = PALETTE.toriiDark;
    ctx.fillRect(x, 34, 20, 112);
    ctx.fillStyle = PALETTE.toriiRed;
    ctx.fillRect(x + 2, 34, 14, 110);
    ctx.fillStyle = PALETTE.toriiHighlight;
    ctx.fillRect(x + 4, 34, 4, 110);
  }

  // Lower crossbeam (nuki)
  ctx.fillStyle = PALETTE.toriiDark;
  ctx.fillRect(18, 56, 200, 14);
  ctx.fillStyle = PALETTE.toriiRed;
  ctx.fillRect(18, 56, 200, 10);
  ctx.fillStyle = PALETTE.toriiHighlight;
  ctx.fillRect(20, 56, 196, 3);

  // Center name plaque (gakuzuka)
  ctx.fillStyle = '#1f181a';
  ctx.fillRect(104, 34, 28, 34);
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 2;
  ctx.strokeRect(105, 35, 26, 32);
  ctx.fillStyle = '#f2cc72';
  ctx.font = 'bold 14px serif';
  ctx.textAlign = 'center';
  ctx.fillText('夜', 118, 49);
  ctx.fillText('祭', 118, 63);

  // Upper lintel (shimaki)
  ctx.fillStyle = PALETTE.toriiRed;
  ctx.beginPath();
  ctx.moveTo(8, 22);
  ctx.quadraticCurveTo(118, 32, 228, 22);
  ctx.lineTo(224, 36);
  ctx.quadraticCurveTo(118, 44, 12, 36);
  ctx.closePath();
  ctx.fill();

  // Top dark curved beam (kasagi)
  ctx.fillStyle = '#1d1921';
  ctx.beginPath();
  ctx.moveTo(2, 12);
  ctx.quadraticCurveTo(118, 26, 234, 12);
  ctx.lineTo(230, 24);
  ctx.quadraticCurveTo(118, 34, 6, 24);
  ctx.closePath();
  ctx.fill();

  // Rim highlight on top beam
  ctx.strokeStyle = '#4e4659';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 13);
  ctx.quadraticCurveTo(118, 26, 232, 13);
  ctx.stroke();

  registerCanvasTexture(scene, 'torii-gate', canvas);
}

function buildPineTree(scene) {
  const { canvas, ctx } = createCanvas(96, 120);

  // Ground shadow
  ctx.fillStyle = 'rgba(5, 8, 16, 0.48)';
  ctx.beginPath();
  ctx.ellipse(48, 108, 28, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#382520';
  ctx.fillRect(41, 86, 14, 24);

  // Layered dark conifer boughs
  const layers = [
    { y: 40, w: 66, h: 48, c1: '#152924', c2: '#1f3b33' },
    { y: 22, w: 54, h: 42, c1: '#1a332d', c2: '#25473d' },
    { y: 8, w: 38, h: 34, c1: '#1f3d35', c2: '#2f574b' },
  ];
  for (const l of layers) {
    ctx.fillStyle = l.c1;
    ctx.beginPath();
    ctx.moveTo(48, l.y);
    ctx.lineTo(48 - l.w / 2, l.y + l.h);
    ctx.quadraticCurveTo(48, l.y + l.h + 8, 48 + l.w / 2, l.y + l.h);
    ctx.closePath();
    ctx.fill();

    // Subtle moonlit highlight on top edge
    ctx.fillStyle = l.c2;
    ctx.beginPath();
    ctx.moveTo(48, l.y + 2);
    ctx.lineTo(48 - l.w / 3, l.y + l.h - 10);
    ctx.lineTo(48 + l.w / 6, l.y + l.h - 12);
    ctx.closePath();
    ctx.fill();
  }

  registerCanvasTexture(scene, 'tree-pine', canvas);
}

function buildSakuraTree(scene) {
  const { canvas, ctx } = createCanvas(128, 128);

  // Ground shadow
  ctx.fillStyle = 'rgba(10, 8, 22, 0.45)';
  ctx.beginPath();
  ctx.ellipse(64, 114, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk & branches
  ctx.fillStyle = '#3b2429';
  ctx.fillRect(56, 70, 16, 46);
  ctx.beginPath();
  ctx.moveTo(58, 80);
  ctx.lineTo(38, 62);
  ctx.lineTo(43, 58);
  ctx.lineTo(62, 74);
  ctx.closePath();
  ctx.fill();

  // Blossom puffs
  const darkPuffs = [
    [40, 56, 26], [88, 56, 26], [64, 42, 30], [50, 32, 22], [78, 34, 22],
  ];
  ctx.fillStyle = PALETTE.sakuraDark;
  for (const [x, y, r] of darkPuffs) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const midPuffs = [
    [42, 50, 21], [86, 50, 21], [64, 38, 25], [52, 28, 18], [76, 30, 18],
  ];
  ctx.fillStyle = PALETTE.sakuraMid;
  for (const [x, y, r] of midPuffs) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const lightPuffs = [
    [44, 42, 13], [64, 28, 16], [82, 42, 12], [58, 42, 12],
  ];
  ctx.fillStyle = PALETTE.sakuraLight;
  for (const [x, y, r] of lightPuffs) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  registerCanvasTexture(scene, 'tree-sakura', canvas);
}

function buildLanternPost(scene) {
  const { canvas, ctx } = createCanvas(20, 92);
  ctx.fillStyle = '#2d201c';
  ctx.fillRect(7, 4, 6, 86);
  ctx.fillStyle = '#4a352e';
  ctx.fillRect(8, 4, 2, 84);
  ctx.fillStyle = '#1f1614';
  ctx.fillRect(5, 2, 10, 4);
  registerCanvasTexture(scene, 'lantern-post', canvas);
}

function buildPlayerSpritesheet(scene) {
  // 4 rows (down, up, left, right) x 3 cols (idle, stepL, stepR), 48x48 per frame
  const fw = 48;
  const fh = 48;
  const { canvas, ctx } = createCanvas(fw * 3, fh * 4);

  const directions = ['down', 'up', 'left', 'right'];

  directions.forEach((dir, row) => {
    for (let col = 0; col < 3; col++) {
      const ox = col * fw;
      const oy = row * fh;
      const bob = col === 0 ? 0 : -1.5;
      const stride = col === 1 ? -2.5 : col === 2 ? 2.5 : 0;

      // Feet / sandals (geta)
      ctx.fillStyle = '#7c4d3a';
      if (dir === 'left' || dir === 'right') {
        ctx.fillRect(ox + 20 + stride, oy + 40, 7, 4);
        ctx.fillRect(ox + 21 - stride, oy + 40, 7, 4);
      } else {
        ctx.fillRect(ox + 16, oy + 40 + (col === 1 ? -1 : 0), 6, 4);
        ctx.fillRect(ox + 26, oy + 40 + (col === 2 ? -1 : 0), 6, 4);
      }

      // Yukata robe body (indigo-cream anime summer style)
      ctx.fillStyle = '#263b6e';
      ctx.beginPath();
      ctx.roundRect(ox + 14, oy + 23 + bob, 20, 18, 5);
      ctx.fill();

      // Light indigo highlight & bottom hem pattern
      ctx.fillStyle = '#385496';
      ctx.fillRect(ox + 16, oy + 25 + bob, 16, 12);
      ctx.fillStyle = '#dbe8ff';
      ctx.fillRect(ox + 16, oy + 36 + bob, 16, 2);

      // Vermilion obi sash
      ctx.fillStyle = '#d93f3b';
      ctx.fillRect(ox + 14, oy + 29 + bob, 20, 4);
      if (dir === 'up') {
        // Obi bow on back
        ctx.fillStyle = '#f25c54';
        ctx.beginPath();
        ctx.roundRect(ox + 18, oy + 27 + bob, 12, 8, 2);
        ctx.fill();
      } else if (dir === 'down') {
        // Yukata collar V
        ctx.fillStyle = '#eef4ff';
        ctx.beginPath();
        ctx.moveTo(ox + 19, oy + 23 + bob);
        ctx.lineTo(ox + 24, oy + 29 + bob);
        ctx.lineTo(ox + 29, oy + 23 + bob);
        ctx.closePath();
        ctx.fill();
      }

      // Sleeves
      ctx.fillStyle = '#2c4680';
      if (dir === 'left') {
        ctx.beginPath();
        ctx.roundRect(ox + 19 - stride * 0.5, oy + 24 + bob, 9, 10, 3);
        ctx.fill();
      } else if (dir === 'right') {
        ctx.beginPath();
        ctx.roundRect(ox + 20 + stride * 0.5, oy + 24 + bob, 9, 10, 3);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.roundRect(ox + 10, oy + 24 + bob + (col === 1 ? -1 : 0), 6, 10, 2);
        ctx.roundRect(ox + 32, oy + 24 + bob + (col === 2 ? -1 : 0), 6, 10, 2);
        ctx.fill();
      }

      // Head (warm anime skin)
      ctx.fillStyle = '#ffdfc4';
      ctx.beginPath();
      ctx.arc(ox + 24, oy + 16 + bob, 10, 0, Math.PI * 2);
      ctx.fill();

      // Dark brown/navy hair
      ctx.fillStyle = '#231b2b';
      ctx.beginPath();
      ctx.arc(ox + 24, oy + 13 + bob, 10.6, Math.PI, Math.PI * 2);
      ctx.fill();
      if (dir === 'up') {
        ctx.beginPath();
        ctx.arc(ox + 24, oy + 15 + bob, 10.2, 0, Math.PI * 2);
        ctx.fill();
        // Little red hair ribbon/knot
        ctx.fillStyle = '#e04f47';
        ctx.beginPath();
        ctx.arc(ox + 24, oy + 9 + bob, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (dir === 'down') {
        // Bangs
        ctx.beginPath();
        ctx.moveTo(ox + 14, oy + 14 + bob);
        ctx.lineTo(ox + 18, oy + 10 + bob);
        ctx.lineTo(ox + 22, oy + 14 + bob);
        ctx.lineTo(ox + 26, oy + 10 + bob);
        ctx.lineTo(ox + 30, oy + 14 + bob);
        ctx.lineTo(ox + 34, oy + 13 + bob);
        ctx.lineTo(ox + 34, oy + 8 + bob);
        ctx.lineTo(ox + 14, oy + 8 + bob);
        ctx.closePath();
        ctx.fill();

        // Expressive eyes + soft blush
        ctx.fillStyle = '#1b1621';
        ctx.fillRect(ox + 19, oy + 17 + bob, 2.5, 3.5);
        ctx.fillRect(ox + 26.5, oy + 17 + bob, 2.5, 3.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 19.5, oy + 17.5 + bob, 1, 1);
        ctx.fillRect(ox + 27, oy + 17.5 + bob, 1, 1);
        ctx.fillStyle = 'rgba(242, 128, 128, 0.45)';
        ctx.beginPath();
        ctx.ellipse(ox + 17.5, oy + 20.5 + bob, 2, 1, 0, 0, Math.PI * 2);
        ctx.ellipse(ox + 30.5, oy + 20.5 + bob, 2, 1, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (dir === 'left') {
        ctx.fillRect(ox + 22, oy + 8 + bob, 12, 11);
        ctx.fillStyle = '#1b1621';
        ctx.fillRect(ox + 17, oy + 17 + bob, 2.5, 3.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 17.5, oy + 17.5 + bob, 1, 1);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 14, oy + 8 + bob, 12, 11);
        ctx.fillStyle = '#1b1621';
        ctx.fillRect(ox + 28.5, oy + 17 + bob, 2.5, 3.5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox + 29, oy + 17.5 + bob, 1, 1);
      }

      // Soft hair sheen highlight
      ctx.fillStyle = 'rgba(186, 178, 224, 0.35)';
      ctx.beginPath();
      ctx.ellipse(ox + 21, oy + 9.5 + bob, 4, 1.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  if (scene.textures.exists('player')) {
    scene.textures.remove('player');
  }
  scene.textures.addSpriteSheet('player', canvas, {
    frameWidth: fw,
    frameHeight: fh,
  });
}

export function generateWorldTextures(scene) {
  buildGrassTile(scene);
  buildStoneTile(scene);
  buildWoodTile(scene);
  buildWaterTile(scene);
  buildGlowTextures(scene);
  buildShadowTexture(scene);
  buildPetalTexture(scene);
  buildLanternRed(scene);
  buildStoneLantern(scene);
  buildToriiGate(scene);
  buildPineTree(scene);
  buildSakuraTree(scene);
  buildLanternPost(scene);
  buildPlayerSpritesheet(scene);
}
