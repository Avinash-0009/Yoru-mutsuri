import * as THREE from 'three';

export class PerfMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.frames = 0;
    this.elapsed = 0;
    this.fps = 60;
    this.visible = true;
    this._tmpSize = new THREE.Vector2();

    this.el = document.createElement('div');
    this.el.id = 'perf-monitor';
    this.el.innerHTML = `
      <div class="perf-title">M1 Perf Monitor <span class="perf-key">[P]</span></div>
      <div class="perf-row"><span>FPS</span><strong id="pm-fps">--</strong></div>
      <div class="perf-row"><span>Render</span><strong id="pm-res">--</strong></div>
      <div class="perf-row"><span>Draw Calls</span><strong id="pm-calls">--</strong></div>
      <div class="perf-row"><span>Triangles</span><strong id="pm-tris">--</strong></div>
      <div class="perf-row"><span>Geo / Tex</span><strong id="pm-mem">--</strong></div>
    `;
    document.getElementById('game-shell').appendChild(this.el);

    this.elFps = this.el.querySelector('#pm-fps');
    this.elRes = this.el.querySelector('#pm-res');
    this.elCalls = this.el.querySelector('#pm-calls');
    this.elTris = this.el.querySelector('#pm-tris');
    this.elMem = this.el.querySelector('#pm-mem');
  }

  toggle() {
    this.visible = !this.visible;
    this.el.classList.toggle('collapsed', !this.visible);
  }

  update(dt) {
    this.frames += 1;
    this.elapsed += dt;

    if (this.elapsed >= 0.4) {
      this.fps = Math.round(this.frames / this.elapsed);
      this.frames = 0;
      this.elapsed = 0;

      if (!this.visible) return;
      const info = this.renderer.info;
      const size = this.renderer.getDrawingBufferSize(this._tmpSize);

      this.elFps.textContent = String(this.fps);
      this.elFps.style.color = this.fps >= 50 ? '#63d69b' : this.fps >= 30 ? '#ffd470' : '#ff6b78';
      this.elRes.textContent = `${size.x}×${size.y}`;
      this.elCalls.textContent = String(info.render.calls);
      this.elTris.textContent = info.render.triangles.toLocaleString();
      this.elMem.textContent = `${info.memory.geometries} / ${info.memory.textures}`;
    }
  }
}
