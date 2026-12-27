import * as THREE from 'three';
import { CAMERA_CONFIG } from '../config.js';

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/**
 * Reliable 360-degree third-person orbit camera.
 * Uses standard mousedown/mousemove/mouseup + wheel + touch events directly
 * (no fragile setPointerCapture on right-click, which breaks on macOS WebKit/webviews).
 *
 * Controls:
 * - Right mouse button drag (or macOS Control+Click drag) -> 360° orbit & vertical tilt
 * - Mouse wheel / trackpad scroll -> zoom in & out
 * - Single-finger touch drag -> orbit; two-finger pinch -> zoom
 * - R -> smoothly reset camera behind default direction
 * - C -> toggle optional Pointer Lock mode
 */
export class FollowCamera {
  constructor(camera, domElement, collisionWorld = null) {
    this.camera = camera;
    this.domElement = domElement;
    this.collisionWorld = collisionWorld;

    this.defaultYaw = 0;
    this.defaultPitch = CAMERA_CONFIG.pitch;
    this.defaultDistance = CAMERA_CONFIG.distance;

    // Input-driven targets vs smoothed live values
    this.targetYaw = this.defaultYaw;
    this.targetPitch = this.defaultPitch;
    this.targetDistance = this.defaultDistance;

    this.yaw = this.defaultYaw;
    this.pitch = this.defaultPitch;
    this.distance = this.defaultDistance;
    this.effectiveDistance = this.defaultDistance;

    this.sensitivityMultiplier = 1.0;
    this.trackpadOrbit = true; // Default ON: two-finger laptop touchpad swipe orbits 360°, pinch zooms!

    // Mouse orbit state
    this.isOrbiting = false;
    this.isCtrlDrag = false;
    this.lastX = 0;
    this.lastY = 0;

    // Touch orbit / pinch state
    this.lastTouchX = 0;
    this.lastTouchY = 0;
    this.lastPinchDist = null;

    this.currentTarget = new THREE.Vector3(0, CAMERA_CONFIG.heightOffset, 14);
    this.desiredPos = new THREE.Vector3();

    this.domElement.style.touchAction = 'none';
    this.domElement.style.userSelect = 'none';
    this.domElement.style.webkitUserSelect = 'none';

    this.bindEvents();
  }

  isInsideCanvas(target) {
    return target === this.domElement || this.domElement.parentElement?.contains(target);
  }

  bindEvents() {
    // Capture-phase context menu suppression so right-drag never aborts or pops a menu
    this._onContextMenu = (e) => {
      if (this.isInsideCanvas(e.target) || this.isOrbiting) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    this._onMouseDown = (e) => {
      const isRightButton = e.button === 2 || (e.buttons & 2) !== 0;
      const isMacCtrlClick = e.button === 0 && e.ctrlKey;
      if (!isRightButton && !isMacCtrlClick) return;
      if (!this.isInsideCanvas(e.target)) return;

      e.preventDefault();
      this.isOrbiting = true;
      this.isCtrlDrag = isMacCtrlClick && !isRightButton;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.domElement.classList.add('is-orbiting');
    };

    this._onMouseMove = (e) => {
      // Optional Pointer Lock mode
      if (document.pointerLockElement === this.domElement) {
        this.applyLook(e.movementX || 0, e.movementY || 0, CAMERA_CONFIG.mouseSensitivity);
        return;
      }

      const rightHeld = (e.buttons & 2) !== 0;
      const ctrlHeld = this.isCtrlDrag && (e.buttons & 1) !== 0;

      // Auto-recover if OS/webview swallowed mousedown while right button is already held over canvas
      if (!this.isOrbiting && rightHeld && this.isInsideCanvas(e.target)) {
        this.isOrbiting = true;
        this.isCtrlDrag = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.domElement.classList.add('is-orbiting');
        return;
      }

      if (!this.isOrbiting) return;

      // Release cleanly if mouse buttons are no longer held
      if (!rightHeld && !ctrlHeld && e.buttons === 0) {
        this.stopOrbit();
        return;
      }

      let dx = e.clientX - this.lastX;
      let dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      // Fallback to movementX/Y if cursor hits viewport edge while dragging
      if (dx === 0 && e.movementX) dx = e.movementX;
      if (dy === 0 && e.movementY) dy = e.movementY;

      this.applyLook(dx, dy, CAMERA_CONFIG.mouseSensitivity);
    };

    this._onMouseUp = (e) => {
      if (e.button === 2 || (this.isCtrlDrag && e.button === 0) || e.buttons === 0) {
        this.stopOrbit();
      }
    };

    // Mobile touch support (1 finger orbit, 2 finger pinch zoom)
    this._onTouchStart = (e) => {
      if (e.touches.length === 1) {
        this.lastTouchX = e.touches[0].clientX;
        this.lastTouchY = e.touches[0].clientY;
        this.lastPinchDist = null;
      } else if (e.touches.length === 2) {
        this.lastPinchDist = Math.hypot(
          e.touches[1].clientX - e.touches[0].clientX,
          e.touches[1].clientY - e.touches[0].clientY
        );
      }
    };

    this._onTouchMove = (e) => {
      if (e.touches.length === 1) {
        e.preventDefault();
        const tx = e.touches[0].clientX;
        const ty = e.touches[0].clientY;
        const dx = tx - this.lastTouchX;
        const dy = ty - this.lastTouchY;
        this.lastTouchX = tx;
        this.lastTouchY = ty;
        this.applyLook(dx, dy, CAMERA_CONFIG.touchSensitivity);
      } else if (e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[1].clientX - e.touches[0].clientX,
          e.touches[1].clientY - e.touches[0].clientY
        );
        if (this.lastPinchDist !== null) {
          this.targetDistance = THREE.MathUtils.clamp(
            this.targetDistance + (this.lastPinchDist - dist) * 0.035,
            CAMERA_CONFIG.minDistance,
            CAMERA_CONFIG.maxDistance
          );
        }
        this.lastPinchDist = dist;
      }
    };

    this._onTouchEnd = () => {
      this.lastPinchDist = null;
    };

    this._onWheel = (e) => {
      e.preventDefault();

      // Trackpad two-finger pinch-to-zoom (browsers emit wheel events with ctrlKey = true)
      if (e.ctrlKey) {
        const pinchDelta = THREE.MathUtils.clamp(e.deltaY, -120, 120);
        this.targetDistance = THREE.MathUtils.clamp(
          this.targetDistance + pinchDelta * 0.045,
          CAMERA_CONFIG.minDistance,
          CAMERA_CONFIG.maxDistance
        );
        return;
      }

      if (this.trackpadOrbit) {
        // Two-finger touchpad swipe -> effortless 360° orbit & vertical tilt (no click-hold needed!)
        const dx = THREE.MathUtils.clamp(e.deltaX, -120, 120);
        const dy = THREE.MathUtils.clamp(e.deltaY, -120, 120);
        const sens = CAMERA_CONFIG.mouseSensitivity * 0.9 * this.sensitivityMultiplier;
        this.targetYaw += dx * sens;
        this.targetPitch = THREE.MathUtils.clamp(
          this.targetPitch - dy * sens,
          CAMERA_CONFIG.minPitch,
          CAMERA_CONFIG.maxPitch
        );
        return;
      }

      // Classic mouse-wheel zoom mode
      const delta = THREE.MathUtils.clamp(e.deltaY, -180, 180);
      this.targetDistance = THREE.MathUtils.clamp(
        this.targetDistance + delta * CAMERA_CONFIG.zoomStep,
        CAMERA_CONFIG.minDistance,
        CAMERA_CONFIG.maxDistance
      );
    };

    this._onKeyDown = (e) => {
      if (e.code === 'KeyC') {
        this.togglePointerLock();
      } else if (e.code === 'KeyR') {
        this.reset();
      }
    };

    this._onReleaseAll = () => {
      this.stopOrbit();
      this.lastPinchDist = null;
    };

    this._onPointerLockChange = () => {
      if (document.pointerLockElement !== this.domElement) {
        this.domElement.classList.remove('is-orbiting');
      }
    };

    // Attach mouse listeners reliably (contextmenu in capture phase)
    window.addEventListener('contextmenu', this._onContextMenu, { capture: true });
    this.domElement.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);

    this.domElement.addEventListener('touchstart', this._onTouchStart, { passive: true });
    this.domElement.addEventListener('touchmove', this._onTouchMove, { passive: false });
    this.domElement.addEventListener('touchend', this._onTouchEnd, { passive: true });
    this.domElement.addEventListener('touchcancel', this._onTouchEnd, { passive: true });

    this.domElement.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('blur', this._onReleaseAll);
    document.addEventListener('visibilitychange', this._onReleaseAll);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
  }

  stopOrbit() {
    this.isOrbiting = false;
    this.isCtrlDrag = false;
    this.domElement.classList.remove('is-orbiting');
  }

  applyLook(dx, dy, baseSensitivity) {
    const sens = baseSensitivity * this.sensitivityMultiplier;
    // Unrestricted 360-degree horizontal orbit
    this.targetYaw -= dx * sens;
    // Clamped vertical pitch to prevent flipping or dipping under the ground
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch + dy * sens,
      CAMERA_CONFIG.minPitch,
      CAMERA_CONFIG.maxPitch
    );
  }

  setSensitivity(multiplier) {
    this.sensitivityMultiplier = THREE.MathUtils.clamp(multiplier, 0.3, 2.5);
  }

  setTrackpadOrbit(enabled) {
    this.trackpadOrbit = Boolean(enabled);
  }

  reset(targetYaw = this.defaultYaw) {
    let diff = targetYaw - this.targetYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.targetYaw += diff;
    this.targetPitch = this.defaultPitch;
    this.targetDistance = this.defaultDistance;
  }

  togglePointerLock() {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    } else {
      this.stopOrbit();
      this.domElement.requestPointerLock?.();
    }
  }

  getAngles() {
    const yawDeg = (Math.round((this.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const pitchDeg = Math.round((this.pitch * 180) / Math.PI);
    return {
      yawDeg,
      pitchDeg,
      distance: Number(this.effectiveDistance.toFixed(1)),
      orbiting: this.isOrbiting || document.pointerLockElement === this.domElement,
    };
  }

  computeSafeDistance(yaw, pitch, desiredDist) {
    if (!this.collisionWorld) return desiredDist;

    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const dirX = Math.sin(yaw) * cosP;
    const dirY = sinP;
    const dirZ = Math.cos(yaw) * cosP;
    const pad = 0.7;

    for (let d = 1.4; d <= desiredDist; d += 0.35) {
      const px = this.currentTarget.x + dirX * d;
      const py = this.currentTarget.y + dirY * d;
      const pz = this.currentTarget.z + dirZ * d;

      if (py > 7.6) continue;

      for (let i = 0; i < this.collisionWorld.boxes.length; i++) {
        const b = this.collisionWorld.boxes[i];
        if (
          b.label === 'lantern-post' ||
          b.label === 'stone-lantern' ||
          b.label === 'torii-pillar' ||
          b.label === 'sakura-tree' ||
          b.label === 'pine-tree'
        ) {
          continue;
        }
        if (px > b.minX - pad && px < b.maxX + pad && pz > b.minZ - pad && pz < b.maxZ + pad) {
          return Math.max(2.1, d - 0.45);
        }
      }
    }
    return desiredDist;
  }

  update(dt, targetPos) {
    this.currentTarget.x = damp(this.currentTarget.x, targetPos.x, CAMERA_CONFIG.followLerp, dt);
    this.currentTarget.y = damp(
      this.currentTarget.y,
      targetPos.y + CAMERA_CONFIG.heightOffset,
      CAMERA_CONFIG.followLerp,
      dt
    );
    this.currentTarget.z = damp(this.currentTarget.z, targetPos.z, CAMERA_CONFIG.followLerp, dt);

    this.yaw = damp(this.yaw, this.targetYaw, CAMERA_CONFIG.orbitLerp, dt);
    this.pitch = damp(this.pitch, this.targetPitch, CAMERA_CONFIG.orbitLerp, dt);
    this.distance = damp(this.distance, this.targetDistance, CAMERA_CONFIG.zoomLerp, dt);

    const safeDist = this.computeSafeDistance(this.yaw, this.pitch, this.distance);
    const distRate = safeDist < this.effectiveDistance ? CAMERA_CONFIG.wallPullInLerp : CAMERA_CONFIG.wallEaseOutLerp;
    this.effectiveDistance = damp(this.effectiveDistance, safeDist, distRate, dt);

    const effHoriz = Math.cos(this.pitch) * this.effectiveDistance;
    const effVert = Math.sin(this.pitch) * this.effectiveDistance;

    this.desiredPos.set(
      this.currentTarget.x + Math.sin(this.yaw) * effHoriz,
      Math.max(CAMERA_CONFIG.minGroundClearance, this.currentTarget.y + effVert),
      this.currentTarget.z + Math.cos(this.yaw) * effHoriz
    );

    this.camera.position.copy(this.desiredPos);
    this.camera.lookAt(this.currentTarget);
  }

  dispose() {
    this.stopOrbit();
    window.removeEventListener('contextmenu', this._onContextMenu, { capture: true });
    this.domElement.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);

    this.domElement.removeEventListener('touchstart', this._onTouchStart);
    this.domElement.removeEventListener('touchmove', this._onTouchMove);
    this.domElement.removeEventListener('touchend', this._onTouchEnd);
    this.domElement.removeEventListener('touchcancel', this._onTouchEnd);

    this.domElement.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('blur', this._onReleaseAll);
    document.removeEventListener('visibilitychange', this._onReleaseAll);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
  }
}
