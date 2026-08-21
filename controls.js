import * as THREE from 'three';

const UP_KEYS = new Set(['KeyW', 'ArrowUp']);
const DOWN_KEYS = new Set(['KeyS', 'ArrowDown']);
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);
const CONTROL_KEYS = new Set([...UP_KEYS, ...DOWN_KEYS, ...LEFT_KEYS, ...RIGHT_KEYS]);
const ATTACK_KEYS = new Set(['Space']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight']);
const HEAVY_ATTACK_KEYS = new Set(['KeyE', 'KeyF']);

export const HAPTIC_PATTERNS = Object.freeze({
  light: 15,
  medium: 40,
  heavy: Object.freeze([80, 30, 80])
});

const HAPTIC_COOLDOWNS = Object.freeze({
  light: 28,
  medium: 44,
  heavy: 170
});

export class HapticFeedback {
  constructor(options = {}) {
    this.navigator = options.navigator ?? globalThis.navigator ?? null;
    this.now = typeof options.now === 'function'
      ? options.now
      : () => globalThis.performance?.now?.() ?? Date.now();
    this.enabled = options.enabled !== false;
    this.lastPulseAt = { light: -Infinity, medium: -Infinity, heavy: -Infinity };
    this.boundUiRoots = new Map();
  }

  pulse(kind = 'light') {
    const resolvedKind = Object.hasOwn(HAPTIC_PATTERNS, kind) ? kind : 'light';
    const vibrate = this.navigator?.vibrate;
    if (!this.enabled || typeof vibrate !== 'function') return false;
    const now = Number(this.now()) || 0;
    if (now - this.lastPulseAt[resolvedKind] < HAPTIC_COOLDOWNS[resolvedKind]) {
      return false;
    }
    try {
      const accepted = vibrate.call(this.navigator, HAPTIC_PATTERNS[resolvedKind]);
      this.lastPulseAt[resolvedKind] = now;
      return accepted !== false;
    } catch {
      return false;
    }
  }

  light() {
    return this.pulse('light');
  }

  medium() {
    return this.pulse('medium');
  }

  heavy() {
    return this.pulse('heavy');
  }

  bindUiClicks(root = globalThis.document, options = {}) {
    if (!root?.addEventListener || this.boundUiRoots.has(root)) return () => {};
    const exclude = String(options.exclude ?? '').trim();
    const onClick = (event) => {
      const control = event.target?.closest?.('button, [role="button"]');
      if (!control || !root.contains?.(control)) return;
      if (control.disabled || control.getAttribute?.('aria-disabled') === 'true') return;
      if (exclude && control.matches?.(exclude)) return;
      this.light();
    };
    root.addEventListener('click', onClick, true);
    this.boundUiRoots.set(root, onClick);
    return () => this.unbindUiClicks(root);
  }

  unbindUiClicks(root = globalThis.document) {
    const listener = this.boundUiRoots.get(root);
    if (!listener) return false;
    root.removeEventListener('click', listener, true);
    this.boundUiRoots.delete(root);
    return true;
  }

  dispose() {
    for (const [root, listener] of this.boundUiRoots) {
      root.removeEventListener('click', listener, true);
    }
    this.boundUiRoots.clear();
    this.enabled = false;
  }
}

export class Controls {
  constructor(target, options = {}) {
    if (!(target instanceof THREE.Object3D)) {
      throw new TypeError('Controls hareket ettirilecek bir THREE.Object3D bekler.');
    }

    this.target = target;
    this.touchZone = options.touchZone ?? null;
    this.touchBase = options.touchBase ?? null;
    this.touchKnob = options.touchKnob ?? null;
    this.attackButton = options.attackButton ?? null;
    this.dashButton = options.dashButton ?? null;
    this.heavyAttackButton = options.heavyAttackButton ?? null;
    this.audioManager = options.audioManager?.unlock ? options.audioManager : null;
    this.haptics = options.haptics?.light ? options.haptics : null;
    this.moveSpeed = options.moveSpeed ?? 2.15;
    this.bounds = options.bounds ?? 1.55;
    this.acceleration = options.acceleration ?? 16;
    this.deceleration = options.deceleration ?? 21;
    this.now = typeof options.now === 'function'
      ? options.now
      : () => globalThis.performance?.now?.() ?? Date.now();
    this.doubleTapWindow = Math.max(120, Number(options.doubleTapWindow) || 300);
    this.doubleTapMaximumDistance = Math.max(
      24,
      Number(options.doubleTapMaximumDistance) || 96
    );

    this.keys = new Set();
    this.keyboardAxis = new THREE.Vector2();
    this.touchAxis = new THREE.Vector2();
    this.combinedAxis = new THREE.Vector2();
    this.velocity = new THREE.Vector3();
    this.targetVelocity = new THREE.Vector3();

    // Kamera +X/+Z köşesinden baktığı için bu taban vektörleri girişleri
    // ekranda yukarı/sağ yönleriyle eşleştirir.
    this.screenRight = new THREE.Vector3(1, 0, -1).normalize();
    this.screenUp = new THREE.Vector3(-1, 0, -1).normalize();
    this.cameraLeadDirection = this.screenUp.clone();
    this.cameraLeadStrength = 0.58;

    this.pointerId = null;
    this.pointerOrigin = new THREE.Vector2();
    this.lastTouchTapPosition = new THREE.Vector2(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
    this.lastTouchTapAt = -Infinity;
    this.lastMovementKeyTapAt = new Map();
    this.sprintRequested = false;
    this.sprintActive = false;
    this.sprintSpeedMultiplier = 1;
    this.sprintSource = null;
    this.sprintTriggerKey = null;
    this.maxStickRadius = options.maxStickRadius ?? 46;
    this.isMoving = false;
    this.attackQueued = false;
    this.dashQueued = false;
    this.heavyAttackQueued = false;
    this.heavyAimStartQueued = false;
    this.heavyAttackReleaseQueued = false;
    this.heavyAttackHeld = false;
    this.heavyPointerId = null;
    this.enabled = true;

    this.#bindEvents();
  }

  #bindEvents() {
    this.onKeyDown = (event) => {
      this.#wakeAudio();
      if (!this.enabled) return;
      if (ATTACK_KEYS.has(event.code)) {
        event.preventDefault();
        if (!event.repeat) this.attackQueued = true;
        return;
      }
      if (DASH_KEYS.has(event.code)) {
        event.preventDefault();
        if (!event.repeat) this.dashQueued = true;
        return;
      }
      if (HEAVY_ATTACK_KEYS.has(event.code)) {
        event.preventDefault();
        if (!event.repeat && !this.heavyAttackHeld) {
          this.heavyAttackHeld = true;
          this.heavyAimStartQueued = true;
        }
        return;
      }
      if (!CONTROL_KEYS.has(event.code)) return;
      event.preventDefault();
      if (!event.repeat) this.#registerKeyboardMovementTap(event.code);
      this.keys.add(event.code);
    };

    this.onKeyUp = (event) => {
      if (ATTACK_KEYS.has(event.code)) {
        event.preventDefault();
        return;
      }
      if (DASH_KEYS.has(event.code)) {
        event.preventDefault();
        return;
      }
      if (HEAVY_ATTACK_KEYS.has(event.code)) {
        event.preventDefault();
        if (this.heavyAttackHeld) {
          this.heavyAttackHeld = false;
          this.heavyAttackReleaseQueued = true;
          this.heavyAttackQueued = true;
        }
        return;
      }
      if (!CONTROL_KEYS.has(event.code)) return;
      event.preventDefault();
      this.keys.delete(event.code);
      if (this.sprintSource === 'keyboard' && this.sprintTriggerKey === event.code) {
        this.cancelSprint('KEY_RELEASED');
      }
    };

    this.onBlur = () => {
      this.keys.clear();
      this.attackQueued = false;
      this.dashQueued = false;
      this.heavyAttackQueued = false;
      this.heavyAimStartQueued = false;
      this.heavyAttackReleaseQueued = false;
      this.cancelHeavyAim();
      this.cancelSprint('WINDOW_BLUR');
      this.#endPointer();
    };

    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', this.onBlur);

    this.onAttackPointerDown = (event) => {
      this.#wakeAudio();
      if (!this.enabled) return;
      if (event.button > 0) return;
      event.preventDefault();
      this.attackQueued = true;
    };
    this.attackButton?.addEventListener('pointerdown', this.onAttackPointerDown, { passive: false });

    this.onDashPointerDown = (event) => {
      this.#wakeAudio();
      if (!this.enabled) return;
      if (event.button > 0) return;
      event.preventDefault();
      this.dashQueued = true;
    };
    this.dashButton?.addEventListener('pointerdown', this.onDashPointerDown, { passive: false });

    this.onHeavyAttackPointerDown = (event) => {
      this.#wakeAudio();
      if (!this.enabled) return;
      if (event.button > 0) return;
      event.preventDefault();
      if (this.heavyPointerId !== null || this.heavyAttackHeld) return;
      this.heavyPointerId = event.pointerId;
      this.heavyAttackHeld = true;
      this.heavyAimStartQueued = true;
      this.heavyAttackButton?.setPointerCapture?.(event.pointerId);
    };
    this.onHeavyAttackPointerEnd = (event) => {
      if (event.pointerId !== this.heavyPointerId) return;
      event.preventDefault();
      if (this.heavyAttackButton?.hasPointerCapture?.(event.pointerId)) {
        this.heavyAttackButton.releasePointerCapture(event.pointerId);
      }
      this.heavyPointerId = null;
      if (this.heavyAttackHeld) {
        this.heavyAttackHeld = false;
        this.heavyAttackReleaseQueued = true;
        this.heavyAttackQueued = true;
      }
    };
    this.heavyAttackButton?.addEventListener(
      'pointerdown',
      this.onHeavyAttackPointerDown,
      { passive: false }
    );
    this.heavyAttackButton?.addEventListener(
      'pointerup',
      this.onHeavyAttackPointerEnd,
      { passive: false }
    );
    this.heavyAttackButton?.addEventListener(
      'pointercancel',
      this.onHeavyAttackPointerEnd,
      { passive: false }
    );

    if (!this.touchZone) return;

    this.onPointerDown = (event) => {
      this.#wakeAudio();
      if (!this.enabled) return;
      if (this.pointerId !== null || event.button > 0) return;
      event.preventDefault();
      this.pointerId = event.pointerId;
      this.pointerOrigin.set(event.clientX, event.clientY);
      const now = Number(this.now()) || 0;
      const tapDistance = this.lastTouchTapPosition.distanceTo(this.pointerOrigin);
      if (
        now - this.lastTouchTapAt < this.doubleTapWindow &&
        tapDistance <= this.doubleTapMaximumDistance
      ) {
        this.sprintRequested = true;
        this.sprintSource = 'touch';
        this.sprintTriggerKey = null;
        this.lastTouchTapAt = -Infinity;
      } else {
        this.lastTouchTapAt = now;
        this.lastTouchTapPosition.copy(this.pointerOrigin);
      }
      this.touchZone.setPointerCapture?.(event.pointerId);
      this.#placeStick(this.touchBase, event.clientX, event.clientY, true);
      this.#placeStick(this.touchKnob, event.clientX, event.clientY, true);
      this.touchAxis.set(0, 0);
    };

    this.onPointerMove = (event) => {
      if (event.pointerId !== this.pointerId) return;
      event.preventDefault();

      const deltaX = event.clientX - this.pointerOrigin.x;
      const deltaY = event.clientY - this.pointerOrigin.y;
      const length = Math.hypot(deltaX, deltaY);
      const scale = length > this.maxStickRadius ? this.maxStickRadius / length : 1;
      const clampedX = deltaX * scale;
      const clampedY = deltaY * scale;

      this.touchAxis.set(
        clampedX / this.maxStickRadius,
        -clampedY / this.maxStickRadius
      );
      this.#placeStick(
        this.touchKnob,
        this.pointerOrigin.x + clampedX,
        this.pointerOrigin.y + clampedY,
        true
      );
    };

    this.onPointerEnd = (event) => {
      if (event.pointerId !== this.pointerId) return;
      event.preventDefault();
      this.#endPointer();
    };

    this.touchZone.addEventListener('pointerdown', this.onPointerDown, { passive: false });
    this.touchZone.addEventListener('pointermove', this.onPointerMove, { passive: false });
    this.touchZone.addEventListener('pointerup', this.onPointerEnd, { passive: false });
    this.touchZone.addEventListener('pointercancel', this.onPointerEnd, { passive: false });
    this.touchZone.addEventListener('lostpointercapture', this.onPointerEnd, { passive: false });
  }

  #wakeAudio() {
    if (!this.audioManager) return;
    void this.audioManager.unlock();
  }

  #registerKeyboardMovementTap(code) {
    const now = Number(this.now()) || 0;
    const previous = this.lastMovementKeyTapAt.get(code) ?? -Infinity;
    this.lastMovementKeyTapAt.set(code, now);
    if (now - previous >= this.doubleTapWindow) return false;
    this.sprintRequested = true;
    this.sprintSource = 'keyboard';
    this.sprintTriggerKey = code;
    this.lastMovementKeyTapAt.set(code, -Infinity);
    return true;
  }

  #placeStick(element, x, y, visible) {
    if (!element) return;
    element.style.left = `${x}px`;
    element.style.top = `${y}px`;
    element.style.display = visible ? 'block' : 'none';
  }

  #endPointer() {
    const pointerId = this.pointerId;
    this.pointerId = null;
    if (pointerId !== null && this.touchZone?.hasPointerCapture?.(pointerId)) {
      this.touchZone.releasePointerCapture(pointerId);
    }
    this.touchAxis.set(0, 0);
    if (this.sprintSource === 'touch') this.cancelSprint('POINTER_RELEASED');
    this.#placeStick(this.touchBase, 0, 0, false);
    this.#placeStick(this.touchKnob, 0, 0, false);
  }

  #readKeyboard() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');

    this.keyboardAxis.set(Number(right) - Number(left), Number(up) - Number(down));
    if (this.keyboardAxis.lengthSq() > 1) this.keyboardAxis.normalize();
  }

  update(delta, movementScale = 1, allowMovement = true) {
    if (!this.enabled) {
      this.velocity.set(0, 0, 0);
      this.targetVelocity.set(0, 0, 0);
      this.isMoving = false;
      this.audioManager?.updateFootsteps?.(delta, { moving: false });
      return;
    }
    this.#readKeyboard();
    this.combinedAxis.copy(this.keyboardAxis).add(this.touchAxis);
    if (this.combinedAxis.lengthSq() > 1) this.combinedAxis.normalize();

    if (!allowMovement) {
      this.velocity.set(0, 0, 0);
      this.targetVelocity.set(0, 0, 0);
      this.isMoving = false;
      this.audioManager?.updateFootsteps?.(delta, { moving: false });
      return;
    }

    this.targetVelocity.set(0, 0, 0);
    this.targetVelocity.addScaledVector(this.screenRight, this.combinedAxis.x);
    this.targetVelocity.addScaledVector(this.screenUp, this.combinedAxis.y);
    if (this.targetVelocity.lengthSq() > 1) this.targetVelocity.normalize();
    const speedMultiplier = this.sprintActive
      ? Math.max(1, this.sprintSpeedMultiplier)
      : 1;
    this.targetVelocity.multiplyScalar(
      this.moveSpeed * speedMultiplier * THREE.MathUtils.clamp(movementScale, 0, 1)
    );

    const hasInput = this.combinedAxis.lengthSq() > 0.0025;
    const response = hasInput ? this.acceleration : this.deceleration;
    const blend = 1 - Math.exp(-response * delta);
    this.velocity.lerp(this.targetVelocity, blend);
    if (!hasInput && this.velocity.lengthSq() < 0.0004) this.velocity.set(0, 0, 0);

    const leadVelocity = this.targetVelocity.lengthSq() > 0.0025
      ? this.targetVelocity
      : this.velocity;
    if (leadVelocity.lengthSq() > 0.0025) {
      this.cameraLeadDirection.copy(leadVelocity).setY(0).normalize();
      const speedRatio = THREE.MathUtils.clamp(
        leadVelocity.length() / Math.max(0.1, this.moveSpeed * speedMultiplier),
        0,
        1
      );
      this.cameraLeadStrength = THREE.MathUtils.lerp(0.58, 1, speedRatio);
    } else {
      const idleBlend = 1 - Math.exp(-Math.max(0, delta) * 4.2);
      this.cameraLeadStrength = THREE.MathUtils.lerp(
        this.cameraLeadStrength,
        0.58,
        idleBlend
      );
    }

    this.target.position.addScaledVector(this.velocity, delta);

    const clampedX = THREE.MathUtils.clamp(this.target.position.x, -this.bounds, this.bounds);
    const clampedZ = THREE.MathUtils.clamp(this.target.position.z, -this.bounds, this.bounds);
    if (clampedX !== this.target.position.x) this.velocity.x = 0;
    if (clampedZ !== this.target.position.z) this.velocity.z = 0;
    this.target.position.x = clampedX;
    this.target.position.z = clampedZ;

    this.isMoving = this.velocity.lengthSq() > 0.01;
    this.audioManager?.updateFootsteps?.(delta, {
      moving: this.isMoving,
      speed: this.velocity.length(),
      maxSpeed: this.moveSpeed * speedMultiplier
    });
  }

  consumeAttack() {
    if (!this.enabled) {
      this.attackQueued = false;
      return false;
    }
    const requested = this.attackQueued;
    this.attackQueued = false;
    return requested;
  }

  consumeDash() {
    if (!this.enabled) {
      this.dashQueued = false;
      return false;
    }
    const requested = this.dashQueued;
    this.dashQueued = false;
    return requested;
  }

  notifyDashActivated() {
    return this.haptics?.light?.() ?? false;
  }

  consumeHeavyAttack() {
    if (!this.enabled) {
      this.heavyAttackQueued = false;
      this.heavyAimStartQueued = false;
      this.heavyAttackReleaseQueued = false;
      return false;
    }
    const requested = this.heavyAttackQueued;
    this.heavyAttackQueued = false;
    if (requested) {
      this.heavyAimStartQueued = false;
      this.heavyAttackReleaseQueued = false;
    }
    return requested;
  }

  consumeHeavyAimStarted() {
    if (!this.enabled) {
      this.heavyAimStartQueued = false;
      return false;
    }
    const requested = this.heavyAimStartQueued;
    this.heavyAimStartQueued = false;
    return requested;
  }

  consumeHeavyAttackReleased() {
    if (!this.enabled) {
      this.heavyAttackReleaseQueued = false;
      this.heavyAttackQueued = false;
      return false;
    }
    const requested = this.heavyAttackReleaseQueued;
    this.heavyAttackReleaseQueued = false;
    this.heavyAttackQueued = false;
    return requested;
  }

  cancelHeavyAim() {
    const wasHeld = this.heavyAttackHeld ||
      this.heavyAimStartQueued ||
      this.heavyAttackReleaseQueued;
    if (
      this.heavyPointerId !== null &&
      this.heavyAttackButton?.hasPointerCapture?.(this.heavyPointerId)
    ) {
      this.heavyAttackButton.releasePointerCapture(this.heavyPointerId);
    }
    this.heavyAttackHeld = false;
    this.heavyAimStartQueued = false;
    this.heavyAttackReleaseQueued = false;
    this.heavyAttackQueued = false;
    this.heavyPointerId = null;
    return wasHeld;
  }

  setSprintActive(active, speedMultiplier = this.sprintSpeedMultiplier) {
    const nextActive = Boolean(active) && this.sprintRequested && this.hasMovementIntent;
    this.sprintActive = nextActive;
    this.sprintSpeedMultiplier = Math.max(1, Number(speedMultiplier) || 1);
    return this.sprintActive;
  }

  cancelSprint(reason = 'CANCELLED') {
    const wasRequested = this.sprintRequested || this.sprintActive;
    this.sprintRequested = false;
    this.sprintActive = false;
    this.sprintSource = null;
    this.sprintTriggerKey = null;
    this.sprintCancelReason = String(reason);
    return wasRequested;
  }

  get wantsSprint() {
    return this.enabled && this.sprintRequested && this.hasMovementIntent;
  }

  get hasMovementIntent() {
    const keyboardMoving = [...this.keys].some((code) => CONTROL_KEYS.has(code));
    return keyboardMoving || this.touchAxis.lengthSq() > 0.0025;
  }

  get isAimingHeavy() {
    return this.enabled && this.heavyAttackHeld;
  }

  getMovementDirection(target = new THREE.Vector3()) {
    target.set(0, 0, 0);
    if (this.combinedAxis.lengthSq() > 0.0025) {
      target.addScaledVector(this.screenRight, this.combinedAxis.x);
      target.addScaledVector(this.screenUp, this.combinedAxis.y);
    } else if (this.velocity.lengthSq() > 0.0025) {
      target.copy(this.velocity);
    }
    target.y = 0;
    if (target.lengthSq() > 1) target.normalize();
    return target;
  }

  getCameraLeadVector(target = new THREE.Vector3()) {
    return target.copy(this.cameraLeadDirection).multiplyScalar(this.cameraLeadStrength);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.cancelHeavyAim();
      this.keys.clear();
      this.keyboardAxis.set(0, 0);
      this.touchAxis.set(0, 0);
      this.combinedAxis.set(0, 0);
      this.velocity.set(0, 0, 0);
      this.targetVelocity.set(0, 0, 0);
      this.attackQueued = false;
      this.dashQueued = false;
      this.heavyAttackQueued = false;
      this.heavyAimStartQueued = false;
      this.heavyAttackReleaseQueued = false;
      this.cancelSprint('CONTROLS_DISABLED');
      this.isMoving = false;
      this.cameraLeadStrength = 0;
      this.audioManager?.updateFootsteps?.(0, { moving: false });
      this.#endPointer();
      if (this.attackButton) this.attackButton.disabled = true;
      if (this.dashButton) this.dashButton.disabled = true;
      if (this.heavyAttackButton) this.heavyAttackButton.disabled = true;
    }
    return this.enabled;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.attackButton?.removeEventListener('pointerdown', this.onAttackPointerDown);
    this.dashButton?.removeEventListener('pointerdown', this.onDashPointerDown);
    this.heavyAttackButton?.removeEventListener('pointerdown', this.onHeavyAttackPointerDown);
    this.heavyAttackButton?.removeEventListener('pointerup', this.onHeavyAttackPointerEnd);
    this.heavyAttackButton?.removeEventListener('pointercancel', this.onHeavyAttackPointerEnd);

    if (this.touchZone) {
      this.touchZone.removeEventListener('pointerdown', this.onPointerDown);
      this.touchZone.removeEventListener('pointermove', this.onPointerMove);
      this.touchZone.removeEventListener('pointerup', this.onPointerEnd);
      this.touchZone.removeEventListener('pointercancel', this.onPointerEnd);
      this.touchZone.removeEventListener('lostpointercapture', this.onPointerEnd);
    }

    this.#endPointer();
    this.audioManager = null;
    this.haptics = null;
  }
}
