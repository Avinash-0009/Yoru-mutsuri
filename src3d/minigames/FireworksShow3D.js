import * as THREE from 'three';
import { sound } from '../core/sound.js';

const FW_COLORS = [0xffd470, 0xff6b8b, 0x7cc6fe, 0x9bffb0, 0xc79bff, 0xff9d52, 0xffffff];

/**
 * Lightweight 3D fireworks show staged dramatically over the EASTERN SEA BAY,
 * complete with shimmering colored reflections on the ocean water below!
 */
export class FireworksShow3D {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.bursts = [];
    this.reflections = [];
    this.timer = 0;
    this.sparkGeo = new THREE.SphereGeometry(0.32, 5, 4);
    this.reflGeo = new THREE.PlaneGeometry(16, 16);
  }

  start() {
    this.active = true;
    this.timer = 0;
    this.launch(44, 15, -18);
    this.launch(48, 19, -8);
    this.launch(52, 22, -13);
  }

  stop() {
    this.active = false;
    for (const b of this.bursts) {
      this.scene.remove(b.group);
      b.mat.dispose();
    }
    for (const r of this.reflections) {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    }
    this.bursts = [];
    this.reflections = [];
  }

  launch(x, y, z) {
    sound.launch();
    const color = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const particles = [];
    const count = 26;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const speed = 5.4 + Math.random() * 4.8;
      group.add(m);
      particles.push({
        mesh: m,
        vx: Math.sin(phi) * Math.cos(theta) * speed,
        vy: Math.cos(phi) * speed,
        vz: Math.sin(phi) * Math.sin(theta) * speed,
      });
    }

    // Glowing water reflection shimmering on the ocean bay below
    const reflMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const refl = new THREE.Mesh(this.reflGeo, reflMat);
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(x, -0.35, z);
    this.scene.add(refl);
    this.reflections.push({ mesh: refl, mat: reflMat, life: 1.45, maxLife: 1.45 });

    sound.boom();
    this.scene.add(group);
    this.bursts.push({ group, mat, particles, life: 1.6, maxLife: 1.6 });
  }

  launchOverSea() {
    this.launch(
      40 + Math.random() * 20,
      9.5 + Math.random() * 8.5,
      -26 + Math.random() * 28
    );
  }

  update(dt) {
    if (this.active) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0.8 + Math.random() * 0.45;
        this.launchOverSea();
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.group);
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      b.mat.opacity = Math.max(0, b.life / b.maxLife);
      for (const p of b.particles) {
        p.vy -= 4.2 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
      }
    }

    for (let i = this.reflections.length - 1; i >= 0; i--) {
      const r = this.reflections[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mat.dispose();
        this.reflections.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      r.mat.opacity = p * 0.36;
      r.mesh.scale.setScalar(1 + (1 - p) * 0.65);
    }
  }
}
