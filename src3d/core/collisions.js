/**
 * Lightweight 2D ground-plane (XZ) circle-vs-AABB collision system.
 * Resolves overlaps smoothly so the player slides cleanly along walls
 * and cannot walk through buildings, torii pillars, lanterns, or world bounds.
 */
export class CollisionWorld {
  constructor(bounds) {
    this.bounds = bounds;
    this.boxes = [];
  }

  addBox(centerX, centerZ, width, depth, label = '') {
    this.boxes.push({
      minX: centerX - width / 2,
      maxX: centerX + width / 2,
      minZ: centerZ - depth / 2,
      maxZ: centerZ + depth / 2,
      label,
    });
  }

  addCircleAsBox(centerX, centerZ, radius, label = '') {
    this.addBox(centerX, centerZ, radius * 2, radius * 2, label);
  }

  resolve(pos, radius) {
    // Iterative push-out handles corner intersections cleanly
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));

        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 0.00001) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Center fell inside box: eject along shallowest axis
            const left = Math.abs(pos.x - b.minX);
            const right = Math.abs(b.maxX - pos.x);
            const top = Math.abs(pos.z - b.minZ);
            const bottom = Math.abs(b.maxZ - pos.z);
            const min = Math.min(left, right, top, bottom);
            if (min === left) pos.x = b.minX - radius;
            else if (min === right) pos.x = b.maxX + radius;
            else if (min === top) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }
    }

    // Clamp to playable world bounds
    pos.x = Math.max(this.bounds.minX + radius, Math.min(this.bounds.maxX - radius, pos.x));
    pos.z = Math.max(this.bounds.minZ + radius, Math.min(this.bounds.maxZ - radius, pos.z));
  }
}
