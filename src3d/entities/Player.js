import * as THREE from 'three';
import { PLAYER_CONFIG } from '../config.js';
import { createContactShadowTexture } from '../world/textures.js';

export class Player3D {
  constructor(scene, collisionWorld) {
    this.collisionWorld = collisionWorld;
    this.group = new THREE.Group();
    this.group.position.set(PLAYER_CONFIG.spawnX, 0, PLAYER_CONFIG.spawnZ);

    this.facingYaw = Math.PI; // Face north (-Z) toward the torii gate & shrine
    this.walkPhase = 0;
    this.idlePhase = 0;
    this.keys = new Set();

    // Smooth velocity / jump / squash-stretch physics
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.airY = 0;
    this.grounded = true;
    this.jumpBuffer = 0;
    this.squash = 1.0; // >1 stretched tall, <1 squashed wide
    this.prevFacingYaw = this.facingYaw;
    this.leanPitch = 0;
    this.bankRoll = 0;
    this.stepTimer = 0;
    this.dustPool = [];
    this.scene = scene;

    this.buildCharacterMesh();
    this.buildCosmeticAttachments();
    this.buildDustPool(scene);
    scene.add(this.group);

    this._onKeyDown = (e) => {
      if (e.code === 'Space') {
        this.jumpBuffer = 0.14;
      }
      this.keys.add(e.code);
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onBlur = () => this.clearInput();
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  clearInput() {
    this.keys.clear();
    this.jumpBuffer = 0;
  }

  buildDustPool(scene) {
    const geo = new THREE.CircleGeometry(0.24, 8);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xeef5ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      this.dustPool.push({ mesh, mat, life: 0, maxLife: 0.42, vx: 0, vz: 0 });
    }
  }

  spawnDust(count = 1, spread = 0.25) {
    let spawned = 0;
    for (let i = 0; i < this.dustPool.length && spawned < count; i++) {
      const d = this.dustPool[i];
      if (d.life > 0) continue;
      d.life = d.maxLife;
      d.mesh.visible = true;
      d.mesh.position.set(
        this.group.position.x + (Math.random() - 0.5) * spread,
        0.05,
        this.group.position.z + (Math.random() - 0.5) * spread
      );
      d.mesh.scale.setScalar(0.55);
      d.vx = (Math.random() - 0.5) * 0.9;
      d.vz = (Math.random() - 0.5) * 0.9;
      spawned += 1;
    }
  }

  buildCharacterMesh() {
    // Low-poly anime-inspired summer yukata character (zero heavy rigs)
    const indigoMat = new THREE.MeshLambertMaterial({ color: 0x2e4a8c });
    const collarMat = new THREE.MeshLambertMaterial({ color: 0xf4f0e8 });
    const obiMat = new THREE.MeshLambertMaterial({ color: 0xd93f3b });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xffdfc4 });
    const hairMat = new THREE.MeshLambertMaterial({ color: 0x231b2b });
    const sandalMat = new THREE.MeshLambertMaterial({ color: 0x704632 });

    // Body container so bobbing/walk stays clean
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    // Legs / sandals
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.2), sandalMat);
    this.legL.position.set(-0.13, 0.17, 0);
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.2), sandalMat);
    this.legR.position.set(0.13, 0.17, 0);
    this.bodyGroup.add(this.legL, this.legR);

    // Lower yukata skirt (tapered low-poly cylinder)
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.72, 7), indigoMat);
    skirt.position.y = 0.62;
    this.bodyGroup.add(skirt);

    // White hem accent
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.08, 7), collarMat);
    hem.position.y = 0.32;
    this.bodyGroup.add(hem);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.34), indigoMat);
    torso.position.y = 1.18;
    this.bodyGroup.add(torso);

    // Collar V strip
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.05), collarMat);
    collar.position.set(0, 1.32, 0.16);
    this.bodyGroup.add(collar);

    // Vermilion obi sash + back bow
    const obi = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.16, 0.38), obiMat);
    obi.position.y = 0.96;
    this.bodyGroup.add(obi);

    const obiBow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.12), obiMat);
    obiBow.position.set(0, 0.98, -0.22);
    this.bodyGroup.add(obiBow);

    // Arms with yukata sleeves
    this.armL = new THREE.Group();
    this.armL.position.set(-0.36, 1.36, 0);
    const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.22), indigoMat);
    sleeveL.position.y = -0.18;
    const handL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    handL.position.y = -0.44;
    this.armL.add(sleeveL, handL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.36, 1.36, 0);
    const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.22), indigoMat);
    sleeveR.position.y = -0.18;
    const handR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), skinMat);
    handR.position.y = -0.44;
    this.armR.add(sleeveR, handR);

    this.bodyGroup.add(this.armL, this.armR);

    // Head
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), skinMat);
    head.position.y = 1.72;
    this.bodyGroup.add(head);

    // Hair cap + cute festival hair ribbon knot
    const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), hairMat);
    hair.position.set(0, 1.79, -0.04);
    hair.scale.set(1.02, 0.9, 1.04);
    this.bodyGroup.add(hair);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), obiMat);
    ribbon.position.set(0, 1.88, -0.32);
    this.bodyGroup.add(ribbon);

    // Expressive eyes on front (+Z) so facing direction is unmistakable
    const eyeGeo = new THREE.BoxGeometry(0.055, 0.075, 0.04);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x16121c });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.09, 1.71, 0.25);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.09, 1.71, 0.25);
    this.bodyGroup.add(eyeL, eyeR);

    // Soft contact shadow blob (cheaper & cleaner than dynamic shadow maps on M1)
    const shadowMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    this.shadow = shadow;
    this.shadowMat = shadowMat;
    this.group.add(shadow);

    this.group.rotation.y = this.facingYaw;
  }

  buildCosmeticAttachments() {
    this.cosmetics = {};

    // 1. Kitsune Fox Mask perched on the side of the head
    const foxMask = new THREE.Group();
    const maskFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.08),
      new THREE.MeshLambertMaterial({ color: 0xfff8f0 })
    );
    const earGeo = new THREE.ConeGeometry(0.075, 0.16, 4);
    const earMat = new THREE.MeshLambertMaterial({ color: 0xd93f3b });
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.08, 0.18, 0);
    const earR = earL.clone();
    earR.position.x = 0.08;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.04, 0.09),
      earMat
    );
    stripe.position.set(0, 0.04, 0.01);
    foxMask.add(maskFace, earL, earR, stripe);
    foxMask.position.set(0.22, 1.92, 0.18);
    foxMask.rotation.set(-0.35, 0.45, -0.2);
    foxMask.visible = false;
    this.bodyGroup.add(foxMask);
    this.cosmetics['fox-mask'] = foxMask;

    // 2. Sakura Hairpin glowing gently in the hair
    const pin = new THREE.Group();
    const blossom = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xff9ec7 })
    );
    const goldDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffe07a })
    );
    goldDot.position.z = 0.08;
    pin.add(blossom, goldDot);
    pin.position.set(-0.24, 1.92, 0.08);
    pin.visible = false;
    this.bodyGroup.add(pin);
    this.cosmetics['sakura-pin'] = pin;

    // 3. Festival Uchiwa Fan carried in right hand
    const fan = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.28, 0.04),
      new THREE.MeshLambertMaterial({ color: 0xe6c280 })
    );
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12),
      new THREE.MeshBasicMaterial({ color: 0xe8483c })
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.y = 0.28;
    const fanRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.018, 6, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe08a })
    );
    fanRim.rotation.y = Math.PI / 2;
    fanRim.position.y = 0.28;
    fan.add(handle, disc, fanRim);
    fan.position.set(0.06, -0.42, 0.16);
    fan.rotation.x = Math.PI * 0.4;
    fan.visible = false;
    this.armR.add(fan);
    this.cosmetics['uchiwa-fan'] = fan;

    // 4. Golden Obi Trim shimmering along the sash
    const goldObi = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.075, 0.41),
      new THREE.MeshBasicMaterial({ color: 0xffd86b })
    );
    goldObi.position.y = 0.96;
    goldObi.visible = false;
    this.bodyGroup.add(goldObi);
    this.cosmetics['gold-obi'] = goldObi;

    // 5. Spirit Mini Lantern floating beside shoulder
    const miniLantern = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.1, 0.24, 7),
      new THREE.MeshBasicMaterial({ color: 0xffbe66 })
    );
    const capT = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.04, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x24181a })
    );
    capT.position.y = 0.13;
    const capB = capT.clone();
    capB.position.y = -0.13;
    miniLantern.add(body, capT, capB);
    miniLantern.position.set(-0.62, 1.95, -0.05);
    miniLantern.visible = false;
    this.group.add(miniLantern);
    this.cosmetics['mini-lantern'] = miniLantern;
    this.miniLantern = miniLantern;
  }

  syncCosmetics(equippedIds) {
    if (!this.cosmetics) return;
    const set = new Set(equippedIds || []);
    for (const [id, mesh] of Object.entries(this.cosmetics)) {
      mesh.visible = set.has(id);
    }
  }

  get position() {
    return this.group.position;
  }

  update(dt, cameraYaw) {
    let inputForward = 0;
    let inputRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputRight -= 1;

    const movingInput = inputForward !== 0 || inputRight !== 0;
    const sprinting = movingInput && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'));
    const maxSpeed = sprinting ? PLAYER_CONFIG.sprintSpeed : PLAYER_CONFIG.walkSpeed;

    // Camera-relative target velocity
    let targetVx = 0;
    let targetVz = 0;
    if (movingInput) {
      const fwdX = -Math.sin(cameraYaw);
      const fwdZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);
      let mx = fwdX * inputForward + rightX * inputRight;
      let mz = fwdZ * inputForward + rightZ * inputRight;
      const len = Math.hypot(mx, mz) || 1;
      targetVx = (mx / len) * maxSpeed;
      targetVz = (mz / len) * maxSpeed;
    }

    // Smooth exponential acceleration & deceleration (momentum instead of robotic snap)
    const rate = movingInput ? (this.grounded ? 14.5 : 5.5) : (this.grounded ? 12.0 : 2.5);
    const blend = 1 - Math.exp(-rate * dt);
    this.vx += (targetVx - this.vx) * blend;
    this.vz += (targetVz - this.vz) * blend;

    const speed = Math.hypot(this.vx, this.vz);
    if (speed > 0.02) {
      this.group.position.x += this.vx * dt;
      this.group.position.z += this.vz * dt;
      this.collisionWorld.resolve(this.group.position, PLAYER_CONFIG.radius);
    } else if (!movingInput) {
      this.vx = 0;
      this.vz = 0;
    }

    // Smooth rotation toward travel direction + gentle turn banking
    let turnRate = 0;
    if (speed > 0.35) {
      const targetYaw = Math.atan2(this.vx, this.vz);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const stepYaw = diff * (1 - Math.exp(-PLAYER_CONFIG.turnSpeed * 1.15 * dt));
      this.facingYaw += stepYaw;
      turnRate = THREE.MathUtils.clamp(stepYaw / Math.max(dt, 0.001), -6, 6);
      this.group.rotation.y = this.facingYaw;
    }

    // Jump with short buffer + gravity + squash/stretch
    if (this.jumpBuffer > 0) this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (this.jumpBuffer > 0 && this.grounded) {
      this.vy = 8.4;
      this.grounded = false;
      this.jumpBuffer = 0;
      this.squash = 1.18; // Stretch slightly on takeoff
      this.spawnDust(3, 0.45);
    }

    if (!this.grounded) {
      this.vy -= 24.0 * dt;
      this.airY += this.vy * dt;
      if (this.airY <= 0) {
        this.airY = 0;
        this.vy = 0;
        this.grounded = true;
        this.squash = 0.8; // Crisp landing squash!
        this.spawnDust(4, 0.55);
      }
    }

    // Spring squash/stretch back toward 1.0
    this.squash += (1.0 - this.squash) * (1 - Math.exp(-16 * dt));
    const invSqrt = 1 / Math.sqrt(Math.max(0.5, this.squash));
    this.bodyGroup.scale.set(invSqrt, this.squash, invSqrt);

    // Pin contact shadow to ground and scale/fade with jump height
    this.shadow.position.y = 0.025;
    const hFactor = THREE.MathUtils.clamp(1 - this.airY * 0.22, 0.42, 1.0);
    this.shadow.scale.setScalar(hFactor);
    this.shadowMat.opacity = hFactor * 0.95;

    // Expressive locomotion animation scaled smoothly by real velocity
    const speedRatio = THREE.MathUtils.clamp(speed / PLAYER_CONFIG.sprintSpeed, 0, 1);
    if (!this.grounded) {
      // Dynamic mid-air pose
      this.armL.rotation.x += (-0.55 - this.armL.rotation.x) * (1 - Math.exp(-10 * dt));
      this.armR.rotation.x += (-0.55 - this.armR.rotation.x) * (1 - Math.exp(-10 * dt));
      this.legL.rotation.x += (0.35 - this.legL.rotation.x) * (1 - Math.exp(-10 * dt));
      this.legR.rotation.x += (-0.25 - this.legR.rotation.x) * (1 - Math.exp(-10 * dt));
      this.bodyGroup.position.y = this.airY;
      this.leanPitch += (0.14 - this.leanPitch) * (1 - Math.exp(-8 * dt));
    } else if (speed > 0.25) {
      this.walkPhase += dt * (4.5 + speedRatio * 10.5);
      const swing = Math.sin(this.walkPhase) * (0.2 + speedRatio * 0.36);
      this.armL.rotation.x = swing;
      this.armR.rotation.x = -swing;
      this.legL.rotation.x = -swing * 0.85;
      this.legR.rotation.x = swing * 0.85;
      this.bodyGroup.position.y = Math.abs(Math.sin(this.walkPhase)) * (0.04 + speedRatio * 0.06);

      // Forward lean while walking/sprinting
      const targetLean = speedRatio * 0.16;
      this.leanPitch += (targetLean - this.leanPitch) * (1 - Math.exp(-10 * dt));

      // Subtle dust puffs while sprinting
      if (sprinting && speed > PLAYER_CONFIG.walkSpeed + 0.5) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.14;
          this.spawnDust(1, 0.22);
        }
      }
    } else {
      // Relaxed breathing idle animation
      this.idlePhase += dt * 2.2;
      const dampIdle = 1 - Math.exp(-10 * dt);
      this.armL.rotation.x += (Math.sin(this.idlePhase) * 0.04 - this.armL.rotation.x) * dampIdle;
      this.armR.rotation.x += (-Math.sin(this.idlePhase) * 0.04 - this.armR.rotation.x) * dampIdle;
      this.legL.rotation.x += (0 - this.legL.rotation.x) * dampIdle;
      this.legR.rotation.x += (0 - this.legR.rotation.x) * dampIdle;
      this.bodyGroup.position.y = Math.sin(this.idlePhase) * 0.018;
      this.leanPitch += (0 - this.leanPitch) * dampIdle;
    }

    // Subtle banking roll into turns
    const targetBank = -turnRate * 0.028 * speedRatio;
    this.bankRoll += (targetBank - this.bankRoll) * (1 - Math.exp(-12 * dt));
    this.bodyGroup.rotation.x = this.leanPitch;
    this.bodyGroup.rotation.z = this.bankRoll;

    // Update footstep/landing dust puffs
    for (let i = 0; i < this.dustPool.length; i++) {
      const d = this.dustPool[i];
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.visible = false;
        continue;
      }
      const p = d.life / d.maxLife;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.scale.setScalar(0.55 + (1 - p) * 1.15);
      d.mat.opacity = p * 0.36;
    }

    if (this.miniLantern?.visible) {
      this._lanPhase = (this._lanPhase || 0) + dt * 2.6;
      this.miniLantern.position.y = this.airY + 1.92 + Math.sin(this._lanPhase) * 0.12;
      this.miniLantern.rotation.y += dt * 0.9;
    }

    this.isSprintingNow = sprinting && speed > PLAYER_CONFIG.walkSpeed + 0.5;
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
