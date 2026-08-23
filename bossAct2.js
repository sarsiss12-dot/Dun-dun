import * as THREE from 'three';
import { ForestHazardField } from './ai.js';
import { createInkMesh } from './renderEngine.js';

export const CORRUPTED_ANCIENT_PRESET = Object.freeze({
  name: 'LANETLİ KADİM',
  maxHp: 600,
  phaseTwoThreshold: 0.50,
  moveSpeed: 0.18,
  radius: 1.28,
  rootDamage: 35,
  rootRadius: 1.22,
  rootWindup: 1.20,
  rootStunDuration: 0.75,
  rootRecovery: 0.72,
  rootCooldown: 2.55,
  novaProjectileCount: 8,
  novaWindup: 0.72,
  novaRecovery: 0.80,
  novaInterval: 9,
  novaRange: 6.4,
  poisonPuddleDuration: 3,
  poisonPuddleDamagePerSecond: 5,
  rewardAshes: 250
});

const BOSS_SOURCE_INDEX = -8002;

function safeInvoke(callback, payload, label) {
  if (typeof callback !== 'function') return;
  try {
    callback(payload);
  } catch (error) {
    console.error(`${label} geri bildirimi işlenemedi.`, error);
  }
}

function makeBarkMaterial(color, emissive = 0x000000) {
  const material = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: emissive === 0x000000 ? 0 : 1.5,
    roughness: emissive === 0x000000 ? 0.96 : 0.58,
    metalness: 0.02,
    flatShading: true
  });
  material.userData.baseEmissive = emissive;
  material.userData.baseEmissiveIntensity = material.emissiveIntensity;
  return material;
}

export class CorruptedAncientBoss {
  constructor(options = {}) {
    if (!options.pawn?.object3d || typeof options.pawn.getForwardVector !== 'function') {
      throw new TypeError('CorruptedAncientBoss geçerli bir Pawn örneği bekler.');
    }
    if (!options.dungeon || typeof options.dungeon.isCircleBlocked !== 'function') {
      throw new TypeError('CorruptedAncientBoss geçerli bir zindan dünyası bekler.');
    }

    this.pawn = options.pawn;
    this.dungeon = options.dungeon;
    this.playerHealth = options.playerHealth ?? null;
    this.haptics = options.haptics?.heavy ? options.haptics : null;
    this.onHealthChanged = options.onHealthChanged ?? null;
    this.onPhaseChanged = options.onPhaseChanged ?? null;
    this.onAttackImpact = options.onAttackImpact ?? null;
    this.onDeath = options.onDeath ?? null;
    this.onActivated = options.onActivated ?? null;
    this.maxHp = CORRUPTED_ANCIENT_PRESET.maxHp;
    this.hp = this.maxHp;
    this.radius = CORRUPTED_ANCIENT_PRESET.radius;
    this.moveSpeed = CORRUPTED_ANCIENT_PRESET.moveSpeed;
    this.active = false;
    this.enabled = true;
    this.alive = true;
    this.dying = false;
    this.defeated = false;
    this.phase = 1;
    this.mode = 'DORMANT';
    this.stateElapsed = 0;
    this.attackCooldownRemaining = 0;
    this.attackResolved = false;
    this.novaCooldownRemaining = Number.POSITIVE_INFINITY;
    this.novaCastCount = 0;
    this.rootImpactElapsed = -1;
    this.hitFlashRemaining = 0;
    this.deathElapsed = 0;
    this.poisonTimer = 0;
    this.poisonDamagePerSecond = 0;
    this.poisonTickAccumulator = 0;
    this.totalDamageTaken = 0;
    this.totalAttacks = 0;
    this.totalHitsOnPlayer = 0;
    this.totalRootBursts = 0;
    this.totalNovaProjectiles = 0;

    this.object3d = new THREE.Group();
    this.object3d.name = 'corrupted-ancient-act-two-boss-encounter';
    this.anchor = new THREE.Group();
    this.anchor.name = 'corrupted-ancient-world-anchor';
    const spawn = options.position?.isVector3
      ? options.position
      : this.dungeon.getBossEncounterDescriptor?.()?.position;
    if (spawn?.isVector3) this.anchor.position.copy(spawn);
    this.object3d.add(this.anchor);

    this.model = new THREE.Group();
    this.model.name = 'procedural-corrupted-ancient-three-times-treant';
    this.model.scale.setScalar(3);
    this.anchor.add(this.model);
    this.materials = {
      bark: makeBarkMaterial(0x25261f),
      darkBark: makeBarkMaterial(0x151a16),
      moss: makeBarkMaterial(0x263924),
      corruption: makeBarkMaterial(0x397d32, 0x54d541)
    };
    this.#buildModel();
    this.#buildRootAttackVisuals();

    this.hazardField = new ForestHazardField({
      playerHealth: this.playerHealth,
      pawn: this.pawn,
      floorY: 0.045,
      projectileDuration: 0.68,
      projectileArcHeight: 1.25,
      puddleDuration: CORRUPTED_ANCIENT_PRESET.poisonPuddleDuration,
      puddleRadius: 1.05,
      damagePerSecond: CORRUPTED_ANCIENT_PRESET.poisonPuddleDamagePerSecond
    });
    this.object3d.add(this.hazardField.object3d);

    this.playerPosition = new THREE.Vector3();
    this.toPlayer = new THREE.Vector3();
    this.moveDirection = new THREE.Vector3();
    this.proposedPosition = new THREE.Vector3();
    this.rootTarget = new THREE.Vector3();
    this.object3d.userData.isCorruptedAncientBoss = true;
    this.object3d.userData.stunImmune = true;
    this.object3d.userData.knockbackImmune = true;
    this.#emitHealthChanged('SPAWNED');
  }

  #addInkPart(name, geometry, material, position, options = {}) {
    const part = createInkMesh(geometry, material, {
      outlineScale: options.outlineScale ?? 1.045,
      edgeThreshold: options.edgeThreshold ?? 9
    });
    part.name = name;
    part.position.copy(position);
    if (options.rotation) part.rotation.set(...options.rotation);
    if (options.scale) part.scale.set(...options.scale);
    (options.parent ?? this.model).add(part);
    return part;
  }

  #buildModel() {
    this.trunk = this.#addInkPart(
      'ancient-massive-hollow-trunk',
      new THREE.CylinderGeometry(0.42, 0.58, 1.68, 7),
      this.materials.bark,
      new THREE.Vector3(0, 0.96, 0)
    );
    this.crown = this.#addInkPart(
      'ancient-twisted-crown',
      new THREE.DodecahedronGeometry(0.48, 0),
      this.materials.darkBark,
      new THREE.Vector3(0, 1.91, 0),
      { scale: [1.2, 0.82, 0.94] }
    );
    for (const [name, x, z, yaw] of [
      ['left', -0.42, 0.02, 0.48],
      ['right', 0.42, -0.03, -0.48]
    ]) {
      const armPivot = new THREE.Group();
      armPivot.name = `ancient-${name}-branch-arm`;
      armPivot.position.set(x, 1.35, z);
      armPivot.rotation.z = yaw;
      this.model.add(armPivot);
      this.#addInkPart(
        `ancient-${name}-gnarled-limb`,
        new THREE.CylinderGeometry(0.13, 0.20, 1.25, 6),
        this.materials.bark,
        new THREE.Vector3(0, -0.48, 0),
        { parent: armPivot, rotation: [0.08, 0, 0] }
      );
    }
    for (const [index, x, z, yaw] of [
      [0, -0.35, 0.10, -0.22],
      [1, 0.34, 0.08, 0.22],
      [2, -0.18, -0.24, 0.10],
      [3, 0.20, -0.23, -0.10]
    ]) {
      this.#addInkPart(
        `ancient-root-leg-${index}`,
        new THREE.ConeGeometry(0.20, 0.82, 6),
        this.materials.darkBark,
        new THREE.Vector3(x, 0.21, z),
        { rotation: [yaw, 0, 0] }
      );
    }
    for (const [index, x, y, scale, rotation] of [
      [0, -0.12, 1.26, 1.0, -0.18],
      [1, 0.16, 0.94, 0.82, 0.22],
      [2, -0.08, 0.64, 0.68, -0.12],
      [3, 0.09, 1.60, 0.72, 0.16]
    ]) {
      this.#addInkPart(
        `ancient-green-corruption-crack-${index}`,
        new THREE.BoxGeometry(0.035, 0.34, 0.035),
        this.materials.corruption,
        new THREE.Vector3(x, y, -0.49),
        { rotation: [0, 0, rotation], scale: [scale, scale, scale], outlineScale: 1.10 }
      );
    }
    this.coreLight = new THREE.PointLight(0x62f05b, 18, 7.2, 2);
    this.coreLight.name = 'ancient-corruption-inner-green-light';
    this.coreLight.position.set(0, 3.45, -0.42);
    this.coreLight.castShadow = false;
    this.coreLight.userData.baseIntensity = 18;
    this.anchor.add(this.coreLight);
  }

  #buildRootAttackVisuals() {
    this.rootRingMaterial = new THREE.MeshBasicMaterial({
      color: 0xff2a32,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.rootRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 1, 32),
      this.rootRingMaterial
    );
    this.rootRing.name = 'corrupted-ancient-root-burst-red-telegraph';
    this.rootRing.rotation.x = -Math.PI * 0.5;
    this.rootRing.position.y = 0.052;
    this.rootRing.visible = false;
    this.rootRing.renderOrder = 8;
    this.object3d.add(this.rootRing);

    const spikeGeometry = new THREE.ConeGeometry(0.13, 1.35, 6);
    this.rootSpikeMaterial = makeBarkMaterial(0x38291e, 0x244514);
    this.rootSpikes = new THREE.InstancedMesh(spikeGeometry, this.rootSpikeMaterial, 10);
    this.rootSpikes.name = 'corrupted-ancient-emerging-root-spikes';
    this.rootSpikes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.rootSpikes.frustumCulled = false;
    this.rootSpikes.visible = false;
    this.rootSpikes.renderOrder = 7;
    this.rootSpikeTransform = new THREE.Object3D();
    this.object3d.add(this.rootSpikes);
    this.#writeRootSpikes(0.01);
  }

  #writeRootSpikes(extension) {
    const safeExtension = THREE.MathUtils.clamp(Number(extension) || 0, 0.01, 1);
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2 + (index % 2) * 0.17;
      const radius = 0.22 + (index % 3) * 0.31;
      this.rootSpikeTransform.position.set(
        this.rootTarget.x + Math.cos(angle) * radius,
        0.04 - (1 - safeExtension) * 0.64,
        this.rootTarget.z + Math.sin(angle) * radius
      );
      this.rootSpikeTransform.rotation.set(
        Math.cos(angle) * 0.12,
        -angle,
        Math.sin(angle) * 0.12
      );
      const width = 0.72 + (index % 4) * 0.10;
      this.rootSpikeTransform.scale.set(width, safeExtension, width);
      this.rootSpikeTransform.updateMatrix();
      this.rootSpikes.setMatrixAt(index, this.rootSpikeTransform.matrix);
    }
    this.rootSpikes.instanceMatrix.needsUpdate = true;
  }

  setPlayerHealth(playerHealth) {
    if (playerHealth && typeof playerHealth.takeDamage !== 'function') {
      throw new TypeError('CorruptedAncientBoss playerHealth.takeDamage() bekler.');
    }
    this.playerHealth = playerHealth ?? null;
    this.hazardField.playerHealth = this.playerHealth;
    return this.playerHealth;
  }

  activate() {
    if (!this.alive || this.active) return false;
    this.active = true;
    this.mode = 'IDLE';
    this.stateElapsed = 0;
    this.attackCooldownRemaining = 0.82;
    safeInvoke(this.onActivated, this.state, 'Lanetli Kadim aktivasyon');
    this.#emitHealthChanged('ACTIVATED');
    return true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled && this.alive) {
      this.mode = this.active ? 'PAUSED' : 'DORMANT';
      this.rootRing.visible = false;
      this.rootSpikes.visible = false;
    } else if (this.enabled && this.active && this.alive && this.mode === 'PAUSED') {
      this.mode = 'IDLE';
      this.attackCooldownRemaining = Math.max(this.attackCooldownRemaining, 0.35);
    }
    return this.enabled;
  }

  applyStun() {
    return Object.freeze({
      applied: false,
      reason: 'BOSS_STUN_IMMUNE',
      stunTimer: 0
    });
  }

  applyPoison(options = {}) {
    if (!this.alive) {
      return Object.freeze({ applied: false, reason: 'INVALID_TARGET', poisonTimer: 0 });
    }
    const duration = Math.max(0, Number(options.duration) || 0);
    const damagePerSecond = Math.max(0, Number(options.damagePerSecond) || 0);
    if (duration <= 0 || damagePerSecond <= 0) {
      return Object.freeze({ applied: false, reason: 'INVALID_POISON', poisonTimer: this.poisonTimer });
    }
    const refreshed = this.poisonTimer > 0;
    this.poisonTimer = Math.max(this.poisonTimer, duration);
    this.poisonDamagePerSecond = Math.max(this.poisonDamagePerSecond, damagePerSecond);
    return Object.freeze({
      applied: true,
      refreshed,
      poisonTimer: this.poisonTimer,
      damagePerSecond: this.poisonDamagePerSecond
    });
  }

  applyHit(damage, _forward = null, _options = {}) {
    const safeDamage = Math.max(0, Number(damage) || 0);
    if (!this.active || !this.alive || safeDamage <= 0) {
      return Object.freeze({
        hit: false,
        killed: !this.alive,
        hp: this.hp,
        damage: 0,
        reason: !this.active ? 'BOSS_DORMANT' : 'INVALID_HIT'
      });
    }
    const appliedDamage = Math.min(this.hp, safeDamage);
    this.hp = Math.max(0, this.hp - appliedDamage);
    this.totalDamageTaken += appliedDamage;
    this.hitFlashRemaining = 0.16;
    const killed = this.hp <= 0;
    this.#checkPhaseTransition();
    if (killed) this.#die();
    else this.#emitHealthChanged('DAMAGED');
    return Object.freeze({
      hit: true,
      killed,
      hp: this.hp,
      damage: appliedDamage,
      knockbackApplied: false,
      stunApplied: false
    });
  }

  #checkPhaseTransition() {
    if (this.phase === 2 || this.hp <= 0) return false;
    if (this.hp / this.maxHp >= CORRUPTED_ANCIENT_PRESET.phaseTwoThreshold) return false;
    this.phase = 2;
    // Faz II'ye geçiş ilk Novayı hemen sıraya alır; sonraki atımlar her
    // çözülmeden sonra dokuz saniyelik gerçek döngüye girer.
    this.novaCooldownRemaining = 0;
    this.attackCooldownRemaining = 0;
    safeInvoke(this.onPhaseChanged, this.state, 'Lanetli Kadim faz');
    this.#emitHealthChanged('PHASE_TWO');
    return true;
  }

  #emitHealthChanged(reason) {
    safeInvoke(this.onHealthChanged, Object.freeze({
      reason,
      hp: this.hp,
      maxHp: this.maxHp,
      ratio: this.maxHp > 0 ? this.hp / this.maxHp : 0,
      phase: this.phase,
      active: this.active,
      alive: this.alive,
      mode: this.mode
    }), 'Lanetli Kadim can');
  }

  #startRootBurst() {
    this.pawn.object3d.getWorldPosition(this.playerPosition);
    this.rootTarget.set(this.playerPosition.x, 0, this.playerPosition.z);
    this.rootRing.position.set(this.rootTarget.x, 0.052, this.rootTarget.z);
    this.rootRing.scale.setScalar(0.08);
    this.rootRingMaterial.opacity = 0.12;
    this.rootRing.visible = true;
    this.rootSpikes.visible = false;
    this.mode = 'ROOT_WINDUP';
    this.stateElapsed = 0;
    this.attackResolved = false;
    this.totalAttacks += 1;
  }

  #resolveRootBurst() {
    if (this.attackResolved) return false;
    this.attackResolved = true;
    this.totalRootBursts += 1;
    this.rootRing.visible = false;
    this.rootSpikes.visible = true;
    this.rootImpactElapsed = 0;
    this.#writeRootSpikes(1);
    this.haptics?.heavy?.();
    this.pawn.object3d.getWorldPosition(this.playerPosition);
    const distance = Math.hypot(
      this.playerPosition.x - this.rootTarget.x,
      this.playerPosition.z - this.rootTarget.z
    );
    const result = distance <= CORRUPTED_ANCIENT_PRESET.rootRadius + 0.28
      ? this.playerHealth?.takeDamage(CORRUPTED_ANCIENT_PRESET.rootDamage, BOSS_SOURCE_INDEX)
      : null;
    if (result?.applied) this.totalHitsOnPlayer += 1;
    safeInvoke(this.onAttackImpact, Object.freeze({
      mode: 'ROOT_BURST',
      amount: CORRUPTED_ANCIENT_PRESET.rootDamage,
      applied: Boolean(result?.applied),
      damage: Number(result?.damage) || 0,
      killed: Boolean(result?.killed),
      stunDuration: result?.applied ? CORRUPTED_ANCIENT_PRESET.rootStunDuration : 0,
      position: this.rootTarget.clone()
    }), 'Lanetli Kadim kök patlaması');
    return Boolean(result?.applied);
  }

  #startPoisonNova() {
    this.mode = 'NOVA_WINDUP';
    this.stateElapsed = 0;
    this.attackResolved = false;
    this.totalAttacks += 1;
  }

  #resolvePoisonNova() {
    if (this.attackResolved) return false;
    this.attackResolved = true;
    this.novaCastCount += 1;
    // Sayaç wind-up sırasında da aktığı için bir sonraki patlamanın çözülme
    // anını tam 9 saniyeye sabitlemek üzere hazırlık süresini düşeriz.
    this.novaCooldownRemaining = Math.max(
      0,
      CORRUPTED_ANCIENT_PRESET.novaInterval - CORRUPTED_ANCIENT_PRESET.novaWindup
    );
    this.haptics?.heavy?.();
    const start = new THREE.Vector3(this.position.x, 3.15, this.position.z);
    for (let index = 0; index < CORRUPTED_ANCIENT_PRESET.novaProjectileCount; index += 1) {
      const angle = (index / CORRUPTED_ANCIENT_PRESET.novaProjectileCount) * Math.PI * 2;
      const target = new THREE.Vector3(
        this.position.x + Math.sin(angle) * CORRUPTED_ANCIENT_PRESET.novaRange,
        0,
        this.position.z + Math.cos(angle) * CORRUPTED_ANCIENT_PRESET.novaRange
      );
      if (this.hazardField.launch(start, target, BOSS_SOURCE_INDEX)) {
        this.totalNovaProjectiles += 1;
      }
    }
    safeInvoke(this.onAttackImpact, Object.freeze({
      mode: 'POISON_NOVA',
      amount: 0,
      applied: false,
      damage: 0,
      killed: false,
      stunDuration: 0,
      projectileCount: CORRUPTED_ANCIENT_PRESET.novaProjectileCount,
      position: this.position.clone()
    }), 'Lanetli Kadim zehir novası');
    return true;
  }

  #facePlayer(response = 1) {
    const angle = Math.atan2(-this.toPlayer.x, -this.toPlayer.z);
    const delta = Math.atan2(
      Math.sin(angle - this.anchor.rotation.y),
      Math.cos(angle - this.anchor.rotation.y)
    );
    this.anchor.rotation.y += delta * THREE.MathUtils.clamp(response, 0, 1);
  }

  #moveTowardPlayer(delta) {
    if (this.toPlayer.lengthSq() <= 1e-8) return;
    this.moveDirection.copy(this.toPlayer).normalize();
    const step = this.moveSpeed * delta;
    this.proposedPosition.copy(this.position);
    this.proposedPosition.x += this.moveDirection.x * step;
    if (!this.dungeon.isCircleBlocked(this.proposedPosition.x, this.position.z, this.radius)) {
      this.position.x = this.proposedPosition.x;
    }
    this.proposedPosition.copy(this.position);
    this.proposedPosition.z += this.moveDirection.z * step;
    if (!this.dungeon.isCircleBlocked(this.position.x, this.proposedPosition.z, this.radius)) {
      this.position.z = this.proposedPosition.z;
    }
  }

  #updatePoison(delta) {
    if (!this.alive || this.poisonTimer <= 0) return;
    const activeDelta = Math.min(this.poisonTimer, delta);
    this.poisonTimer = Math.max(0, this.poisonTimer - delta);
    this.poisonTickAccumulator += activeDelta;
    while (this.poisonTickAccumulator + 1e-6 >= 1 && this.alive) {
      this.poisonTickAccumulator -= 1;
      this.applyHit(this.poisonDamagePerSecond, null, { damageType: 'POISON' });
    }
    if (this.poisonTimer <= 0) {
      this.poisonTickAccumulator = 0;
      this.poisonDamagePerSecond = 0;
    }
  }

  #syncMaterialGlow(elapsed) {
    const phasePulse = this.phase === 2 && this.alive
      ? 0.28 + (Math.sin(elapsed * 4.2) * 0.5 + 0.5) * 0.34
      : 0;
    for (const material of Object.values(this.materials)) {
      const baseEmissive = material.userData.baseEmissive ?? 0x000000;
      const baseIntensity = material.userData.baseEmissiveIntensity ?? 0;
      material.emissive.setHex(baseEmissive);
      material.emissiveIntensity = baseIntensity + phasePulse;
    }
    if (this.hitFlashRemaining > 0) {
      const flash = this.hitFlashRemaining / 0.16;
      for (const material of Object.values(this.materials)) {
        material.emissive.setHex(0xbaffad);
        material.emissiveIntensity = Math.max(material.emissiveIntensity, flash * 1.7);
      }
    }
    this.coreLight.intensity = this.coreLight.userData.baseIntensity *
      (0.86 + (Math.sin(elapsed * 3.8) * 0.5 + 0.5) * 0.28);
  }

  #die() {
    if (this.defeated) return;
    this.alive = false;
    this.active = false;
    this.dying = true;
    this.defeated = true;
    this.mode = 'DEAD';
    this.stateElapsed = 0;
    this.deathElapsed = 0;
    this.rootRing.visible = false;
    this.rootSpikes.visible = false;
    this.poisonTimer = 0;
    this.#emitHealthChanged('DEFEATED');
    safeInvoke(this.onDeath, Object.freeze({
      ...this.state,
      rewardAshes: CORRUPTED_ANCIENT_PRESET.rewardAshes,
      position: this.position.clone()
    }), 'Lanetli Kadim ölüm');
  }

  update(delta, elapsed = 0) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 1 / 15));
    const safeElapsed = Number.isFinite(Number(elapsed)) ? Number(elapsed) : 0;
    this.hazardField.update(safeDelta);
    this.#updatePoison(safeDelta);
    this.hitFlashRemaining = Math.max(0, this.hitFlashRemaining - safeDelta);
    this.#syncMaterialGlow(safeElapsed);

    if (this.dying) {
      this.deathElapsed += safeDelta;
      const progress = THREE.MathUtils.clamp(this.deathElapsed / 1.20, 0, 1);
      this.model.position.y = -progress * 1.65;
      this.model.rotation.z = progress * 0.22;
      this.model.scale.set(3.0, 3.0 * Math.max(0.04, 1 - progress * 0.96), 3.0);
      this.coreLight.intensity *= Math.max(0, 1 - progress);
      if (progress >= 1) {
        this.dying = false;
        this.model.visible = false;
        this.coreLight.visible = false;
      }
      return;
    }
    if (!this.enabled || !this.active || !this.alive) return;

    this.stateElapsed += safeDelta;
    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - safeDelta);
    if (this.phase === 2 && Number.isFinite(this.novaCooldownRemaining)) {
      this.novaCooldownRemaining = Math.max(0, this.novaCooldownRemaining - safeDelta);
    }
    this.pawn.object3d.getWorldPosition(this.playerPosition);
    this.toPlayer.set(
      this.playerPosition.x - this.position.x,
      0,
      this.playerPosition.z - this.position.z
    );
    this.#facePlayer(1 - Math.exp(-safeDelta * 3.4));

    if (this.mode === 'ROOT_WINDUP') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / CORRUPTED_ANCIENT_PRESET.rootWindup,
        0,
        1
      );
      const eased = progress * progress * (3 - 2 * progress);
      this.rootRing.scale.setScalar(THREE.MathUtils.lerp(0.08, CORRUPTED_ANCIENT_PRESET.rootRadius, eased));
      this.rootRingMaterial.opacity = 0.12 + eased * 0.62;
      this.model.scale.set(3 * (1 + eased * 0.035), 3 * (1 - eased * 0.05), 3 * (1 + eased * 0.035));
      if (progress >= 1) {
        this.#resolveRootBurst();
        this.mode = 'ROOT_RECOVERY';
        this.stateElapsed = 0;
      }
      return;
    }

    if (this.mode === 'ROOT_RECOVERY') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / CORRUPTED_ANCIENT_PRESET.rootRecovery,
        0,
        1
      );
      this.#writeRootSpikes(Math.max(0.01, 1 - progress));
      this.model.scale.setScalar(3);
      if (progress >= 1) {
        this.rootSpikes.visible = false;
        this.mode = 'IDLE';
        this.stateElapsed = 0;
        this.attackCooldownRemaining = CORRUPTED_ANCIENT_PRESET.rootCooldown;
      }
      return;
    }

    if (this.mode === 'NOVA_WINDUP') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / CORRUPTED_ANCIENT_PRESET.novaWindup,
        0,
        1
      );
      const pulse = 1 + Math.sin(progress * Math.PI * 5) * progress * 0.045;
      this.model.scale.set(3 * pulse, 3 * (1 + progress * 0.08), 3 * pulse);
      this.coreLight.intensity = this.coreLight.userData.baseIntensity * (1 + progress * 2.2);
      if (progress >= 1) {
        this.#resolvePoisonNova();
        this.mode = 'NOVA_RECOVERY';
        this.stateElapsed = 0;
      }
      return;
    }

    if (this.mode === 'NOVA_RECOVERY') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / CORRUPTED_ANCIENT_PRESET.novaRecovery,
        0,
        1
      );
      this.model.scale.setScalar(3);
      if (progress >= 1) {
        this.mode = 'IDLE';
        this.stateElapsed = 0;
        this.attackCooldownRemaining = 1.70;
      }
      return;
    }

    if (this.phase === 2 && this.novaCooldownRemaining <= 0) {
      this.#startPoisonNova();
      return;
    }
    const distance = this.toPlayer.length();
    const novaReservedWindow = CORRUPTED_ANCIENT_PRESET.rootWindup +
      CORRUPTED_ANCIENT_PRESET.rootRecovery;
    const novaNeedsPriority = this.phase === 2 &&
      this.novaCooldownRemaining <= novaReservedWindow;
    if (this.attackCooldownRemaining <= 0 && !novaNeedsPriority) {
      this.#startRootBurst();
      return;
    }
    this.mode = 'IDLE';
    if (distance > 5.2) this.#moveTowardPlayer(safeDelta);
    const sway = Math.sin(safeElapsed * 1.8) * 0.018;
    this.model.rotation.z = sway;
  }

  resolvePawnMovement(_previousPosition, currentPosition, pawnRadius = 0.28, velocity = null) {
    if (!this.alive || !this.model.visible || !currentPosition) return 0;
    const minimumDistance = this.radius + Math.max(0, Number(pawnRadius) || 0);
    const deltaX = currentPosition.x - this.position.x;
    const deltaZ = currentPosition.z - this.position.z;
    const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
    if (distanceSquared >= minimumDistance * minimumDistance) return 0;
    const distance = Math.sqrt(Math.max(distanceSquared, 1e-8));
    const normalX = distance > 1e-4 ? deltaX / distance : 1;
    const normalZ = distance > 1e-4 ? deltaZ / distance : 0;
    currentPosition.x = this.position.x + normalX * minimumDistance;
    currentPosition.z = this.position.z + normalZ * minimumDistance;
    if (velocity) {
      const inward = velocity.x * normalX + velocity.z * normalZ;
      if (inward < 0) {
        velocity.x -= normalX * inward;
        velocity.z -= normalZ * inward;
      }
    }
    return 3;
  }

  get position() {
    return this.anchor.position;
  }

  get isPoisoned() {
    return this.alive && this.poisonTimer > 0;
  }

  get state() {
    return Object.freeze({
      name: CORRUPTED_ANCIENT_PRESET.name,
      hp: this.hp,
      maxHp: this.maxHp,
      healthRatio: this.maxHp > 0 ? this.hp / this.maxHp : 0,
      phase: this.phase,
      moveSpeed: this.moveSpeed,
      mode: this.mode,
      active: this.active,
      enabled: this.enabled,
      alive: this.alive,
      defeated: this.defeated,
      radius: this.radius,
      poisonTimer: this.poisonTimer,
      stunImmune: true,
      knockbackImmune: true,
      totalDamageTaken: this.totalDamageTaken,
      totalAttacks: this.totalAttacks,
      totalHitsOnPlayer: this.totalHitsOnPlayer,
      totalRootBursts: this.totalRootBursts,
      totalNovaProjectiles: this.totalNovaProjectiles,
      novaCastCount: this.novaCastCount,
      novaCooldownRemaining: Number.isFinite(this.novaCooldownRemaining)
        ? this.novaCooldownRemaining
        : null,
      novaInterval: CORRUPTED_ANCIENT_PRESET.novaInterval,
      poisonHazards: this.hazardField.stats
    });
  }

  dispose() {
    this.enabled = false;
    this.active = false;
    this.hazardField.dispose();
    this.playerHealth = null;
    this.haptics = null;
    this.onHealthChanged = null;
    this.onPhaseChanged = null;
    this.onAttackImpact = null;
    this.onDeath = null;
    this.onActivated = null;
  }
}
