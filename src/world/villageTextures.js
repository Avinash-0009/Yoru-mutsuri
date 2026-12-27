import { PALETTE } from '../config/constants.js';

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

function register(scene, key, canvas) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

// Softer organic mossy grass (replaces visible blocky tile pattern)
function buildSmoothGrass(scene) {
  const { canvas, ctx } = createCanvas(96, 96);
  ctx.fillStyle = PALETTE.grassBase;
  ctx.fillRect(0, 0, 96, 96);

  ctx.fillStyle = PALETTE.grassDark;
  ctx.globalAlpha = 0.55;
  const spots = [[12, 16, 18], [58, 22, 14], [32, 68, 20], [82, 74, 15], [76, 8, 10]];
  for (const [x, y, r] of spots) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = PALETTE.grassLight;
  const tufts = [[20, 34], [48, 18], [72, 46], [14, 78], [60, 82], [86, 30], [36, 52]];
  for (const [x, y] of tufts) {
    ctx.fillRect(x, y, 2, 4);
    ctx.fillRect(x + 3, y + 1, 2, 3);
  }
  ctx.globalAlpha = 1;
  register(scene, 'tile-grass', canvas);
}

function buildShrineBuilding(scene) {
  const { canvas, ctx } = createCanvas(320, 236);

  // Soft shadow
  ctx.fillStyle = 'rgba(5, 8, 18, 0.55)';
  ctx.beginPath();
  ctx.ellipse(160, 214, 140, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raised stone foundation & wooden steps
  ctx.fillStyle = '#47495e';
  ctx.fillRect(36, 178, 248, 36);
  ctx.fillStyle = '#60637d';
  ctx.fillRect(36, 178, 248, 4);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#5c4034' : '#4a3228';
    ctx.fillRect(114, 184 + i * 10, 92, 9);
  }

  // Main wooden hall walls
  ctx.fillStyle = '#402624';
  ctx.fillRect(52, 108, 216, 76);

  // Glowing shoji doors in center
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(118, 118, 84, 58);
  ctx.fillStyle = '#fff3cf';
  ctx.fillRect(126, 124, 68, 46);
  ctx.strokeStyle = '#3b241d';
  ctx.lineWidth = 3;
  ctx.strokeRect(118, 118, 84, 58);
  for (let x = 139; x < 200; x += 21) {
    ctx.beginPath();
    ctx.moveTo(x, 118);
    ctx.lineTo(x, 176);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(118, 146);
  ctx.lineTo(202, 146);
  ctx.stroke();

  // Red shrine pillars
  for (const x of [58, 104, 204, 250]) {
    ctx.fillStyle = PALETTE.toriiRed;
    ctx.fillRect(x, 106, 12, 78);
    ctx.fillStyle = PALETTE.toriiHighlight;
    ctx.fillRect(x + 2, 106, 3, 76);
  }

  // Sacred braided rope (shimenawa) & paper zigzags (shide)
  ctx.strokeStyle = '#d9b56c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(92, 114);
  ctx.quadraticCurveTo(160, 126, 228, 114);
  ctx.stroke();
  ctx.fillStyle = '#f8f5ee';
  for (const x of [118, 146, 174, 202]) {
    ctx.fillRect(x - 3, 118, 6, 11);
  }

  // Golden hanging bell (suzu)
  ctx.fillStyle = '#e0b048';
  ctx.beginPath();
  ctx.arc(160, 131, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0a6';
  ctx.beginPath();
  ctx.arc(158, 128, 3, 0, Math.PI * 2);
  ctx.fill();

  // Hanging yellow lanterns under eaves (inspired by reference image 2)
  for (const x of [84, 132, 188, 236]) {
    ctx.fillStyle = '#ffcb57';
    ctx.beginPath();
    ctx.ellipse(x, 126, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4c4';
    ctx.beginPath();
    ctx.ellipse(x, 125, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#24191a';
    ctx.fillRect(x - 6, 114, 12, 3);
    ctx.fillRect(x - 5, 135, 10, 3);
  }

  // Grand curved blue-tiled roof (kawara)
  ctx.fillStyle = '#1b2754';
  ctx.beginPath();
  ctx.moveTo(8, 114);
  ctx.quadraticCurveTo(160, 96, 312, 114);
  ctx.lineTo(278, 32);
  ctx.quadraticCurveTo(160, 12, 42, 32);
  ctx.closePath();
  ctx.fill();

  // Roof tile ribs
  ctx.strokeStyle = '#2f4382';
  ctx.lineWidth = 3;
  for (let x = 28; x <= 292; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 108);
    ctx.quadraticCurveTo(160 + (x - 160) * 0.72, 68, 160 + (x - 160) * 0.56, 32);
    ctx.stroke();
  }

  // Roof top ridge beam with gold finials
  ctx.fillStyle = '#111838';
  ctx.beginPath();
  ctx.roundRect(38, 18, 244, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#d9ad52';
  ctx.fillRect(36, 16, 14, 20);
  ctx.fillRect(270, 16, 14, 20);
  ctx.fillRect(150, 12, 20, 14);

  // Wooden offering box (saisen-bako)
  ctx.fillStyle = '#5c3c29';
  ctx.fillRect(130, 174, 60, 22);
  ctx.fillStyle = '#855b3e';
  ctx.fillRect(132, 174, 56, 6);
  ctx.strokeStyle = '#2e1d13';
  ctx.lineWidth = 2;
  for (let x = 140; x <= 180; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, 174);
    ctx.lineTo(x, 196);
    ctx.stroke();
  }

  register(scene, 'building-shrine', canvas);
}

function buildMachiyaHouse(scene, key, roofColor, trimColor) {
  const { canvas, ctx } = createCanvas(200, 152);

  // Shadow
  ctx.fillStyle = 'rgba(5, 8, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(100, 140, 88, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base plaster & timber wall
  ctx.fillStyle = '#3d2c28';
  ctx.fillRect(18, 68, 164, 70);
  ctx.fillStyle = '#d4c3a3';
  ctx.fillRect(26, 76, 148, 56);

  // Vertical wooden lattice (koshi)
  ctx.fillStyle = '#472f25';
  ctx.fillRect(22, 74, 156, 60);

  // Warm lit shoji windows
  ctx.fillStyle = '#ffd98f';
  ctx.fillRect(36, 86, 48, 36);
  ctx.fillRect(116, 86, 48, 36);
  ctx.fillStyle = '#fff0c4';
  ctx.fillRect(40, 90, 40, 28);
  ctx.fillRect(120, 90, 40, 28);

  // Lattice bars over windows
  ctx.fillStyle = '#4a3126';
  for (const wx of [36, 116]) {
    for (let dx = 12; dx < 48; dx += 12) ctx.fillRect(wx + dx, 86, 2, 36);
    ctx.fillRect(wx, 102, 48, 2);
  }

  // Center sliding door
  ctx.fillStyle = '#5c3c2e';
  ctx.fillRect(88, 86, 24, 50);
  ctx.fillStyle = '#e0b86c';
  ctx.fillRect(92, 92, 16, 16);

  // Small porch awning
  ctx.fillStyle = trimColor;
  ctx.fillRect(16, 72, 168, 10);

  // Sloped tiled roof
  ctx.fillStyle = roofColor;
  ctx.beginPath();
  ctx.moveTo(4, 74);
  ctx.lineTo(196, 74);
  ctx.lineTo(174, 22);
  ctx.lineTo(26, 22);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  for (let x = 26; x <= 174; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 72);
    ctx.lineTo(100 + (x - 100) * 0.72, 24);
    ctx.stroke();
  }

  // Top ridge
  ctx.fillStyle = '#15192b';
  ctx.fillRect(22, 16, 156, 10);

  register(scene, key, canvas);
}

function buildFestivalStall(scene, key, opts) {
  const { awningA, awningB, signText, signColor, counterExtra } = opts;
  const { canvas, ctx } = createCanvas(196, 152);

  // Shadow
  ctx.fillStyle = 'rgba(6, 8, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(98, 140, 86, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm interior glow backdrop
  const backGrad = ctx.createLinearGradient(0, 56, 0, 118);
  backGrad.addColorStop(0, '#ffdf94');
  backGrad.addColorStop(1, '#75412e');
  ctx.fillStyle = backGrad;
  ctx.fillRect(22, 56, 152, 66);

  // Wooden frame posts
  ctx.fillStyle = '#472c21';
  ctx.fillRect(16, 48, 10, 88);
  ctx.fillRect(170, 48, 10, 88);

  // Counter front
  ctx.fillStyle = '#5e3a28';
  ctx.fillRect(16, 104, 164, 34);
  ctx.fillStyle = '#87573d';
  ctx.fillRect(12, 98, 172, 10);

  // Custom counter/basin artwork per stall
  if (counterExtra) counterExtra(ctx);

  // Striped yatai awning
  const stripes = 8;
  const sw = 184 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? awningA : awningB;
    ctx.beginPath();
    ctx.moveTo(6 + i * sw, 58);
    ctx.lineTo(6 + (i + 1) * sw, 58);
    ctx.lineTo(14 + (i + 1) * (168 / stripes), 20);
    ctx.lineTo(14 + i * (168 / stripes), 20);
    ctx.closePath();
    ctx.fill();

    // Scalloped hanging flap
    ctx.beginPath();
    ctx.arc(6 + i * sw + sw / 2, 58, sw / 2, 0, Math.PI);
    ctx.fill();
  }

  // Top roof bar
  ctx.fillStyle = '#24181a';
  ctx.fillRect(10, 16, 176, 8);

  // Noren / signboard banner
  ctx.fillStyle = '#1f1622';
  ctx.beginPath();
  ctx.roundRect(42, 30, 112, 26, 4);
  ctx.fill();
  ctx.strokeStyle = signColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(43, 31, 110, 24);
  ctx.fillStyle = signColor;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(signText, 98, 44);

  // Side hanging paper bulbs
  for (const lx of [30, 166]) {
    ctx.fillStyle = '#fff0b3';
    ctx.beginPath();
    ctx.arc(lx, 66, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  register(scene, key, canvas);
}

function buildWishTree(scene) {
  const { canvas, ctx } = createCanvas(156, 178);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(6, 12, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(78, 164, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Base wooden planter box
  ctx.fillStyle = '#5c3c29';
  ctx.fillRect(54, 144, 48, 22);
  ctx.fillStyle = '#85583c';
  ctx.fillRect(52, 140, 52, 7);

  // Graceful green bamboo stalks
  const stalks = [
    { x0: 76, y0: 144, x1: 68, y1: 18, w: 7 },
    { x0: 78, y0: 144, x1: 102, y1: 28, w: 6 },
    { x0: 74, y0: 144, x1: 48, y1: 38, w: 5 },
  ];
  for (const s of stalks) {
    ctx.strokeStyle = '#3f8c58';
    ctx.lineWidth = s.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo(s.x0 + (s.x1 - s.x0) * 0.2, 85, s.x1, s.y1);
    ctx.stroke();
  }

  // Lush bamboo leaf clusters
  const clusters = [
    [68, 26], [46, 48], [98, 42], [78, 60], [116, 62], [34, 68], [86, 86], [54, 88],
  ];
  for (const [cx, cy] of clusters) {
    ctx.fillStyle = '#2d7047';
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2 + cx * 0.05;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 8, 16, 6, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#53b874';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 4, 12, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Decorative starter tanzaku wish strips
  const strips = [
    [42, 68, '#ff8aa8'], [62, 74, '#7cc6fe'], [96, 66, '#ffd470'],
    [114, 78, '#b99cff'], [76, 94, '#63d69b'],
  ];
  for (const [sx, sy, col] of strips) {
    ctx.fillStyle = col;
    ctx.fillRect(sx, sy, 8, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(sx + 3, sy + 4, 2, 12);
  }

  register(scene, 'tree-wish', canvas);
}

function buildTaikoStage(scene) {
  const { canvas, ctx } = createCanvas(220, 146);

  ctx.fillStyle = 'rgba(5, 8, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(110, 134, 96, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raised wooden yagura stage platform
  ctx.fillStyle = '#5c3329';
  ctx.fillRect(20, 88, 180, 44);
  ctx.fillStyle = '#874c3c';
  ctx.fillRect(14, 82, 192, 12);

  // Red & white festival curtain (kohaku-maku)
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d13630' : '#f5efe6';
    ctx.fillRect(20 + i * 20, 94, 20, 32);
  }

  // Support pillars
  ctx.fillStyle = '#cf342d';
  ctx.fillRect(32, 24, 10, 60);
  ctx.fillRect(178, 24, 10, 60);

  // Center Taiko drum
  ctx.fillStyle = '#472c21';
  ctx.fillRect(88, 66, 44, 20);
  ctx.fillStyle = '#a8342a';
  ctx.beginPath();
  ctx.ellipse(110, 58, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2e0be';
  ctx.beginPath();
  ctx.arc(110, 58, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94036';
  ctx.beginPath();
  ctx.arc(110, 58, 5, 0, Math.PI * 2);
  ctx.fill();

  // Roof banner awning
  ctx.fillStyle = '#202642';
  ctx.fillRect(18, 14, 184, 16);
  ctx.fillStyle = '#ffd470';
  ctx.fillRect(18, 28, 184, 3);

  // String lanterns
  for (let x = 36; x <= 184; x += 29) {
    ctx.fillStyle = '#ff9852';
    ctx.beginPath();
    ctx.arc(x, 38, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3b8';
    ctx.beginPath();
    ctx.arc(x, 37, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  register(scene, 'prop-stage', canvas);
}

function buildBench(scene) {
  const { canvas, ctx } = createCanvas(76, 36);
  ctx.fillStyle = 'rgba(5,8,16,0.45)';
  ctx.beginPath();
  ctx.ellipse(38, 30, 32, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2f24';
  ctx.fillRect(10, 18, 8, 12);
  ctx.fillRect(58, 18, 8, 12);
  ctx.fillStyle = '#a82f2b'; // classic red cloth festival bench
  ctx.beginPath();
  ctx.roundRect(6, 10, 64, 12, 3);
  ctx.fill();
  ctx.fillStyle = '#cf443c';
  ctx.fillRect(8, 11, 60, 4);
  register(scene, 'prop-bench', canvas);
}

function buildCoinTexture(scene) {
  const { canvas, ctx } = createCanvas(24, 24);
  ctx.fillStyle = 'rgba(255, 212, 112, 0.35)';
  ctx.beginPath();
  ctx.arc(12, 12, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d9982b';
  ctx.beginPath();
  ctx.arc(12, 12, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffe07a';
  ctx.beginPath();
  ctx.arc(12, 11.5, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Traditional square coin hole
  ctx.fillStyle = '#8a5912';
  ctx.fillRect(10.2, 9.8, 3.6, 3.6);
  register(scene, 'item-coin', canvas);
}

function buildFireworksSign(scene) {
  const { canvas, ctx } = createCanvas(92, 64);
  ctx.fillStyle = '#3b241c';
  ctx.fillRect(18, 22, 6, 38);
  ctx.fillRect(68, 22, 6, 38);
  ctx.fillStyle = '#1b2242';
  ctx.beginPath();
  ctx.roundRect(8, 8, 76, 30, 5);
  ctx.fill();
  ctx.strokeStyle = '#ffd470';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 72, 26);
  ctx.fillStyle = '#ffd470';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FIREWORKS', 46, 27);
  register(scene, 'prop-fw-sign', canvas);
}

function buildNpcSheet(scene, key, robeColor, obiColor, hairColor) {
  const fw = 44;
  const fh = 48;
  const { canvas, ctx } = createCanvas(fw * 3, fh);
  for (let col = 0; col < 3; col++) {
    const ox = col * fw;
    const bob = col === 0 ? 0 : -1.5;

    ctx.fillStyle = '#633c2e';
    ctx.fillRect(ox + 15, 40 + (col === 1 ? -1 : 0), 5, 4);
    ctx.fillRect(ox + 24, 40 + (col === 2 ? -1 : 0), 5, 4);

    ctx.fillStyle = robeColor;
    ctx.beginPath();
    ctx.roundRect(ox + 13, 23 + bob, 18, 17, 4);
    ctx.fill();

    ctx.fillStyle = obiColor;
    ctx.fillRect(ox + 13, 29 + bob, 18, 4);

    ctx.fillStyle = '#ffe0c4';
    ctx.beginPath();
    ctx.arc(ox + 22, 16 + bob, 9.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(ox + 22, 13 + bob, 9.8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(ox + 12, 12 + bob, 4, 8);
    ctx.fillRect(ox + 28, 12 + bob, 4, 8);

    ctx.fillStyle = '#1b1621';
    ctx.fillRect(ox + 18, 16 + bob, 2, 3);
    ctx.fillRect(ox + 24, 16 + bob, 2, 3);
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addSpriteSheet(key, canvas, { frameWidth: fw, frameHeight: fh });
}

export function generateVillageExtras(scene) {
  buildSmoothGrass(scene);
  buildShrineBuilding(scene);
  buildMachiyaHouse(scene, 'house-blue', '#1e2c54', '#384f8a');
  buildMachiyaHouse(scene, 'house-red', '#4f2228', '#8a3c42');

  // 1. Goldfish Catching (Kingyo Sukui) stall
  buildFestivalStall(scene, 'stall-goldfish', {
    awningA: '#2f74c9',
    awningB: '#eef7ff',
    signText: '金魚すくい',
    signColor: '#8ad4ff',
    counterExtra: (ctx) => {
      // Bright blue water tub right in front
      ctx.fillStyle = '#1f8ed6';
      ctx.fillRect(28, 108, 140, 26);
      ctx.fillStyle = '#53bef5';
      ctx.fillRect(32, 112, 132, 18);
      // Tiny goldfish dots
      ctx.fillStyle = '#ff6b3d';
      for (const [fx, fy] of [[48, 118], [76, 124], [108, 117], [136, 122]]) {
        ctx.beginPath();
        ctx.ellipse(fx, fy, 5, 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  });

  // 2. Shooting Gallery (Shateki) stall
  buildFestivalStall(scene, 'stall-shooting', {
    awningA: '#cf342d',
    awningB: '#ffde99',
    signText: '射的屋',
    signColor: '#ffd470',
    counterExtra: (ctx) => {
      // Shelf with prizes inside
      ctx.fillStyle = '#3b241d';
      ctx.fillRect(36, 80, 124, 5);
      const colors = ['#ff6b6b', '#6bc5ff', '#ffd96b', '#98e07b'];
      colors.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(46 + i * 28, 66, 14, 14);
      });
    },
  });

  // 3. Japanese Food Stall (Yatai)
  buildFestivalStall(scene, 'stall-food', {
    awningA: '#e0632f',
    awningB: '#fff0d1',
    signText: '屋台料理',
    signColor: '#ffbe6b',
    counterExtra: (ctx) => {
      // Griddle + takoyaki tray + glowing bowls
      ctx.fillStyle = '#292933';
      ctx.fillRect(36, 94, 54, 10);
      ctx.fillStyle = '#f2c166';
      for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.arc(44 + i * 11, 96, 3.5, 0, Math.PI * 2), ctx.fill();
      ctx.fillStyle = '#f5f0e8';
      ctx.fillRect(114, 92, 22, 8);
      ctx.fillRect(142, 92, 22, 8);
    },
  });

  // 4. Decorative Festival Mask / Lantern Stall
  buildFestivalStall(scene, 'stall-mask', {
    awningA: '#7a3b96',
    awningB: '#f7e9ff',
    signText: 'お面屋',
    signColor: '#f0b8ff',
    counterExtra: (ctx) => {
      // Fox masks displayed
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#fff5ee';
        ctx.beginPath();
        ctx.arc(48 + i * 32, 78, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cf342d';
        ctx.fillRect(44 + i * 32, 75, 3, 2);
        ctx.fillRect(49 + i * 32, 75, 3, 2);
      }
    },
  });

  buildWishTree(scene);
  buildTaikoStage(scene);
  buildBench(scene);
  buildCoinTexture(scene);
  buildFireworksSign(scene);

  buildNpcSheet(scene, 'npc-guide', '#b8374a', '#ffd470', '#2b1c26');
  buildNpcSheet(scene, 'npc-miko', '#f5efe6', '#d6302f', '#1c1824');
  buildNpcSheet(scene, 'npc-vendor', '#2d5c4c', '#e6a650', '#2a221d');
  buildNpcSheet(scene, 'npc-visitor-a', '#48509e', '#f28ca8', '#2c2233');
  buildNpcSheet(scene, 'npc-visitor-b', '#875138', '#78c9b5', '#211c1a');
}
