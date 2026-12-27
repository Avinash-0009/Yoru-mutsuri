import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function createGlowTexture(inner = 'rgba(255, 204, 120, 0.72)', mid = 'rgba(255, 118, 66, 0.25)') {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, mid);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture() {
  const { canvas, ctx } = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(5, 8, 18, 0.58)');
  grad.addColorStop(0.65, 'rgba(5, 8, 18, 0.24)');
  grad.addColorStop(1, 'rgba(5, 8, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function createShojiTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#ffbd61');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle wooden lattice bars
  ctx.fillStyle = '#3d251b';
  for (let x = 0; x <= 128; x += 32) {
    ctx.fillRect(x - 3, 0, 6, 128);
  }
  for (let y = 0; y <= 128; y += 32) {
    ctx.fillRect(0, y - 3, 128, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#1d2d27';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#172520';
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 37) % 128, (i * 53) % 128, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#253b33';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect((i * 29) % 124, (i * 41) % 124, 3, 5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStoneStreetTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#36394d';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 4;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 32;
    for (let c = -1; c < 5; c++) {
      const x = c * 64 + offset + 3;
      const y = r * rh + 3;
      const shade = 74 + ((r * 7 + c * 11) % 18);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 22})`;
      ctx.beginPath();
      ctx.roundRect(x, y, 58, rh - 6, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 186, 0.08)';
      ctx.fillRect(x + 4, y + 3, 50, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
