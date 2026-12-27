import * as THREE from 'three';
import { createContactShadowTexture } from '../world/textures.js';

const sharedShadowTex = createContactShadowTexture();

/**
 * Lightweight low-poly festival NPC with optional street patrol waypoints,
 * smooth turning, swinging walk animation, and cozy dialogue lines.
 */
export class Npc3D {
  constructor(scene, config) {
    this.name = config.name;
    this.lines = config.lines || ['Enjoy the summer festival!'];
    this.lineIdx = 0;
    this.patrol = config.patrol || null;
    this.patrolIdx = 0;
    this.speed = config.speed || 2.1;
    this.waitTimer = 0;
    this.walkPhase = Math.random() * 6;
    this.robeHex = `#${config.robeColor.toString(16).padStart(6, '0')}`;
    this.obiHex = `#${config.obiColor.toString(16).padStart(6, '0')}`;

    this.group = new THREE.Group();
    this.group.position.set(config.x, 0, config.z);
    if (config.rotY !== undefined) this.group.rotation.y = config.rotY;

    this.buildMesh(config.robeColor, config.obiColor, config.hairColor || 0x221a2a);
    scene.add(this.group);
  }

  buildMesh(robeColor, obiColor, hairColor) {
    const robeMat = new THREE.MeshLambertMaterial({ color: robeColor });
    const obiMat = new THREE.MeshLambertMaterial({ color: obiColor });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdfc4 });
    const hairMat = new THREE.MeshLambertMaterial({ color: hairColor });

    this.body = new THREE.Group();
    this.group.add(this.body);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 0.72, 7), robeMat);
    skirt.position.y = 0.56;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.32), robeMat);
    torso.position.y = 1.1;
    const obi = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.36), obiMat);
    obi.position.y = 0.92;
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), skinMat);
    head.position.y = 1.62;
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), hairMat);
    hair.position.set(0, 1.69, -0.04);
    hair.scale.set(1.02, 0.88, 1.04);

    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.16), robeMat);
    this.armL.position.set(-0.32, 1.08, 0);
    this.armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.4, 0.16), robeMat);
    this.armR.position.set(0.32, 1.08, 0);

    this.body.add(skirt, torso, obi, head, hair, this.armL, this.armR);

    // Distinct floating quest indicator diamond above quest-giving NPCs
    this.questMarker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd470 })
    );
    this.questMarker.position.set(0, 2.35, 0);
    this.questMarker.visible = false;
    this.group.add(this.questMarker);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshBasicMaterial({ map: sharedShadowTex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    this.group.add(shadow);
  }

  nextLine() {
    const text = this.lines[this.lineIdx % this.lines.length];
    this.lineIdx += 1;
    return `${this.name}: "${text}"`;
  }

  get position() {
    return this.group.position;
  }

  setQuestStatus(status) {
    if (!this.questMarker) return;
    if (status === 'available') {
      this.questMarker.visible = true;
      this.questMarker.material.color.setHex(0xffd470); // Gold: quest available
    } else if (status === 'ready') {
      this.questMarker.visible = true;
      this.questMarker.material.color.setHex(0x63e89c); // Bright mint: ready to claim!
    } else {
      this.questMarker.visible = false;
    }
  }

  update(dt) {
    this._idleTime = (this._idleTime || Math.random() * 6) + dt;
    if (this.questMarker?.visible) {
      this.questMarker.position.y = 2.32 + Math.sin(this._idleTime * 3.8) * 0.1;
      this.questMarker.rotation.y += dt * 2.2;
    }

    if (!this.patrol || this.patrol.length < 2) {
      // Gentle idle breathing motion for stationary NPCs
      this.body.position.y = Math.sin(this._idleTime * 2.0) * 0.025;
      this.armL.rotation.x = Math.sin(this._idleTime * 1.4) * 0.05;
      this.armR.rotation.x = -Math.sin(this._idleTime * 1.4) * 0.05;
      return;
    }

    if (this.waitTimer > 0) {
      this.waitTimer -= dt;
      this.armL.rotation.x *= 0.85;
      this.armR.rotation.x *= 0.85;
      this.body.position.y *= 0.85;
      return;
    }

    const target = this.patrol[this.patrolIdx];
    const dx = target.x - this.group.position.x;
    const dz = target.z - this.group.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.35) {
      this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length;
      this.waitTimer = 1.2 + Math.random() * 1.4;
      return;
    }

    const step = Math.min(dist, this.speed * dt);
    this.group.position.x += (dx / dist) * step;
    this.group.position.z += (dz / dist) * step;

    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - this.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y += diff * Math.min(1, dt * 8);

    this.walkPhase += dt * 7.5;
    this.armL.rotation.x = Math.sin(this.walkPhase) * 0.35;
    this.armR.rotation.x = -Math.sin(this.walkPhase) * 0.35;
    this.body.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.045;
  }
}
