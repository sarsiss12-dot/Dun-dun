import * as THREE from 'three';
import { createInkMesh } from './renderEngine.js';

export const ASH_KNIGHT_PRESET = Object.freeze({
  name: 'KÜL ŞÖVALYESİ',
  maxHp: 400,
  phaseTwoThreshold: 0.50,
  phaseOneSpeed: 1.40,
  phaseTwoSpeed: 1.70,
  radius: 0.78,
  swingDamage: 35,
  swingWindup: 0.70,
  swingRange: 2.25,
  swingArcDegrees: 150,
  slamDamage: 45,
  slamRadius: 2.50,
  slamWindup: 0.82,
  rewardAshes: 150
});

const BOSS_SOURCE_INDEX = -7001;

function makeArmorMaterial(color, roughness = 0.48, metalness = 0.72) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness,
    metalness,
    flatShading: true
  });
}

function createSwingArcGeometry(radius) {
  const innerRadius = radius * 0.30;
  const halfAngle = THREE.MathUtils.degToRad(
    ASH_KNIGHT_PRESET.swingArcDegrees * 0.5
  );
  const segments = 18;
  const positions = [];
  for (let index = 0; index < segments; index += 1) {
    const firstAngle = -halfAngle + (index / segments) * halfAngle * 2;
    const secondAngle = -halfAngle + ((index + 1) / segments) * halfAngle * 2;
    const firstInner = [Math.sin(firstAngle) * innerRadius, 0, -Math.cos(firstAngle) * innerRadius];
    const firstOuter = [Math.sin(firstAngle) * radius, 0, -Math.cos(firstAngle) * radius];
    const secondInner = [Math.sin(secondAngle) * innerRadius, 0, -Math.cos(secondAngle) * innerRadius];
    const secondOuter = [Math.sin(secondAngle) * radius, 0, -Math.cos(secondAngle) * radius];
    positions.push(
      ...firstInner, ...firstOuter, ...secondOuter,
      ...firstInner, ...secondOuter, ...secondInner
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function safeInvoke(callback, event, label) {
  if (typeof callback !== 'function') return;
  try {
    callback(event);
  } catch (error) {
    console.error(`${label} geri bildirimi işlenemedi.`, error);
  }
}

export class AshKnightBoss {
  constructor(options = {}) {
    if (!options.pawn?.object3d || typeof options.pawn.getForwardVector !== 'function') {
      throw new TypeError('AshKnightBoss geçerli bir Pawn örneği bekler.');
    }
    if (!options.dungeon || typeof options.dungeon.isCircleBlocked !== 'function') {
      throw new TypeError('AshKnightBoss geçerli bir zindan çarpışma dünyası bekler.');
    }

    this.pawn = options.pawn;
    this.dungeon = options.dungeon;
    this.playerHealth = options.playerHealth ?? null;
    this.haptics = options.haptics?.heavy ? options.haptics : null;
    this.maxHp = ASH_KNIGHT_PRESET.maxHp;
    this.hp = this.maxHp;
    this.radius = ASH_KNIGHT_PRESET.radius;
    this.active = false;
    this.enabled = true;
    this.alive = true;
    this.dying = false;
    this.defeated = false;
    this.phase = 1;
    this.moveSpeed = ASH_KNIGHT_PRESET.phaseOneSpeed;
    this.mode = 'DORMANT';
    this.stateElapsed = 0;
    this.attackCooldownRemaining = 0;
    this.attackCycle = 0;
    this.attackResolved = false;
    this.hitFlashRemaining = 0;
    this.deathElapsed = 0;
    this.poisonTimer = 0;
    this.poisonDamagePerSecond = 0;
    this.poisonTickAccumulator = 0;
    this.totalDamageTaken = 0;
    this.totalAttacks = 0;
    this.totalHitsOnPlayer = 0;
    this.onHealthChanged = options.onHealthChanged ?? null;
    this.onPhaseChanged = options.onPhaseChanged ?? null;
    this.onAttackImpact = options.onAttackImpact ?? null;
    this.onDeath = options.onDeath ?? null;
    this.onActivated = options.onActivated ?? null;

    this.object3d = new THREE.Group();
    this.object3d.name = 'ash-knight-boss-encounter';
    const spawn = options.position?.isVector3
      ? options.position
      : this.dungeon.getBossEncounterDescriptor?.()?.position;
    if (spawn?.isVector3) this.object3d.position.copy(spawn);

    this.model = new THREE.Group();
    this.model.name = 'procedural-ash-knight-model-1-8x';
    this.model.scale.setScalar(1.8);
    this.object3d.add(this.model);
    this.materials = {
      armor: makeArmorMaterial(0x24262c, 0.42, 0.82),
      darkArmor: makeArmorMaterial(0x111218, 0.50, 0.76),
      steel: makeArmorMaterial(0x4b4f59, 0.34, 0.88),
      ember: makeArmorMaterial(0x401116, 0.62, 0.36)
    };
    this.#buildModel();
    this.#buildTelegraphs();
    this.#buildPoisonSparks();
    this.#buildDeathAsh();

    this.toPlayer = new THREE.Vector3();
    this.moveDirection = new THREE.Vector3();
    this.previousPosition = new THREE.Vector3();
    this.proposedPosition = new THREE.Vector3();
    this.playerWorldPosition = new THREE.Vector3();
    this.bossForward = new THREE.Vector3(0, 0, -1);
    this.object3d.userData.isAshKnightBoss = true;
    this.object3d.userData.stunImmune = true;
    this.object3d.userData.knockbackImmune = true;
    this.#emitHealthChanged('SPAWNED');
  }

  #addInkPart(name, geometry, material, position, options = {}) {
    const part = createInkMesh(geometry, material, {
      outlineScale: options.outlineScale ?? 1.055,
      edgeThreshold: options.edgeThreshold ?? 10
    });
    part.name = name;
    part.position.copy(position);
    if (options.rotation) part.rotation.set(...options.rotation);
    if (options.scale) part.scale.set(...options.scale);
    (options.parent ?? this.model).add(part);
    return part;
  }

  #buildModel() {
    this.#addInkPart(
      'ash-knight-left-greave',
      new THREE.BoxGeometry(0.22, 0.68, 0.29),
      this.materials.darkArmor,
      new THREE.Vector3(-0.19, 0.36, 0)
    );
    this.#addInkPart(
      'ash-knight-right-greave',
      new THREE.BoxGeometry(0.22, 0.68, 0.29),
      this.materials.darkArmor,
      new THREE.Vector3(0.19, 0.36, 0)
    );
    this.torso = this.#addInkPart(
      'ash-knight-massive-cuirass',
      new THREE.BoxGeometry(0.88, 0.76, 0.48),
      this.materials.armor,
      new THREE.Vector3(0, 1.06, 0)
    );
    this.#addInkPart(
      'ash-knight-waist-plate',
      new THREE.BoxGeometry(0.73, 0.24, 0.42),
      this.materials.ember,
      new THREE.Vector3(0, 0.69, 0.01)
    );
    this.leftArm = this.#addInkPart(
      'ash-knight-left-arm',
      new THREE.BoxGeometry(0.25, 0.70, 0.29),
      this.materials.darkArmor,
      new THREE.Vector3(-0.56, 1.03, 0.01),
      { rotation: [0.04, 0, -0.10] }
    );
    this.rightArm = this.#addInkPart(
      'ash-knight-right-arm',
      new THREE.BoxGeometry(0.25, 0.70, 0.29),
      this.materials.darkArmor,
      new THREE.Vector3(0.56, 1.03, 0.01),
      { rotation: [-0.08, 0, 0.10] }
    );
    this.#addInkPart(
      'ash-knight-left-pauldron',
      new THREE.BoxGeometry(0.42, 0.24, 0.46),
      this.materials.armor,
      new THREE.Vector3(-0.56, 1.40, 0.01),
      { rotation: [0, 0, 0.10] }
    );
    this.#addInkPart(
      'ash-knight-right-pauldron',
      new THREE.BoxGeometry(0.42, 0.24, 0.46),
      this.materials.armor,
      new THREE.Vector3(0.56, 1.40, 0.01),
      { rotation: [0, 0, -0.10] }
    );
    this.helmet = this.#addInkPart(
      'ash-knight-closed-helmet',
      new THREE.BoxGeometry(0.54, 0.48, 0.48),
      this.materials.armor,
      new THREE.Vector3(0, 1.72, 0)
    );
    this.#addInkPart(
      'ash-knight-visor',
      new THREE.BoxGeometry(0.48, 0.12, 0.08),
      this.materials.darkArmor,
      new THREE.Vector3(0, 1.72, -0.27)
    );
    this.#addInkPart(
      'ash-knight-helmet-crest',
      new THREE.BoxGeometry(0.12, 0.28, 0.50),
      this.materials.ember,
      new THREE.Vector3(0, 2.03, 0.04)
    );

    this.swordPivot = new THREE.Group();
    this.swordPivot.name = 'ash-knight-two-handed-greatsword-pivot';
    this.swordPivot.position.set(0.16, 1.10, -0.10);
    this.model.add(this.swordPivot);
    this.#addInkPart(
      'ash-knight-greatsword-blade',
      new THREE.BoxGeometry(0.16, 1.45, 0.10),
      this.materials.steel,
      new THREE.Vector3(0, 0.61, 0),
      { parent: this.swordPivot, outlineScale: 1.07 }
    );
    this.#addInkPart(
      'ash-knight-greatsword-tip',
      new THREE.ConeGeometry(0.12, 0.28, 4),
      this.materials.steel,
      new THREE.Vector3(0, 1.47, 0),
      { parent: this.swordPivot, rotation: [0, Math.PI * 0.25, 0] }
    );
    this.#addInkPart(
      'ash-knight-greatsword-guard',
      new THREE.BoxGeometry(0.66, 0.12, 0.18),
      this.materials.ember,
      new THREE.Vector3(0, -0.16, 0),
      { parent: this.swordPivot }
    );
    this.#addInkPart(
      'ash-knight-greatsword-grip',
      new THREE.CylinderGeometry(0.07, 0.08, 0.52, 6),
      this.materials.darkArmor,
      new THREE.Vector3(0, -0.46, 0),
      { parent: this.swordPivot }
    );
    this.#resetModelPose();
  }

  #buildTelegraphs() {
    this.swingTelegraphMaterial = new THREE.MeshBasicMaterial({
      color: 0xff2b24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.swingTelegraph = new THREE.Mesh(
      createSwingArcGeometry(ASH_KNIGHT_PRESET.swingRange),
      this.swingTelegraphMaterial
    );
    this.swingTelegraph.name = 'ash-knight-wide-swing-telegraph';
    this.swingTelegraph.position.y = 0.035;
    this.swingTelegraph.visible = false;
    this.swingTelegraph.renderOrder = 7;
    this.object3d.add(this.swingTelegraph);

    this.slamTelegraphMaterial = new THREE.MeshBasicMaterial({
      color: 0xff1b22,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.slamTelegraph = new THREE.Mesh(
      new THREE.RingGeometry(
        ASH_KNIGHT_PRESET.slamRadius * 0.76,
        ASH_KNIGHT_PRESET.slamRadius,
        32
      ),
      this.slamTelegraphMaterial
    );
    this.slamTelegraph.name = 'ash-knight-ground-slam-radius';
    this.slamTelegraph.rotation.x = -Math.PI * 0.5;
    this.slamTelegraph.position.y = 0.04;
    this.slamTelegraph.visible = false;
    this.slamTelegraph.renderOrder = 7;
    this.object3d.add(this.slamTelegraph);

    this.slamImpactMaterial = new THREE.MeshBasicMaterial({
      color: 0xff6a37,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.slamImpactWave = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.30, 32),
      this.slamImpactMaterial
    );
    this.slamImpactWave.name = 'ash-knight-ground-slam-impact-wave';
    this.slamImpactWave.rotation.x = -Math.PI * 0.5;
    this.slamImpactWave.position.y = 0.055;
    this.slamImpactWave.visible = false;
    this.slamImpactWave.renderOrder = 8;
    this.object3d.add(this.slamImpactWave);
  }

  #buildPoisonSparks() {
    const geometry = new THREE.OctahedronGeometry(0.055, 0);
    const material = new THREE.MeshBasicMaterial({
      color: 0x72e36b,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      toneMapped: false
    });
    this.poisonSparks = new THREE.Group();
    this.poisonSparks.name = 'ash-knight-poison-sparks';
    this.poisonSparks.visible = false;
    for (let index = 0; index < 7; index += 1) {
      const spark = new THREE.Mesh(geometry, material);
      spark.userData.phase = index * 0.91;
      spark.renderOrder = 8;
      this.poisonSparks.add(spark);
    }
    this.object3d.add(this.poisonSparks);
  }

  #buildDeathAsh() {
    const count = 18;
    const geometry = new THREE.OctahedronGeometry(0.075, 0);
    this.deathAshMaterial = new THREE.MeshBasicMaterial({
      color: 0xd46a42,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.deathAshMesh = new THREE.InstancedMesh(geometry, this.deathAshMaterial, count);
    this.deathAshMesh.name = 'ash-knight-death-ash-burst';
    this.deathAshMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.deathAshMesh.frustumCulled = false;
    this.deathAshMesh.renderOrder = 9;
    this.deathAshMesh.visible = false;
    this.deathAshTransform = new THREE.Object3D();
    this.deathAshElapsed = -1;
    this.deathAshParticles = Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + (index % 3) * 0.23;
      const speed = 1.35 + (index % 5) * 0.19;
      return {
        position: new THREE.Vector3(0, 1.05, 0),
        velocity: new THREE.Vector3(
          Math.cos(angle) * speed,
          1.55 + (index % 4) * 0.31,
          Math.sin(angle) * speed
        ),
        spin: 2.2 + (index % 6) * 0.47,
        scale: 0.72 + (index % 4) * 0.16
      };
    });
    this.object3d.add(this.deathAshMesh);
    this.#writeDeathAshMatrices();
  }

  #writeDeathAshMatrices() {
    if (!this.deathAshMesh) return;
    const transform = this.deathAshTransform;
    for (let index = 0; index < this.deathAshParticles.length; index += 1) {
      const particle = this.deathAshParticles[index];
      transform.position.copy(particle.position);
      transform.rotation.set(
        this.deathAshElapsed * particle.spin,
        this.deathAshElapsed * particle.spin * 0.73,
        -this.deathAshElapsed * particle.spin * 0.41
      );
      transform.scale.setScalar(particle.scale);
      transform.updateMatrix();
      this.deathAshMesh.setMatrixAt(index, transform.matrix);
    }
    this.deathAshMesh.instanceMatrix.needsUpdate = true;
  }

  #burstDeathAsh() {
    this.deathAshElapsed = 0;
    this.deathAshMaterial.opacity = 0.92;
    this.deathAshMesh.visible = true;
    for (const particle of this.deathAshParticles) particle.position.set(0, 1.05, 0);
    this.#writeDeathAshMatrices();
  }

  #updateDeathAsh(delta) {
    if (this.deathAshElapsed < 0 || !this.deathAshMesh.visible) return;
    this.deathAshElapsed += delta;
    const drag = Math.exp(-delta * 1.8);
    for (const particle of this.deathAshParticles) {
      particle.velocity.x *= drag;
      particle.velocity.z *= drag;
      particle.velocity.y -= 3.8 * delta;
      particle.position.addScaledVector(particle.velocity, delta);
    }
    this.deathAshMaterial.opacity = Math.max(0, 0.92 * (1 - this.deathAshElapsed / 1.45));
    this.#writeDeathAshMatrices();
    if (this.deathAshElapsed >= 1.45) this.deathAshMesh.visible = false;
  }

  #resetModelPose() {
    this.model.position.set(0, 0, 0);
    this.model.rotation.x = 0;
    this.model.rotation.z = 0;
    this.torso.rotation.set(0, 0, 0);
    this.helmet.rotation.set(0, 0, 0);
    this.leftArm.rotation.set(0.04, 0, -0.10);
    this.rightArm.rotation.set(-0.08, 0, 0.10);
    this.swordPivot.position.set(0.16, 1.10, -0.10);
    this.swordPivot.rotation.set(-0.18, 0, -2.64, 'YXZ');
  }

  setPlayerHealth(playerHealth) {
    if (playerHealth && typeof playerHealth.takeDamage !== 'function') {
      throw new TypeError('AshKnightBoss playerHealth.takeDamage() bekler.');
    }
    this.playerHealth = playerHealth ?? null;
    return this.playerHealth;
  }

  activate() {
    if (!this.alive || this.active) return false;
    this.active = true;
    this.mode = 'CHASE';
    this.stateElapsed = 0;
    this.attackCooldownRemaining = 0.55;
    safeInvoke(this.onActivated, this.state, 'Boss aktivasyon');
    this.#emitHealthChanged('ACTIVATED');
    return true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled && this.alive) {
      this.mode = this.active ? 'PAUSED' : 'DORMANT';
      this.swingTelegraph.visible = false;
      this.slamTelegraph.visible = false;
      this.slamImpactWave.visible = false;
    } else if (this.enabled && this.active && this.alive && this.mode === 'PAUSED') {
      this.mode = 'CHASE';
      this.stateElapsed = 0;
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
    this.poisonSparks.visible = true;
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
    if (this.hp / this.maxHp >= ASH_KNIGHT_PRESET.phaseTwoThreshold) return false;
    this.phase = 2;
    this.moveSpeed = ASH_KNIGHT_PRESET.phaseTwoSpeed;
    this.attackCooldownRemaining = Math.min(this.attackCooldownRemaining, 0.35);
    this.#syncMaterialGlow();
    safeInvoke(this.onPhaseChanged, this.state, 'Boss faz');
    this.#emitHealthChanged('PHASE_TWO');
    return true;
  }

  #die() {
    if (this.defeated) return;
    this.alive = false;
    this.dying = true;
    this.defeated = true;
    this.active = false;
    this.mode = 'DEAD';
    this.stateElapsed = 0;
    this.deathElapsed = 0;
    this.poisonTimer = 0;
    this.poisonSparks.visible = false;
    this.swingTelegraph.visible = false;
    this.slamTelegraph.visible = false;
    this.slamImpactWave.visible = false;
    this.#burstDeathAsh();
    this.#emitHealthChanged('DEFEATED');
    safeInvoke(this.onDeath, Object.freeze({
      ...this.state,
      rewardAshes: ASH_KNIGHT_PRESET.rewardAshes,
      position: this.object3d.position.clone()
    }), 'Boss ölüm');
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
    }), 'Boss can');
  }

  #syncMaterialGlow() {
    const phaseTwo = this.phase === 2 && this.alive;
    for (const material of Object.values(this.materials)) {
      material.emissive.setHex(phaseTwo ? 0x6d0b0f : 0x000000);
      material.emissiveIntensity = phaseTwo ? 0.82 : 0;
    }
  }

  #facePlayer(blend = 1) {
    const angle = Math.atan2(-this.toPlayer.x, -this.toPlayer.z);
    const delta = Math.atan2(
      Math.sin(angle - this.object3d.rotation.y),
      Math.cos(angle - this.object3d.rotation.y)
    );
    this.object3d.rotation.y += delta * THREE.MathUtils.clamp(blend, 0, 1);
  }

  #startAttack(mode) {
    this.mode = mode;
    this.stateElapsed = 0;
    this.attackResolved = false;
    this.totalAttacks += 1;
    if (mode === 'SWING_WINDUP') {
      this.swingTelegraph.visible = true;
      this.swingTelegraphMaterial.opacity = 0.08;
    } else {
      this.slamTelegraph.visible = true;
      this.slamTelegraph.scale.setScalar(0.08);
      this.slamTelegraphMaterial.opacity = 0.14;
      this.slamImpactWave.visible = false;
      this.slamImpactMaterial.opacity = 0;
    }
  }

  #damagePlayer(amount, mode) {
    const result = this.playerHealth?.takeDamage(amount, BOSS_SOURCE_INDEX) ??
      Object.freeze({ applied: false, damage: 0, killed: false, reason: 'NO_HEALTH_SYSTEM' });
    if (result.applied) this.totalHitsOnPlayer += 1;
    safeInvoke(this.onAttackImpact, Object.freeze({
      mode,
      amount,
      applied: Boolean(result.applied),
      damage: Number(result.damage) || 0,
      killed: Boolean(result.killed),
      position: this.object3d.position.clone()
    }), 'Boss saldırı');
    return result;
  }

  #resolveSwing() {
    if (this.attackResolved) return false;
    this.attackResolved = true;
    const distance = this.toPlayer.length();
    if (distance > ASH_KNIGHT_PRESET.swingRange + 0.30) return false;
    this.bossForward.set(
      -Math.sin(this.object3d.rotation.y),
      0,
      -Math.cos(this.object3d.rotation.y)
    );
    const dot = distance <= 1e-6
      ? 1
      : this.bossForward.dot(this.toPlayer) / distance;
    const minimumDot = Math.cos(THREE.MathUtils.degToRad(
      ASH_KNIGHT_PRESET.swingArcDegrees * 0.5
    ));
    if (dot < minimumDot) return false;
    this.#damagePlayer(ASH_KNIGHT_PRESET.swingDamage, 'WIDE_SWING');
    return true;
  }

  #resolveSlam() {
    if (this.attackResolved) return false;
    this.attackResolved = true;
    this.haptics?.heavy?.();
    const distance = this.toPlayer.length();
    const hit = distance <= ASH_KNIGHT_PRESET.slamRadius + 0.28;
    if (hit) this.#damagePlayer(ASH_KNIGHT_PRESET.slamDamage, 'GROUND_SLAM');
    return hit;
  }

  #moveTowardPlayer(delta) {
    if (this.toPlayer.lengthSq() <= 1e-8) return;
    this.moveDirection.copy(this.toPlayer).normalize();
    this.previousPosition.copy(this.object3d.position);
    const step = this.moveSpeed * delta;
    this.proposedPosition.copy(this.object3d.position);
    this.proposedPosition.x += this.moveDirection.x * step;
    if (!this.dungeon.isCircleBlocked(
      this.proposedPosition.x,
      this.object3d.position.z,
      this.radius
    )) this.object3d.position.x = this.proposedPosition.x;
    this.proposedPosition.copy(this.object3d.position);
    this.proposedPosition.z += this.moveDirection.z * step;
    if (!this.dungeon.isCircleBlocked(
      this.object3d.position.x,
      this.proposedPosition.z,
      this.radius
    )) this.object3d.position.z = this.proposedPosition.z;
  }

  #updatePoison(delta, elapsed) {
    if (!this.alive || this.poisonTimer <= 0) {
      this.poisonSparks.visible = false;
      return;
    }
    this.poisonTimer = Math.max(0, this.poisonTimer - delta);
    this.poisonTickAccumulator += delta;
    while (this.poisonTickAccumulator >= 1 && this.alive) {
      this.poisonTickAccumulator -= 1;
      this.applyHit(this.poisonDamagePerSecond, null, { damageType: 'POISON' });
    }
    this.poisonSparks.visible = this.poisonTimer > 0 && this.alive;
    for (let index = 0; index < this.poisonSparks.children.length; index += 1) {
      const spark = this.poisonSparks.children[index];
      const phase = spark.userData.phase + elapsed * 3.4;
      const radius = 0.58 + (index % 2) * 0.16;
      spark.position.set(
        Math.cos(phase) * radius,
        0.36 + ((elapsed * 0.72 + index * 0.19) % 1.8),
        Math.sin(phase) * radius
      );
    }
    if (this.poisonTimer <= 0) {
      this.poisonDamagePerSecond = 0;
      this.poisonTickAccumulator = 0;
    }
  }

  #updateAttackAnimation(delta) {
    if (this.mode === 'SWING_WINDUP') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / ASH_KNIGHT_PRESET.swingWindup,
        0,
        1
      );
      const eased = progress * progress * (3 - 2 * progress);
      this.swordPivot.rotation.set(
        THREE.MathUtils.lerp(-0.18, 0.26, eased),
        THREE.MathUtils.lerp(0, -1.38, eased),
        THREE.MathUtils.lerp(-2.64, -1.08, eased),
        'YXZ'
      );
      this.torso.rotation.y = -0.28 * eased;
      this.swingTelegraphMaterial.opacity = 0.08 + eased * 0.40;
      if (progress >= 1) {
        this.#resolveSwing();
        this.mode = 'SWING_RECOVERY';
        this.stateElapsed = 0;
      }
      return;
    }
    if (this.mode === 'SWING_RECOVERY') {
      const duration = 0.58;
      const progress = THREE.MathUtils.clamp(this.stateElapsed / duration, 0, 1);
      const strike = Math.min(1, progress / 0.30);
      this.swordPivot.rotation.set(
        THREE.MathUtils.lerp(0.26, -0.42, strike),
        THREE.MathUtils.lerp(-1.38, 1.54, strike),
        THREE.MathUtils.lerp(-1.08, -0.82, strike),
        'YXZ'
      );
      this.torso.rotation.y = THREE.MathUtils.lerp(-0.28, 0.31, strike);
      this.swingTelegraphMaterial.opacity = Math.max(0, 0.58 * (1 - progress * 2.2));
      if (progress >= 1) {
        this.swingTelegraph.visible = false;
        this.#resetModelPose();
        this.mode = 'CHASE';
        this.stateElapsed = 0;
        this.attackCooldownRemaining = this.phase === 2 ? 1.35 : 1.75;
      }
      return;
    }
    if (this.mode === 'SLAM_WINDUP') {
      const progress = THREE.MathUtils.clamp(
        this.stateElapsed / ASH_KNIGHT_PRESET.slamWindup,
        0,
        1
      );
      const eased = progress * progress * (3 - 2 * progress);
      this.model.position.y = Math.sin(progress * Math.PI * 0.82) * 0.54;
      this.swordPivot.rotation.set(
        THREE.MathUtils.lerp(-0.18, -1.02, eased),
        0,
        THREE.MathUtils.lerp(-2.64, -1.58, eased),
        'YXZ'
      );
      this.slamTelegraph.scale.setScalar(THREE.MathUtils.lerp(0.08, 1, eased));
      this.slamTelegraphMaterial.opacity = 0.14 + eased * 0.48;
      if (progress >= 1) {
        this.model.position.y = 0;
        this.#resolveSlam();
        this.slamTelegraph.visible = false;
        this.slamTelegraphMaterial.opacity = 0;
        this.slamImpactWave.visible = true;
        this.slamImpactWave.scale.setScalar(0.5);
        this.slamImpactMaterial.opacity = 0.78;
        this.mode = 'SLAM_RECOVERY';
        this.stateElapsed = 0;
      }
      return;
    }
    if (this.mode === 'SLAM_RECOVERY') {
      const duration = 0.72;
      const progress = THREE.MathUtils.clamp(this.stateElapsed / duration, 0, 1);
      const pulse = Math.max(0, 1 - progress);
      this.model.scale.set(
        1.8 * (1 + pulse * 0.05),
        1.8 * (1 - pulse * 0.08),
        1.8 * (1 + pulse * 0.05)
      );
      const impactExpansion = 1 - (1 - progress) * (1 - progress);
      this.slamImpactWave.scale.setScalar(THREE.MathUtils.lerp(
        0.5,
        ASH_KNIGHT_PRESET.slamRadius / 0.30,
        impactExpansion
      ));
      this.slamImpactMaterial.opacity = pulse * 0.78;
      if (progress >= 1) {
        this.model.scale.setScalar(1.8);
        this.slamImpactWave.visible = false;
        this.slamImpactMaterial.opacity = 0;
        this.#resetModelPose();
        this.mode = 'CHASE';
        this.stateElapsed = 0;
        this.attackCooldownRemaining = 2.35;
      }
    }
  }

  update(delta, elapsed = 0) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 1 / 15));
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    this.#updateDeathAsh(safeDelta);
    this.#updatePoison(safeDelta, safeElapsed);
    this.hitFlashRemaining = Math.max(0, this.hitFlashRemaining - safeDelta);
    this.#syncMaterialGlow();
    if (this.hitFlashRemaining > 0) {
      const flash = this.hitFlashRemaining / 0.16;
      for (const material of Object.values(this.materials)) {
        material.emissive.setHex(0xffe0d4);
        material.emissiveIntensity = Math.max(material.emissiveIntensity, flash * 1.8);
      }
    }

    if (this.dying) {
      this.deathElapsed += safeDelta;
      const progress = THREE.MathUtils.clamp(this.deathElapsed / 0.85, 0, 1);
      this.model.position.y = -progress * 1.15;
      this.model.rotation.z = progress * 0.48;
      this.model.scale.set(1.8, 1.8 * Math.max(0.05, 1 - progress * 0.92), 1.8);
      if (progress >= 1) this.model.visible = false;
      if (this.deathElapsed >= 1.50) {
        this.dying = false;
        this.object3d.visible = false;
      }
      return;
    }
    if (!this.enabled || !this.active || !this.alive) return;

    this.stateElapsed += safeDelta;
    this.attackCooldownRemaining = Math.max(0, this.attackCooldownRemaining - safeDelta);
    this.pawn.object3d.getWorldPosition(this.playerWorldPosition);
    this.toPlayer.set(
      this.playerWorldPosition.x - this.object3d.position.x,
      0,
      this.playerWorldPosition.z - this.object3d.position.z
    );
    this.#facePlayer(1 - Math.exp(-safeDelta * 8));

    if (['SWING_WINDUP', 'SWING_RECOVERY', 'SLAM_WINDUP', 'SLAM_RECOVERY'].includes(this.mode)) {
      this.#updateAttackAnimation(safeDelta);
      return;
    }

    const distance = this.toPlayer.length();
    if (this.attackCooldownRemaining <= 0) {
      if (this.phase === 2 && distance <= 3.10 && this.attackCycle % 2 === 1) {
        this.attackCycle += 1;
        this.#startAttack('SLAM_WINDUP');
        return;
      }
      if (distance <= ASH_KNIGHT_PRESET.swingRange) {
        this.attackCycle += 1;
        this.#startAttack('SWING_WINDUP');
        return;
      }
    }

    this.mode = 'CHASE';
    if (distance > 1.45) this.#moveTowardPlayer(safeDelta);
    const gait = Math.sin(safeElapsed * (this.phase === 2 ? 7.4 : 5.8));
    this.model.position.y = Math.abs(gait) * 0.025;
    this.leftArm.rotation.x = 0.04 + gait * 0.08;
    this.rightArm.rotation.x = -0.08 - gait * 0.08;
  }

  resolvePawnMovement(previousPosition, currentPosition, pawnRadius = 0.28, velocity = null) {
    if (!this.alive || !this.object3d.visible || !previousPosition || !currentPosition) return 0;
    const minimumDistance = this.radius + Math.max(0, Number(pawnRadius) || 0);
    const deltaX = currentPosition.x - this.object3d.position.x;
    const deltaZ = currentPosition.z - this.object3d.position.z;
    const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
    if (distanceSquared >= minimumDistance * minimumDistance) return 0;
    const distance = Math.sqrt(Math.max(distanceSquared, 1e-8));
    const normalX = distance > 1e-4 ? deltaX / distance : 1;
    const normalZ = distance > 1e-4 ? deltaZ / distance : 0;
    currentPosition.x = this.object3d.position.x + normalX * minimumDistance;
    currentPosition.z = this.object3d.position.z + normalZ * minimumDistance;
    if (velocity) {
      const intoBoss = velocity.x * normalX + velocity.z * normalZ;
      if (intoBoss < 0) {
        velocity.x -= normalX * intoBoss;
        velocity.z -= normalZ * intoBoss;
      }
    }
    return 3;
  }

  get isPoisoned() {
    return this.alive && this.poisonTimer > 0;
  }

  get position() {
    return this.object3d.position;
  }

  get state() {
    return Object.freeze({
      name: ASH_KNIGHT_PRESET.name,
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
      totalHitsOnPlayer: this.totalHitsOnPlayer
    });
  }

  dispose() {
    this.enabled = false;
    this.active = false;
    this.playerHealth = null;
    this.haptics = null;
    this.onHealthChanged = null;
    this.onPhaseChanged = null;
    this.onAttackImpact = null;
    this.onDeath = null;
    this.onActivated = null;
  }
}
