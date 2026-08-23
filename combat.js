import * as THREE from 'three';
import {
  BLOOD_DECAL_PRESET,
  PALETTE,
  PersistentBloodDecalField
} from './renderEngine.js';
import {
  getEquipmentBonuses,
  getWeaponBonusDamage,
  getWeaponCombatProfile
} from './items.js';
import { resolveClassDefinition } from './classes.js';

export const COMBAT_PRESET = Object.freeze({
  maxStamina: 100,
  attackCost: 38,
  staminaRegenPerSecond: 24,
  staminaRegenDelay: 0.50,
  attackDuration: 0.78,
  attackCooldown: 1.05,
  attackMovementScale: 0.50,
  attackHitTime: 0.29,
  attackRange: 1.70,
  attackArcDegrees: 60,
  dummyFlashDuration: 0.18,
  dummyMaxHp: 100,
  attackDamage: 20,
  knockbackInitialSpeed: 4.8,
  knockbackDrag: 12,
  knockbackStopSpeed: 0.045,
  hitJitterDuration: 0.14,
  hitJitterAmplitude: 0.07,
  deathSinkDuration: 0.50,
  deathSinkDistance: 1.72,
  deathMinimumScaleY: 0.08,
  maximumGroundMarks: BLOOD_DECAL_PRESET.maximumMarks,
  criticalBloodRatio: BLOOD_DECAL_PRESET.criticalDamageRatio,
  ashRewardMinimum: 10,
  ashRewardMaximum: 15,
  ashFeedbackDuration: 1.10,
  maximumAshFeedbackItems: 8,
  poisonTickInterval: 1,
  maximumMagicProjectiles: 8,
  magicProjectileSpeed: 7.5,
  magicProjectileLifetime: 2.25,
  magicProjectileRadius: 0.13,
  magicProjectileDamage: 28,
  maximumMagicBursts: 8,
  magicBurstDuration: 0.30,
  standardHitStopDuration: 0.034,
  heavyHitStopDuration: 0.045,
  magicHitStopDuration: 0.040,
  comboRecoveryDuration: 0.35
});

export const PLAYER_HEALTH_PRESET = Object.freeze({
  maxHealth: 100,
  invulnerabilityDuration: 0.50,
  flickerRate: 18,
  lowHealthThreshold: 0.30,
  etherealBarrierDuration: 2.50,
  etherealBarrierReduction: 0.30,
  etherealBarrierCooldown: 12
});

export const ASH_FLASK_VISUAL_PRESET = Object.freeze({
  particleCount: 14,
  effectDuration: 0.82,
  riseDistance: 1.18,
  orbitRadius: 0.34
});

const ENEMY_COLORS = Object.freeze({
  skeleton: PALETTE.skeletonBone,
  skeletonWeapon: 0x70402d,
  crawler: PALETTE.crawlerChitin,
  crawlerEyes: PALETTE.crawlerEye,
  shadowWolf: PALETTE.shadowWolf,
  shadowWolfEyes: PALETTE.shadowWolfEye,
  corruptedTreant: PALETTE.corruptedTreant,
  corruptedTreantCore: PALETTE.corruptedTreantCore,
  hit: 0xffd8cf,
  wake: 0xff2b1f,
  poison: 0x72e36b,
  stun: 0xffd170
});

const ENEMY_TYPES = Object.freeze([
  'skeleton',
  'crawler',
  'shadow_wolf',
  'corrupted_treant'
]);

const ENEMY_VISUAL_PRESETS = Object.freeze({
  skeleton: Object.freeze({ maxHp: 100, radius: 0.40, speed: 1, gait: 9 }),
  crawler: Object.freeze({ maxHp: 65, radius: 0.36, speed: 1.35, gait: 15 }),
  shadow_wolf: Object.freeze({ maxHp: 60, radius: 0.42, speed: 2.25, gait: 17 }),
  corrupted_treant: Object.freeze({ maxHp: 180, radius: 0.58, speed: 0.45, gait: 4.2 })
});

function normaliseEnemyType(type) {
  return ENEMY_TYPES.includes(type) ? type : 'skeleton';
}

function getEnemyVisualColors(type) {
  if (type === 'crawler') {
    return Object.freeze({ main: ENEMY_COLORS.crawler, accent: ENEMY_COLORS.crawlerEyes });
  }
  if (type === 'shadow_wolf') {
    return Object.freeze({ main: ENEMY_COLORS.shadowWolf, accent: ENEMY_COLORS.shadowWolfEyes });
  }
  if (type === 'corrupted_treant') {
    return Object.freeze({
      main: ENEMY_COLORS.corruptedTreant,
      accent: ENEMY_COLORS.corruptedTreantCore
    });
  }
  return Object.freeze({ main: ENEMY_COLORS.skeleton, accent: ENEMY_COLORS.skeletonWeapon });
}

function makeDummySurfaceMaterial(roughness, metalness = 0.01, elite = false) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: elite ? 0x6f1f0c : 0x000000,
    emissiveIntensity: elite ? 0.48 : 0,
    roughness,
    metalness,
    flatShading: true,
    vertexColors: true
  });
}

function makeEliteGlowMaterial(color = 0xd8642a) {
  return new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
}

function makeDummyOutlineMaterial() {
  return new THREE.MeshBasicMaterial({
    color: PALETTE.ink,
    side: THREE.BackSide,
    toneMapped: false
  });
}

function makeEnemyAccentMaterial(type, elite = false) {
  if (type !== 'skeleton') {
    return new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      toneMapped: false
    });
  }
  return makeDummySurfaceMaterial(0.72, 0.32, elite);
}

function part(group, geometryFactory, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  return { group, geometryFactory, position, rotation, scale };
}

function mergeEnemyParts(parts, groups, expansion = 1) {
  const allowedGroups = new Set(Array.isArray(groups) ? groups : [groups]);
  const positions = [];
  const normals = [];
  const position = new THREE.Vector3();
  const rotation = new THREE.Euler();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const matrix = new THREE.Matrix4();

  for (const descriptor of parts) {
    if (!allowedGroups.has(descriptor.group)) continue;
    const source = descriptor.geometryFactory();
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    source.dispose();
    position.fromArray(descriptor.position);
    rotation.fromArray(descriptor.rotation);
    quaternion.setFromEuler(rotation);
    scale.fromArray(descriptor.scale).multiplyScalar(expansion);
    matrix.compose(position, quaternion, scale);
    geometry.applyMatrix4(matrix);
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    positions.push(...geometry.getAttribute('position').array);
    normals.push(...geometry.getAttribute('normal').array);
    geometry.dispose();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createSkeletonParts() {
  const pieces = [
    part('main', () => new THREE.CylinderGeometry(0.055, 0.075, 0.68, 5), [-0.13, 0.36, 0]),
    part('main', () => new THREE.CylinderGeometry(0.055, 0.075, 0.68, 5), [0.13, 0.36, 0]),
    part('main', () => new THREE.BoxGeometry(0.34, 0.12, 0.18), [0, 0.73, 0]),
    part('main', () => new THREE.CylinderGeometry(0.052, 0.052, 0.62, 5), [0, 1.06, 0]),
    part('main', () => new THREE.BoxGeometry(0.52, 0.055, 0.12), [0, 1.17, 0]),
    part('main', () => new THREE.BoxGeometry(0.48, 0.055, 0.12), [0, 1.29, 0]),
    part('main', () => new THREE.BoxGeometry(0.42, 0.055, 0.12), [0, 1.41, 0]),
    part('main', () => new THREE.BoxGeometry(0.07, 0.43, 0.12), [0, 1.28, 0]),
    part('main', () => new THREE.CylinderGeometry(0.052, 0.065, 0.64, 5), [-0.36, 1.10, 0], [0, 0, -0.13]),
    part('main', () => new THREE.CylinderGeometry(0.052, 0.065, 0.64, 5), [0.36, 1.10, 0], [0, 0, 0.13]),
    part('main', () => new THREE.DodecahedronGeometry(0.23, 0), [0, 1.68, 0], [0, 0.18, 0], [0.92, 1.08, 0.88]),
    part('main', () => new THREE.BoxGeometry(0.24, 0.10, 0.17), [0, 1.52, -0.02]),
    part('accent', () => new THREE.BoxGeometry(0.075, 0.52, 0.035), [0.49, 0.91, -0.03], [0, 0, -0.14]),
    part('accent', () => new THREE.BoxGeometry(0.25, 0.055, 0.075), [0.45, 1.14, -0.03], [0, 0, -0.14]),
    part('accent', () => new THREE.CylinderGeometry(0.045, 0.045, 0.20, 5), [0.54, 0.61, -0.03], [0, 0, -0.14])
  ];
  return pieces;
}

function createCrawlerParts() {
  const pieces = [
    part('main', () => new THREE.IcosahedronGeometry(0.34, 0), [0, 0.43, 0.28], [0, 0.10, 0], [1.05, 0.62, 1.32]),
    part('main', () => new THREE.IcosahedronGeometry(0.35, 0), [0, 0.46, -0.05], [0, -0.08, 0], [1.12, 0.66, 1.25]),
    part('main', () => new THREE.IcosahedronGeometry(0.29, 0), [0, 0.43, -0.42], [0, 0.16, 0], [1.08, 0.63, 1.18])
  ];

  const legRows = [-0.34, 0.02, 0.34];
  for (let rowIndex = 0; rowIndex < legRows.length; rowIndex += 1) {
    for (const side of [-1, 1]) {
      const sweep = (rowIndex - 1) * 0.28 * side;
      pieces.push(
        part('main', () => new THREE.BoxGeometry(0.36, 0.07, 0.085), [side * 0.39, 0.30, legRows[rowIndex]], [0, sweep, side * 0.10]),
        part('main', () => new THREE.BoxGeometry(0.30, 0.055, 0.07), [side * 0.68, 0.22, legRows[rowIndex] + Math.sin(sweep) * 0.10], [0, sweep * 1.25, side * 0.20])
      );
    }
  }
  pieces.push(
    part('accent', () => new THREE.OctahedronGeometry(0.06, 0), [-0.13, 0.53, -0.66]),
    part('accent', () => new THREE.OctahedronGeometry(0.06, 0), [0.13, 0.53, -0.66])
  );
  return pieces;
}

function createShadowWolfParts() {
  const pieces = [
    part('main', () => new THREE.BoxGeometry(0.62, 0.34, 1.08), [0, 0.57, 0.04], [0.03, 0, 0], [0.92, 0.82, 1.0]),
    part('main', () => new THREE.BoxGeometry(0.52, 0.46, 0.50), [0, 0.69, -0.51], [-0.12, 0, 0]),
    part('main', () => new THREE.BoxGeometry(0.43, 0.34, 0.43), [0, 0.73, -0.83], [-0.08, 0, 0]),
    part('main', () => new THREE.BoxGeometry(0.28, 0.20, 0.38), [0, 0.65, -1.13], [0.05, 0, 0]),
    part('main', () => new THREE.ConeGeometry(0.13, 0.34, 4), [-0.17, 1.03, -0.82], [0.08, 0, -0.15]),
    part('main', () => new THREE.ConeGeometry(0.13, 0.34, 4), [0.17, 1.03, -0.82], [0.08, 0, 0.15]),
    part('main', () => new THREE.BoxGeometry(0.15, 0.58, 0.16), [-0.24, 0.30, -0.48], [0.06, 0, -0.04]),
    part('main', () => new THREE.BoxGeometry(0.15, 0.58, 0.16), [0.24, 0.30, -0.48], [-0.04, 0, 0.05]),
    part('main', () => new THREE.BoxGeometry(0.14, 0.54, 0.15), [-0.23, 0.28, 0.44], [-0.04, 0, 0.04]),
    part('main', () => new THREE.BoxGeometry(0.14, 0.54, 0.15), [0.23, 0.28, 0.44], [0.05, 0, -0.05]),
    part('main', () => new THREE.CylinderGeometry(0.055, 0.10, 0.82, 5), [0, 0.68, 0.87], [1.08, 0, 0]),
    part('accent', () => new THREE.OctahedronGeometry(0.055, 0), [-0.105, 0.79, -1.22]),
    part('accent', () => new THREE.OctahedronGeometry(0.055, 0), [0.105, 0.79, -1.22])
  ];
  return pieces;
}

function createCorruptedTreantParts() {
  const pieces = [
    part('main', () => new THREE.CylinderGeometry(0.34, 0.54, 1.78, 7, 3), [0, 1.12, 0], [0.02, 0.12, -0.03]),
    part('main', () => new THREE.DodecahedronGeometry(0.43, 0), [0, 2.12, -0.03], [0.08, 0.24, 0], [0.86, 1.10, 0.84]),
    part('main', () => new THREE.CylinderGeometry(0.12, 0.19, 1.18, 6), [-0.55, 1.36, 0], [0.10, 0, -0.78]),
    part('main', () => new THREE.CylinderGeometry(0.12, 0.19, 1.22, 6), [0.58, 1.40, 0.02], [-0.08, 0, 0.82]),
    part('main', () => new THREE.CylinderGeometry(0.07, 0.12, 0.66, 5), [-0.91, 1.68, 0.03], [0.18, 0.12, -0.48]),
    part('main', () => new THREE.CylinderGeometry(0.07, 0.12, 0.70, 5), [0.96, 1.72, 0.02], [-0.16, -0.10, 0.52]),
    part('main', () => new THREE.CylinderGeometry(0.17, 0.24, 0.82, 6), [-0.25, 0.34, 0], [0.08, 0, 0.16]),
    part('main', () => new THREE.CylinderGeometry(0.17, 0.24, 0.82, 6), [0.27, 0.34, 0], [-0.06, 0, -0.18]),
    part('main', () => new THREE.ConeGeometry(0.25, 0.76, 5), [-0.48, 0.12, 0.11], [0, 0, 1.16]),
    part('main', () => new THREE.ConeGeometry(0.25, 0.82, 5), [0.49, 0.11, -0.08], [0, 0, -1.12]),
    part('accent', () => new THREE.IcosahedronGeometry(0.17, 0), [0, 1.38, -0.39], [0, 0.20, 0], [0.84, 1.22, 0.48]),
    part('accent', () => new THREE.OctahedronGeometry(0.055, 0), [-0.13, 2.18, -0.34]),
    part('accent', () => new THREE.OctahedronGeometry(0.055, 0), [0.13, 2.18, -0.34])
  ];
  return pieces;
}

function createEnemyGeometrySet(type, includeEliteGlow = false) {
  const parts = type === 'crawler'
    ? createCrawlerParts()
    : type === 'shadow_wolf'
      ? createShadowWolfParts()
      : type === 'corrupted_treant'
        ? createCorruptedTreantParts()
        : createSkeletonParts();
  const geometry = {
    main: mergeEnemyParts(parts, 'main'),
    accent: mergeEnemyParts(parts, 'accent'),
    outline: mergeEnemyParts(parts, ['main', 'accent'], 1.065)
  };
  if (includeEliteGlow) {
    geometry.eliteGlow = mergeEnemyParts(parts, ['main', 'accent'], 1.115);
  }
  return geometry;
}

function createGroundMarkGeometry() {
  const radii = [1.00, 0.72, 1.08, 0.79, 1.14, 0.68, 1.04, 0.83, 1.12, 0.75];
  const positions = [];
  for (let index = 0; index < radii.length; index += 1) {
    const nextIndex = (index + 1) % radii.length;
    const angle = (index / radii.length) * Math.PI * 2;
    const nextAngle = (nextIndex / radii.length) * Math.PI * 2;
    const radius = radii[index] * 0.50;
    const nextRadius = radii[nextIndex] * 0.50;
    positions.push(
      0, 0, 0,
      Math.cos(nextAngle) * nextRadius, 0, Math.sin(nextAngle) * nextRadius,
      Math.cos(angle) * radius, 0, Math.sin(angle) * radius
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function proceduralNoise(sequence, salt) {
  const value = Math.sin((sequence + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function normalizeColorPalette(colors, fallback) {
  if (!Array.isArray(colors) || colors.length === 0) return [...fallback];
  const normalized = colors
    .map((color) => Number(color))
    .filter((color) => Number.isFinite(color))
    .map((color) => Math.max(0, Math.min(0xffffff, Math.trunc(color))));
  return normalized.length > 0 ? normalized : [...fallback];
}

export class ProceduralDecalField {
  constructor(options = {}) {
    this.capacity = Math.max(1, Math.floor(options.capacity ?? COMBAT_PRESET.maximumGroundMarks));
    this.floorY = options.floorY ?? -0.04;
    this.elevation = options.elevation ?? 0.014;
    this.activeCount = 0;
    this.totalMarks = 0;
    this.writeCursor = 0;
    this.marks = new Array(this.capacity);
    this.transform = new THREE.Object3D();
    this.color = new THREE.Color();
    this.hitPalette = normalizeColorPalette(
      options.hitPalette,
      [0x421014, 0x54151a, 0x351013]
    );
    this.deathPalette = normalizeColorPalette(
      options.deathPalette,
      [0x160b0d, 0x241012, 0x0b090b]
    );

    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    this.mesh = new THREE.InstancedMesh(createGroundMarkGeometry(), material, this.capacity);
    this.mesh.name = 'instanced-procedural-blood-and-ash-marks';
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(0x3a1013));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);

    this.object3d = new THREE.Group();
    this.object3d.name = 'procedural-ground-mark-pool';
    this.object3d.add(this.mesh);
  }

  addMark(position, kind = 'hit') {
    if (!position) return -1;
    const index = this.writeCursor;
    const sequence = this.totalMarks;
    const isDeath = kind === 'death';
    const rotation = proceduralNoise(sequence, position.x * 0.37 + position.z * 0.19) * Math.PI * 2;
    const widthNoise = proceduralNoise(sequence, 1.71);
    const depthNoise = proceduralNoise(sequence, 2.93);
    const baseWidth = isDeath ? 1.15 : 0.72;
    const baseDepth = isDeath ? 0.92 : 0.55;
    const scaleX = baseWidth * THREE.MathUtils.lerp(0.82, 1.18, widthNoise);
    const scaleZ = baseDepth * THREE.MathUtils.lerp(0.78, 1.22, depthNoise);
    const y = this.floorY + this.elevation + (sequence % 4) * 0.001;

    this.transform.position.set(position.x, y, position.z);
    this.transform.rotation.set(0, rotation, 0);
    this.transform.scale.set(scaleX, 1, scaleZ);
    this.transform.updateMatrix();
    this.mesh.setMatrixAt(index, this.transform.matrix);

    const palette = isDeath ? this.deathPalette : this.hitPalette;
    this.color.setHex(palette[sequence % palette.length]);
    this.mesh.setColorAt(index, this.color);

    this.marks[index] = Object.freeze({
      sequence,
      kind: isDeath ? 'death' : 'hit',
      x: position.x,
      y,
      z: position.z,
      scaleX,
      scaleZ
    });
    this.totalMarks += 1;
    this.writeCursor = (this.writeCursor + 1) % this.capacity;
    this.activeCount = Math.min(this.capacity, this.activeCount + 1);
    this.mesh.count = this.activeCount;
    this.mesh.visible = true;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
    return index;
  }

  get drawCalls() {
    return this.activeCount > 0 ? 1 : 0;
  }
}

export class AshRewardFeedback {
  constructor(options = {}) {
    if (!options.container?.appendChild) {
      throw new TypeError('AshRewardFeedback geçerli bir HTML kapsayıcısı bekler.');
    }
    if (!options.camera?.isCamera) {
      throw new TypeError('AshRewardFeedback geçerli bir Three.js kamera bekler.');
    }
    if (!options.renderer?.domElement?.getBoundingClientRect) {
      throw new TypeError('AshRewardFeedback geçerli bir Three.js renderer bekler.');
    }

    this.container = options.container;
    this.camera = options.camera;
    this.renderer = options.renderer;
    this.duration = Math.max(0.25, options.duration ?? COMBAT_PRESET.ashFeedbackDuration);
    this.maximumItems = Math.max(
      1,
      Math.floor(options.maximumItems ?? COMBAT_PRESET.maximumAshFeedbackItems)
    );
    this.heightOffset = options.heightOffset ?? 1.62;
    this.riseDistance = options.riseDistance ?? 0.72;
    this.items = [];
    this.projectedPosition = new THREE.Vector3();
  }

  show(amount, worldPosition) {
    const safeAmount = Math.max(0, Math.floor(Number(amount) || 0));
    if (safeAmount <= 0 || !worldPosition) return false;

    return this.showText(`+${safeAmount}`, worldPosition, {
      className: 'ash-reward-float'
    });
  }

  showText(text, worldPosition, options = {}) {
    const safeText = String(text ?? '').trim().slice(0, 80);
    if (!safeText || !worldPosition) return false;

    while (this.items.length >= this.maximumItems) this.#removeItem(this.items[0]);
    const element = this.container.ownerDocument.createElement('span');
    element.className = String(options.className ?? 'ash-reward-float');
    element.textContent = safeText;
    element.setAttribute('aria-hidden', 'true');
    this.container.appendChild(element);

    const item = {
      element,
      worldPosition: new THREE.Vector3(
        Number(worldPosition.x) || 0,
        Number(worldPosition.y) || 0,
        Number(worldPosition.z) || 0
      ),
      elapsed: 0
    };
    this.items.push(item);
    this.#positionItem(item, 0);
    return true;
  }

  update(delta) {
    const safeDelta = Math.max(0, Number(delta) || 0);
    for (let index = this.items.length - 1; index >= 0; index -= 1) {
      const item = this.items[index];
      item.elapsed += safeDelta;
      const progress = THREE.MathUtils.clamp(item.elapsed / this.duration, 0, 1);
      if (progress >= 1) {
        this.#removeItem(item);
        continue;
      }
      this.#positionItem(item, progress);
    }
  }

  clear() {
    while (this.items.length > 0) this.#removeItem(this.items[0]);
  }

  dispose() {
    this.clear();
  }

  #positionItem(item, progress) {
    const canvasRect = this.renderer.domElement.getBoundingClientRect();
    const containerRect = this.container.getBoundingClientRect();
    this.projectedPosition.copy(item.worldPosition);
    this.projectedPosition.y += this.heightOffset + this.riseDistance * progress;
    this.projectedPosition.project(this.camera);

    const isVisible = this.projectedPosition.z >= -1 && this.projectedPosition.z <= 1 &&
      this.projectedPosition.x >= -1.15 && this.projectedPosition.x <= 1.15 &&
      this.projectedPosition.y >= -1.15 && this.projectedPosition.y <= 1.15;
    item.element.hidden = !isVisible;
    if (!isVisible) return;

    const left = canvasRect.left - containerRect.left +
      (this.projectedPosition.x * 0.5 + 0.5) * canvasRect.width;
    const top = canvasRect.top - containerRect.top +
      (-this.projectedPosition.y * 0.5 + 0.5) * canvasRect.height;
    const fade = 1 - THREE.MathUtils.smoothstep(progress, 0.55, 1);
    const scale = THREE.MathUtils.lerp(0.88, 1.08, Math.min(1, progress * 4));
    item.element.style.left = `${left.toFixed(1)}px`;
    item.element.style.top = `${top.toFixed(1)}px`;
    item.element.style.opacity = fade.toFixed(3);
    item.element.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
  }

  #removeItem(item) {
    const index = this.items.indexOf(item);
    if (index >= 0) this.items.splice(index, 1);
    item.element.remove();
  }
}

export class EnemyDummyField {
  constructor(descriptors = [], options = {}) {
    if (!Array.isArray(descriptors)) {
      throw new TypeError('EnemyDummyField bir kukla tanım dizisi bekler.');
    }

    this.object3d = new THREE.Group();
    this.object3d.name = 'enemy-dummy-field';
    this.flashDuration = options.flashDuration ?? COMBAT_PRESET.dummyFlashDuration;
    this.defaultMaxHp = options.maxHp ?? COMBAT_PRESET.dummyMaxHp;
    this.knockbackInitialSpeed = options.knockbackInitialSpeed ?? COMBAT_PRESET.knockbackInitialSpeed;
    this.knockbackDrag = options.knockbackDrag ?? COMBAT_PRESET.knockbackDrag;
    this.knockbackStopSpeed = options.knockbackStopSpeed ?? COMBAT_PRESET.knockbackStopSpeed;
    this.hitJitterDuration = options.hitJitterDuration ?? COMBAT_PRESET.hitJitterDuration;
    this.hitJitterAmplitude = options.hitJitterAmplitude ?? COMBAT_PRESET.hitJitterAmplitude;
    this.deathSinkDuration = options.deathSinkDuration ?? COMBAT_PRESET.deathSinkDuration;
    this.deathSinkDistance = options.deathSinkDistance ?? COMBAT_PRESET.deathSinkDistance;
    this.deathMinimumScaleY = options.deathMinimumScaleY ?? COMBAT_PRESET.deathMinimumScaleY;
    this.hitColor = new THREE.Color(options.hitColor ?? ENEMY_COLORS.hit);
    this.wakeColor = new THREE.Color(options.wakeColor ?? ENEMY_COLORS.wake);
    this.poisonColor = new THREE.Color(options.poisonColor ?? ENEMY_COLORS.poison);
    this.stunColor = new THREE.Color(options.stunColor ?? ENEMY_COLORS.stun);
    this.elite = options.elite === true || descriptors.some((descriptor) => descriptor.elite === true);
    this.eliteGlowColor = new THREE.Color(options.eliteGlowColor ?? 0xd8642a);
    this.eliteBodyTint = new THREE.Color(options.eliteBodyTint ?? 0xb64d23);
    this.attackTelegraphColor = new THREE.Color(options.attackTelegraphColor ?? 0xff160d);
    this.poisonTickInterval = Math.max(
      0.10,
      Number(options.poisonTickInterval ?? COMBAT_PRESET.poisonTickInterval) || 1
    );
    this.poisonElapsed = 0;
    this.poisonTransform = new THREE.Object3D();
    this.poisonSparkMesh = null;
    this.statusEvents = [];
    this.criticalBloodRatio = THREE.MathUtils.clamp(
      Number(options.criticalBloodRatio ?? COMBAT_PRESET.criticalBloodRatio) || 0,
      0.05,
      1
    );
    this.useInternalPoisonVisuals = options.internalPoisonVisuals !== false;
    this.decalField = options.decalField instanceof PersistentBloodDecalField
      ? options.decalField
      : new PersistentBloodDecalField({
        capacity: options.maximumGroundMarks ?? COMBAT_PRESET.maximumGroundMarks,
        floorY: options.decalFloorY ?? -0.04,
        hitPalette: options.decalPalette?.hitMarks,
        deathPalette: options.decalPalette?.deathMarks
      });
    this.typeCounts = Object.fromEntries(ENEMY_TYPES.map((type) => [type, 0]));
    this.targets = descriptors.map((descriptor, index) => {
      const type = normaliseEnemyType(descriptor.type);
      const visualPreset = ENEMY_VISUAL_PRESETS[type];
      const visualColors = getEnemyVisualColors(type);
      const visualIndex = this.typeCounts[type];
      this.typeCounts[type] += 1;
      const maxHp = descriptor.maxHp ?? (type === 'skeleton'
        ? this.defaultMaxHp
        : visualPreset.maxHp);
      return {
        id: descriptor.id ?? index,
        type,
        visualIndex,
        roomIndex: descriptor.roomIndex ?? -1,
        position: descriptor.position.clone(),
        rotation: descriptor.rotation ?? 0,
        radius: descriptor.radius ?? visualPreset.radius,
        moveSpeedMultiplier: descriptor.moveSpeedMultiplier ?? visualPreset.speed,
        gaitFrequency: descriptor.gaitFrequency ?? visualPreset.gait,
        maxHp,
        hp: maxHp,
        alive: true,
        dying: false,
        removed: false,
        deathElapsed: 0,
        deathProgress: 0,
        knockbackVelocity: new THREE.Vector3(),
        flashRemaining: 0,
        wasFlashing: false,
        jitterElapsed: 0,
        jitterRemaining: 0,
        jitterOffsetY: 0,
        motionPhase: index * 1.73,
        motionStrength: 0,
        feedbackDuration: this.flashDuration,
        feedbackColor: this.hitColor.clone(),
        telegraphStrength: 0,
        telegraphColor: this.attackTelegraphColor.clone(),
        attackAnimationPhase: 'IDLE',
        attackAnimationProgress: 0,
        poisonTimer: 0,
        poisonTickAccumulator: 0,
        poisonDamagePerSecond: 0,
        poisonVisualPhase: index * 1.931,
        stunTimer: 0,
        elite: descriptor.elite === true || this.elite,
        mainColor: new THREE.Color(descriptor.mainColor ?? visualColors.main),
        accentColor: new THREE.Color(descriptor.accentColor ?? visualColors.accent)
      };
    });
    this.livingCount = this.targets.length;
    this.transform = new THREE.Object3D();
    this.meshSets = Object.create(null);
    this.meshes = [];
    this.#buildVisuals();
    this.object3d.add(this.decalField.object3d);
  }

  #buildVisuals() {
    for (const type of ENEMY_TYPES) {
      const count = this.typeCounts[type];
      if (count <= 0) continue;
      const geometry = createEnemyGeometrySet(type, this.elite);
      const materialProfile = type === 'crawler'
        ? { roughness: 0.88, metalness: 0.01 }
        : type === 'shadow_wolf'
          ? { roughness: 0.96, metalness: 0.015 }
          : type === 'corrupted_treant'
            ? { roughness: 1, metalness: 0 }
            : { roughness: 0.95, metalness: 0.01 };
      const mainSurface = new THREE.InstancedMesh(
        geometry.main,
        makeDummySurfaceMaterial(
          materialProfile.roughness,
          materialProfile.metalness,
          this.elite
        ),
        count
      );
      const accentSurface = new THREE.InstancedMesh(
        geometry.accent,
        makeEnemyAccentMaterial(type, this.elite),
        count
      );
      const outline = new THREE.InstancedMesh(
        geometry.outline,
        makeDummyOutlineMaterial(),
        count
      );
      const eliteGlow = this.elite
        ? new THREE.InstancedMesh(
            geometry.eliteGlow,
            makeEliteGlowMaterial(this.eliteGlowColor),
            count
          )
        : null;
      mainSurface.name = `${type}-procedural-main-surface`;
      accentSurface.name = `${type}-procedural-accent-surface`;
      outline.name = `${type}-procedural-ink-outline`;
      if (eliteGlow) eliteGlow.name = `${type}-elite-ember-glow-outline`;
      this.meshSets[type] = {
        mainSurface,
        accentSurface,
        outline,
        ...(eliteGlow ? { eliteGlow } : {})
      };
      this.meshes.push(outline, mainSurface, accentSurface);
      this.object3d.add(outline, mainSurface, accentSurface);
      if (eliteGlow) {
        eliteGlow.renderOrder = -1;
        this.meshes.push(eliteGlow);
        this.object3d.add(eliteGlow);
      }
    }

    for (let index = 0; index < this.targets.length; index += 1) {
      this.#writeTargetMatrices(index);
      this.#setTargetColors(index, 0);
    }

    for (const mesh of this.meshes) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.frustumCulled = false;
      mesh.renderOrder = mesh.name.includes('elite-ember-glow')
        ? -1
        : mesh.material.side === THREE.BackSide ? 0 : 1;
    }
    for (const { mainSurface, accentSurface } of Object.values(this.meshSets)) {
      mainSurface.instanceColor.setUsage(THREE.DynamicDrawUsage);
      accentSurface.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mainSurface.instanceColor.needsUpdate = true;
      accentSurface.instanceColor.needsUpdate = true;
    }
    if (this.useInternalPoisonVisuals) this.#buildPoisonSparkVisuals();
  }

  #buildPoisonSparkVisuals() {
    const count = this.targets.length * 3;
    if (count <= 0) return;
    const geometry = new THREE.SphereGeometry(0.04, 5, 3);
    const material = new THREE.MeshBasicMaterial({
      color: ENEMY_COLORS.poison,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.poisonSparkMesh = new THREE.InstancedMesh(geometry, material, count);
    this.poisonSparkMesh.name = 'instanced-enemy-poison-sparks';
    this.poisonSparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.poisonSparkMesh.frustumCulled = false;
    this.poisonSparkMesh.renderOrder = 5;
    this.object3d.add(this.poisonSparkMesh);
    this.#writePoisonSparkMatrices();
  }

  #writePoisonSparkMatrices() {
    if (!this.poisonSparkMesh) return;
    const transform = this.poisonTransform;
    for (let targetIndex = 0; targetIndex < this.targets.length; targetIndex += 1) {
      const target = this.targets[targetIndex];
      for (let sparkIndex = 0; sparkIndex < 3; sparkIndex += 1) {
        const instanceIndex = targetIndex * 3 + sparkIndex;
        if (!target.alive || target.poisonTimer <= 0) {
          transform.position.set(0, -1000 - instanceIndex, 0);
          transform.rotation.set(0, 0, 0);
          transform.scale.setScalar(0.001);
        } else {
          const phase = this.poisonElapsed * (4.8 + sparkIndex * 0.72) +
            target.poisonVisualPhase + sparkIndex * Math.PI * 0.66;
          const orbitRadius = target.radius * (0.52 + sparkIndex * 0.12);
          const pulse = 0.72 + Math.sin(phase * 1.83) * 0.22;
          transform.position.set(
            target.position.x + Math.cos(phase) * orbitRadius,
            0.42 + sparkIndex * 0.34 + Math.sin(phase * 1.31) * 0.13,
            target.position.z + Math.sin(phase) * orbitRadius
          );
          transform.rotation.set(phase * 0.31, phase, -phase * 0.22);
          transform.scale.setScalar(pulse);
        }
        transform.updateMatrix();
        this.poisonSparkMesh.setMatrixAt(instanceIndex, transform.matrix);
      }
    }
    this.poisonSparkMesh.instanceMatrix.needsUpdate = true;
  }

  #writeTargetMatrices(index) {
    const target = this.targets[index];
    const meshSet = target ? this.meshSets[target.type] : null;
    if (!meshSet) return;
    const transform = this.transform;
    const instanceIndex = target.visualIndex;

    if (target.removed) {
      transform.position.set(0, -1000 - index * 4, 0);
      transform.rotation.set(0, 0, 0);
      transform.scale.setScalar(0.001);
      transform.updateMatrix();
      for (const mesh of Object.values(meshSet)) mesh.setMatrixAt(instanceIndex, transform.matrix);
      return;
    }

    const deathEase = 1 - Math.pow(1 - target.deathProgress, 2);
    const verticalScale = THREE.MathUtils.lerp(1, this.deathMinimumScaleY, deathEase);
    const verticalOffset = target.jitterOffsetY - this.deathSinkDistance * deathEase;
    const gait = Math.sin(target.motionPhase) * target.motionStrength;
    const bob = gait * (target.type === 'crawler'
      ? 0.015
      : target.type === 'shadow_wolf'
        ? 0.036
        : target.type === 'corrupted_treant'
          ? 0.012
          : 0.026);
    const roll = gait * (target.type === 'crawler'
      ? 0.055
      : target.type === 'shadow_wolf'
        ? 0.072
        : target.type === 'corrupted_treant'
          ? 0.018
          : 0.030);
    let pitch = target.type === 'crawler'
      ? 0.015 + Math.abs(gait) * 0.018
      : target.type === 'shadow_wolf'
        ? 0.025 + Math.abs(gait) * 0.025
        : 0.01;
    let attackRoll = 0;
    let attackLift = 0;
    let attackLunge = 0;
    let attackScaleX = 1;
    let attackScaleY = 1;
    let attackScaleZ = 1;
    const attackProgress = THREE.MathUtils.clamp(target.attackAnimationProgress, 0, 1);
    const easedAttack = attackProgress * attackProgress * (3 - 2 * attackProgress);
    if (target.attackAnimationPhase === 'WINDUP') {
      if (target.type === 'crawler') {
        pitch -= easedAttack * 0.22;
        attackLunge = -easedAttack * 0.16;
        attackScaleX = 1 + easedAttack * 0.10;
        attackScaleY = 1 - easedAttack * 0.24;
        attackScaleZ = 1 + easedAttack * 0.12;
      } else if (target.type === 'shadow_wolf') {
        pitch -= easedAttack * 0.25;
        attackLunge = -easedAttack * 0.32;
        attackLift = -easedAttack * 0.10;
        attackScaleX = 1 + easedAttack * 0.12;
        attackScaleY = 1 - easedAttack * 0.20;
        attackScaleZ = 1 + easedAttack * 0.14;
      } else if (target.type === 'corrupted_treant') {
        pitch -= easedAttack * 0.18;
        attackRoll = Math.sin(target.motionPhase * 0.31) * easedAttack * 0.10;
        attackLift = easedAttack * 0.16;
        attackScaleX = 1 + easedAttack * 0.08;
        attackScaleY = 1 + easedAttack * 0.09;
      } else {
        pitch -= easedAttack * 0.34;
        attackRoll = -easedAttack * 0.28;
        attackLift = easedAttack * 0.12;
        attackLunge = -easedAttack * 0.12;
      }
    } else if (target.attackAnimationPhase === 'STRIKE') {
      const strikeArc = Math.sin(attackProgress * Math.PI);
      if (target.type === 'crawler') {
        pitch += strikeArc * 0.32;
        attackLunge = strikeArc * 0.46;
        attackScaleY = 0.82 + strikeArc * 0.20;
        attackScaleZ = 1 + strikeArc * 0.22;
      } else if (target.type === 'shadow_wolf') {
        pitch += strikeArc * 0.30;
        attackLunge = strikeArc * 0.82;
        attackLift = strikeArc * 0.12;
        attackScaleY = 0.82 + strikeArc * 0.18;
        attackScaleZ = 1 + strikeArc * 0.24;
      } else if (target.type === 'corrupted_treant') {
        pitch += strikeArc * 0.24;
        attackLift = strikeArc * 0.10;
        attackScaleX = 1 + strikeArc * 0.12;
        attackScaleZ = 1 + strikeArc * 0.10;
      } else {
        pitch += strikeArc * 0.48;
        attackRoll = strikeArc * 0.34;
        attackLunge = strikeArc * 0.34;
        attackLift = strikeArc * 0.05;
      }
    } else if (target.attackAnimationPhase === 'RECOVER') {
      const recovery = 1 - easedAttack;
      if (target.type === 'crawler') {
        pitch += recovery * 0.14;
        attackLunge = recovery * 0.18;
        attackScaleY = 0.90 + easedAttack * 0.10;
      } else if (target.type === 'shadow_wolf') {
        pitch += recovery * 0.16;
        attackLunge = recovery * 0.24;
        attackScaleY = 0.90 + easedAttack * 0.10;
      } else if (target.type === 'corrupted_treant') {
        pitch += recovery * 0.12;
        attackLift = recovery * 0.08;
      } else {
        pitch += recovery * 0.18;
        attackRoll = recovery * 0.15;
        attackLunge = recovery * 0.14;
      }
    }
    const forwardX = -Math.sin(target.rotation);
    const forwardZ = -Math.cos(target.rotation);
    transform.position.set(
      target.position.x + forwardX * attackLunge,
      verticalOffset + bob + attackLift,
      target.position.z + forwardZ * attackLunge
    );
    transform.rotation.set(pitch, target.rotation, roll + attackRoll);
    transform.scale.set(attackScaleX, verticalScale * attackScaleY, attackScaleZ);
    transform.updateMatrix();
    for (const mesh of Object.values(meshSet)) mesh.setMatrixAt(instanceIndex, transform.matrix);
  }

  #setTargetColors(index, flashStrength) {
    const target = this.targets[index];
    const meshSet = target ? this.meshSets[target.type] : null;
    if (!meshSet) return;
    const resolvedStrength = THREE.MathUtils.clamp(flashStrength, 0, 1);
    const mainColor = target.mainColor.clone().lerp(target.feedbackColor, resolvedStrength);
    const accentColor = target.accentColor.clone().lerp(target.feedbackColor, resolvedStrength);
    mainColor.lerp(target.telegraphColor, target.telegraphStrength);
    accentColor.lerp(target.telegraphColor, target.telegraphStrength);
    if (target.elite) {
      mainColor.lerp(this.eliteBodyTint, 0.20);
      accentColor.lerp(this.eliteGlowColor, 0.28);
    }
    meshSet.mainSurface.setColorAt(target.visualIndex, mainColor);
    meshSet.accentSurface.setColorAt(target.visualIndex, accentColor);
  }

  flashHit(index) {
    const target = this.targets[index];
    if (!target?.alive) return false;
    target.feedbackColor.copy(this.hitColor);
    target.feedbackDuration = this.flashDuration;
    target.flashRemaining = this.flashDuration;
    target.wasFlashing = true;
    target.jitterElapsed = 0;
    target.jitterRemaining = this.hitJitterDuration;
    target.jitterOffsetY = 0;
    this.#setTargetColors(index, 1);
    this.#markColorsDirty();
    return true;
  }

  flashWake(index, duration = 0.36) {
    const target = this.targets[index];
    if (!target?.alive) return false;
    const safeDuration = Math.max(0.05, duration);
    target.feedbackColor.copy(this.wakeColor);
    target.feedbackDuration = safeDuration;
    target.flashRemaining = safeDuration;
    target.wasFlashing = true;
    this.#setTargetColors(index, 1);
    this.#markColorsDirty();
    return true;
  }

  flashPoison(index, duration = 0.22) {
    const target = this.targets[index];
    if (!target?.alive) return false;
    const safeDuration = Math.max(0.05, Number(duration) || 0.22);
    target.feedbackColor.copy(this.poisonColor);
    target.feedbackDuration = safeDuration;
    target.flashRemaining = safeDuration;
    target.wasFlashing = true;
    target.jitterElapsed = 0;
    target.jitterRemaining = this.hitJitterDuration * 0.55;
    target.jitterOffsetY = 0;
    this.#setTargetColors(index, 1);
    this.#markColorsDirty();
    return true;
  }

  flashStun(index, duration = 0.28) {
    const target = this.targets[index];
    if (!target?.alive) return false;
    const safeDuration = Math.max(0.05, Number(duration) || 0.28);
    target.feedbackColor.copy(this.stunColor);
    target.feedbackDuration = safeDuration;
    target.flashRemaining = safeDuration;
    target.wasFlashing = true;
    target.motionStrength = 0;
    this.#setTargetColors(index, 1);
    this.#markColorsDirty();
    return true;
  }

  applyPoison(index, options = {}) {
    const target = this.targets[index];
    if (!target?.alive) {
      return Object.freeze({ applied: false, reason: 'INVALID_TARGET', poisonTimer: 0 });
    }
    const duration = Math.max(0, Number(options.duration) || 0);
    const damagePerSecond = Math.max(0, Number(options.damagePerSecond) || 0);
    if (duration <= 0 || damagePerSecond <= 0) {
      return Object.freeze({
        applied: false,
        reason: 'INVALID_POISON',
        poisonTimer: target.poisonTimer
      });
    }
    const refreshed = target.poisonTimer > 0;
    target.poisonTimer = Math.max(target.poisonTimer, duration);
    target.poisonDamagePerSecond = Math.max(target.poisonDamagePerSecond, damagePerSecond);
    this.flashPoison(index, 0.16);
    this.#writePoisonSparkMatrices();
    return Object.freeze({
      applied: true,
      refreshed,
      poisonTimer: target.poisonTimer,
      damagePerSecond: target.poisonDamagePerSecond
    });
  }

  applyStun(index, duration = 0.60) {
    const target = this.targets[index];
    const safeDuration = Math.max(0, Number(duration) || 0);
    if (!target?.alive || safeDuration <= 0) {
      return Object.freeze({
        applied: false,
        reason: !target?.alive ? 'INVALID_TARGET' : 'INVALID_STUN',
        stunTimer: target?.stunTimer ?? 0
      });
    }
    const refreshed = target.stunTimer > 0;
    target.stunTimer = Math.max(target.stunTimer, safeDuration);
    target.knockbackVelocity.set(0, 0, 0);
    target.motionStrength = 0;
    this.flashStun(index, Math.min(0.32, safeDuration));
    return Object.freeze({
      applied: true,
      refreshed,
      stunTimer: target.stunTimer
    });
  }

  consumeStatusEvents() {
    if (this.statusEvents.length === 0) return Object.freeze([]);
    const events = Object.freeze(this.statusEvents.splice(0).map((event) => Object.freeze(event)));
    return events;
  }

  getLivingCountForRoom(roomIndex) {
    const resolvedRoomIndex = Math.floor(Number(roomIndex));
    if (!Number.isFinite(resolvedRoomIndex) || resolvedRoomIndex < 0) return 0;
    return this.targets.reduce(
      (count, target) => count + Number(target.alive && target.roomIndex === resolvedRoomIndex),
      0
    );
  }

  setAttackTelegraph(index, strength) {
    const target = this.targets[index];
    if (!target?.alive) return false;
    const nextStrength = THREE.MathUtils.clamp(strength, 0, 1);
    if (Math.abs(nextStrength - target.telegraphStrength) < 0.002) return false;
    target.telegraphStrength = nextStrength;
    const flashStrength = target.feedbackDuration > 0
      ? target.flashRemaining / target.feedbackDuration
      : 0;
    this.#setTargetColors(index, flashStrength);
    this.#markColorsDirty();
    return true;
  }

  setAttackAnimation(index, phase = 'IDLE', progress = 0) {
    const target = this.targets[index];
    if (!target || target.removed) return false;
    const normalizedPhase = ['WINDUP', 'STRIKE', 'RECOVER'].includes(phase)
      ? phase
      : 'IDLE';
    const normalizedProgress = normalizedPhase === 'IDLE'
      ? 0
      : THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    if (
      target.attackAnimationPhase === normalizedPhase &&
      Math.abs(target.attackAnimationProgress - normalizedProgress) < 0.002
    ) return false;
    target.attackAnimationPhase = normalizedPhase;
    target.attackAnimationProgress = normalizedProgress;
    this.#writeTargetMatrices(index);
    const meshSet = this.meshSets[target.type];
    if (meshSet) {
      for (const mesh of Object.values(meshSet)) mesh.instanceMatrix.needsUpdate = true;
    }
    return true;
  }

  applyHit(index, damage, forward, options = {}) {
    const target = this.targets[index];
    if (!target?.alive || !Number.isFinite(damage) || damage <= 0) {
      return Object.freeze({ hit: false, killed: false, hp: target?.hp ?? 0 });
    }

    const knockbackMultiplier = Math.max(
      0,
      Number(options.knockbackMultiplier ?? 1) || 0
    );
    const damageType = options.damageType === 'poison' ? 'poison' : 'direct';
    if (damageType === 'poison') this.flashPoison(index);
    else this.flashHit(index);
    target.hp = Math.max(0, target.hp - damage);
    const killed = target.hp <= 0;
    const criticalHit = damageType !== 'poison' &&
      damage + 1e-6 >= target.maxHp * this.criticalBloodRatio;
    if (killed || (criticalHit && options.addHitMark !== false)) {
      this.decalField.addMark(target.position, killed ? 'death' : 'critical');
    }
    target.knockbackVelocity.set(forward?.x ?? 0, 0, forward?.z ?? 0);
    if (target.knockbackVelocity.lengthSq() > 1e-8) {
      target.knockbackVelocity
        .normalize()
        .multiplyScalar(this.knockbackInitialSpeed * knockbackMultiplier);
    }
    if (killed) {
      target.alive = false;
      target.dying = true;
      target.removed = false;
      target.deathElapsed = 0;
      target.deathProgress = 0;
      target.telegraphStrength = 0;
      target.poisonTimer = 0;
      target.poisonTickAccumulator = 0;
      target.poisonDamagePerSecond = 0;
      target.stunTimer = 0;
      this.livingCount = Math.max(0, this.livingCount - 1);
    }

    return Object.freeze({
      hit: true,
      killed,
      hp: target.hp,
      damage,
      damageType,
      criticalHit,
      knockbackMultiplier
    });
  }

  update(delta, collisionWorld = null) {
    if (this.meshes.length === 0) return;
    const safeDelta = Math.max(0, Math.min(delta, 1 / 15));
    this.poisonElapsed += safeDelta;
    let colorsChanged = false;
    let matricesChanged = false;
    for (let index = 0; index < this.targets.length; index += 1) {
      const target = this.targets[index];
      if (target.removed) continue;
      let targetVisualChanged = false;

      if (target.motionStrength > 0) {
        const previousStrength = target.motionStrength;
        target.motionStrength = Math.max(0, target.motionStrength - safeDelta * 7.5);
        targetVisualChanged ||= Math.abs(previousStrength - target.motionStrength) > 1e-5;
      }

      if (target.flashRemaining > 0) {
        target.flashRemaining = Math.max(0, target.flashRemaining - safeDelta);
        const strength = target.feedbackDuration > 0
          ? target.flashRemaining / target.feedbackDuration
          : 0;
        this.#setTargetColors(index, strength);
        colorsChanged = true;
      } else if (target.wasFlashing) {
        target.wasFlashing = false;
        this.#setTargetColors(index, 0);
        colorsChanged = true;
      }

      if (target.alive && target.poisonTimer > 0) {
        const activeDelta = Math.min(target.poisonTimer, safeDelta);
        target.poisonTimer = Math.max(0, target.poisonTimer - safeDelta);
        target.poisonTickAccumulator += activeDelta;
        while (
          target.alive &&
          target.poisonTickAccumulator + 1e-6 >= this.poisonTickInterval
        ) {
          target.poisonTickAccumulator -= this.poisonTickInterval;
          const tickDamage = target.poisonDamagePerSecond * this.poisonTickInterval;
          const result = this.applyHit(index, tickDamage, null, {
            knockbackMultiplier: 0,
            addHitMark: false,
            damageType: 'poison'
          });
          if (!result.hit) break;
          this.statusEvents.push({
            type: 'POISON_TICK',
            targetIndex: index,
            targetId: target.id,
            damage: result.damage,
            killed: result.killed,
            position: target.position.clone()
          });
          colorsChanged = true;
          targetVisualChanged = true;
        }
        if (target.poisonTimer <= 0 && target.alive) {
          target.poisonTickAccumulator = 0;
          target.poisonDamagePerSecond = 0;
        }
      }

      if (target.alive && target.stunTimer > 0) {
        target.stunTimer = Math.max(0, target.stunTimer - safeDelta);
        target.knockbackVelocity.set(0, 0, 0);
        target.motionStrength = 0;
        targetVisualChanged = true;
      }

      if (target.jitterRemaining > 0) {
        target.jitterElapsed = Math.min(
          this.hitJitterDuration,
          target.jitterElapsed + safeDelta
        );
        target.jitterRemaining = Math.max(0, this.hitJitterDuration - target.jitterElapsed);
        const progress = this.hitJitterDuration > 0
          ? THREE.MathUtils.clamp(target.jitterElapsed / this.hitJitterDuration, 0, 1)
          : 1;
        target.jitterOffsetY = Math.sin(progress * Math.PI * 5) *
          this.hitJitterAmplitude * (1 - progress);
        if (target.jitterRemaining <= 0) target.jitterOffsetY = 0;
        targetVisualChanged = true;
      } else if (target.jitterOffsetY !== 0) {
        target.jitterOffsetY = 0;
        targetVisualChanged = true;
      }

      if (target.dying) {
        target.deathElapsed = Math.min(
          this.deathSinkDuration,
          target.deathElapsed + safeDelta
        );
        target.deathProgress = this.deathSinkDuration > 0
          ? THREE.MathUtils.clamp(target.deathElapsed / this.deathSinkDuration, 0, 1)
          : 1;
        targetVisualChanged = true;
        if (target.deathProgress >= 1) {
          target.dying = false;
          target.removed = true;
        }
      }

      let targetMoved = false;
      if (target.alive || target.dying) {
        if (target.knockbackVelocity.lengthSq() <= this.knockbackStopSpeed ** 2) {
          target.knockbackVelocity.set(0, 0, 0);
        } else {
          const dragFactor = Math.exp(-this.knockbackDrag * safeDelta);
          const displacementScale = this.knockbackDrag > 1e-6
            ? (1 - dragFactor) / this.knockbackDrag
            : safeDelta;
          const movementX = target.knockbackVelocity.x * displacementScale;
          const movementZ = target.knockbackVelocity.z * displacementScale;
          const proposedX = target.position.x + movementX;
          if (this.#positionBlocked(index, proposedX, target.position.z, collisionWorld)) {
            target.knockbackVelocity.x = 0;
          } else {
            target.position.x = proposedX;
            targetMoved ||= Math.abs(movementX) > 1e-7;
          }

          const proposedZ = target.position.z + movementZ;
          if (this.#positionBlocked(index, target.position.x, proposedZ, collisionWorld)) {
            target.knockbackVelocity.z = 0;
          } else {
            target.position.z = proposedZ;
            targetMoved ||= Math.abs(movementZ) > 1e-7;
          }

          target.knockbackVelocity.multiplyScalar(dragFactor);
          if (target.knockbackVelocity.lengthSq() <= this.knockbackStopSpeed ** 2) {
            target.knockbackVelocity.set(0, 0, 0);
          }
        }
      }

      if (targetMoved) {
        target.motionPhase += Math.hypot(
          target.knockbackVelocity.x,
          target.knockbackVelocity.z
        ) * safeDelta * target.gaitFrequency;
        target.motionStrength = Math.max(target.motionStrength, 0.72);
      }

      if (targetVisualChanged || targetMoved) {
        this.#writeTargetMatrices(index);
        matricesChanged = true;
      }
    }
    if (colorsChanged) this.#markColorsDirty();
    if (matricesChanged) this.#markMatricesDirty();
    this.#writePoisonSparkMatrices();
  }

  #positionBlocked(index, x, z, collisionWorld) {
    const target = this.targets[index];
    if (collisionWorld?.isCircleBlocked?.(x, z, target.radius)) return true;

    for (let otherIndex = 0; otherIndex < this.targets.length; otherIndex += 1) {
      if (otherIndex === index) continue;
      const other = this.targets[otherIndex];
      if (!other.alive) continue;
      const minimumDistance = target.radius + other.radius;
      const deltaX = x - other.position.x;
      const deltaZ = z - other.position.z;
      if (deltaX * deltaX + deltaZ * deltaZ < minimumDistance * minimumDistance) return true;
    }
    return false;
  }

  moveTarget(index, movement, collisionWorld, pawnPosition = null, pawnRadius = 0.28) {
    const target = this.targets[index];
    if (
      !target?.alive ||
      target.stunTimer > 0 ||
      target.knockbackVelocity.lengthSq() > this.knockbackStopSpeed ** 2 ||
      !Number.isFinite(movement?.x) ||
      !Number.isFinite(movement?.z)
    ) return false;

    const proposedX = target.position.x + movement.x;
    const proposedZ = target.position.z + movement.z;
    let moved = false;

    if (
      !this.#positionBlocked(index, proposedX, target.position.z, collisionWorld) &&
      !this.#positionTouchesPawn(target, proposedX, target.position.z, pawnPosition, pawnRadius)
    ) {
      target.position.x = proposedX;
      moved ||= Math.abs(movement.x) > 1e-7;
    }

    if (
      !this.#positionBlocked(index, target.position.x, proposedZ, collisionWorld) &&
      !this.#positionTouchesPawn(target, target.position.x, proposedZ, pawnPosition, pawnRadius)
    ) {
      target.position.z = proposedZ;
      moved ||= Math.abs(movement.z) > 1e-7;
    }

    if (moved) {
      const movedDistance = Math.hypot(movement.x, movement.z);
      target.motionPhase += movedDistance * target.gaitFrequency;
      target.motionStrength = 1;
      const desiredRotation = Math.atan2(-movement.x, -movement.z);
      const rotationDelta = Math.atan2(
        Math.sin(desiredRotation - target.rotation),
        Math.cos(desiredRotation - target.rotation)
      );
      target.rotation += rotationDelta * 0.24;
      this.#writeTargetMatrices(index);
      this.#markMatricesDirty();
    }
    return moved;
  }

  pullTarget(index, towardPosition, distance = 1.5, collisionWorld = null, pawnRadius = 0.28) {
    const target = this.targets[index];
    const requestedDistance = Math.max(0, Number(distance) || 0);
    if (!target?.alive || !towardPosition || requestedDistance <= 0) {
      return Object.freeze({ applied: false, movedDistance: 0, reason: 'INVALID_PULL' });
    }
    const deltaX = towardPosition.x - target.position.x;
    const deltaZ = towardPosition.z - target.position.z;
    const initialDistance = Math.hypot(deltaX, deltaZ);
    const minimumDistance = target.radius + Math.max(0, Number(pawnRadius) || 0) + 0.06;
    const maximumMove = Math.min(requestedDistance, Math.max(0, initialDistance - minimumDistance));
    if (maximumMove <= 1e-6) {
      return Object.freeze({ applied: false, movedDistance: 0, reason: 'ALREADY_CLOSE' });
    }

    const directionX = deltaX / initialDistance;
    const directionZ = deltaZ / initialDistance;
    const steps = Math.max(1, Math.ceil(maximumMove / 0.08));
    const stepDistance = maximumMove / steps;
    const startX = target.position.x;
    const startZ = target.position.z;
    target.knockbackVelocity.set(0, 0, 0);
    for (let step = 0; step < steps; step += 1) {
      const proposedX = target.position.x + directionX * stepDistance;
      const proposedZ = target.position.z + directionZ * stepDistance;
      if (
        !this.#positionBlocked(index, proposedX, target.position.z, collisionWorld) &&
        !this.#positionTouchesPawn(target, proposedX, target.position.z, towardPosition, pawnRadius)
      ) target.position.x = proposedX;
      if (
        !this.#positionBlocked(index, target.position.x, proposedZ, collisionWorld) &&
        !this.#positionTouchesPawn(target, target.position.x, proposedZ, towardPosition, pawnRadius)
      ) target.position.z = proposedZ;
    }
    const movedDistance = Math.hypot(target.position.x - startX, target.position.z - startZ);
    if (movedDistance > 1e-6) {
      target.motionStrength = 1;
      target.motionPhase += movedDistance * target.gaitFrequency;
      target.rotation = Math.atan2(directionX, directionZ);
      this.#writeTargetMatrices(index);
      this.#markMatricesDirty();
    }
    return Object.freeze({
      applied: movedDistance > 1e-6,
      movedDistance,
      reason: movedDistance > 1e-6 ? 'TARGET_PULLED' : 'PULL_BLOCKED'
    });
  }

  faceTarget(index, position, response = 1) {
    const target = this.targets[index];
    if (!target?.alive || target.stunTimer > 0 || !position) return false;
    const deltaX = position.x - target.position.x;
    const deltaZ = position.z - target.position.z;
    if (deltaX * deltaX + deltaZ * deltaZ < 1e-8) return false;
    const desiredRotation = Math.atan2(-deltaX, -deltaZ);
    const rotationDelta = Math.atan2(
      Math.sin(desiredRotation - target.rotation),
      Math.cos(desiredRotation - target.rotation)
    );
    target.rotation += rotationDelta * THREE.MathUtils.clamp(response, 0, 1);
    this.#writeTargetMatrices(index);
    this.#markMatricesDirty();
    return true;
  }

  #positionTouchesPawn(target, x, z, pawnPosition, pawnRadius) {
    if (!pawnPosition) return false;
    const minimumDistance = target.radius + pawnRadius;
    const deltaX = x - pawnPosition.x;
    const deltaZ = z - pawnPosition.z;
    return deltaX * deltaX + deltaZ * deltaZ < minimumDistance * minimumDistance;
  }

  resolvePawnMovement(previousPosition, currentPosition, radius = 0.28, velocity = null) {
    const proposedX = currentPosition.x;
    const proposedZ = currentPosition.z;
    let collisionMask = 0;

    if (this.#circleTouchesLivingDummy(proposedX, previousPosition.z, radius)) {
      currentPosition.x = previousPosition.x;
      if (velocity) velocity.x = 0;
      collisionMask |= 1;
    }

    if (this.#circleTouchesLivingDummy(currentPosition.x, proposedZ, radius)) {
      currentPosition.z = previousPosition.z;
      if (velocity) velocity.z = 0;
      collisionMask |= 2;
    }
    return collisionMask;
  }

  #circleTouchesLivingDummy(x, z, radius) {
    for (const target of this.targets) {
      if (!target.alive) continue;
      const minimumDistance = radius + target.radius;
      const deltaX = x - target.position.x;
      const deltaZ = z - target.position.z;
      if (deltaX * deltaX + deltaZ * deltaZ <= minimumDistance * minimumDistance) return true;
    }
    return false;
  }

  #markColorsDirty() {
    for (const { mainSurface, accentSurface } of Object.values(this.meshSets)) {
      mainSurface.instanceColor.needsUpdate = true;
      accentSurface.instanceColor.needsUpdate = true;
    }
  }

  #markMatricesDirty() {
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }

  get drawCalls() {
    return this.meshes.length + this.decalField.drawCalls + (this.poisonSparkMesh ? 1 : 0);
  }

  get visualStats() {
    return Object.freeze({
      skeletons: this.typeCounts.skeleton,
      crawlers: this.typeCounts.crawler,
      shadowWolves: this.typeCounts.shadow_wolf,
      corruptedTreants: this.typeCounts.corrupted_treant,
      elite: this.elite,
      proceduralMeshes: this.meshes.length + (this.poisonSparkMesh ? 1 : 0),
      meshesPerActiveType: this.elite ? 4 : 3,
      drawCalls: this.drawCalls,
      poisoned: this.targets.filter((target) => target.alive && target.poisonTimer > 0).length,
      stunned: this.targets.filter((target) => target.alive && target.stunTimer > 0).length
    });
  }

  get decalCount() {
    return this.decalField.activeCount;
  }
}

export class PlayerHealthSystem {
  constructor(options = {}) {
    this.maxHealth = Math.max(1, options.maxHealth ?? PLAYER_HEALTH_PRESET.maxHealth);
    const requestedInitialHealth = Object.prototype.hasOwnProperty.call(options, 'initialHealth')
      ? Number(options.initialHealth)
      : this.maxHealth;
    this.health = THREE.MathUtils.clamp(
      Number.isFinite(requestedInitialHealth) ? requestedInitialHealth : this.maxHealth,
      0,
      this.maxHealth
    );
    this.damageReduction = Math.max(0, Number(options.damageReduction) || 0);
    this.invulnerabilityDuration = Math.max(
      0,
      options.invulnerabilityDuration ?? PLAYER_HEALTH_PRESET.invulnerabilityDuration
    );
    this.flickerRate = Math.max(1, options.flickerRate ?? PLAYER_HEALTH_PRESET.flickerRate);
    this.visualTarget = options.visualTarget?.isObject3D ? options.visualTarget : null;
    this.bloodDecalField = options.bloodDecalField instanceof PersistentBloodDecalField
      ? options.bloodDecalField
      : null;
    this.criticalBloodRatio = THREE.MathUtils.clamp(
      Number(options.criticalBloodRatio ?? COMBAT_PRESET.criticalBloodRatio) || 0,
      0.05,
      1
    );
    this.bloodWorldPosition = new THREE.Vector3();
    this.poisonStatusRemaining = 0;
    this.lowHealthThreshold = THREE.MathUtils.clamp(
      Number(options.lowHealthThreshold ?? PLAYER_HEALTH_PRESET.lowHealthThreshold) || 0,
      0,
      1
    );
    this.lowHealthDamageReduction = Math.max(
      0,
      Number(options.lowHealthDamageReduction) || 0
    );
    this.etherealBarrierEnabled = options.etherealBarrierEnabled === true;
    this.etherealBarrierDuration = Math.max(
      0,
      Number(options.etherealBarrierDuration ?? PLAYER_HEALTH_PRESET.etherealBarrierDuration) || 0
    );
    this.etherealBarrierReduction = THREE.MathUtils.clamp(
      Number(options.etherealBarrierReduction ?? PLAYER_HEALTH_PRESET.etherealBarrierReduction) || 0,
      0,
      0.95
    );
    this.etherealBarrierCooldown = Math.max(
      0,
      Number(options.etherealBarrierCooldown ?? PLAYER_HEALTH_PRESET.etherealBarrierCooldown) || 0
    );
    this.etherealBarrierRemaining = 0;
    this.etherealBarrierCooldownRemaining = 0;
    this.etherealBarrierElapsed = 0;
    this.etherealBarrierTriggers = 0;
    this.etherealBarrierMesh = null;
    this.healthFill = options.healthFill ?? null;
    this.healthValue = options.healthValue ?? null;
    this.healthTrack = options.healthTrack ?? null;
    this.onDamage = typeof options.onDamage === 'function' ? options.onDamage : null;
    this.onDeath = typeof options.onDeath === 'function' ? options.onDeath : null;
    this.onHealthChanged = typeof options.onHealthChanged === 'function'
      ? options.onHealthChanged
      : null;
    this.damageInterceptor = typeof options.damageInterceptor === 'function'
      ? options.damageInterceptor
      : null;
    this.haptics = options.haptics?.heavy ? options.haptics : null;
    this.isDead = this.health <= 0;
    this.invulnerabilityRemaining = 0;
    this.invulnerabilityElapsed = 0;
    this.dodgeInvulnerabilityActive = false;
    this.dodgeInvulnerabilityRemaining = 0;
    this.damageEvents = 0;
    this.blockedDamageEvents = 0;
    this.totalDamageTaken = 0;
    this.lastSourceIndex = -1;
    this.lastUiHealth = -1;
    this.#buildEtherealBarrierVisual();
    this.#syncUi(true);
    this.#emitHealthChanged('INITIALISED');
  }

  #buildEtherealBarrierVisual() {
    if (!this.visualTarget || !this.etherealBarrierEnabled) return;
    const geometry = new THREE.SphereGeometry(0.72, 10, 6);
    const material = new THREE.MeshBasicMaterial({
      color: 0x8bbcff,
      wireframe: true,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.etherealBarrierMesh = new THREE.Mesh(geometry, material);
    this.etherealBarrierMesh.name = 'novice-ethereal-barrier';
    this.etherealBarrierMesh.position.y = 0.82;
    this.etherealBarrierMesh.scale.set(0.82, 1.18, 0.82);
    this.etherealBarrierMesh.renderOrder = 7;
    this.etherealBarrierMesh.visible = false;
    this.visualTarget.add(this.etherealBarrierMesh);
  }

  takeDamage(amount, sourceIndex = -1, options = {}) {
    const invalidDamage = !Number.isFinite(amount) || amount <= 0;
    const damageType = options?.damageType === 'poison' ? 'poison' : 'direct';
    if (!this.isDead && !invalidDamage && this.damageInterceptor) {
      let interception = null;
      try {
        interception = this.damageInterceptor(Object.freeze({
          amount,
          sourceIndex,
          damageType,
          health: this.health,
          maxHealth: this.maxHealth
        }));
      } catch (error) {
        console.error('Hasar önleme kancası çalıştırılamadı.', error);
      }
      if (interception?.blocked === true) {
        this.blockedDamageEvents += 1;
        return Object.freeze({
          applied: false,
          damage: 0,
          rawDamage: amount,
          damageReduction: this.effectiveDamageReduction,
          barrierReduction: 0,
          mitigatedDamage: amount,
          health: this.health,
          maxHealth: this.maxHealth,
          killed: false,
          sourceIndex,
          reason: String(interception.reason ?? 'DAMAGE_INTERCEPTED'),
          parried: interception.parried === true,
          invulnerabilityRemaining: this.invulnerabilityRemaining,
          dodgeInvulnerabilityRemaining: this.dodgeInvulnerabilityRemaining
        });
      }
    }
    if (
      this.isDead ||
      invalidDamage ||
      this.dodgeInvulnerabilityActive ||
      this.invulnerabilityRemaining > 0
    ) {
      const reason = this.isDead
        ? 'DEAD'
        : invalidDamage
          ? 'INVALID_DAMAGE'
          : this.dodgeInvulnerabilityActive
            ? 'DODGE_INVULNERABLE'
            : 'INVULNERABLE';
      if (reason === 'INVULNERABLE' || reason === 'DODGE_INVULNERABLE') {
        this.blockedDamageEvents += 1;
      }
      return Object.freeze({
        applied: false,
        damage: 0,
        rawDamage: invalidDamage ? 0 : amount,
        damageReduction: this.effectiveDamageReduction,
        barrierReduction: this.isEtherealBarrierActive
          ? this.etherealBarrierReduction
          : 0,
        mitigatedDamage: 0,
        health: this.health,
        killed: this.isDead,
        sourceIndex,
        damageType,
        reason,
        invulnerabilityRemaining: this.invulnerabilityRemaining,
        dodgeInvulnerabilityRemaining: this.dodgeInvulnerabilityRemaining
      });
    }

    const effectiveDamageReduction = this.effectiveDamageReduction;
    const flatReducedDamage = Math.max(1, amount - effectiveDamageReduction);
    const barrierReduction = this.isEtherealBarrierActive
      ? this.etherealBarrierReduction
      : 0;
    const reducedDamage = Math.max(1, flatReducedDamage * (1 - barrierReduction));
    const damage = Math.min(this.health, reducedDamage);
    const mitigatedDamage = Math.max(0, amount - reducedDamage);
    this.health = Math.max(0, this.health - damage);
    this.damageEvents += 1;
    this.totalDamageTaken += damage;
    this.lastSourceIndex = sourceIndex;
    const killed = this.health <= 0;
    if (killed) {
      this.isDead = true;
      this.endDodgeInvulnerability();
      this.#deactivateEtherealBarrier();
      this.#finishInvulnerability();
    } else if (this.invulnerabilityDuration > 0) {
      this.invulnerabilityRemaining = this.invulnerabilityDuration;
      this.invulnerabilityElapsed = 0;
      if (this.visualTarget) this.visualTarget.visible = false;
    } else {
      this.#finishInvulnerability();
    }
    if (!killed) this.#tryTriggerEtherealBarrier();
    this.#syncUi(true);

    const result = Object.freeze({
      applied: true,
      damage,
      rawDamage: amount,
      damageReduction: effectiveDamageReduction,
      barrierReduction,
      mitigatedDamage,
      health: this.health,
      maxHealth: this.maxHealth,
      killed,
      sourceIndex,
      damageType,
      reason: 'DAMAGE_APPLIED',
      invulnerabilityRemaining: this.invulnerabilityRemaining,
      dodgeInvulnerabilityRemaining: this.dodgeInvulnerabilityRemaining
    });
    if (damageType === 'poison') {
      this.markPoisoned(options.poisonDuration ?? 1.15);
    }
    this.#emitHealthChanged('DAMAGE', result);
    const criticalHit = damage + 1e-6 >= this.maxHealth * this.criticalBloodRatio;
    if (this.bloodDecalField && (killed || criticalHit) && this.visualTarget) {
      this.visualTarget.getWorldPosition(this.bloodWorldPosition);
      this.bloodDecalField.addMark(
        this.bloodWorldPosition,
        killed ? 'death' : 'critical'
      );
    }
    this.haptics?.heavy?.();
    this.onDamage?.(result);
    if (killed) this.onDeath?.(result);
    return result;
  }

  heal(amount) {
    const requestedHealing = Number(amount);
    if (this.isDead || !Number.isFinite(requestedHealing) || requestedHealing <= 0) {
      return Object.freeze({
        applied: false,
        reason: this.isDead ? 'DEAD' : 'INVALID_HEALING',
        healed: 0,
        health: this.health,
        maxHealth: this.maxHealth
      });
    }
    const previousHealth = this.health;
    this.health = Math.min(this.maxHealth, this.health + requestedHealing);
    const healed = this.health - previousHealth;
    this.#syncUi(true);
    const result = Object.freeze({
      applied: healed > 0,
      reason: healed > 0 ? 'HEALTH_RESTORED' : 'ALREADY_FULL_HEALTH',
      healed,
      health: this.health,
      maxHealth: this.maxHealth
    });
    if (healed > 0) this.#emitHealthChanged('HEAL', result);
    return result;
  }

  markPoisoned(duration = 1.15) {
    if (this.isDead) return false;
    const safeDuration = Math.max(0, Number(duration) || 0);
    if (safeDuration <= 0) return false;
    this.poisonStatusRemaining = Math.max(this.poisonStatusRemaining, safeDuration);
    return true;
  }

  sacrificeHealth(amount, reason = 'HEALTH_SACRIFICE') {
    const cost = Math.max(0, Number(amount) || 0);
    if (this.isDead || cost <= 0 || this.health <= cost) {
      return Object.freeze({
        applied: false,
        reason: this.isDead ? 'DEAD' : cost <= 0 ? 'INVALID_COST' : 'INSUFFICIENT_HEALTH',
        cost,
        health: this.health,
        maxHealth: this.maxHealth
      });
    }
    this.health -= cost;
    this.#syncUi(true);
    const result = Object.freeze({
      applied: true,
      reason: String(reason),
      cost,
      health: this.health,
      maxHealth: this.maxHealth
    });
    this.#emitHealthChanged(String(reason), result);
    return result;
  }

  setDamageInterceptor(handler = null) {
    this.damageInterceptor = typeof handler === 'function' ? handler : null;
    return Boolean(this.damageInterceptor);
  }

  #emitHealthChanged(reason, result = null) {
    this.onHealthChanged?.(Object.freeze({
      reason,
      health: this.health,
      maxHealth: this.maxHealth,
      ratio: THREE.MathUtils.clamp(this.health / this.maxHealth, 0, 1),
      isDead: this.isDead,
      result
    }));
  }

  #tryTriggerEtherealBarrier() {
    if (
      !this.etherealBarrierEnabled ||
      this.etherealBarrierDuration <= 0 ||
      this.etherealBarrierReduction <= 0 ||
      this.etherealBarrierCooldownRemaining > 0 ||
      this.isDead
    ) return false;
    this.etherealBarrierRemaining = this.etherealBarrierDuration;
    this.etherealBarrierCooldownRemaining = this.etherealBarrierCooldown;
    this.etherealBarrierElapsed = 0;
    this.etherealBarrierTriggers += 1;
    if (this.etherealBarrierMesh) this.etherealBarrierMesh.visible = true;
    return true;
  }

  #deactivateEtherealBarrier() {
    this.etherealBarrierRemaining = 0;
    this.etherealBarrierElapsed = 0;
    if (this.etherealBarrierMesh) this.etherealBarrierMesh.visible = false;
  }

  update(delta) {
    const safeDelta = Math.max(0, Number(delta) || 0);
    this.poisonStatusRemaining = Math.max(0, this.poisonStatusRemaining - safeDelta);
    this.etherealBarrierCooldownRemaining = Math.max(
      0,
      this.etherealBarrierCooldownRemaining - safeDelta
    );
    if (this.etherealBarrierRemaining > 0) {
      this.etherealBarrierRemaining = Math.max(
        0,
        this.etherealBarrierRemaining - safeDelta
      );
      this.etherealBarrierElapsed += safeDelta;
      if (this.etherealBarrierMesh) {
        const pulse = 1 + Math.sin(this.etherealBarrierElapsed * 9) * 0.045;
        this.etherealBarrierMesh.rotation.y += safeDelta * 1.35;
        this.etherealBarrierMesh.rotation.z -= safeDelta * 0.42;
        this.etherealBarrierMesh.scale.set(0.82 * pulse, 1.18 * pulse, 0.82 * pulse);
      }
      if (this.etherealBarrierRemaining <= 0) this.#deactivateEtherealBarrier();
    }
    if (this.dodgeInvulnerabilityActive) {
      this.dodgeInvulnerabilityRemaining = Math.max(
        0,
        this.dodgeInvulnerabilityRemaining - safeDelta
      );
    }
    if (this.isDead || this.invulnerabilityRemaining <= 0) {
      if (this.visualTarget && !this.visualTarget.visible) this.visualTarget.visible = true;
      return;
    }

    this.invulnerabilityElapsed += safeDelta;
    this.invulnerabilityRemaining = Math.max(
      0,
      this.invulnerabilityRemaining - safeDelta
    );
    if (this.invulnerabilityRemaining <= 0) {
      this.#finishInvulnerability();
      return;
    }

    if (this.visualTarget) {
      const flickerStep = Math.floor(this.invulnerabilityElapsed * this.flickerRate);
      this.visualTarget.visible = flickerStep % 2 === 1;
    }
  }

  #finishInvulnerability() {
    this.invulnerabilityRemaining = 0;
    this.invulnerabilityElapsed = 0;
    if (this.visualTarget) this.visualTarget.visible = true;
  }

  setDamageReduction(value) {
    this.damageReduction = Math.max(0, Number(value) || 0);
    return this.damageReduction;
  }

  beginDodgeInvulnerability(duration = 0.20) {
    if (this.isDead) return false;
    this.dodgeInvulnerabilityActive = true;
    this.dodgeInvulnerabilityRemaining = Math.max(0, Number(duration) || 0);
    return true;
  }

  endDodgeInvulnerability() {
    this.dodgeInvulnerabilityActive = false;
    this.dodgeInvulnerabilityRemaining = 0;
  }

  #syncUi(force = false) {
    const roundedHealth = Math.round(this.health * 10) / 10;
    if (!force && Math.abs(roundedHealth - this.lastUiHealth) < 0.1) return;
    const ratio = THREE.MathUtils.clamp(this.health / this.maxHealth, 0, 1);
    if (this.healthFill) this.healthFill.style.transform = `scaleX(${ratio})`;
    if (this.healthValue) {
      this.healthValue.textContent = `${Math.ceil(this.health)} / ${this.maxHealth}`;
    }
    if (this.healthTrack) {
      this.healthTrack.setAttribute('aria-valuemax', String(this.maxHealth));
      this.healthTrack.setAttribute('aria-valuenow', String(Math.round(this.health)));
    }
    this.lastUiHealth = roundedHealth;
  }

  get state() {
    return Object.freeze({
      health: this.health,
      maxHealth: this.maxHealth,
      damageReduction: this.damageReduction,
      effectiveDamageReduction: this.effectiveDamageReduction,
      lowHealthArmorActive: this.isLowHealthArmorActive,
      etherealBarrierActive: this.isEtherealBarrierActive,
      etherealBarrierRemaining: this.etherealBarrierRemaining,
      etherealBarrierCooldownRemaining: this.etherealBarrierCooldownRemaining,
      etherealBarrierReduction: this.etherealBarrierReduction,
      etherealBarrierTriggers: this.etherealBarrierTriggers,
      poisoned: this.isPoisoned,
      poisonStatusRemaining: this.poisonStatusRemaining,
      isDead: this.isDead,
      isInvulnerable: this.isInvulnerable,
      isDodgeInvulnerable: this.dodgeInvulnerabilityActive,
      invulnerabilityRemaining: this.invulnerabilityRemaining,
      dodgeInvulnerabilityRemaining: this.dodgeInvulnerabilityRemaining,
      damageEvents: this.damageEvents,
      blockedDamageEvents: this.blockedDamageEvents,
      totalDamageTaken: this.totalDamageTaken,
      lastSourceIndex: this.lastSourceIndex
    });
  }

  get isInvulnerable() {
    return this.dodgeInvulnerabilityActive || this.invulnerabilityRemaining > 0;
  }

  get isPoisoned() {
    return !this.isDead && this.poisonStatusRemaining > 0;
  }

  get isLowHealthArmorActive() {
    return this.lowHealthDamageReduction > 0 &&
      this.health > 0 &&
      this.health / this.maxHealth < this.lowHealthThreshold;
  }

  get effectiveDamageReduction() {
    return this.damageReduction + (
      this.isLowHealthArmorActive ? this.lowHealthDamageReduction : 0
    );
  }

  get isEtherealBarrierActive() {
    return this.etherealBarrierRemaining > 0;
  }

  dispose() {
    this.onDamage = null;
    this.onDeath = null;
    this.onHealthChanged = null;
    this.damageInterceptor = null;
    this.haptics = null;
    this.bloodDecalField = null;
    this.poisonStatusRemaining = 0;
    this.#deactivateEtherealBarrier();
    if (this.etherealBarrierMesh) {
      this.etherealBarrierMesh.removeFromParent();
      this.etherealBarrierMesh.geometry?.dispose?.();
      this.etherealBarrierMesh.material?.dispose?.();
      this.etherealBarrierMesh = null;
    }
    if (this.visualTarget) this.visualTarget.visible = true;
    this.visualTarget = null;
  }
}

function isEditableKeyTarget(target) {
  const tagName = String(target?.tagName ?? '').toUpperCase();
  return target?.isContentEditable === true ||
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT';
}

export class AshFlaskSystem {
  constructor(options = {}) {
    if (!(options.playerHealth instanceof PlayerHealthSystem)) {
      throw new TypeError('AshFlaskSystem geçerli bir PlayerHealthSystem bekler.');
    }
    if (!options.button?.addEventListener) {
      throw new TypeError('AshFlaskSystem geçerli bir iksir butonu bekler.');
    }
    if (typeof options.consumeFlask !== 'function') {
      throw new TypeError('AshFlaskSystem bir matara tüketim fonksiyonu bekler.');
    }

    this.playerHealth = options.playerHealth;
    this.button = options.button;
    this.document = options.document ?? this.button.ownerDocument ?? globalThis.document;
    this.visualTarget = options.visualTarget?.isObject3D ? options.visualTarget : null;
    this.consumeFlask = options.consumeFlask;
    this.onUsed = typeof options.onUsed === 'function' ? options.onUsed : null;
    this.onRejected = typeof options.onRejected === 'function' ? options.onRejected : null;
    this.capacity = Math.max(1, Math.floor(Number(options.capacity) || 2));
    this.charges = THREE.MathUtils.clamp(
      Math.floor(Number(options.initialCharges) || 0),
      0,
      this.capacity
    );
    this.particleCount = Math.max(
      1,
      Math.floor(Number(options.particleCount) || ASH_FLASK_VISUAL_PRESET.particleCount)
    );
    this.effectDuration = Math.max(
      0.20,
      Number(options.effectDuration) || ASH_FLASK_VISUAL_PRESET.effectDuration
    );
    this.enabled = options.enabled !== false;
    this.effectElapsed = this.effectDuration;
    this.totalUses = 0;
    this.disposed = false;
    this.object3d = new THREE.Group();
    this.object3d.name = 'ash-flask-healing-effect';
    this.particleTransform = new THREE.Object3D();
    this.worldPosition = new THREE.Vector3();

    const geometry = new THREE.SphereGeometry(0.045, 5, 3);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffcf55,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.particleMesh = new THREE.InstancedMesh(geometry, material, this.particleCount);
    this.particleMesh.name = 'instanced-ash-flask-golden-particles';
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.renderOrder = 8;
    this.particleMesh.count = 0;
    this.object3d.add(this.particleMesh);

    this.boundUse = () => this.tryUse('BUTTON');
    this.boundKeyDown = (event) => {
      const isFlaskKey = event.code === 'KeyQ' || String(event.key).toLowerCase() === 'q';
      if (!isFlaskKey || event.repeat || isEditableKeyTarget(event.target)) return;
      event.preventDefault();
      this.tryUse('KEYBOARD');
    };
    this.button.addEventListener('click', this.boundUse);
    this.document?.addEventListener?.('keydown', this.boundKeyDown);
    this.#syncButton();
  }

  setCharges(charges) {
    if (this.disposed) return this.charges;
    this.charges = THREE.MathUtils.clamp(
      Math.floor(Number(charges) || 0),
      0,
      this.capacity
    );
    this.#syncButton();
    return this.charges;
  }

  setEnabled(enabled) {
    if (this.disposed) return false;
    this.enabled = Boolean(enabled);
    this.#syncButton();
    return this.enabled;
  }

  tryUse(source = 'UNKNOWN') {
    if (this.disposed || !this.enabled || this.playerHealth.isDead) {
      return this.#reject(this.playerHealth.isDead ? 'PLAYER_DEAD' : 'FLASK_DISABLED', source);
    }
    if (this.charges <= 0) return this.#reject('NO_FLASK_CHARGES', source);
    if (this.playerHealth.health >= this.playerHealth.maxHealth - 0.01) {
      return this.#reject('ALREADY_FULL_HEALTH', source);
    }

    const result = this.consumeFlask();
    if (!result?.success) {
      if (Number.isFinite(Number(result?.remainingCharges))) {
        this.setCharges(result.remainingCharges);
      }
      return this.#reject(result?.reason ?? 'FLASK_SAVE_REJECTED', source, result);
    }

    const healResult = this.playerHealth.heal(result.healed);
    this.setCharges(result.remainingCharges);
    if (!healResult.applied) {
      return this.#reject(healResult.reason, source, result);
    }

    this.totalUses += 1;
    this.#startEffect();
    const event = Object.freeze({
      success: true,
      reason: 'ASH_FLASK_USED',
      source: String(source),
      healed: healResult.healed,
      health: healResult.health,
      maxHealth: healResult.maxHealth,
      remainingCharges: this.charges,
      totalUses: this.totalUses
    });
    this.onUsed?.(event);
    return event;
  }

  #reject(reason, source, result = null) {
    const event = Object.freeze({
      success: false,
      reason: String(reason),
      source: String(source),
      healed: 0,
      health: this.playerHealth.health,
      maxHealth: this.playerHealth.maxHealth,
      remainingCharges: this.charges,
      result
    });
    this.onRejected?.(event);
    this.#syncButton();
    return event;
  }

  #startEffect() {
    this.effectElapsed = 0;
    this.particleMesh.count = this.particleCount;
    this.particleMesh.visible = true;
    this.#writeParticleMatrices(0);
  }

  #writeParticleMatrices(progress) {
    const transform = this.particleTransform;
    for (let index = 0; index < this.particleCount; index += 1) {
      const phase = index * 2.399963229728653;
      const stagger = (index / this.particleCount) * 0.24;
      const localProgress = THREE.MathUtils.clamp(progress * 1.24 - stagger, 0, 1);
      const orbit = ASH_FLASK_VISUAL_PRESET.orbitRadius *
        (0.62 + (index % 4) * 0.13) * (1 - localProgress * 0.34);
      const pulse = 0.58 + Math.sin(progress * 18 + phase) * 0.18;
      transform.position.set(
        Math.cos(phase + progress * 2.2) * orbit,
        0.22 + localProgress * ASH_FLASK_VISUAL_PRESET.riseDistance +
          Math.sin(phase * 1.7) * 0.08,
        Math.sin(phase + progress * 2.2) * orbit
      );
      transform.rotation.set(phase, progress * 5 + phase, -phase * 0.4);
      transform.scale.setScalar(Math.max(0.05, pulse * (1 - localProgress * 0.62)));
      transform.updateMatrix();
      this.particleMesh.setMatrixAt(index, transform.matrix);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
  }

  #syncButton() {
    if (!this.button) return;
    const usable = this.enabled && !this.playerHealth.isDead && this.charges > 0;
    this.button.disabled = !usable;
    this.button.dataset.state = this.charges > 0 ? 'READY' : 'EMPTY';
    this.button.textContent = `İKSİR (x${this.charges})`;
    this.button.setAttribute(
      'aria-label',
      `Kül Matarası, ${this.charges} / ${this.capacity} dolu. Q tuşu.`
    );
  }

  update(delta) {
    if (this.disposed) return;
    if (this.visualTarget) {
      this.visualTarget.getWorldPosition(this.worldPosition);
      this.object3d.position.copy(this.worldPosition);
    }
    if (this.effectElapsed >= this.effectDuration) return;
    this.effectElapsed = Math.min(
      this.effectDuration,
      this.effectElapsed + Math.max(0, Number(delta) || 0)
    );
    const progress = THREE.MathUtils.clamp(
      this.effectElapsed / this.effectDuration,
      0,
      1
    );
    this.#writeParticleMatrices(progress);
    this.particleMesh.material.opacity = 0.90 *
      (1 - THREE.MathUtils.smoothstep(progress, 0.56, 1));
    if (progress >= 1) {
      this.particleMesh.count = 0;
      this.particleMesh.visible = false;
    }
  }

  get state() {
    return Object.freeze({
      enabled: this.enabled,
      charges: this.charges,
      capacity: this.capacity,
      totalUses: this.totalUses,
      effectActive: this.effectElapsed < this.effectDuration
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.enabled = false;
    this.button?.removeEventListener('click', this.boundUse);
    this.document?.removeEventListener?.('keydown', this.boundKeyDown);
    if (this.button) {
      this.button.disabled = true;
      this.button.dataset.state = 'EMPTY';
    }
    this.particleMesh.removeFromParent();
    this.particleMesh.geometry?.dispose?.();
    this.particleMesh.material?.dispose?.();
    this.object3d.removeFromParent();
    this.consumeFlask = () => Object.freeze({ success: false, reason: 'DISPOSED' });
    this.onUsed = null;
    this.onRejected = null;
    this.visualTarget = null;
    this.playerHealth = null;
    this.button = null;
    this.document = null;
  }
}

export class CombatSystem {
  constructor(options = {}) {
    const { pawn, dummyField, collisionWorld = null, boss = null } = options;
    if (!pawn?.object3d || typeof pawn.getForwardVector !== 'function') {
      throw new TypeError('CombatSystem geçerli bir Pawn örneği bekler.');
    }
    if (!(dummyField instanceof EnemyDummyField)) {
      throw new TypeError('CombatSystem geçerli bir EnemyDummyField bekler.');
    }
    if (collisionWorld && typeof collisionWorld.isCircleBlocked !== 'function') {
      throw new TypeError('CombatSystem çarpışma sorgusu için isCircleBlocked() bekler.');
    }
    if (boss && (!boss.object3d?.isObject3D || typeof boss.applyHit !== 'function')) {
      throw new TypeError('CombatSystem boss için object3d ve applyHit() bekler.');
    }

    this.pawn = pawn;
    this.dummyField = dummyField;
    this.collisionWorld = collisionWorld;
    this.boss = boss;
    this.object3d = new THREE.Group();
    this.object3d.name = 'class-skill-combat-effects';
    this.maxStamina = options.maxStamina ?? COMBAT_PRESET.maxStamina;
    this.stamina = this.maxStamina;
    this.baseAttackDamage = Math.max(
      0,
      Number(options.baseAttackDamage ?? COMBAT_PRESET.attackDamage) || 0
    );
    const equipment = options.equipment ?? pawn.equipment ?? {};
    this.equipment = Object.freeze({
      weapon: equipment.weapon ?? null,
      armor: equipment.armor ?? null,
      accessory: equipment.accessory ?? null
    });
    const equipmentBonuses = getEquipmentBonuses(this.equipment);
    this.weaponBonusDamage = getWeaponBonusDamage(this.equipment.weapon);
    this.weaponUpgradeBonusDamage = Math.max(
      0,
      Number(options.weaponUpgradeBonusDamage) || 0
    );
    this.nonWeaponEquipmentBonusDamage = Math.max(
      0,
      equipmentBonuses.bonusDamage - this.weaponBonusDamage
    );
    this.normalAttackPoisonDamage = Math.max(
      0,
      Number(equipmentBonuses.normalAttackPoisonDamage) || 0
    );
    this.weaponProfile = getWeaponCombatProfile(this.equipment.weapon, {
      damage: this.baseAttackDamage,
      staminaCost: COMBAT_PRESET.attackCost,
      attackRange: COMBAT_PRESET.attackRange,
      attackArcDegrees: COMBAT_PRESET.attackArcDegrees,
      attackDuration: COMBAT_PRESET.attackDuration,
      attackCooldown: COMBAT_PRESET.attackCooldown,
      attackHitTime: COMBAT_PRESET.attackHitTime,
      attackStyle: 'swing'
    });
    this.attackDamage = Math.max(
      1,
      Number(
        options.attackDamage ??
        (this.weaponProfile.damage + this.nonWeaponEquipmentBonusDamage +
          this.weaponUpgradeBonusDamage)
      ) || 1
    );
    this.attackCost = Math.max(
      0,
      Number(options.attackCost ?? this.weaponProfile.staminaCost) || 0
    );
    this.staminaRegenPerSecond = options.staminaRegenPerSecond ??
      COMBAT_PRESET.staminaRegenPerSecond;
    this.staminaRegenDelay = options.staminaRegenDelay ?? COMBAT_PRESET.staminaRegenDelay;
    this.attackDuration = Math.max(
      0.20,
      Number(options.attackDuration ?? this.weaponProfile.attackDuration) || 0.20
    );
    this.attackCooldown = Math.max(
      0,
      Number(options.attackCooldown ?? this.weaponProfile.attackCooldown) || 0
    );
    this.attackMovementScale = options.attackMovementScale ?? COMBAT_PRESET.attackMovementScale;
    this.attackHitTime = THREE.MathUtils.clamp(
      Number(options.attackHitTime ?? this.weaponProfile.attackHitTime) || 0,
      0,
      this.attackDuration
    );
    this.attackRange = Math.max(
      0.1,
      Number(options.attackRange ?? this.weaponProfile.attackRange) || 0.1
    );
    this.attackStyle = this.weaponProfile.attackStyle;
    this.comboStyle = this.weaponProfile.comboStyle;
    this.comboLength = this.weaponProfile.comboLength;
    this.comboWindowStart = this.weaponProfile.comboWindowStart;
    this.comboWindowEnd = Math.max(
      this.comboWindowStart + 0.04,
      this.weaponProfile.comboWindowEnd
    );
    this.comboFinisherDamageMultiplier = this.weaponProfile.finisherDamageMultiplier;
    this.comboRecoveryDuration = Math.max(
      0,
      Number(options.comboRecoveryDuration ?? COMBAT_PRESET.comboRecoveryDuration) || 0
    );
    this.pawn.setEquipment?.(this.equipment);
    this.classDefinition = resolveClassDefinition(
      options.selectedClass ?? pawn.stats?.selectedClass
    );
    const classMechanics = options.classMechanics ?? this.classDefinition.mechanics;
    this.poisonChance = THREE.MathUtils.clamp(
      Number(classMechanics?.poisonChance) || 0,
      0,
      1
    );
    this.poisonDuration = Math.max(0, Number(classMechanics?.poisonDuration) || 0);
    this.poisonDamagePerSecond = Math.max(
      0,
      Number(classMechanics?.poisonDamagePerSecond) || 0
    );
    this.pitchforkStunChance = THREE.MathUtils.clamp(
      Number(classMechanics?.pitchforkStunChance) || 0,
      0,
      1
    );
    this.pitchforkStunDuration = Math.max(
      0,
      Number(classMechanics?.pitchforkStunDuration) || 0
    );
    this.poisonedTargetDamageMultiplier = Math.max(
      1,
      Number(classMechanics?.poisonedTargetDamageMultiplier) || 1
    );
    this.statusRandom = typeof options.statusRandom === 'function'
      ? options.statusRandom
      : Math.random;
    this.ashRewardMinimum = Math.max(
      0,
      Math.floor(options.ashRewardMinimum ?? COMBAT_PRESET.ashRewardMinimum)
    );
    this.ashRewardMaximum = Math.max(
      this.ashRewardMinimum,
      Math.floor(options.ashRewardMaximum ?? COMBAT_PRESET.ashRewardMaximum)
    );
    this.rewardRandom = typeof options.rewardRandom === 'function'
      ? options.rewardRandom
      : Math.random;
    this.onEnemyKilled = typeof options.onEnemyKilled === 'function'
      ? options.onEnemyKilled
      : null;
    this.onBreakableDestroyed = typeof options.onBreakableDestroyed === 'function'
      ? options.onBreakableDestroyed
      : null;
    this.onStandardAttackImpact = typeof options.onStandardAttackImpact === 'function'
      ? options.onStandardAttackImpact
      : null;
    this.onMagicProjectileImpact = typeof options.onMagicProjectileImpact === 'function'
      ? options.onMagicProjectileImpact
      : null;
    this.onHitStop = typeof options.onHitStop === 'function'
      ? options.onHitStop
      : null;
    this.audioManager = options.audioManager?.playSwordSwing &&
      options.audioManager?.playImpact
      ? options.audioManager
      : null;
    this.haptics = options.haptics?.medium && options.haptics?.heavy
      ? options.haptics
      : null;
    this.standardHitStopDuration = THREE.MathUtils.clamp(
      Number(options.standardHitStopDuration ?? COMBAT_PRESET.standardHitStopDuration) || 0,
      0,
      0.08
    );
    this.heavyHitStopDuration = THREE.MathUtils.clamp(
      Number(options.heavyHitStopDuration ?? COMBAT_PRESET.heavyHitStopDuration) || 0,
      0,
      0.08
    );
    this.magicHitStopDuration = THREE.MathUtils.clamp(
      Number(options.magicHitStopDuration ?? COMBAT_PRESET.magicHitStopDuration) || 0,
      0,
      0.08
    );
    const attackArcDegrees = THREE.MathUtils.clamp(
      Number(options.attackArcDegrees ?? this.weaponProfile.attackArcDegrees) || 1,
      1,
      360
    );
    this.attackHalfAngleCosine = Math.cos(
      THREE.MathUtils.degToRad(attackArcDegrees * 0.5)
    );

    this.staminaFill = options.staminaFill ?? null;
    this.staminaValue = options.staminaValue ?? null;
    this.staminaTrack = options.staminaTrack ?? null;
    this.attackButton = options.attackButton ?? null;
    this.cooldownRemaining = 0;
    this.regenDelayRemaining = 0;
    this.attackElapsed = 0;
    this.attackActive = false;
    this.hitResolved = false;
    this.comboStage = 0;
    this.comboQueued = false;
    this.comboDamageMultiplier = 1;
    this.recoveryLockRemaining = 0;
    this.totalRecoveryLocks = 0;
    this.lastCompletedComboStage = 0;
    this.totalComboTransitions = 0;
    this.totalComboFinishers = 0;
    this.totalComboFinisherHits = 0;
    this.totalComboFinisherKills = 0;
    this.totalAncientEssenceProcs = 0;
    this.totalAncientEssenceDamage = 0;
    this.totalAncientEssenceKills = 0;
    this.lastHitCount = 0;
    this.lastKillCount = 0;
    this.totalHits = 0;
    this.totalKills = 0;
    this.totalHeavyCleaveUses = 0;
    this.totalHeavyHits = 0;
    this.totalHeavyKills = 0;
    this.totalPoisonApplications = 0;
    this.totalPoisonTicks = 0;
    this.totalPoisonDamage = 0;
    this.totalPoisonKills = 0;
    this.totalStunApplications = 0;
    this.totalOpportunistHits = 0;
    this.totalOpportunistBonusDamage = 0;
    this.totalMagicProjectiles = 0;
    this.totalMagicHits = 0;
    this.totalMagicKills = 0;
    this.totalArcExplosions = 0;
    this.totalArcHits = 0;
    this.totalArcKills = 0;
    this.totalBossHits = 0;
    this.totalBossKills = 0;
    this.totalAshesAwarded = 0;
    this.totalHitStopsRequested = 0;
    this.totalBreakablesDestroyed = 0;
    this.totalSpikeHits = 0;
    this.attackOrigin = new THREE.Vector3();
    this.attackForward = new THREE.Vector3();
    this.lastUiStamina = -1;
    this.lastButtonState = '';
    this.skillLocked = false;
    this.enabled = true;
    this.sprintActive = false;
    this.totalSprintStaminaSpent = 0;
    this.aimActive = false;
    this.aimElapsed = 0;
    this.aimMaximumDuration = 1.0;
    this.aimMaximumAngle = 52;
    this.aimMinimumAngle = 8;
    this.aimCurrentAngle = this.aimMaximumAngle;
    this.aimRange = 5.2;
    this.aimRandom = typeof options.aimRandom === 'function' ? options.aimRandom : Math.random;
    this.aimUpAxis = new THREE.Vector3(0, 1, 0);
    this.aimRight = new THREE.Vector3();
    this.aimReticleMesh = null;
    this.aimReticleLines = null;
    this.maximumMagicProjectiles = Math.max(
      1,
      Math.floor(options.maximumMagicProjectiles ?? COMBAT_PRESET.maximumMagicProjectiles)
    );
    this.magicProjectiles = Array.from(
      { length: this.maximumMagicProjectiles },
      (_, slot) => ({
        slot,
        active: false,
        position: new THREE.Vector3(),
        direction: new THREE.Vector3(0, 0, -1),
        speed: COMBAT_PRESET.magicProjectileSpeed,
        radius: COMBAT_PRESET.magicProjectileRadius,
        damage: COMBAT_PRESET.magicProjectileDamage,
        aoeRadius: 0,
        aoeDamage: 0,
        piercing: false,
        hitTargetIndices: new Set(),
        bossHit: false,
        hitCount: 0,
        killCount: 0,
        totalDamageDealt: 0,
        surfaceColor: new THREE.Color(0xafa4ff),
        glowColor: new THREE.Color(0x6f83ff),
        remainingLife: 0,
        elapsed: 0,
        onResolved: null
      })
    );
    this.projectileTransform = new THREE.Object3D();
    this.magicProjectileSurface = null;
    this.magicProjectileGlow = null;
    this.maximumMagicBursts = Math.max(
      1,
      Math.floor(options.maximumMagicBursts ?? COMBAT_PRESET.maximumMagicBursts)
    );
    this.magicBursts = Array.from(
      { length: this.maximumMagicBursts },
      (_, slot) => ({
        slot,
        active: false,
        position: new THREE.Vector3(),
        radius: 0,
        elapsed: 0,
        duration: COMBAT_PRESET.magicBurstDuration
      })
    );
    this.magicBurstTransform = new THREE.Object3D();
    this.magicBurstMesh = null;
    this.#buildMagicProjectileVisuals();
    this.#buildMagicBurstVisuals();
    this.#buildAimReticle();
    this.#syncUi(true);
  }

  #buildAimReticle() {
    const fillGeometry = new THREE.BufferGeometry();
    fillGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    const fillMaterial = new THREE.MeshBasicMaterial({
      color: 0xaebeff,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.aimReticleMesh = new THREE.Mesh(fillGeometry, fillMaterial);
    this.aimReticleMesh.name = 'hold-to-aim-cone-fill';
    this.aimReticleMesh.visible = false;
    this.aimReticleMesh.frustumCulled = false;
    this.aimReticleMesh.renderOrder = 8;

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xdde5ff,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.aimReticleLines = new THREE.LineSegments(lineGeometry, lineMaterial);
    this.aimReticleLines.name = 'hold-to-aim-choke-lines';
    this.aimReticleLines.visible = false;
    this.aimReticleLines.frustumCulled = false;
    this.aimReticleLines.renderOrder = 9;
    this.object3d.add(this.aimReticleMesh, this.aimReticleLines);
  }

  #writeAimReticle() {
    if (!this.aimReticleMesh || !this.aimReticleLines) return;
    const visible = this.enabled && this.aimActive;
    this.aimReticleMesh.visible = visible;
    this.aimReticleLines.visible = visible;
    if (!visible) return;
    const focusProgress = this.aimMaximumDuration > 0
      ? THREE.MathUtils.clamp(this.aimElapsed / this.aimMaximumDuration, 0, 1)
      : 1;
    this.aimReticleMesh.material.opacity = THREE.MathUtils.lerp(0.15, 0.035, focusProgress);
    this.aimReticleLines.material.opacity = THREE.MathUtils.lerp(0.58, 0.96, focusProgress);
    this.pawn.object3d.getWorldPosition(this.attackOrigin);
    this.pawn.getForwardVector(this.attackForward).normalize();
    this.aimRight.set(-this.attackForward.z, 0, this.attackForward.x).normalize();
    const elevation = 0.055;
    const startX = this.attackOrigin.x + this.attackForward.x * 0.46;
    const startZ = this.attackOrigin.z + this.attackForward.z * 0.46;
    const halfWidth = Math.tan(
      THREE.MathUtils.degToRad(this.aimCurrentAngle * 0.5)
    ) * this.aimRange;
    const endX = this.attackOrigin.x + this.attackForward.x * this.aimRange;
    const endZ = this.attackOrigin.z + this.attackForward.z * this.aimRange;
    const leftX = endX - this.aimRight.x * halfWidth;
    const leftZ = endZ - this.aimRight.z * halfWidth;
    const rightX = endX + this.aimRight.x * halfWidth;
    const rightZ = endZ + this.aimRight.z * halfWidth;
    const fill = this.aimReticleMesh.geometry.getAttribute('position');
    fill.setXYZ(0, startX, elevation, startZ);
    fill.setXYZ(1, leftX, elevation, leftZ);
    fill.setXYZ(2, rightX, elevation, rightZ);
    fill.needsUpdate = true;
    this.aimReticleMesh.geometry.computeBoundingSphere();
    const lines = this.aimReticleLines.geometry.getAttribute('position');
    lines.setXYZ(0, startX, elevation + 0.004, startZ);
    lines.setXYZ(1, leftX, elevation + 0.004, leftZ);
    lines.setXYZ(2, startX, elevation + 0.004, startZ);
    lines.setXYZ(3, rightX, elevation + 0.004, rightZ);
    lines.needsUpdate = true;
    this.aimReticleLines.geometry.computeBoundingSphere();
  }

  #buildMagicProjectileVisuals() {
    const geometry = new THREE.SphereGeometry(
      COMBAT_PRESET.magicProjectileRadius,
      7,
      5
    );
    const surfaceMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      toneMapped: false
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.magicProjectileSurface = new THREE.InstancedMesh(
      geometry,
      surfaceMaterial,
      this.maximumMagicProjectiles
    );
    this.magicProjectileGlow = new THREE.InstancedMesh(
      geometry.clone(),
      glowMaterial,
      this.maximumMagicProjectiles
    );
    this.magicProjectileSurface.name = 'instanced-novice-spark-projectiles';
    this.magicProjectileGlow.name = 'instanced-novice-spark-glow';
    for (const mesh of [this.magicProjectileSurface, this.magicProjectileGlow]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      this.object3d.add(mesh);
    }
    for (const projectile of this.magicProjectiles) {
      this.magicProjectileSurface.setColorAt(projectile.slot, projectile.surfaceColor);
      this.magicProjectileGlow.setColorAt(projectile.slot, projectile.glowColor);
      this.#writeProjectileMatrices(projectile);
    }
    this.magicProjectileSurface.instanceColor.needsUpdate = true;
    this.magicProjectileGlow.instanceColor.needsUpdate = true;
  }

  #writeProjectileMatrices(projectile) {
    const transform = this.projectileTransform;
    if (!projectile.active) {
      transform.position.set(0, -1000 - projectile.slot * 2, 0);
      transform.rotation.set(0, 0, 0);
      transform.scale.setScalar(0.001);
      transform.updateMatrix();
      this.magicProjectileSurface.setMatrixAt(projectile.slot, transform.matrix);
      this.magicProjectileGlow.setMatrixAt(projectile.slot, transform.matrix);
    } else {
      const baseScale = projectile.radius / COMBAT_PRESET.magicProjectileRadius;
      const pulse = 1 + Math.sin(projectile.elapsed * 21 + projectile.slot) * 0.12;
      transform.position.copy(projectile.position);
      transform.rotation.set(
        projectile.elapsed * 2.7,
        projectile.elapsed * 4.1,
        -projectile.elapsed * 1.9
      );
      transform.scale.setScalar(baseScale * pulse);
      transform.updateMatrix();
      this.magicProjectileSurface.setMatrixAt(projectile.slot, transform.matrix);
      transform.scale.setScalar(baseScale * (1.75 + pulse * 0.22));
      transform.updateMatrix();
      this.magicProjectileGlow.setMatrixAt(projectile.slot, transform.matrix);
    }
    this.magicProjectileSurface.instanceMatrix.needsUpdate = true;
    this.magicProjectileGlow.instanceMatrix.needsUpdate = true;
    this.magicProjectileSurface.setColorAt(projectile.slot, projectile.surfaceColor);
    this.magicProjectileGlow.setColorAt(projectile.slot, projectile.glowColor);
    this.magicProjectileSurface.instanceColor.needsUpdate = true;
    this.magicProjectileGlow.instanceColor.needsUpdate = true;
  }

  #buildMagicBurstVisuals() {
    const geometry = new THREE.SphereGeometry(1, 10, 6);
    const material = new THREE.MeshBasicMaterial({
      color: 0x91b9ff,
      wireframe: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.magicBurstMesh = new THREE.InstancedMesh(
      geometry,
      material,
      this.maximumMagicBursts
    );
    this.magicBurstMesh.name = 'instanced-novice-arc-bursts';
    this.magicBurstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.magicBurstMesh.frustumCulled = false;
    this.magicBurstMesh.renderOrder = 6;
    this.object3d.add(this.magicBurstMesh);
    for (const burst of this.magicBursts) this.#writeMagicBurstMatrix(burst);
  }

  #writeMagicBurstMatrix(burst) {
    const transform = this.magicBurstTransform;
    if (!burst.active) {
      transform.position.set(0, -1200 - burst.slot * 2, 0);
      transform.rotation.set(0, 0, 0);
      transform.scale.setScalar(0.001);
    } else {
      const progress = THREE.MathUtils.clamp(burst.elapsed / burst.duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      const scale = burst.radius * THREE.MathUtils.lerp(0.20, 1, eased);
      transform.position.copy(burst.position);
      transform.rotation.set(progress * 0.8, progress * 1.7, -progress * 0.55);
      transform.scale.set(scale, scale * 0.72, scale);
    }
    transform.updateMatrix();
    this.magicBurstMesh.setMatrixAt(burst.slot, transform.matrix);
    this.magicBurstMesh.instanceMatrix.needsUpdate = true;
  }

  #spawnMagicBurst(position, radius) {
    let burst = this.magicBursts.find((candidate) => !candidate.active);
    if (!burst) {
      burst = this.magicBursts.reduce((oldest, candidate) => (
        candidate.elapsed > oldest.elapsed ? candidate : oldest
      ));
    }
    burst.active = true;
    burst.position.copy(position);
    burst.radius = Math.max(0.05, radius);
    burst.elapsed = 0;
    burst.duration = COMBAT_PRESET.magicBurstDuration;
    this.#writeMagicBurstMatrix(burst);
  }

  #updateMagicBursts(delta) {
    for (const burst of this.magicBursts) {
      if (!burst.active) continue;
      burst.elapsed += delta;
      if (burst.elapsed >= burst.duration) burst.active = false;
      this.#writeMagicBurstMatrix(burst);
    }
  }

  fireMagicProjectile(options = {}) {
    if (!this.enabled) {
      return Object.freeze({ launched: false, reason: 'COMBAT_DISABLED' });
    }
    const projectile = this.magicProjectiles.find((candidate) => !candidate.active);
    if (!projectile) {
      return Object.freeze({ launched: false, reason: 'PROJECTILE_CAPACITY' });
    }

    this.pawn.object3d.getWorldPosition(projectile.position);
    this.pawn.getForwardVector(projectile.direction).normalize();
    const spreadDegrees = THREE.MathUtils.clamp(Number(options.spreadDegrees) || 0, 0, 90);
    if (spreadDegrees > 0) {
      const sample = THREE.MathUtils.clamp(Number(this.aimRandom()) || 0, 0, 0.999999);
      const yawOffset = THREE.MathUtils.degToRad((sample * 2 - 1) * spreadDegrees * 0.5);
      projectile.direction.applyAxisAngle(this.aimUpAxis, yawOffset).normalize();
    }
    projectile.position.addScaledVector(projectile.direction, 0.62);
    projectile.position.y = Math.max(0.68, Number(options.height) || 0.72);
    projectile.speed = Math.max(
      0.1,
      Number(options.speed ?? COMBAT_PRESET.magicProjectileSpeed) ||
        COMBAT_PRESET.magicProjectileSpeed
    );
    projectile.radius = Math.max(
      0.04,
      Number(options.radius ?? COMBAT_PRESET.magicProjectileRadius) ||
        COMBAT_PRESET.magicProjectileRadius
    );
    const equipmentDamageBonus = options.includeEquipmentBonus === false
      ? 0
      : this.nonWeaponEquipmentBonusDamage;
    projectile.damage = Math.max(
      1,
      (Number(options.damage ?? COMBAT_PRESET.magicProjectileDamage) ||
        COMBAT_PRESET.magicProjectileDamage) + equipmentDamageBonus
    );
    projectile.aoeRadius = Math.max(0, Number(options.aoeRadius) || 0);
    projectile.aoeDamage = Math.max(0, Number(options.aoeDamage) || 0);
    projectile.piercing = options.piercing === true;
    projectile.hitTargetIndices.clear();
    projectile.bossHit = false;
    projectile.hitCount = 0;
    projectile.killCount = 0;
    projectile.totalDamageDealt = 0;
    projectile.surfaceColor.set(options.surfaceColor ?? (projectile.piercing ? 0xff203d : 0xafa4ff));
    projectile.glowColor.set(options.glowColor ?? (projectile.piercing ? 0xb50022 : 0x6f83ff));
    projectile.remainingLife = Math.max(
      0.10,
      Number(options.lifetime ?? COMBAT_PRESET.magicProjectileLifetime) ||
        COMBAT_PRESET.magicProjectileLifetime
    );
    projectile.elapsed = 0;
    projectile.onResolved = typeof options.onResolved === 'function'
      ? options.onResolved
      : null;
    projectile.active = true;
    this.totalMagicProjectiles += 1;
    this.totalHeavyCleaveUses += 1;
    this.#writeProjectileMatrices(projectile);
    this.audioManager?.playSwordSwing({ heavy: true, intensity: 0.72, pitch: 1.32 });
    return Object.freeze({
      launched: true,
      slot: projectile.slot,
      damage: projectile.damage,
      speed: projectile.speed,
      lifetime: projectile.remainingLife,
      radius: projectile.radius,
      aoeRadius: projectile.aoeRadius,
      aoeDamage: projectile.aoeDamage,
      spreadDegrees,
      piercing: projectile.piercing
    });
  }

  #resolveMagicProjectile(projectile, result = {}) {
    const callback = projectile.onResolved;
    const wasPiercing = projectile.piercing;
    const event = Object.freeze({
      reason: result.reason ?? 'EXPIRED',
      hit: Boolean(result.hit ?? projectile.hitCount > 0),
      killed: Boolean(result.killed ?? projectile.killCount > 0),
      primaryKilled: Boolean(result.primaryKilled ?? result.killed ?? projectile.killCount > 0),
      damage: Number(result.damage ?? projectile.totalDamageDealt) || 0,
      hits: Math.max(0, Math.floor(Number(result.hits ?? projectile.hitCount) || 0)),
      kills: Math.max(0, Math.floor(Number(result.kills ?? projectile.killCount) || 0)),
      aoeHits: Math.max(0, Math.floor(Number(result.aoeHits) || 0)),
      aoeKills: Math.max(0, Math.floor(Number(result.aoeKills) || 0)),
      aoeDamage: Math.max(0, Number(result.aoeDamage) || 0),
      targetIndex: Number.isInteger(result.targetIndex) ? result.targetIndex : -1,
      targetType: result.targetType === 'BOSS' ? 'BOSS' :
        (Number.isInteger(result.targetIndex) && result.targetIndex >= 0 ? 'ENEMY' : null),
      position: projectile.position.clone()
    });
    projectile.active = false;
    projectile.remainingLife = 0;
    projectile.aoeRadius = 0;
    projectile.aoeDamage = 0;
    projectile.piercing = false;
    projectile.hitTargetIndices.clear();
    projectile.bossHit = false;
    projectile.hitCount = 0;
    projectile.killCount = 0;
    projectile.totalDamageDealt = 0;
    projectile.surfaceColor.setHex(0xafa4ff);
    projectile.glowColor.setHex(0x6f83ff);
    projectile.onResolved = null;
    this.#writeProjectileMatrices(projectile);
    if (event.hit && !wasPiercing) {
      this.#emitHitFeedback('MAGIC', event, this.magicHitStopDuration);
      try {
        this.onMagicProjectileImpact?.(event);
      } catch (error) {
        console.error('Büyü mermisi geri bildirimi işlenemedi.', error);
      }
    }
    try {
      callback?.(event);
    } catch (error) {
      console.error('Büyü mermisi sonucu işlenemedi.', error);
    }
    return event;
  }

  #updateMagicProjectiles(delta) {
    for (const projectile of this.magicProjectiles) {
      if (!projectile.active) continue;
      projectile.elapsed += delta;
      projectile.remainingLife = Math.max(0, projectile.remainingLife - delta);
      const travelDistance = projectile.speed * delta;
      const steps = Math.max(1, Math.ceil(travelDistance / 0.16));
      const stepDistance = travelDistance / steps;
      let resolved = false;

      for (let step = 0; step < steps && !resolved; step += 1) {
        projectile.position.addScaledVector(projectile.direction, stepDistance);
        const breakableEvent = this.collisionWorld?.hitBreakableAt?.(
          projectile.position,
          projectile.radius
        );
        if (breakableEvent?.success) {
          this.#emitBreakableEvents([breakableEvent]);
          if (!projectile.piercing) {
            this.#resolveMagicProjectile(projectile, {
              reason: 'BREAKABLE',
              hit: true,
              damage: 0,
              hits: 1,
              kills: 0,
              position: breakableEvent.position
            });
            resolved = true;
            break;
          }
        }
        if (this.collisionWorld?.isCircleBlocked?.(
          projectile.position.x,
          projectile.position.z,
          projectile.radius
        )) {
          this.#resolveMagicProjectile(projectile, { reason: 'WALL' });
          resolved = true;
          break;
        }

        for (let index = 0; index < this.dummyField.targets.length; index += 1) {
          const target = this.dummyField.targets[index];
          if (!target.alive || projectile.hitTargetIndices.has(index)) continue;
          const minimumDistance = projectile.radius + target.radius;
          const deltaX = projectile.position.x - target.position.x;
          const deltaZ = projectile.position.z - target.position.z;
          if (deltaX * deltaX + deltaZ * deltaZ > minimumDistance * minimumDistance) continue;

          const directDamage = this.#resolveDirectDamage(index, projectile.damage);
          const hitResult = this.dummyField.applyHit(
            index,
            directDamage,
            projectile.direction,
            { knockbackMultiplier: 0.80 }
          );
          let aoeResult = Object.freeze({ hits: 0, kills: 0, totalDamage: 0 });
          if (hitResult.hit) {
            this.totalHits += 1;
            this.totalHeavyHits += 1;
            this.totalMagicHits += 1;
            if (hitResult.killed) {
              this.totalKills += 1;
              this.totalHeavyKills += 1;
              this.totalMagicKills += 1;
              this.#awardKill(index, target);
            }
            if (projectile.piercing) {
              projectile.hitTargetIndices.add(index);
              projectile.hitCount += 1;
              projectile.killCount += Number(hitResult.killed);
              projectile.totalDamageDealt += hitResult.damage;
              const piercingEvent = Object.freeze({
                reason: 'ENEMY_PIERCED',
                hit: true,
                killed: hitResult.killed,
                damage: hitResult.damage,
                targetIndex: index,
                targetType: 'ENEMY',
                position: projectile.position.clone()
              });
              this.#emitHitFeedback('MAGIC', piercingEvent, this.magicHitStopDuration);
              try {
                this.onMagicProjectileImpact?.(piercingEvent);
              } catch (error) {
                console.error('Delici büyü geri bildirimi işlenemedi.', error);
              }
              break;
            }
            aoeResult = this.#performArcExplosion(
              projectile.position,
              projectile.aoeRadius,
              projectile.aoeDamage,
              index
            );
            this.lastHitCount = 1 + aoeResult.hits;
            this.lastKillCount = (hitResult.killed ? 1 : 0) + aoeResult.kills;
          }
          this.#resolveMagicProjectile(projectile, {
            reason: 'ENEMY',
            hit: hitResult.hit,
            killed: hitResult.killed || aoeResult.kills > 0,
            primaryKilled: hitResult.killed,
            damage: hitResult.damage,
            aoeHits: aoeResult.hits,
            aoeKills: aoeResult.kills,
            aoeDamage: aoeResult.totalDamage,
            targetIndex: index
          });
          resolved = true;
          break;
        }
        if (!resolved && !projectile.bossHit && this.#isBossTargetable()) {
          const minimumDistance = projectile.radius + this.boss.radius;
          const deltaX = projectile.position.x - this.boss.position.x;
          const deltaZ = projectile.position.z - this.boss.position.z;
          if (deltaX * deltaX + deltaZ * deltaZ <= minimumDistance * minimumDistance) {
            const directDamage = this.#resolveBossDamage(projectile.damage);
            const hitResult = this.boss.applyHit(
              directDamage,
              projectile.direction,
              { knockbackMultiplier: 0 }
            );
            let aoeResult = Object.freeze({ hits: 0, kills: 0, totalDamage: 0 });
            if (hitResult.hit) {
              this.totalHits += 1;
              this.totalHeavyHits += 1;
              this.totalMagicHits += 1;
              this.totalBossHits += 1;
              if (hitResult.killed) {
                this.totalKills += 1;
                this.totalHeavyKills += 1;
                this.totalMagicKills += 1;
                this.totalBossKills += 1;
              }
              if (projectile.piercing) {
                projectile.bossHit = true;
                projectile.hitCount += 1;
                projectile.killCount += Number(hitResult.killed);
                projectile.totalDamageDealt += hitResult.damage;
                const piercingEvent = Object.freeze({
                  reason: 'BOSS_PIERCED',
                  hit: true,
                  killed: hitResult.killed,
                  damage: hitResult.damage,
                  targetIndex: -1,
                  targetType: 'BOSS',
                  position: projectile.position.clone()
                });
                this.#emitHitFeedback('MAGIC', piercingEvent, this.magicHitStopDuration);
                try {
                  this.onMagicProjectileImpact?.(piercingEvent);
                } catch (error) {
                  console.error('Delici boss büyüsü geri bildirimi işlenemedi.', error);
                }
                continue;
              }
              aoeResult = this.#performArcExplosion(
                projectile.position,
                projectile.aoeRadius,
                projectile.aoeDamage,
                -1,
                true
              );
              this.lastHitCount = 1 + aoeResult.hits;
              this.lastKillCount = (hitResult.killed ? 1 : 0) + aoeResult.kills;
            }
            this.#resolveMagicProjectile(projectile, {
              reason: 'BOSS',
              targetType: 'BOSS',
              hit: hitResult.hit,
              killed: hitResult.killed || aoeResult.kills > 0,
              primaryKilled: hitResult.killed,
              damage: hitResult.damage,
              aoeHits: aoeResult.hits,
              aoeKills: aoeResult.kills,
              aoeDamage: aoeResult.totalDamage,
              targetIndex: -1
            });
            resolved = true;
          }
        }
      }

      if (!resolved && projectile.remainingLife <= 0) {
        this.#resolveMagicProjectile(projectile, { reason: 'EXPIRED' });
      } else if (!resolved) {
        this.#writeProjectileMatrices(projectile);
      }
    }
  }

  #isComboWindowOpen() {
    if (
      !this.attackActive ||
      this.comboQueued ||
      this.comboStage <= 0 ||
      this.comboStage >= this.comboLength
    ) return false;
    const progress = this.attackDuration > 0
      ? this.attackElapsed / this.attackDuration
      : 1;
    return progress >= this.comboWindowStart && progress <= this.comboWindowEnd;
  }

  #beginComboStage(stage, chained = false) {
    const safeStage = Math.max(1, Math.min(this.comboLength, Math.floor(stage) || 1));
    if (!this.enabled || this.skillLocked || this.stamina < this.attackCost) return false;
    const finisher = safeStage === this.comboLength;
    const started = this.pawn.startAttack(this.attackDuration, this.attackStyle, {
      chained,
      comboStage: safeStage,
      comboLength: this.comboLength,
      comboStyle: this.comboStyle,
      finisher
    });
    if (!started) return false;
    this.stamina = Math.max(0, this.stamina - this.attackCost);
    this.cooldownRemaining = this.attackCooldown;
    this.regenDelayRemaining = this.staminaRegenDelay;
    this.attackElapsed = 0;
    this.attackActive = true;
    this.hitResolved = false;
    this.comboStage = safeStage;
    this.comboQueued = false;
    this.comboDamageMultiplier = finisher
      ? this.comboFinisherDamageMultiplier
      : 1;
    this.lastHitCount = 0;
    this.lastKillCount = 0;
    if (finisher) {
      this.totalComboFinishers += 1;
      if (typeof this.audioManager?.playComboFinisher === 'function') {
        this.audioManager.playComboFinisher({
          intensity: this.comboStyle === 'heavy_two_hand' ? 1.30 : 1.08,
          pitch: this.comboStyle === 'dual_daggers' ? 0.82 : 0.70
        });
      } else {
        this.audioManager?.playSwordSwing({ heavy: true, intensity: 1.12, pitch: 0.72 });
      }
    } else {
      const fastBlade = ['dagger_slash', 'dual_daggers'].includes(this.attackStyle);
      this.audioManager?.playSwordSwing({
        heavy: this.comboStyle === 'heavy_two_hand',
        intensity: fastBlade ? 0.78 : this.comboStyle === 'heavy_two_hand' ? 1.16 : 1,
        pitch: fastBlade ? (safeStage === 2 ? 1.34 : 1.24) : safeStage === 2 ? 1.08 : 1
      });
    }
    this.#syncUi(true);
    return true;
  }

  #tryQueueCombo() {
    if (!this.#isComboWindowOpen() || this.stamina < this.attackCost) return false;
    this.comboQueued = true;
    this.#syncUi(true);
    return true;
  }

  #beginRecoveryLock() {
    if (this.comboRecoveryDuration <= 0) return false;
    this.recoveryLockRemaining = Math.max(
      this.recoveryLockRemaining,
      this.comboRecoveryDuration
    );
    this.sprintActive = false;
    this.cancelHeavyAim('COMBO_RECOVERY');
    this.pawn.startRecoveryLock?.(this.comboRecoveryDuration, {
      comboStyle: this.comboStyle,
      comboLength: this.comboLength
    });
    this.totalRecoveryLocks += 1;
    this.#syncUi(true);
    return true;
  }

  tryAttack() {
    if (this.attackActive) return this.#tryQueueCombo();
    if (!this.canAttack) return false;
    return this.#beginComboStage(1, false);
  }

  trySpendStamina(amount, options = {}) {
    const cost = Math.max(0, Number(amount) || 0);
    if (
      !this.enabled ||
      this.recoveryLockRemaining > 0 ||
      cost <= 0 ||
      this.stamina < cost
    ) return false;
    this.stamina = Math.max(0, this.stamina - cost);
    const regenDelay = Math.max(
      0,
      Number(options.regenDelay ?? this.staminaRegenDelay) || 0
    );
    this.regenDelayRemaining = Math.max(this.regenDelayRemaining, regenDelay);
    this.#syncUi(true);
    return true;
  }

  updateSprint(delta, options = {}) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    const drainPerSecond = Math.max(0, Number(options.drainPerSecond) || 0);
    const requested = options.requested === true;
    const moving = options.moving === true;
    const allowed = options.allowed !== false;
    const canSprint = this.enabled && this.recoveryLockRemaining <= 0 &&
      requested && moving && allowed &&
      drainPerSecond > 0 && this.stamina > 0;
    let spent = 0;
    let reason = 'INACTIVE';
    if (canSprint) {
      spent = Math.min(this.stamina, drainPerSecond * safeDelta);
      this.stamina = Math.max(0, this.stamina - spent);
      this.totalSprintStaminaSpent += spent;
      this.regenDelayRemaining = Math.max(this.regenDelayRemaining, 0.32);
      this.sprintActive = this.stamina > 1e-5;
      reason = this.sprintActive ? 'SPRINTING' : 'STAMINA_EXHAUSTED';
    } else {
      this.sprintActive = false;
      reason = this.stamina <= 1e-5 && requested ? 'STAMINA_EXHAUSTED' : 'INACTIVE';
    }
    this.#syncUi(spent > 0);
    return Object.freeze({
      active: this.sprintActive,
      spent,
      stamina: this.stamina,
      drainPerSecond,
      reason
    });
  }

  beginHeavyAim(options = {}) {
    if (
      !this.enabled ||
      this.attackActive ||
      this.skillLocked ||
      this.recoveryLockRemaining > 0
    ) return false;
    this.aimReticleMesh?.material?.color?.set(options.fillColor ?? 0xaebeff);
    this.aimReticleLines?.material?.color?.set(options.lineColor ?? 0xdde5ff);
    this.aimActive = true;
    this.aimElapsed = 0;
    this.aimMaximumDuration = Math.max(0.10, Number(options.maximumDuration) || 1.0);
    this.aimMaximumAngle = THREE.MathUtils.clamp(
      Number(options.maximumAngle) || 52,
      10,
      100
    );
    this.aimMinimumAngle = THREE.MathUtils.clamp(
      Number(options.minimumAngle) || 8,
      2,
      this.aimMaximumAngle
    );
    this.aimRange = Math.max(1, Number(options.range) || 5.2);
    this.aimCurrentAngle = this.aimMaximumAngle;
    this.#writeAimReticle();
    return true;
  }

  updateHeavyAim(delta) {
    if (!this.aimActive) return this.aimState;
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    this.aimElapsed = Math.min(this.aimMaximumDuration, this.aimElapsed + safeDelta);
    const progress = THREE.MathUtils.clamp(
      this.aimElapsed / this.aimMaximumDuration,
      0,
      1
    );
    const eased = progress * progress * (3 - 2 * progress);
    this.aimCurrentAngle = THREE.MathUtils.lerp(
      this.aimMaximumAngle,
      this.aimMinimumAngle,
      eased
    );
    this.#writeAimReticle();
    return this.aimState;
  }

  releaseHeavyAim() {
    if (!this.aimActive) {
      return Object.freeze({ released: false, reason: 'NOT_AIMING', spreadDegrees: 0 });
    }
    const result = Object.freeze({
      released: true,
      reason: 'AIM_RELEASED',
      elapsed: this.aimElapsed,
      progress: THREE.MathUtils.clamp(this.aimElapsed / this.aimMaximumDuration, 0, 1),
      spreadDegrees: this.aimCurrentAngle,
      range: this.aimRange
    });
    this.aimActive = false;
    this.#writeAimReticle();
    return result;
  }

  cancelHeavyAim(reason = 'AIM_CANCELLED') {
    const wasActive = this.aimActive;
    this.aimActive = false;
    this.aimElapsed = 0;
    this.aimCurrentAngle = this.aimMaximumAngle;
    this.#writeAimReticle();
    return Object.freeze({ cancelled: wasActive, reason: String(reason) });
  }

  get aimState() {
    return Object.freeze({
      active: this.aimActive,
      elapsed: this.aimElapsed,
      maximumDuration: this.aimMaximumDuration,
      progress: this.aimMaximumDuration > 0
        ? THREE.MathUtils.clamp(this.aimElapsed / this.aimMaximumDuration, 0, 1)
        : 0,
      spreadDegrees: this.aimCurrentAngle,
      range: this.aimRange
    });
  }

  #isBossTargetable() {
    return Boolean(
      this.boss &&
      this.boss.active &&
      this.boss.alive &&
      this.boss.enabled !== false &&
      this.boss.position
    );
  }

  #tryApplyBossPoison() {
    if (
      !this.#isBossTargetable() ||
      this.poisonChance <= 0 ||
      this.poisonDuration <= 0 ||
      this.poisonDamagePerSecond <= 0
    ) return false;
    const sample = THREE.MathUtils.clamp(Number(this.statusRandom()) || 0, 0, 0.999999);
    if (sample >= this.poisonChance) return false;
    const result = this.boss.applyPoison?.({
      duration: this.poisonDuration,
      damagePerSecond: this.poisonDamagePerSecond
    });
    if (result?.applied) this.totalPoisonApplications += 1;
    return Boolean(result?.applied);
  }

  #tryApplyBossStun() {
    if (
      !this.#isBossTargetable() ||
      this.equipment.weapon !== 'pitchfork' ||
      this.pitchforkStunChance <= 0 ||
      this.pitchforkStunDuration <= 0
    ) return false;
    const sample = THREE.MathUtils.clamp(Number(this.statusRandom()) || 0, 0, 0.999999);
    if (sample >= this.pitchforkStunChance) return false;
    const result = this.boss.applyStun?.(this.pitchforkStunDuration);
    if (result?.applied) this.totalStunApplications += 1;
    return Boolean(result?.applied);
  }

  #resolveBossDamage(baseDamage) {
    const safeDamage = Math.max(0, Number(baseDamage) || 0);
    if (
      safeDamage <= 0 ||
      !this.#isBossTargetable() ||
      !this.boss.isPoisoned ||
      this.poisonedTargetDamageMultiplier <= 1
    ) return safeDamage;
    const boostedDamage = Math.round(
      safeDamage * this.poisonedTargetDamageMultiplier * 100
    ) / 100;
    this.totalOpportunistHits += 1;
    this.totalOpportunistBonusDamage += boostedDamage - safeDamage;
    return boostedDamage;
  }

  #tryApplyPoison(targetIndex) {
    if (
      this.poisonChance <= 0 ||
      this.poisonDuration <= 0 ||
      this.poisonDamagePerSecond <= 0
    ) return false;
    const sample = THREE.MathUtils.clamp(Number(this.statusRandom()) || 0, 0, 0.999999);
    if (sample >= this.poisonChance) return false;
    const result = this.dummyField.applyPoison(targetIndex, {
      duration: this.poisonDuration,
      damagePerSecond: this.poisonDamagePerSecond
    });
    if (result.applied) this.totalPoisonApplications += 1;
    return result.applied;
  }

  #tryApplyStun(targetIndex) {
    if (
      this.equipment.weapon !== 'pitchfork' ||
      this.pitchforkStunChance <= 0 ||
      this.pitchforkStunDuration <= 0
    ) return false;
    const sample = THREE.MathUtils.clamp(Number(this.statusRandom()) || 0, 0, 0.999999);
    if (sample >= this.pitchforkStunChance) return false;
    const result = this.dummyField.applyStun(targetIndex, this.pitchforkStunDuration);
    if (result.applied) this.totalStunApplications += 1;
    return result.applied;
  }

  #resolveDirectDamage(targetIndex, baseDamage) {
    const safeDamage = Math.max(0, Number(baseDamage) || 0);
    const target = this.dummyField.targets[targetIndex];
    if (
      safeDamage <= 0 ||
      !target?.alive ||
      target.poisonTimer <= 0 ||
      this.poisonedTargetDamageMultiplier <= 1
    ) return safeDamage;
    const boostedDamage = Math.round(
      safeDamage * this.poisonedTargetDamageMultiplier * 100
    ) / 100;
    this.totalOpportunistHits += 1;
    this.totalOpportunistBonusDamage += boostedDamage - safeDamage;
    return boostedDamage;
  }

  #performArcExplosion(position, radius, damage, primaryTargetIndex, primaryWasBoss = false) {
    const safeRadius = Math.max(0, Number(radius) || 0);
    const safeDamage = Math.max(0, Number(damage) || 0);
    if (safeRadius <= 0 || safeDamage <= 0) {
      return Object.freeze({ hits: 0, kills: 0, totalDamage: 0 });
    }
    this.#spawnMagicBurst(position, safeRadius);
    this.totalArcExplosions += 1;
    let hits = 0;
    let kills = 0;
    let totalDamage = 0;
    const direction = new THREE.Vector3();

    for (let index = 0; index < this.dummyField.targets.length; index += 1) {
      if (index === primaryTargetIndex) continue;
      const target = this.dummyField.targets[index];
      if (!target.alive) continue;
      const deltaX = target.position.x - position.x;
      const deltaZ = target.position.z - position.z;
      const maximumDistance = safeRadius + target.radius;
      if (deltaX * deltaX + deltaZ * deltaZ > maximumDistance * maximumDistance) continue;
      direction.set(deltaX, 0, deltaZ);
      if (direction.lengthSq() <= 1e-8) direction.set(0, 0, -1);
      else direction.normalize();
      const resolvedDamage = this.#resolveDirectDamage(index, safeDamage);
      const result = this.dummyField.applyHit(index, resolvedDamage, direction, {
        knockbackMultiplier: 0.35,
        addHitMark: false
      });
      if (!result.hit) continue;
      hits += 1;
      totalDamage += result.damage;
      if (result.killed) {
        kills += 1;
        this.#awardKill(index, target);
      }
    }

    if (!primaryWasBoss && this.#isBossTargetable()) {
      const deltaX = this.boss.position.x - position.x;
      const deltaZ = this.boss.position.z - position.z;
      const maximumDistance = safeRadius + this.boss.radius;
      if (deltaX * deltaX + deltaZ * deltaZ <= maximumDistance * maximumDistance) {
        direction.set(deltaX, 0, deltaZ);
        if (direction.lengthSq() <= 1e-8) direction.set(0, 0, -1);
        else direction.normalize();
        const resolvedDamage = this.#resolveBossDamage(safeDamage);
        const result = this.boss.applyHit(resolvedDamage, direction, {
          knockbackMultiplier: 0,
          addHitMark: false
        });
        if (result.hit) {
          hits += 1;
          totalDamage += result.damage;
          this.totalBossHits += 1;
          if (result.killed) {
            kills += 1;
            this.totalBossKills += 1;
          }
        }
      }
    }

    this.totalHits += hits;
    this.totalKills += kills;
    this.totalHeavyHits += hits;
    this.totalHeavyKills += kills;
    this.totalMagicHits += hits;
    this.totalMagicKills += kills;
    this.totalArcHits += hits;
    this.totalArcKills += kills;
    return Object.freeze({ hits, kills, totalDamage });
  }

  #updateEnemyField(delta) {
    this.dummyField.update(delta, this.collisionWorld);
    for (const event of this.dummyField.consumeStatusEvents()) {
      if (event.type !== 'POISON_TICK') continue;
      this.totalPoisonTicks += 1;
      this.totalPoisonDamage += event.damage;
      if (!event.killed) continue;
      const target = this.dummyField.targets[event.targetIndex];
      if (!target) continue;
      this.lastKillCount = 1;
      this.totalKills += 1;
      this.totalPoisonKills += 1;
      this.#awardKill(event.targetIndex, target);
    }
  }

  #emitHitFeedback(kind, result, duration) {
    const hits = Math.max(
      0,
      Math.floor(Number(result?.hits ?? (result?.hit ? 1 : 0)) || 0)
    );
    if (hits <= 0) return false;
    const heavy = kind === 'HEAVY' || kind === 'MAGIC' ||
      kind === 'FINISHER' || result?.comboFinisher === true;
    this.audioManager?.playImpact({
      heavy,
      intensity: THREE.MathUtils.clamp(0.88 + Math.min(3, hits) * 0.10, 0.2, 1.35),
      pitch: kind === 'MAGIC' ? 1.18 : heavy ? 0.76 : 1
    });
    if (heavy) this.haptics?.heavy?.();
    else this.haptics?.medium?.();
    if (!this.onHitStop || duration <= 0) return false;
    const event = Object.freeze({
      kind,
      duration,
      hits,
      kills: Math.max(0, Math.floor(Number(result?.kills ?? (result?.killed ? 1 : 0)) || 0)),
      bossHit: Boolean(result?.bossHit || result?.targetType === 'BOSS')
    });
    try {
      const accepted = this.onHitStop(event) !== false;
      if (accepted) this.totalHitStopsRequested += 1;
      return accepted;
    } catch (error) {
      console.error('Hit-stop geri bildirimi işlenemedi.', error);
      return false;
    }
  }

  update(delta) {
    const safeDelta = Math.max(0, Math.min(delta, 1 / 15));
    this.updateHeavyAim(safeDelta);
    this.#updateMagicBursts(safeDelta);
    if (!this.enabled) {
      this.#updateEnemyField(safeDelta);
      this.#syncUi();
      return;
    }
    this.cooldownRemaining = Math.max(0, this.cooldownRemaining - safeDelta);
    this.regenDelayRemaining = Math.max(0, this.regenDelayRemaining - safeDelta);
    this.recoveryLockRemaining = Math.max(0, this.recoveryLockRemaining - safeDelta);

    if (this.attackActive) {
      this.attackElapsed += safeDelta;
      if (!this.hitResolved && this.attackElapsed >= this.attackHitTime) {
        this.hitResolved = true;
        const result = this.#resolveDirectionalHit();
        this.lastHitCount = result.hits;
        this.lastKillCount = result.kills;
        this.totalHits += this.lastHitCount;
        this.totalKills += this.lastKillCount;
        if (result.comboFinisher) {
          this.totalComboFinisherHits += this.lastHitCount;
          this.totalComboFinisherKills += this.lastKillCount;
        }
        if (this.lastHitCount > 0) {
          this.#emitHitFeedback(
            result.comboFinisher ? 'FINISHER' : 'STANDARD',
            result,
            result.comboFinisher ? this.heavyHitStopDuration : this.standardHitStopDuration
          );
        }
        if ((this.lastHitCount > 0 || result.groundSlam) && this.onStandardAttackImpact) {
          try {
            this.onStandardAttackImpact(result);
          } catch (error) {
            console.error('Standart saldırı geri bildirimi işlenemedi.', error);
          }
        }
      }
      if (this.attackElapsed >= this.attackDuration) {
        const nextStage = this.comboStage + 1;
        if (this.comboQueued && nextStage <= this.comboLength) {
          this.comboQueued = false;
          if (this.#beginComboStage(nextStage, true)) {
            this.totalComboTransitions += 1;
          } else {
            this.attackActive = false;
            this.lastCompletedComboStage = this.comboStage;
            this.comboStage = 0;
            this.comboDamageMultiplier = 1;
          }
        } else {
          const finisherCompleted = this.comboStage === this.comboLength;
          this.attackActive = false;
          this.lastCompletedComboStage = this.comboStage;
          this.comboStage = 0;
          this.comboQueued = false;
          this.comboDamageMultiplier = 1;
          if (finisherCompleted) this.#beginRecoveryLock();
        }
      }
    }

    if (
      this.regenDelayRemaining <= 0 &&
      !this.attackActive &&
      !this.skillLocked &&
      this.recoveryLockRemaining <= 0 &&
      !this.sprintActive &&
      this.stamina < this.maxStamina
    ) {
      this.stamina = Math.min(
        this.maxStamina,
        this.stamina + this.staminaRegenPerSecond * safeDelta
      );
    }

    this.#updateMagicProjectiles(safeDelta);
    this.#updateEnemyField(safeDelta);
    this.#syncUi();
  }

  performHeavyCleave(options = {}) {
    if (!this.enabled) {
      return Object.freeze({
        hits: 0,
        kills: 0,
        damage: 0,
        range: 0,
        arcDegrees: 0,
        knockbackMultiplier: 0,
        hitTargetIndices: Object.freeze([])
      });
    }

    const range = Math.max(0.1, Number(options.range ?? 2.20) || 2.20);
    const arcDegrees = THREE.MathUtils.clamp(
      Number(options.arcDegrees ?? 180) || 180,
      1,
      360
    );
    const damageMultiplier = Math.max(
      1,
      Number(options.damageMultiplier ?? 2.20) || 2.20
    );
    const knockbackMultiplier = Math.max(
      0,
      Number(options.knockbackMultiplier ?? 2.50) || 0
    );
    const damage = Math.max(1, Math.round(this.attackDamage * damageMultiplier));
    const halfAngleCosine = Math.cos(THREE.MathUtils.degToRad(arcDegrees * 0.5));
    this.audioManager?.playSwordSwing({ heavy: true, intensity: 1.12, pitch: 0.88 });

    this.pawn.object3d.getWorldPosition(this.attackOrigin);
    this.pawn.getForwardVector(this.attackForward).normalize();
    const knockbackDirection = new THREE.Vector3();
    const hitTargetIndices = [];
    let hitCount = 0;
    let killCount = 0;

    for (let index = 0; index < this.dummyField.targets.length; index += 1) {
      const target = this.dummyField.targets[index];
      if (!target.alive) continue;
      const deltaX = target.position.x - this.attackOrigin.x;
      const deltaZ = target.position.z - this.attackOrigin.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      const maximumDistance = range + target.radius;
      if (distanceSquared > maximumDistance * maximumDistance) continue;

      const distance = Math.sqrt(distanceSquared);
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (directionalDot + 1e-6 < halfAngleCosine) continue;

      knockbackDirection.set(deltaX, 0, deltaZ);
      if (knockbackDirection.lengthSq() <= 1e-8) {
        knockbackDirection.copy(this.attackForward);
      } else {
        knockbackDirection.normalize();
      }
      const resolvedDamage = this.#resolveDirectDamage(index, damage);
      const result = this.dummyField.applyHit(index, resolvedDamage, knockbackDirection, {
        knockbackMultiplier
      });
      if (!result.hit) continue;
      hitCount += 1;
      hitTargetIndices.push(index);
      this.#tryApplyPoison(index);
      this.#tryApplyStun(index);
      if (result.killed) {
        killCount += 1;
        this.#awardKill(index, target);
      }
    }

    let bossHit = false;
    if (this.#isBossTargetable()) {
      const deltaX = this.boss.position.x - this.attackOrigin.x;
      const deltaZ = this.boss.position.z - this.attackOrigin.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      const maximumDistance = range + this.boss.radius;
      const distance = Math.sqrt(distanceSquared);
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (
        distanceSquared <= maximumDistance * maximumDistance &&
        directionalDot + 1e-6 >= halfAngleCosine
      ) {
        knockbackDirection.set(deltaX, 0, deltaZ);
        if (knockbackDirection.lengthSq() <= 1e-8) knockbackDirection.copy(this.attackForward);
        else knockbackDirection.normalize();
        const resolvedDamage = this.#resolveBossDamage(damage);
        const result = this.boss.applyHit(resolvedDamage, knockbackDirection, {
          knockbackMultiplier: 0
        });
        if (result.hit) {
          bossHit = true;
          hitCount += 1;
          this.totalBossHits += 1;
          this.#tryApplyBossPoison();
          this.#tryApplyBossStun();
          if (result.killed) {
            killCount += 1;
            this.totalBossKills += 1;
          }
        }
      }
    }

    const breakableEvents = this.collisionWorld?.hitBreakablesInArc?.(
      this.attackOrigin,
      this.attackForward,
      range,
      halfAngleCosine
    ) ?? [];
    if (breakableEvents.length > 0) {
      hitCount += breakableEvents.length;
      this.#emitBreakableEvents(breakableEvents);
    }

    this.lastHitCount = hitCount;
    this.lastKillCount = killCount;
    this.totalHits += hitCount;
    this.totalKills += killCount;
    this.totalHeavyCleaveUses += 1;
    this.totalHeavyHits += hitCount;
    this.totalHeavyKills += killCount;

    const impactResult = Object.freeze({
      hits: hitCount,
      kills: killCount,
      damage,
      range,
      arcDegrees,
      knockbackMultiplier,
      bossHit,
      breakablesDestroyed: breakableEvents.length,
      hitTargetIndices: Object.freeze(hitTargetIndices)
    });
    if (hitCount > 0) {
      this.#emitHitFeedback('HEAVY', impactResult, this.heavyHitStopDuration);
    }
    return impactResult;
  }

  stunEnemy(targetIndex, duration = 1.5) {
    const result = this.dummyField.applyStun(targetIndex, duration);
    if (result.applied) this.totalStunApplications += 1;
    return result;
  }

  resolveSpikeTrapPulse(trapEvent, playerHealth = null) {
    const cells = Array.isArray(trapEvent?.cells) ? trapEvent.cells : [];
    const damage = Math.max(1, Number(trapEvent?.damage) || 15);
    if (cells.length === 0) {
      return Object.freeze({ playerHit: false, enemyHits: 0, enemyKills: 0, bossHit: false });
    }
    const cellHalfSize = Math.max(0.2, Number(this.collisionWorld?.cellSize) * 0.48 || 0.96);
    const touchesTrap = (position, radius = 0) => cells.some((cell) => (
      Math.abs(position.x - cell.position.x) <= cellHalfSize + radius &&
      Math.abs(position.z - cell.position.z) <= cellHalfSize + radius
    ));
    let playerHit = false;
    if (playerHealth?.takeDamage && touchesTrap(this.pawn.object3d.position, 0.22)) {
      const result = playerHealth.takeDamage(damage, -2001);
      playerHit = result?.applied === true;
      if (playerHit) this.totalSpikeHits += 1;
    }
    let enemyHits = 0;
    let enemyKills = 0;
    const zeroDirection = { x: 0, z: 0 };
    for (let index = 0; index < this.dummyField.targets.length; index += 1) {
      const target = this.dummyField.targets[index];
      if (!target.alive || !touchesTrap(target.position, target.radius * 0.45)) continue;
      const result = this.dummyField.applyHit(index, damage, zeroDirection, {
        knockbackMultiplier: 0,
        addHitMark: false
      });
      if (!result.hit) continue;
      enemyHits += 1;
      this.totalSpikeHits += 1;
      if (result.killed) {
        enemyKills += 1;
        this.totalKills += 1;
        this.#awardKill(index, target);
      }
    }
    let bossHit = false;
    if (this.#isBossTargetable() && touchesTrap(this.boss.position, this.boss.radius * 0.35)) {
      const result = this.boss.applyHit(damage, zeroDirection, { knockbackMultiplier: 0 });
      bossHit = result?.hit === true;
      if (bossHit) {
        this.totalSpikeHits += 1;
        this.totalBossHits += 1;
        if (result.killed) {
          this.totalBossKills += 1;
          this.totalKills += 1;
        }
      }
    }
    return Object.freeze({ playerHit, enemyHits, enemyKills, bossHit, damage });
  }

  performWhipPull(options = {}) {
    if (!this.enabled) {
      return Object.freeze({
        hits: 0,
        kills: 0,
        damage: 0,
        pulledDistance: 0,
        hitTargetIndices: Object.freeze([])
      });
    }
    const range = Math.max(0.5, Number(options.range) || 3.0);
    const arcDegrees = THREE.MathUtils.clamp(Number(options.arcDegrees) || 24, 4, 80);
    const pullDistance = Math.max(0, Number(options.pullDistance) || 1.5);
    const halfAngleCosine = Math.cos(THREE.MathUtils.degToRad(arcDegrees * 0.5));
    const damage = Math.max(1, Math.round(
      this.attackDamage * Math.max(0.1, Number(options.damageMultiplier) || 1)
    ));
    this.pawn.object3d.getWorldPosition(this.attackOrigin);
    this.pawn.getForwardVector(this.attackForward).normalize();
    this.audioManager?.playSwordSwing({ heavy: true, intensity: 0.92, pitch: 1.16 });

    let selectedIndex = -1;
    let selectedDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < this.dummyField.targets.length; index += 1) {
      const target = this.dummyField.targets[index];
      if (!target.alive) continue;
      const deltaX = target.position.x - this.attackOrigin.x;
      const deltaZ = target.position.z - this.attackOrigin.z;
      const distance = Math.hypot(deltaX, deltaZ);
      if (distance > range + target.radius) continue;
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (directionalDot + 1e-6 < halfAngleCosine || distance >= selectedDistance) continue;
      selectedIndex = index;
      selectedDistance = distance;
    }

    let hitCount = 0;
    let killCount = 0;
    let pulledDistance = 0;
    let bossHit = false;
    const hitTargetIndices = [];
    if (selectedIndex >= 0) {
      const target = this.dummyField.targets[selectedIndex];
      const resolvedDamage = this.#resolveDirectDamage(selectedIndex, damage);
      const hitResult = this.dummyField.applyHit(
        selectedIndex,
        resolvedDamage,
        this.attackForward,
        { knockbackMultiplier: 0 }
      );
      if (hitResult.hit) {
        hitCount = 1;
        killCount = Number(hitResult.killed);
        hitTargetIndices.push(selectedIndex);
        if (!hitResult.killed) {
          const pullResult = this.dummyField.pullTarget(
            selectedIndex,
            this.attackOrigin,
            pullDistance,
            this.collisionWorld,
            0.28
          );
          pulledDistance = pullResult.movedDistance;
        } else {
          this.#awardKill(selectedIndex, target);
        }
      }
    } else if (this.#isBossTargetable()) {
      const deltaX = this.boss.position.x - this.attackOrigin.x;
      const deltaZ = this.boss.position.z - this.attackOrigin.z;
      const distance = Math.hypot(deltaX, deltaZ);
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (distance <= range + this.boss.radius && directionalDot + 1e-6 >= halfAngleCosine) {
        const hitResult = this.boss.applyHit(
          this.#resolveBossDamage(damage),
          this.attackForward,
          { knockbackMultiplier: 0 }
        );
        if (hitResult.hit) {
          bossHit = true;
          hitCount = 1;
          killCount = Number(hitResult.killed);
          this.totalBossHits += 1;
          if (hitResult.killed) this.totalBossKills += 1;
        }
      }
    }

    let breakableEvents = Object.freeze([]);
    if (hitCount === 0) {
      breakableEvents = this.collisionWorld?.hitBreakablesInArc?.(
        this.attackOrigin,
        this.attackForward,
        range,
        halfAngleCosine,
        1
      ) ?? Object.freeze([]);
      if (breakableEvents.length > 0) {
        hitCount = breakableEvents.length;
        this.#emitBreakableEvents(breakableEvents);
      }
    }

    this.lastHitCount = hitCount;
    this.lastKillCount = killCount;
    this.totalHits += hitCount;
    this.totalKills += killCount;
    this.totalHeavyCleaveUses += 1;
    this.totalHeavyHits += hitCount;
    this.totalHeavyKills += killCount;
    const result = Object.freeze({
      hits: hitCount,
      kills: killCount,
      damage,
      range,
      arcDegrees,
      pullDistance,
      pulledDistance,
      bossHit,
      breakablesDestroyed: breakableEvents.length,
      hitTargetIndices: Object.freeze(hitTargetIndices)
    });
    if (hitCount > 0) this.#emitHitFeedback('HEAVY', result, this.heavyHitStopDuration);
    return result;
  }

  #applyNormalHitPoisonBonusToEnemy(targetIndex, target) {
    if (this.normalAttackPoisonDamage <= 0 || !target?.alive) {
      return Object.freeze({ hit: false, killed: false, damage: 0 });
    }
    const result = this.dummyField.applyHit(
      targetIndex,
      this.normalAttackPoisonDamage,
      null,
      { knockbackMultiplier: 0, damageType: 'poison' }
    );
    if (!result.hit) return result;
    this.totalAncientEssenceProcs += 1;
    this.totalAncientEssenceDamage += result.damage;
    this.totalPoisonDamage += result.damage;
    if (result.killed) {
      this.totalAncientEssenceKills += 1;
      this.totalPoisonKills += 1;
      this.#awardKill(targetIndex, target);
    }
    return result;
  }

  #applyNormalHitPoisonBonusToBoss() {
    if (this.normalAttackPoisonDamage <= 0 || !this.#isBossTargetable()) {
      return Object.freeze({ hit: false, killed: false, damage: 0 });
    }
    const result = this.boss.applyHit(
      this.normalAttackPoisonDamage,
      null,
      { knockbackMultiplier: 0, damageType: 'poison' }
    );
    if (!result.hit) return result;
    this.totalAncientEssenceProcs += 1;
    this.totalAncientEssenceDamage += result.damage;
    this.totalPoisonDamage += result.damage;
    if (result.killed) {
      this.totalAncientEssenceKills += 1;
      this.totalPoisonKills += 1;
    }
    return result;
  }

  #resolveDirectionalHit() {
    this.pawn.object3d.getWorldPosition(this.attackOrigin);
    this.pawn.getForwardVector(this.attackForward).normalize();
    let hitCount = 0;
    let killCount = 0;
    let poisonBonusDamage = 0;
    let poisonBonusKills = 0;
    const stageDamage = Math.round(
      this.attackDamage * this.comboDamageMultiplier * 100
    ) / 100;

    for (let index = 0; index < this.dummyField.targets.length; index += 1) {
      const target = this.dummyField.targets[index];
      if (!target.alive) continue;
      const deltaX = target.position.x - this.attackOrigin.x;
      const deltaZ = target.position.z - this.attackOrigin.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      const maximumDistance = this.attackRange + target.radius;
      if (distanceSquared > maximumDistance * maximumDistance) continue;

      const distance = Math.sqrt(distanceSquared);
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (directionalDot < this.attackHalfAngleCosine) continue;

      const resolvedDamage = this.#resolveDirectDamage(index, stageDamage);
      const result = this.dummyField.applyHit(
        index,
        resolvedDamage,
        this.attackForward
      );
      if (result.hit) {
        hitCount += 1;
        this.#tryApplyPoison(index);
        this.#tryApplyStun(index);
        if (!result.killed) {
          const poisonBonus = this.#applyNormalHitPoisonBonusToEnemy(index, target);
          poisonBonusDamage += Number(poisonBonus.damage) || 0;
          if (poisonBonus.killed) {
            killCount += 1;
            poisonBonusKills += 1;
          }
        }
      }
      if (result.killed) {
        killCount += 1;
        this.#awardKill(index, target);
      }
    }
    let bossHit = false;
    if (this.#isBossTargetable()) {
      const deltaX = this.boss.position.x - this.attackOrigin.x;
      const deltaZ = this.boss.position.z - this.attackOrigin.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      const maximumDistance = this.attackRange + this.boss.radius;
      const distance = Math.sqrt(distanceSquared);
      const directionalDot = distance < 1e-5
        ? 1
        : (deltaX * this.attackForward.x + deltaZ * this.attackForward.z) / distance;
      if (
        distanceSquared <= maximumDistance * maximumDistance &&
        directionalDot >= this.attackHalfAngleCosine
      ) {
        const resolvedDamage = this.#resolveBossDamage(stageDamage);
        const result = this.boss.applyHit(resolvedDamage, this.attackForward, {
          knockbackMultiplier: 0
        });
        if (result.hit) {
          bossHit = true;
          hitCount += 1;
          this.totalBossHits += 1;
          this.#tryApplyBossPoison();
          this.#tryApplyBossStun();
          let bossKilled = result.killed;
          if (!bossKilled) {
            const poisonBonus = this.#applyNormalHitPoisonBonusToBoss();
            poisonBonusDamage += Number(poisonBonus.damage) || 0;
            if (poisonBonus.killed) {
              bossKilled = true;
              poisonBonusKills += 1;
            }
          }
          if (bossKilled) {
            killCount += 1;
            this.totalBossKills += 1;
          }
        }
      }
    }
    const breakableEvents = this.collisionWorld?.hitBreakablesInArc?.(
      this.attackOrigin,
      this.attackForward,
      this.attackRange,
      this.attackHalfAngleCosine
    ) ?? [];
    if (breakableEvents.length > 0) {
      hitCount += breakableEvents.length;
      this.#emitBreakableEvents(breakableEvents);
    }
    return Object.freeze({
      hits: hitCount,
      kills: killCount,
      damage: stageDamage,
      baseDamage: this.attackDamage,
      damageMultiplier: this.comboDamageMultiplier,
      comboStage: this.comboStage,
      comboLength: this.comboLength,
      comboStyle: this.comboStyle,
      comboFinisher: this.comboStage === this.comboLength,
      groundSlam: this.comboStyle === 'heavy_two_hand' && this.comboStage === 2,
      poisonBonusDamage,
      poisonBonusKills,
      bossHit,
      breakablesDestroyed: breakableEvents.length
    });
  }

  #emitBreakableEvents(events) {
    for (const event of events) {
      if (!event?.success) continue;
      this.totalBreakablesDestroyed += 1;
      try {
        this.onBreakableDestroyed?.(event);
      } catch (error) {
        console.error('Kırılabilir obje ödülü işlenemedi.', error);
      }
    }
  }

  #awardKill(targetIndex, target) {
    const rewardRange = this.ashRewardMaximum - this.ashRewardMinimum + 1;
    const randomSample = THREE.MathUtils.clamp(
      Number(this.rewardRandom()) || 0,
      0,
      0.999999
    );
    const amount = this.ashRewardMinimum + Math.floor(randomSample * rewardRange);
    this.totalAshesAwarded += amount;
    if (!this.onEnemyKilled) return amount;
    const event = Object.freeze({
      amount,
      targetIndex,
      targetId: target.id,
      position: target.position.clone(),
      totalAshesAwarded: this.totalAshesAwarded
    });
    try {
      this.onEnemyKilled(event);
    } catch (error) {
      console.error('Düşman ölüm ödülü işlenemedi.', error);
    }
    return amount;
  }

  #syncUi(force = false) {
    const roundedStamina = Math.round(this.stamina * 10) / 10;
    if (force || Math.abs(roundedStamina - this.lastUiStamina) >= 0.1) {
      const ratio = THREE.MathUtils.clamp(this.stamina / this.maxStamina, 0, 1);
      if (this.staminaFill) this.staminaFill.style.transform = `scaleX(${ratio})`;
      if (this.staminaValue) {
        this.staminaValue.textContent = `${Math.ceil(this.stamina)} / ${this.maxStamina}`;
      }
      if (this.staminaTrack) {
        this.staminaTrack.setAttribute('aria-valuemax', String(this.maxStamina));
        this.staminaTrack.setAttribute('aria-valuenow', String(Math.round(this.stamina)));
      }
      this.lastUiStamina = roundedStamina;
    }

    const comboWindowOpen = this.#isComboWindowOpen();
    const acceptsComboInput = this.attackActive &&
      !this.comboQueued &&
      this.comboStage < this.comboLength &&
      this.stamina >= this.attackCost;
    const buttonState = !this.enabled
      ? 'LOCKED'
      : this.skillLocked
        ? 'SKILL_LOCKED'
        : this.recoveryLockRemaining > 0
          ? 'RECOVERY_LOCK'
        : this.stamina < this.attackCost
          ? 'EXHAUSTED'
          : this.attackActive
            ? this.comboQueued
              ? 'COMBO_QUEUED'
              : comboWindowOpen
                ? 'COMBO_WINDOW'
                : this.comboStage === this.comboLength
                  ? 'FINISHER'
                  : 'ATTACKING'
            : this.cooldownRemaining > 0
              ? 'COOLDOWN'
              : 'READY';
    if (force || buttonState !== this.lastButtonState) {
      if (this.attackButton) {
        this.attackButton.disabled = buttonState !== 'READY' && !acceptsComboInput;
        this.attackButton.dataset.state = buttonState;
        this.attackButton.dataset.comboStage = String(this.comboStage);
        this.attackButton.dataset.comboLength = String(this.comboLength);
        this.attackButton.dataset.comboWindow = String(comboWindowOpen);
      }
      this.lastButtonState = buttonState;
    }
  }

  get canAttack() {
    return this.enabled && !this.skillLocked && !this.attackActive &&
      this.recoveryLockRemaining <= 0 &&
      this.cooldownRemaining <= 0 && this.stamina >= this.attackCost;
  }

  setSkillLocked(locked) {
    this.skillLocked = Boolean(locked);
    this.#syncUi(true);
    return this.skillLocked;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.attackActive = false;
      this.hitResolved = true;
      this.comboStage = 0;
      this.comboQueued = false;
      this.comboDamageMultiplier = 1;
      this.recoveryLockRemaining = 0;
      this.skillLocked = false;
      this.sprintActive = false;
      this.cancelHeavyAim('COMBAT_DISABLED');
      this.pawn.cancelAttack?.();
      this.pawn.cancelRecoveryLock?.();
      for (const projectile of this.magicProjectiles) {
        projectile.active = false;
        projectile.remainingLife = 0;
        projectile.aoeRadius = 0;
        projectile.aoeDamage = 0;
        projectile.piercing = false;
        projectile.hitTargetIndices.clear();
        projectile.bossHit = false;
        projectile.hitCount = 0;
        projectile.killCount = 0;
        projectile.totalDamageDealt = 0;
        projectile.surfaceColor.setHex(0xafa4ff);
        projectile.glowColor.setHex(0x6f83ff);
        projectile.onResolved = null;
        this.#writeProjectileMatrices(projectile);
      }
      for (const burst of this.magicBursts) {
        burst.active = false;
        burst.elapsed = 0;
        this.#writeMagicBurstMatrix(burst);
      }
    }
    this.#syncUi(true);
    return this.enabled;
  }

  get movementScale() {
    if (this.recoveryLockRemaining > 0) return 0;
    return this.attackActive ? this.attackMovementScale : 1;
  }

  get recoveryLocked() {
    return this.recoveryLockRemaining > 0;
  }

  get state() {
    return Object.freeze({
      stamina: this.stamina,
      maxStamina: this.maxStamina,
      attackCost: this.attackCost,
      cooldownRemaining: this.cooldownRemaining,
      attackActive: this.attackActive,
      skillLocked: this.skillLocked,
      canAttack: this.canAttack,
      baseAttackDamage: this.baseAttackDamage,
      weaponBonusDamage: this.weaponBonusDamage,
      weaponUpgradeBonusDamage: this.weaponUpgradeBonusDamage,
      weaponProfile: this.weaponProfile,
      equipment: this.equipment,
      nonWeaponEquipmentBonusDamage: this.nonWeaponEquipmentBonusDamage,
      attackDamage: this.attackDamage,
      normalAttackPoisonDamage: this.normalAttackPoisonDamage,
      comboStyle: this.comboStyle,
      comboLength: this.comboLength,
      comboStage: this.comboStage,
      comboQueued: this.comboQueued,
      comboWindowOpen: this.#isComboWindowOpen(),
      comboDamageMultiplier: this.comboDamageMultiplier,
      comboFinisherDamageMultiplier: this.comboFinisherDamageMultiplier,
      recoveryLockDuration: this.comboRecoveryDuration,
      recoveryLockRemaining: this.recoveryLockRemaining,
      recoveryLocked: this.recoveryLockRemaining > 0,
      totalRecoveryLocks: this.totalRecoveryLocks,
      lastCompletedComboStage: this.lastCompletedComboStage,
      totalComboTransitions: this.totalComboTransitions,
      totalComboFinishers: this.totalComboFinishers,
      totalComboFinisherHits: this.totalComboFinisherHits,
      totalComboFinisherKills: this.totalComboFinisherKills,
      totalAncientEssenceProcs: this.totalAncientEssenceProcs,
      totalAncientEssenceDamage: this.totalAncientEssenceDamage,
      totalAncientEssenceKills: this.totalAncientEssenceKills,
      selectedClass: this.classDefinition.id,
      sprintActive: this.sprintActive,
      totalSprintStaminaSpent: this.totalSprintStaminaSpent,
      heavyAim: this.aimState,
      poisonChance: this.poisonChance,
      pitchforkStunChance: this.pitchforkStunChance,
      poisonedTargetDamageMultiplier: this.poisonedTargetDamageMultiplier,
      enabled: this.enabled,
      lastHitCount: this.lastHitCount,
      lastKillCount: this.lastKillCount,
      totalHits: this.totalHits,
      totalKills: this.totalKills,
      totalHeavyCleaveUses: this.totalHeavyCleaveUses,
      totalHeavyHits: this.totalHeavyHits,
      totalHeavyKills: this.totalHeavyKills,
      totalPoisonApplications: this.totalPoisonApplications,
      totalPoisonTicks: this.totalPoisonTicks,
      totalPoisonDamage: this.totalPoisonDamage,
      totalPoisonKills: this.totalPoisonKills,
      totalStunApplications: this.totalStunApplications,
      totalOpportunistHits: this.totalOpportunistHits,
      totalOpportunistBonusDamage: this.totalOpportunistBonusDamage,
      totalMagicProjectiles: this.totalMagicProjectiles,
      totalMagicHits: this.totalMagicHits,
      totalMagicKills: this.totalMagicKills,
      totalArcExplosions: this.totalArcExplosions,
      totalArcHits: this.totalArcHits,
      totalArcKills: this.totalArcKills,
      totalBossHits: this.totalBossHits,
      totalBossKills: this.totalBossKills,
      bossActive: Boolean(this.boss?.active && this.boss?.alive),
      bossPoisoned: Boolean(this.boss?.isPoisoned),
      activeMagicProjectiles: this.magicProjectiles.filter((projectile) => projectile.active).length,
      activeMagicBursts: this.magicBursts.filter((burst) => burst.active).length,
      poisonedDummies: this.dummyField.targets.filter(
        (target) => target.alive && target.poisonTimer > 0
      ).length,
      stunnedDummies: this.dummyField.targets.filter(
        (target) => target.alive && target.stunTimer > 0
      ).length,
      totalAshesAwarded: this.totalAshesAwarded,
      totalHitStopsRequested: this.totalHitStopsRequested,
      totalBreakablesDestroyed: this.totalBreakablesDestroyed,
      totalSpikeHits: this.totalSpikeHits,
      livingDummies: this.dummyField.livingCount,
      groundMarks: this.dummyField.decalCount,
      sinkingDummies: this.dummyField.targets.filter((target) => target.dying).length
    });
  }

  dispose() {
    this.setEnabled(false);
    this.boss = null;
    this.onEnemyKilled = null;
    this.onBreakableDestroyed = null;
    this.onStandardAttackImpact = null;
    this.onMagicProjectileImpact = null;
    this.onHitStop = null;
    this.audioManager = null;
    this.haptics = null;
  }
}
