import * as THREE from 'three';
import { HEAVY_ACTION_TYPES } from './classes.js';

export const SKILL_IDS = Object.freeze({
  DASH: 'dash',
  PARRY: 'parry',
  HEAVY_CLEAVE: 'heavy_cleave'
});

export const PARRY_SKILL_PRESET = Object.freeze({
  staminaCost: 20,
  duration: 0.40,
  recoveryDuration: 0.18,
  stunDuration: 1.50,
  staminaRegenDelay: 0.55
});

export const PARRY_STATES = Object.freeze({
  READY: 'READY',
  ACTIVE: 'ACTIVE',
  RECOVERY: 'RECOVERY'
});

export const DASH_SKILL_PRESET = Object.freeze({
  staminaCost: 15,
  duration: 0.20,
  speedMultiplier: 2.85,
  recoveryDuration: 0.40,
  staminaRegenDelay: 0.50,
  collisionRadius: 0.28,
  maximumCollisionSubstep: 0.10
});

export const DASH_STATES = Object.freeze({
  READY: 'READY',
  DASHING: 'DASHING',
  RECOVERY: 'RECOVERY'
});

export const HEAVY_CLEAVE_PRESET = Object.freeze({
  staminaCost: 50,
  windupDuration: 0.58,
  strikeDuration: 0.24,
  recoveryDuration: 0.48,
  windupMovementScale: 0.15,
  strikeMovementScale: 0.25,
  recoveryMovementScale: 0.45,
  range: 2.20,
  arcDegrees: 180,
  damageMultiplier: 2.20,
  knockbackMultiplier: 2.50,
  staminaRegenDelay: 0.70
});

export const HEAVY_CLEAVE_STATES = Object.freeze({
  READY: 'READY',
  WINDUP: 'WINDUP',
  STRIKE: 'STRIKE',
  RECOVERY: 'RECOVERY'
});

export class DashSkill {
  constructor(options = {}) {
    if (!options.pawn?.object3d || typeof options.pawn.getForwardVector !== 'function') {
      throw new TypeError('DashSkill geçerli bir Pawn bekler.');
    }
    if (
      !options.controls?.getMovementDirection ||
      typeof options.controls.consumeDash !== 'function'
    ) {
      throw new TypeError('DashSkill yön ve dash girdisi sağlayan Controls bekler.');
    }
    if (
      !options.combat?.trySpendStamina ||
      typeof options.combat.setSkillLocked !== 'function'
    ) {
      throw new TypeError('DashSkill ortak stamina havuzu sağlayan CombatSystem bekler.');
    }
    if (
      !options.playerHealth?.beginDodgeInvulnerability ||
      typeof options.playerHealth.endDodgeInvulnerability !== 'function'
    ) {
      throw new TypeError('DashSkill dodge i-frame destekli PlayerHealthSystem bekler.');
    }
    if (typeof options.collisionWorld?.resolvePawnMovement !== 'function') {
      throw new TypeError('DashSkill duvar/kapı çarpışması sağlayan bir dünya bekler.');
    }

    this.pawn = options.pawn;
    this.controls = options.controls;
    this.combat = options.combat;
    this.playerHealth = options.playerHealth;
    this.collisionWorld = options.collisionWorld;
    this.dashButton = options.dashButton ?? null;
    this.staminaCost = Math.max(1, options.staminaCost ?? DASH_SKILL_PRESET.staminaCost);
    this.duration = Math.max(0.05, options.duration ?? DASH_SKILL_PRESET.duration);
    this.speedMultiplier = Math.max(
      1,
      options.speedMultiplier ?? DASH_SKILL_PRESET.speedMultiplier
    );
    this.recoveryDuration = Math.max(
      0,
      options.recoveryDuration ?? DASH_SKILL_PRESET.recoveryDuration
    );
    this.staminaRegenDelay = Math.max(
      0,
      options.staminaRegenDelay ?? DASH_SKILL_PRESET.staminaRegenDelay
    );
    this.collisionRadius = Math.max(
      0.05,
      options.collisionRadius ?? DASH_SKILL_PRESET.collisionRadius
    );
    this.maximumCollisionSubstep = Math.max(
      0.025,
      options.maximumCollisionSubstep ?? DASH_SKILL_PRESET.maximumCollisionSubstep
    );
    this.baseMoveSpeed = Math.max(0.1, options.baseMoveSpeed ?? this.controls.moveSpeed ?? 2.15);
    this.dashSpeed = this.baseMoveSpeed * this.speedMultiplier;
    this.bounds = Number.isFinite(options.bounds)
      ? Math.max(0.1, options.bounds)
      : Number.isFinite(this.controls.bounds)
        ? Math.max(0.1, this.controls.bounds)
        : Number.POSITIVE_INFINITY;

    this.stateName = DASH_STATES.READY;
    this.dashRemaining = 0;
    this.recoveryRemaining = 0;
    this.finishPending = false;
    this.ignoreEnemyCollisionThisFrame = false;
    this.enabled = options.enabled !== false;
    this.totalDashes = 0;
    this.totalDistance = 0;
    this.lastButtonState = '';
    this.direction = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.previousPosition = new THREE.Vector3();
    this.#syncUi(true);
  }

  tryActivate() {
    if (!this.canDash) {
      this.#syncUi(true);
      return false;
    }

    this.controls.getMovementDirection(this.direction);
    if (this.direction.lengthSq() <= 0.0025) {
      this.pawn.getForwardVector(this.direction);
    }
    this.direction.y = 0;
    if (this.direction.lengthSq() <= 1e-6) this.direction.set(0, 0, -1);
    this.direction.normalize();

    const spent = this.combat.trySpendStamina(this.staminaCost, {
      regenDelay: this.staminaRegenDelay
    });
    if (!spent) {
      this.#syncUi(true);
      return false;
    }

    this.stateName = DASH_STATES.DASHING;
    this.dashRemaining = this.duration;
    this.recoveryRemaining = 0;
    this.finishPending = false;
    this.ignoreEnemyCollisionThisFrame = true;
    this.velocity.copy(this.direction).multiplyScalar(this.dashSpeed);
    this.totalDashes += 1;
    this.combat.setSkillLocked(true);
    this.playerHealth.beginDodgeInvulnerability(this.duration);
    this.pawn.startDash?.(this.direction, this.duration);
    this.#syncUi(true);
    return true;
  }

  update(delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    this.ignoreEnemyCollisionThisFrame = false;

    if (!this.enabled) {
      this.#syncUi();
      return;
    }

    if (this.stateName === DASH_STATES.DASHING) {
      this.ignoreEnemyCollisionThisFrame = true;
      const movementTime = Math.min(safeDelta, this.dashRemaining);
      const movedDistance = this.#moveWithCollisionSubsteps(movementTime);
      this.totalDistance += movedDistance;
      this.dashRemaining = Math.max(0, this.dashRemaining - movementTime);
      if (
        (movementTime > 0 && movedDistance <= 1e-5) ||
        this.dashRemaining <= 1e-5
      ) {
        this.finishPending = true;
      }
    } else if (this.stateName === DASH_STATES.RECOVERY) {
      this.recoveryRemaining = Math.max(0, this.recoveryRemaining - safeDelta);
      if (this.recoveryRemaining <= 1e-5) {
        this.stateName = DASH_STATES.READY;
      }
    }

    this.#syncUi();
  }

  finishFrame() {
    if (!this.finishPending || this.stateName !== DASH_STATES.DASHING) return false;
    this.finishPending = false;
    this.stateName = DASH_STATES.RECOVERY;
    this.dashRemaining = 0;
    this.recoveryRemaining = this.recoveryDuration;
    this.velocity.set(0, 0, 0);
    this.combat.setSkillLocked(false);
    this.playerHealth.endDodgeInvulnerability();
    this.pawn.cancelDash?.();
    this.#syncUi(true);
    return true;
  }

  #moveWithCollisionSubsteps(duration) {
    const requestedDistance = this.dashSpeed * Math.max(0, duration);
    if (requestedDistance <= 1e-7) return 0;
    const stepCount = Math.max(
      1,
      Math.ceil(requestedDistance / this.maximumCollisionSubstep)
    );
    const stepDistance = requestedDistance / stepCount;
    let movedDistance = 0;

    for (let step = 0; step < stepCount; step += 1) {
      this.previousPosition.copy(this.pawn.object3d.position);
      this.pawn.object3d.position.addScaledVector(this.direction, stepDistance);
      this.pawn.object3d.position.x = THREE.MathUtils.clamp(
        this.pawn.object3d.position.x,
        -this.bounds,
        this.bounds
      );
      this.pawn.object3d.position.z = THREE.MathUtils.clamp(
        this.pawn.object3d.position.z,
        -this.bounds,
        this.bounds
      );
      this.collisionWorld.resolvePawnMovement(
        this.previousPosition,
        this.pawn.object3d.position,
        this.collisionRadius,
        null
      );
      movedDistance += this.pawn.object3d.position.distanceTo(this.previousPosition);
    }
    return movedDistance;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.#cancelImmediately();
    this.#syncUi(true);
    return this.enabled;
  }

  #cancelImmediately() {
    this.finishPending = false;
    this.stateName = DASH_STATES.READY;
    this.dashRemaining = 0;
    this.recoveryRemaining = 0;
    this.ignoreEnemyCollisionThisFrame = false;
    this.velocity.set(0, 0, 0);
    this.combat.setSkillLocked(false);
    this.playerHealth.endDodgeInvulnerability();
    this.pawn.cancelDash?.();
  }

  #syncUi(force = false) {
    const buttonState = !this.enabled || this.playerHealth.isDead || !this.combat.enabled
      ? 'LOCKED'
      : this.stateName === DASH_STATES.DASHING
        ? 'DASHING'
        : this.stateName === DASH_STATES.RECOVERY
          ? 'RECOVERY'
          : this.combat.recoveryLocked
            ? 'RECOVERY'
            : this.combat.attackActive || this.pawn.isAttacking || this.combat.skillLocked
              ? 'ATTACKING'
              : this.combat.stamina < this.staminaCost
                ? 'EXHAUSTED'
                : 'READY';
    if (!force && buttonState === this.lastButtonState) return;
    if (this.dashButton) {
      this.dashButton.disabled = buttonState !== 'READY';
      this.dashButton.dataset.state = buttonState;
      this.dashButton.textContent = buttonState === 'RECOVERY' ? 'TOPARLAN' : 'KAÇIN';
    }
    this.lastButtonState = buttonState;
  }

  get canDash() {
    return this.enabled &&
      this.stateName === DASH_STATES.READY &&
      !this.finishPending &&
      !this.playerHealth.isDead &&
      this.combat.enabled &&
      !this.combat.recoveryLocked &&
      !this.combat.skillLocked &&
      !this.combat.attackActive &&
      !this.pawn.isAttacking &&
      !this.pawn.isDashing &&
      this.combat.stamina >= this.staminaCost;
  }

  get isDashing() {
    return this.stateName === DASH_STATES.DASHING;
  }

  get ignoresEnemyCollision() {
    return this.ignoreEnemyCollisionThisFrame;
  }

  get state() {
    return Object.freeze({
      id: SKILL_IDS.DASH,
      state: this.stateName,
      enabled: this.enabled,
      canDash: this.canDash,
      isDashing: this.isDashing,
      ignoresEnemyCollision: this.ignoresEnemyCollision,
      staminaCost: this.staminaCost,
      duration: this.duration,
      dashSpeed: this.dashSpeed,
      dashRemaining: this.dashRemaining,
      recoveryRemaining: this.recoveryRemaining,
      totalDashes: this.totalDashes,
      totalDistance: this.totalDistance,
      direction: this.direction.clone()
    });
  }

  dispose() {
    this.setEnabled(false);
    if (this.dashButton) {
      this.dashButton.hidden = true;
      this.dashButton.disabled = true;
    }
  }
}

export class ParrySkill {
  constructor(options = {}) {
    if (!options.pawn?.object3d || typeof options.pawn.startParry !== 'function') {
      throw new TypeError('ParrySkill kalkan pozu destekli bir Pawn bekler.');
    }
    if (!options.combat?.trySpendStamina || typeof options.combat.stunEnemy !== 'function') {
      throw new TypeError('ParrySkill stamina ve sersemletme destekli CombatSystem bekler.');
    }
    if (typeof options.playerHealth?.setDamageInterceptor !== 'function') {
      throw new TypeError('ParrySkill hasar önleme destekli PlayerHealthSystem bekler.');
    }
    this.pawn = options.pawn;
    this.combat = options.combat;
    this.playerHealth = options.playerHealth;
    this.dashButton = options.dashButton ?? null;
    this.audioManager = options.audioManager?.playParryClang ? options.audioManager : null;
    this.haptics = options.haptics?.medium ? options.haptics : null;
    this.onParry = typeof options.onParry === 'function' ? options.onParry : null;
    this.staminaCost = Math.max(1, Number(options.staminaCost) || PARRY_SKILL_PRESET.staminaCost);
    this.duration = Math.max(0.08, Number(options.duration) || PARRY_SKILL_PRESET.duration);
    this.recoveryDuration = Math.max(
      0,
      Number(options.recoveryDuration ?? PARRY_SKILL_PRESET.recoveryDuration) || 0
    );
    this.stunDuration = Math.max(0, Number(options.stunDuration) || PARRY_SKILL_PRESET.stunDuration);
    this.staminaRegenDelay = Math.max(
      0,
      Number(options.staminaRegenDelay ?? PARRY_SKILL_PRESET.staminaRegenDelay) || 0
    );
    this.stateName = PARRY_STATES.READY;
    this.activeRemaining = 0;
    this.recoveryRemaining = 0;
    this.enabled = options.enabled !== false;
    this.totalParries = 0;
    this.totalBlocks = 0;
    this.lastButtonState = '';
    this.velocity = new THREE.Vector3();
    this.object3d = new THREE.Group();
    this.object3d.name = 'procedural-parry-white-sparks';
    this.sparkTransform = new THREE.Object3D();
    this.sparkParticles = Array.from({ length: 10 }, () => ({
      active: false,
      elapsed: 0,
      duration: 0.26,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3()
    }));
    const sparkGeometry = new THREE.SphereGeometry(0.035, 5, 3);
    const sparkMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.sparkMesh = new THREE.InstancedMesh(
      sparkGeometry,
      sparkMaterial,
      this.sparkParticles.length
    );
    this.sparkMesh.name = 'instanced-parry-sparks';
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.renderOrder = 9;
    this.object3d.add(this.sparkMesh);
    this.#writeSparks();
    this.playerHealth.setDamageInterceptor((event) => this.#interceptDamage(event));
    this.#syncUi(true);
  }

  tryActivate() {
    if (!this.canParry) {
      this.#syncUi(true);
      return false;
    }
    const started = this.pawn.startParry(this.duration);
    if (!started) return false;
    const spent = this.combat.trySpendStamina(this.staminaCost, {
      regenDelay: this.staminaRegenDelay
    });
    if (!spent) {
      this.pawn.cancelParry?.();
      this.#syncUi(true);
      return false;
    }
    this.stateName = PARRY_STATES.ACTIVE;
    this.activeRemaining = this.duration;
    this.recoveryRemaining = 0;
    this.totalParries += 1;
    this.combat.setSkillLocked(true);
    this.#syncUi(true);
    return true;
  }

  #interceptDamage(event) {
    if (!this.enabled || this.stateName !== PARRY_STATES.ACTIVE || this.activeRemaining <= 0) {
      return null;
    }
    const sourceIndex = Number.isInteger(event?.sourceIndex) ? event.sourceIndex : -1;
    const stunResult = sourceIndex >= 0
      ? this.combat.stunEnemy(sourceIndex, this.stunDuration)
      : Object.freeze({ applied: false, reason: 'IMMUNE_OR_UNKNOWN_SOURCE' });
    this.totalBlocks += 1;
    this.audioManager?.playParryClang({ intensity: 1.15 });
    this.haptics?.medium?.();
    this.#burstSparks();
    const result = Object.freeze({
      blocked: true,
      parried: true,
      reason: 'PARRIED',
      sourceIndex,
      stunApplied: stunResult.applied === true,
      stunDuration: stunResult.applied ? this.stunDuration : 0,
      blockedDamage: Math.max(0, Number(event?.amount) || 0)
    });
    try {
      this.onParry?.(result);
    } catch (error) {
      console.error('Parry geri bildirimi işlenemedi.', error);
    }
    return result;
  }

  #burstSparks() {
    const origin = new THREE.Vector3();
    this.pawn.object3d.getWorldPosition(origin);
    origin.y += 1.12;
    for (let index = 0; index < this.sparkParticles.length; index += 1) {
      const particle = this.sparkParticles[index];
      const angle = (index / this.sparkParticles.length) * Math.PI * 2 + (index % 3) * 0.19;
      const speed = 1.45 + (index % 4) * 0.21;
      particle.active = true;
      particle.elapsed = 0;
      particle.position.copy(origin);
      particle.velocity.set(
        Math.cos(angle) * speed,
        1.10 + (index % 3) * 0.34,
        Math.sin(angle) * speed
      );
    }
    this.#writeSparks();
  }

  #updateSparks(delta) {
    for (const particle of this.sparkParticles) {
      if (!particle.active) continue;
      particle.elapsed += delta;
      if (particle.elapsed >= particle.duration) {
        particle.active = false;
        continue;
      }
      particle.velocity.y -= 5.2 * delta;
      particle.position.addScaledVector(particle.velocity, delta);
    }
    this.#writeSparks();
  }

  #writeSparks() {
    for (let index = 0; index < this.sparkParticles.length; index += 1) {
      const particle = this.sparkParticles[index];
      if (!particle.active) {
        this.sparkTransform.position.set(0, -1000 - index, 0);
        this.sparkTransform.scale.setScalar(0.001);
      } else {
        const fade = 1 - THREE.MathUtils.clamp(particle.elapsed / particle.duration, 0, 1);
        this.sparkTransform.position.copy(particle.position);
        this.sparkTransform.scale.setScalar(0.62 + fade * 0.72);
      }
      this.sparkTransform.rotation.set(0, 0, 0);
      this.sparkTransform.updateMatrix();
      this.sparkMesh.setMatrixAt(index, this.sparkTransform.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
  }

  update(delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    this.#updateSparks(safeDelta);
    if (!this.enabled) return;
    if (this.stateName === PARRY_STATES.ACTIVE) {
      this.activeRemaining = Math.max(0, this.activeRemaining - safeDelta);
      if (this.activeRemaining <= 1e-5) {
        this.stateName = PARRY_STATES.RECOVERY;
        this.recoveryRemaining = this.recoveryDuration;
        this.combat.setSkillLocked(false);
        this.pawn.cancelParry?.();
      }
    } else if (this.stateName === PARRY_STATES.RECOVERY) {
      this.recoveryRemaining = Math.max(0, this.recoveryRemaining - safeDelta);
      if (this.recoveryRemaining <= 1e-5) this.stateName = PARRY_STATES.READY;
    }
    this.#syncUi();
  }

  finishFrame() {
    return false;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stateName = PARRY_STATES.READY;
      this.activeRemaining = 0;
      this.recoveryRemaining = 0;
      this.combat.setSkillLocked(false);
      this.pawn.cancelParry?.();
    }
    this.#syncUi(true);
    return this.enabled;
  }

  #syncUi(force = false) {
    const buttonState = !this.enabled || this.playerHealth.isDead || !this.combat.enabled
      ? 'LOCKED'
      : this.stateName === PARRY_STATES.ACTIVE
        ? 'PARRYING'
        : this.stateName === PARRY_STATES.RECOVERY
          ? 'RECOVERY'
          : this.combat.recoveryLocked
            ? 'RECOVERY'
            : this.combat.attackActive || this.combat.skillLocked || this.pawn.isAttacking
              ? 'ACTION_LOCKED'
              : this.combat.stamina < this.staminaCost
                ? 'EXHAUSTED'
                : 'READY';
    if (!force && buttonState === this.lastButtonState) return;
    if (this.dashButton) {
      this.dashButton.disabled = buttonState !== 'READY';
      this.dashButton.dataset.state = buttonState;
      this.dashButton.dataset.mobilityAction = 'parry';
      this.dashButton.textContent = buttonState === 'PARRYING'
        ? 'KALKAN'
        : buttonState === 'RECOVERY'
          ? 'TOPARLAN'
          : 'SİPER';
    }
    this.lastButtonState = buttonState;
  }

  get canParry() {
    return this.enabled &&
      this.stateName === PARRY_STATES.READY &&
      !this.playerHealth.isDead &&
      this.combat.enabled &&
      !this.combat.recoveryLocked &&
      !this.combat.skillLocked &&
      !this.combat.attackActive &&
      !this.pawn.isAttacking &&
      !this.pawn.isHeavyAttacking &&
      this.combat.stamina >= this.staminaCost;
  }

  get isDashing() {
    return false;
  }

  get ignoresEnemyCollision() {
    return false;
  }

  get movementScale() {
    return this.stateName === PARRY_STATES.ACTIVE ? 0.18 : 1;
  }

  get state() {
    return Object.freeze({
      id: SKILL_IDS.PARRY,
      state: this.stateName,
      enabled: this.enabled,
      canParry: this.canParry,
      isDashing: false,
      ignoresEnemyCollision: false,
      movementScale: this.movementScale,
      staminaCost: this.staminaCost,
      activeRemaining: this.activeRemaining,
      recoveryRemaining: this.recoveryRemaining,
      stunDuration: this.stunDuration,
      totalParries: this.totalParries,
      totalBlocks: this.totalBlocks
    });
  }

  dispose() {
    this.setEnabled(false);
    this.playerHealth.setDamageInterceptor(null);
    if (this.dashButton) {
      this.dashButton.hidden = true;
      this.dashButton.disabled = true;
      delete this.dashButton.dataset.mobilityAction;
    }
  }
}

export class HeavyCleaveSkill {
  constructor(options = {}) {
    const actionMode = Object.values(HEAVY_ACTION_TYPES).includes(options.actionMode)
      ? options.actionMode
      : HEAVY_ACTION_TYPES.CLEAVE;
    if (!options.pawn?.object3d || typeof options.pawn.getForwardVector !== 'function') {
      throw new TypeError('HeavyCleaveSkill geçerli bir Pawn bekler.');
    }
    if (typeof options.controls?.consumeHeavyAttack !== 'function') {
      throw new TypeError('HeavyCleaveSkill ağır saldırı girdisi sağlayan Controls bekler.');
    }
    if (
      typeof options.combat?.trySpendStamina !== 'function' ||
      typeof options.combat.setSkillLocked !== 'function' ||
      (actionMode === HEAVY_ACTION_TYPES.CLEAVE &&
        typeof options.combat.performHeavyCleave !== 'function') ||
      (actionMode === HEAVY_ACTION_TYPES.WHIP_PULL &&
        typeof options.combat.performWhipPull !== 'function') ||
      (actionMode === HEAVY_ACTION_TYPES.SPARK_PROJECTILE &&
        typeof options.combat.fireMagicProjectile !== 'function') ||
      (actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR &&
        typeof options.combat.fireMagicProjectile !== 'function')
    ) {
      throw new TypeError('HeavyCleaveSkill AoE ve stamina destekli CombatSystem bekler.');
    }
    if (
      !options.playerHealth ||
      typeof options.playerHealth.isInvulnerable !== 'boolean' ||
      (actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR &&
        typeof options.playerHealth.sacrificeHealth !== 'function')
    ) {
      throw new TypeError('HeavyCleaveSkill i-frame durumu sağlayan PlayerHealthSystem bekler.');
    }

    this.pawn = options.pawn;
    this.controls = options.controls;
    this.combat = options.combat;
    this.playerHealth = options.playerHealth;
    this.dashSkill = options.dashSkill ?? null;
    this.heavyAttackButton = options.heavyAttackButton ?? null;
    this.onImpact = typeof options.onImpact === 'function' ? options.onImpact : null;
    this.actionMode = actionMode;
    this.staminaCost = Math.max(
      0,
      Number(options.staminaCost ?? HEAVY_CLEAVE_PRESET.staminaCost) || 0
    );
    this.windupDuration = Math.max(
      0.10,
      Number(options.windupDuration ?? HEAVY_CLEAVE_PRESET.windupDuration) || 0.58
    );
    this.strikeDuration = Math.max(
      0.08,
      Number(options.strikeDuration ?? HEAVY_CLEAVE_PRESET.strikeDuration) || 0.24
    );
    this.recoveryDuration = Math.max(
      0,
      Number(options.recoveryDuration ?? HEAVY_CLEAVE_PRESET.recoveryDuration) || 0
    );
    this.windupMovementScale = THREE.MathUtils.clamp(
      Number(options.windupMovementScale ?? HEAVY_CLEAVE_PRESET.windupMovementScale) || 0,
      0,
      1
    );
    this.strikeMovementScale = THREE.MathUtils.clamp(
      Number(options.strikeMovementScale ?? HEAVY_CLEAVE_PRESET.strikeMovementScale) || 0,
      0,
      1
    );
    this.recoveryMovementScale = THREE.MathUtils.clamp(
      Number(options.recoveryMovementScale ?? HEAVY_CLEAVE_PRESET.recoveryMovementScale) || 0,
      0,
      1
    );
    this.range = Math.max(0.1, Number(options.range ?? HEAVY_CLEAVE_PRESET.range) || 2.20);
    this.arcDegrees = THREE.MathUtils.clamp(
      Number(
        options.arcDegrees ??
          (actionMode === HEAVY_ACTION_TYPES.WHIP_PULL
            ? 24
            : HEAVY_CLEAVE_PRESET.arcDegrees)
      ) || 24,
      1,
      360
    );
    this.damageMultiplier = Math.max(
      0.1,
      Number(
        options.damageMultiplier ??
          (actionMode === HEAVY_ACTION_TYPES.WHIP_PULL
            ? 1
            : HEAVY_CLEAVE_PRESET.damageMultiplier)
      ) || 1
    );
    this.knockbackMultiplier = Math.max(
      0,
      Number(options.knockbackMultiplier ?? HEAVY_CLEAVE_PRESET.knockbackMultiplier) || 2.50
    );
    this.staminaRegenDelay = Math.max(
      0,
      Number(options.staminaRegenDelay ?? HEAVY_CLEAVE_PRESET.staminaRegenDelay) || 0
    );
    this.projectileDamage = Math.max(1, Number(options.projectileDamage) || 28);
    this.projectileSpeed = Math.max(0.1, Number(options.projectileSpeed) || 7.5);
    this.projectileLifetime = Math.max(0.10, Number(options.projectileLifetime) || 2.25);
    this.projectileRadius = Math.max(0.04, Number(options.projectileRadius) || 0.13);
    this.projectileAoeRadius = Math.max(0, Number(options.projectileAoeRadius) || 0);
    this.projectileAoeDamage = Math.max(0, Number(options.projectileAoeDamage) || 0);
    this.projectilePiercing = options.projectilePiercing === true;
    this.healthCost = Math.max(0, Number(options.healthCost) || 0);
    this.pullDistance = Math.max(0, Number(options.pullDistance) || 0);
    this.projectileSpreadDegrees = 0;

    this.stateName = HEAVY_CLEAVE_STATES.READY;
    this.actionElapsed = 0;
    this.impactResolved = false;
    this.enabled = options.enabled !== false;
    this.totalUses = 0;
    this.totalTargetsHit = 0;
    this.totalKills = 0;
    this.lastResult = Object.freeze({ hits: 0, kills: 0, damage: 0 });
    this.lastButtonState = '';
    this.#syncUi(true);
  }

  tryActivate(options = {}) {
    if (!this.canHeavyCleave) {
      this.#syncUi(true);
      return false;
    }

    const started = this.pawn.startHeavyCleave?.({
      windupDuration: this.windupDuration,
      strikeDuration: this.strikeDuration,
      recoveryDuration: this.recoveryDuration,
      range: this.range,
      actionMode: this.actionMode
    });
    if (!started) {
      this.#syncUi(true);
      return false;
    }

    if (this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR) {
      const sacrifice = this.playerHealth.sacrificeHealth(
        this.healthCost,
        'BLOOD_SPEAR_SACRIFICE'
      );
      if (!sacrifice.applied) {
        this.pawn.cancelHeavyCleave?.();
        this.#syncUi(true);
        return false;
      }
    } else if (this.staminaCost > 0) {
      const spent = this.combat.trySpendStamina(this.staminaCost, {
        regenDelay: this.staminaRegenDelay
      });
      if (!spent) {
        this.pawn.cancelHeavyCleave?.();
        this.#syncUi(true);
        return false;
      }
    }

    this.stateName = HEAVY_CLEAVE_STATES.WINDUP;
    this.projectileSpreadDegrees = THREE.MathUtils.clamp(
      Number(options.spreadDegrees) || 0,
      0,
      90
    );
    this.actionElapsed = 0;
    this.impactResolved = false;
    this.totalUses += 1;
    this.combat.setSkillLocked(true);
    this.#syncUi(true);
    return true;
  }

  update(delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    if (!this.enabled || this.stateName === HEAVY_CLEAVE_STATES.READY) {
      this.#syncUi();
      return;
    }

    this.actionElapsed += safeDelta;
    const strikeEnd = this.windupDuration + this.strikeDuration;
    const actionEnd = strikeEnd + this.recoveryDuration;

    if (!this.impactResolved && this.actionElapsed >= this.windupDuration) {
      this.impactResolved = true;
      this.stateName = HEAVY_CLEAVE_STATES.STRIKE;
      const projectileMode = this.actionMode === HEAVY_ACTION_TYPES.SPARK_PROJECTILE ||
        this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR;
      if (projectileMode) {
        const bloodSpear = this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR;
        const launchResult = this.combat.fireMagicProjectile({
          damage: this.projectileDamage,
          speed: this.projectileSpeed,
          lifetime: this.projectileLifetime,
          radius: this.projectileRadius,
          aoeRadius: this.projectileAoeRadius,
          aoeDamage: this.projectileAoeDamage,
          spreadDegrees: this.projectileSpreadDegrees,
          piercing: bloodSpear || this.projectilePiercing,
          surfaceColor: bloodSpear ? 0xff203d : 0xafa4ff,
          glowColor: bloodSpear ? 0xb50022 : 0x6f83ff,
          onResolved: (event) => {
            const directHits = Math.max(
              event.hit ? 1 : 0,
              Math.floor(Number(event.hits) || 0)
            );
            const directKills = Math.max(
              event.primaryKilled ? 1 : 0,
              Math.floor(Number(event.kills) || 0)
            );
            const resolvedResult = Object.freeze({
              hits: directHits + (event.aoeHits ?? 0),
              kills: directKills + (event.aoeKills ?? 0),
              damage: event.damage + (event.aoeDamage ?? 0),
              aoeHits: event.aoeHits ?? 0,
              aoeKills: event.aoeKills ?? 0,
              projectile: true,
              piercing: bloodSpear || this.projectilePiercing,
              reason: event.reason
            });
            this.lastResult = resolvedResult;
            this.totalTargetsHit += resolvedResult.hits;
            this.totalKills += resolvedResult.kills;
            if (resolvedResult.hits > 0 && this.onImpact) {
              try {
                this.onImpact(resolvedResult);
              } catch (error) {
                console.error('Mermi geri bildirimi işlenemedi.', error);
              }
            }
          }
        });
        this.lastResult = Object.freeze({
          hits: 0,
          kills: 0,
          damage: this.projectileDamage,
          projectile: true,
          piercing: bloodSpear || this.projectilePiercing,
          launched: launchResult.launched,
          reason: launchResult.reason ?? 'LAUNCHED'
        });
      } else if (this.actionMode === HEAVY_ACTION_TYPES.WHIP_PULL) {
        this.lastResult = this.combat.performWhipPull({
          range: this.range,
          arcDegrees: this.arcDegrees,
          pullDistance: this.pullDistance,
          damageMultiplier: this.damageMultiplier
        });
        this.totalTargetsHit += this.lastResult.hits;
        this.totalKills += this.lastResult.kills;
        if (this.lastResult.hits > 0 && this.onImpact) {
          try {
            this.onImpact(this.lastResult);
          } catch (error) {
            console.error('Kırbaç geri bildirimi işlenemedi.', error);
          }
        }
      } else {
        this.lastResult = this.combat.performHeavyCleave({
          range: this.range,
          arcDegrees: this.arcDegrees,
          damageMultiplier: this.damageMultiplier,
          knockbackMultiplier: this.knockbackMultiplier
        });
        this.totalTargetsHit += this.lastResult.hits;
        this.totalKills += this.lastResult.kills;
        if (this.onImpact) {
          try {
            this.onImpact(this.lastResult);
          } catch (error) {
            console.error('Ağır saldırı geri bildirimi işlenemedi.', error);
          }
        }
      }
    }

    if (this.actionElapsed >= actionEnd) {
      this.#finishAction();
    } else if (this.actionElapsed >= strikeEnd) {
      this.stateName = HEAVY_CLEAVE_STATES.RECOVERY;
    } else if (this.actionElapsed >= this.windupDuration) {
      this.stateName = HEAVY_CLEAVE_STATES.STRIKE;
    }

    this.#syncUi();
  }

  #finishAction() {
    this.stateName = HEAVY_CLEAVE_STATES.READY;
    this.actionElapsed = 0;
    this.impactResolved = false;
    this.projectileSpreadDegrees = 0;
    this.combat.setSkillLocked(false);
    this.pawn.cancelHeavyCleave?.();
    this.#syncUi(true);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.#cancelImmediately();
    this.#syncUi(true);
    return this.enabled;
  }

  #cancelImmediately() {
    this.stateName = HEAVY_CLEAVE_STATES.READY;
    this.actionElapsed = 0;
    this.impactResolved = false;
    this.projectileSpreadDegrees = 0;
    this.combat.setSkillLocked(false);
    this.pawn.cancelHeavyCleave?.();
  }

  #syncUi(force = false) {
    const buttonState = !this.enabled || this.playerHealth.isDead || !this.combat.enabled
      ? 'LOCKED'
      : this.stateName === HEAVY_CLEAVE_STATES.WINDUP
        ? 'WINDUP'
        : this.stateName === HEAVY_CLEAVE_STATES.STRIKE
          ? 'STRIKE'
          : this.stateName === HEAVY_CLEAVE_STATES.RECOVERY
            ? 'RECOVERY'
            : this.playerHealth.isInvulnerable || this.dashSkill?.isDashing
              ? 'IFRAME_LOCKED'
              : this.combat.recoveryLocked
                ? 'RECOVERY'
                : this.combat.attackActive || this.pawn.isAttacking || this.combat.skillLocked
                  ? 'ACTION_LOCKED'
                  : this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR &&
                      this.playerHealth.health <= this.healthCost
                    ? 'INSUFFICIENT_HEALTH'
                    : this.combat.stamina < this.staminaCost
                      ? 'EXHAUSTED'
                      : 'READY';
    if (!force && buttonState === this.lastButtonState) return;
    if (this.heavyAttackButton) {
      this.heavyAttackButton.disabled = buttonState !== 'READY';
      this.heavyAttackButton.dataset.state = buttonState;
      this.heavyAttackButton.dataset.actionMode = this.actionMode;
      const sparkMode = this.actionMode === HEAVY_ACTION_TYPES.SPARK_PROJECTILE;
      const whipMode = this.actionMode === HEAVY_ACTION_TYPES.WHIP_PULL;
      const bloodMode = this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR;
      this.heavyAttackButton.textContent = buttonState === 'WINDUP'
        ? bloodMode ? 'KAN ÇAĞIR' : sparkMode ? 'ODAK' : whipMode ? 'KAVRA' : 'ŞARJ'
        : buttonState === 'STRIKE'
          ? bloodMode ? 'DEL' : sparkMode ? 'FIRLAT' : whipMode ? 'ÇEK' : 'SAVUR'
          : buttonState === 'RECOVERY'
            ? (sparkMode || bloodMode) ? 'SÖN' : 'TOPARLAN'
            : bloodMode ? 'KAN MIZRAĞI' : sparkMode ? 'KIVILCIM' :
              whipMode ? 'KAVRAMA' : 'AĞIR SALDIRI';
    }
    this.lastButtonState = buttonState;
  }

  get canHeavyCleave() {
    return this.enabled &&
      this.stateName === HEAVY_CLEAVE_STATES.READY &&
      !this.playerHealth.isDead &&
      !this.playerHealth.isInvulnerable &&
      !this.dashSkill?.isDashing &&
      this.combat.enabled &&
      !this.combat.recoveryLocked &&
      !this.combat.skillLocked &&
      !this.combat.attackActive &&
      !this.pawn.isAttacking &&
      !this.pawn.isDashing &&
      !this.pawn.isHeavyAttacking &&
      (this.actionMode === HEAVY_ACTION_TYPES.BLOOD_SPEAR
        ? this.playerHealth.health > this.healthCost
        : this.combat.stamina >= this.staminaCost);
  }

  get isBusy() {
    return this.stateName !== HEAVY_CLEAVE_STATES.READY;
  }

  get movementScale() {
    if (this.stateName === HEAVY_CLEAVE_STATES.WINDUP) return this.windupMovementScale;
    if (this.stateName === HEAVY_CLEAVE_STATES.STRIKE) return this.strikeMovementScale;
    if (this.stateName === HEAVY_CLEAVE_STATES.RECOVERY) return this.recoveryMovementScale;
    return 1;
  }

  get state() {
    return Object.freeze({
      id: SKILL_IDS.HEAVY_CLEAVE,
      actionMode: this.actionMode,
      state: this.stateName,
      enabled: this.enabled,
      canHeavyCleave: this.canHeavyCleave,
      isBusy: this.isBusy,
      staminaCost: this.staminaCost,
      healthCost: this.healthCost,
      windupDuration: this.windupDuration,
      strikeDuration: this.strikeDuration,
      recoveryDuration: this.recoveryDuration,
      movementScale: this.movementScale,
      range: this.range,
      arcDegrees: this.arcDegrees,
      damageMultiplier: this.damageMultiplier,
      projectileDamage: this.projectileDamage,
      projectileSpeed: this.projectileSpeed,
      projectileAoeRadius: this.projectileAoeRadius,
      projectileAoeDamage: this.projectileAoeDamage,
      projectilePiercing: this.projectilePiercing,
      projectileSpreadDegrees: this.projectileSpreadDegrees,
      pullDistance: this.pullDistance,
      knockbackMultiplier: this.knockbackMultiplier,
      actionElapsed: this.actionElapsed,
      totalUses: this.totalUses,
      totalTargetsHit: this.totalTargetsHit,
      totalKills: this.totalKills,
      lastResult: this.lastResult
    });
  }

  dispose() {
    this.setEnabled(false);
    if (this.heavyAttackButton) {
      this.heavyAttackButton.hidden = true;
      this.heavyAttackButton.disabled = true;
    }
  }
}
