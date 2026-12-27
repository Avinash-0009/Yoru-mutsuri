import { WORLD_BOUNDS } from '../config.js';

/**
 * Lightweight 2D Canvas mini-map showing the village street network,
 * ocean bay, key festival stalls, Wish Tree, Grand Shrine, Pier, and player dot.
 */
export function createMiniMap() {
  document.getElementById('minimap3d')?.remove();
  const box = document.createElement('div');
  box.id = 'minimap3d';
  box.innerHTML = `
    <canvas width="136" height="104"></canvas>
    <div class="mm-legend">
      <span><i style="background:#ff8a5b"></i>Games</span>
      <span><i style="background:#7cc6fe"></i>Wish</span>
      <span><i style="background:#ffd470"></i>Shrine</span>
    </div>
  `;
  document.getElementById('game-shell').appendChild(box);
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');

  const pad = 6;
  const minX = WORLD_BOUNDS.minX;
  const maxX = 40; // Show edge of ocean bay
  const minZ = WORLD_BOUNDS.minZ;
  const maxZ = WORLD_BOUNDS.maxZ;
  const toX = (wx) => pad + ((wx - minX) / (maxX - minX)) * (canvas.width - pad * 2);
  const toY = (wz) => pad + ((wz - minZ) / (maxZ - minZ)) * (canvas.height - pad * 2);

  return {
    setVisible(v) {
      box.style.display = v ? 'block' : 'none';
    },
    update(px, pz) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0e2433';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Eastern ocean bay
      ctx.fillStyle = '#194f70';
      ctx.fillRect(toX(26), 0, canvas.width - toX(26), canvas.height);

      // Interconnected festival streets
      ctx.fillStyle = '#535b73';
      const rects = [
        [-5.2, -42, 10.4, 65],
        [-26, -16, 52, 8],
        [-24, -33, 48, 7],
        [-24, -33, 6.4, 24],
        [20.2, -36, 6.0, 48],
      ];
      for (const [x, z, w, d] of rects) {
        ctx.fillRect(toX(x), toY(z), toX(x + w) - toX(x), toY(z + d) - toY(z));
      }

      // Pier deck
      ctx.fillStyle = '#85583c';
      ctx.fillRect(toX(26), toY(-17), toX(34.5) - toX(26), toY(-7) - toY(-17));

      // Landmarks
      const dots = [
        [-14, -18.5, '#ff8a5b'], // Goldfish
        [-14, -5.2, '#ff5d6c'],  // Shooting
        [13.8, -18.5, '#63d69b'],// Food
        [13.8, -5.2, '#d89bff'], // Kuro's Shop
        [23.5, -24.5, '#7cc6fe'],// Wish Tree
        [0, -42, '#ffd470'],     // Shrine
        [31.2, -12, '#ff90c6'],  // Fireworks Pier
      ];
      for (const [dx, dz, col] of dots) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(toX(dx), toY(dz), 3.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player indicator dot
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#10182e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toX(px), toY(pz), 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    },
  };
}
