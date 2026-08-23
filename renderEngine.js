import * as THREE from 'three';

export const PALETTE = Object.freeze({
  void: 0x171820,
  ink: 0x010101,
  charcoal: 0x171517,
  coal: 0x5a5a62,
  wall: 0x655c60,
  rust: 0x6f3827,
  blood: 0x6b1f1b,
  bone: 0xa39076,
  playerArmor: 0x2f3035,
  playerCloth: 0x18171d,
  skeletonBone: 0xb8b5a8,
  crawlerChitin: 0x2a3328,
  crawlerEye: 0xb51f18,
  shadowWolf: 0x11141c,
  shadowWolfEye: 0x9fb7ff,
  corruptedTreant: 0x263225,
  corruptedTreantCore: 0x6ca548,
  amber: 0xff7138
});

export const DUNGEON_BIOME_IDS = Object.freeze({
  ASH_CRYPT: 'ASH_CRYPT',
  MOSSY_CELLAR: 'MOSSY_CELLAR',
  BLOOD_SHRINE: 'BLOOD_SHRINE',
  DARK_FOREST: 'DARK_FOREST'
});

export const DUNGEON_BIOMES = Object.freeze({
  [DUNGEON_BIOME_IDS.ASH_CRYPT]: Object.freeze({
    id: DUNGEON_BIOME_IDS.ASH_CRYPT,
    displayName: 'KÜL MEZARI',
    palette: Object.freeze({
      floor: 0x5a5a62,
      wall: 0x655c60,
      pillar: 0x55535a,
      rubble: 0x4b494f,
      bone: 0xa39076,
      brazier: 0x6f3827,
      flame: 0xff8b45,
      flameEmissive: 0xff541f
    }),
    torch: Object.freeze({
      color: 0xff7138,
      intensity: 20.5,
      distance: 4.8,
      decay: 2.0,
      playerColor: 0xff7138,
      playerIntensityMultiplier: 1.0
    }),
    atmosphere: Object.freeze({
      DEBUG: Object.freeze({
        ambientColor: 0x666677,
        ambientIntensity: 3.0,
        fog: Object.freeze({ type: 'linear', color: 0x20222c, near: 12.0, far: 38.0 }),
        colorTint: Object.freeze({ x: 1.00, y: 0.98, z: 1.02 })
      }),
      GRIMDARK: Object.freeze({
        ambientColor: 0x151520,
        ambientIntensity: 0.115,
        fog: Object.freeze({ type: 'exp2', color: 0x030304, density: 0.085 }),
        colorTint: Object.freeze({ x: 1.02, y: 0.94, z: 0.88 })
      })
    }),
    combat: Object.freeze({
      hitMarks: Object.freeze([0x421014, 0x54151a, 0x351013]),
      deathMarks: Object.freeze([0x160b0d, 0x241012, 0x0b090b])
    })
  }),
  [DUNGEON_BIOME_IDS.MOSSY_CELLAR]: Object.freeze({
    id: DUNGEON_BIOME_IDS.MOSSY_CELLAR,
    displayName: 'YOSUNLU MAHZEN',
    palette: Object.freeze({
      floor: 0x3a4438,
      wall: 0x3a4438,
      pillar: 0x3f493d,
      rubble: 0x354035,
      bone: 0x969a80,
      brazier: 0x46503b,
      flame: 0xd4dd82,
      flameEmissive: 0x71833a
    }),
    torch: Object.freeze({
      color: 0xc7d16f,
      intensity: 19.2,
      distance: 4.65,
      decay: 2.0,
      playerColor: 0xc7d16f,
      playerIntensityMultiplier: 0.94
    }),
    atmosphere: Object.freeze({
      DEBUG: Object.freeze({
        ambientColor: 0x5f6d59,
        ambientIntensity: 2.85,
        fog: Object.freeze({ type: 'linear', color: 0x18231a, near: 10.5, far: 34.0 }),
        colorTint: Object.freeze({ x: 0.93, y: 1.05, z: 0.90 })
      }),
      GRIMDARK: Object.freeze({
        ambientColor: 0x111911,
        ambientIntensity: 0.105,
        fog: Object.freeze({ type: 'exp2', color: 0x071009, density: 0.090 }),
        colorTint: Object.freeze({ x: 0.88, y: 1.04, z: 0.84 })
      })
    }),
    combat: Object.freeze({
      hitMarks: Object.freeze([0x50151a, 0x3e1215, 0x281011]),
      deathMarks: Object.freeze([0x16110d, 0x211811, 0x090b08])
    })
  }),
  [DUNGEON_BIOME_IDS.BLOOD_SHRINE]: Object.freeze({
    id: DUNGEON_BIOME_IDS.BLOOD_SHRINE,
    displayName: 'KANLI KUTSAL ALAN',
    palette: Object.freeze({
      floor: 0x422a2a,
      wall: 0x422a2a,
      pillar: 0x4a292d,
      rubble: 0x352126,
      bone: 0xb29b87,
      brazier: 0x53272a,
      flame: 0xef4938,
      flameEmissive: 0xa20f17
    }),
    torch: Object.freeze({
      color: 0xd84032,
      intensity: 22.0,
      distance: 5.0,
      decay: 2.0,
      playerColor: 0xd84032,
      playerIntensityMultiplier: 1.04
    }),
    atmosphere: Object.freeze({
      DEBUG: Object.freeze({
        ambientColor: 0x73565d,
        ambientIntensity: 2.9,
        fog: Object.freeze({ type: 'linear', color: 0x2a1116, near: 11.0, far: 35.0 }),
        colorTint: Object.freeze({ x: 1.08, y: 0.91, z: 0.90 })
      }),
      GRIMDARK: Object.freeze({
        ambientColor: 0x1b0d10,
        ambientIntensity: 0.095,
        fog: Object.freeze({ type: 'exp2', color: 0x150609, density: 0.088 }),
        colorTint: Object.freeze({ x: 1.10, y: 0.82, z: 0.82 })
      })
    }),
    combat: Object.freeze({
      hitMarks: Object.freeze([0x751c22, 0x5c171c, 0x3b1115]),
      deathMarks: Object.freeze([0x17090b, 0x2a0b0f, 0x080709])
    })
  }),
  [DUNGEON_BIOME_IDS.DARK_FOREST]: Object.freeze({
    id: DUNGEON_BIOME_IDS.DARK_FOREST,
    displayName: 'KARANLIK ORMAN',
    outdoors: true,
    hasCeiling: false,
    palette: Object.freeze({
      floor: 0x273126,
      wall: 0x302a27,
      pillar: 0x34302a,
      rubble: 0x273029,
      bone: 0x879083,
      brazier: 0x39454a,
      flame: 0x9fbfff,
      flameEmissive: 0x526fa8,
      treeTrunk: 0x312b27,
      treeTrunkDark: 0x1d211f,
      canopy: 0x111a17,
      poison: 0x5fae48
    }),
    torch: Object.freeze({
      color: 0x8faee2,
      intensity: 11.5,
      distance: 5.6,
      decay: 2.0,
      playerColor: 0x9bb6dd,
      playerIntensityMultiplier: 0.82
    }),
    atmosphere: Object.freeze({
      DEBUG: Object.freeze({
        ambientColor: 0x657486,
        ambientIntensity: 2.55,
        directionalColor: 0xc5d8ff,
        directionalIntensity: 1.05,
        fog: Object.freeze({ type: 'linear', color: 0x101827, near: 8.0, far: 31.0 }),
        colorTint: Object.freeze({ x: 0.88, y: 0.98, z: 1.12 })
      }),
      GRIMDARK: Object.freeze({
        ambientColor: 0x111827,
        ambientIntensity: 0.125,
        directionalColor: 0xaec8f4,
        directionalIntensity: 0.48,
        fog: Object.freeze({ type: 'exp2', color: 0x050916, density: 0.112 }),
        colorTint: Object.freeze({ x: 0.80, y: 0.94, z: 1.12 })
      })
    }),
    combat: Object.freeze({
      hitMarks: Object.freeze([0x3f1118, 0x51151b, 0x291014]),
      deathMarks: Object.freeze([0x11160f, 0x182015, 0x080b09])
    })
  })
});

export function getDungeonBiome(biomeId = DUNGEON_BIOME_IDS.ASH_CRYPT) {
  return DUNGEON_BIOMES[biomeId] ?? DUNGEON_BIOMES[DUNGEON_BIOME_IDS.ASH_CRYPT];
}

export const LIGHTING_PRESET = Object.freeze({
  ambientColor: 0x666677,
  ambientIntensity: 3.0,
  directionalColor: 0xb8bdd2,
  directionalIntensity: 0.72,
  playerIntensity: 145.0,
  playerDistance: 18.0,
  playerDecay: 1.30,
  playerOffset: Object.freeze({ x: 0, y: 3.6, z: 0.85 })
});

export const FOG_PRESET = Object.freeze({
  color: 0x20222c,
  near: 12.0,
  far: 38.0
});

export const POST_PRESET = Object.freeze({
  ditherStrength: 0.38,
  grainStrength: 0.024,
  colorSteps: 12.0,
  quantizationBias: 0.58,
  vignetteFloor: 0.76,
  vignetteRange: Object.freeze({ x: 0.16, y: 0.97 }),
  shadowLift: Object.freeze({ x: 0.030, y: 0.034, z: 0.048 }),
  colorTint: Object.freeze({ x: 1.00, y: 0.98, z: 1.02 })
});

export const ATMOSPHERE_MODES = Object.freeze({
  DEBUG: 'DEBUG',
  GRIMDARK: 'GRIMDARK'
});

export const HIT_STOP_PRESET = Object.freeze({
  maximumDuration: 0.08,
  defaultDuration: 0.036
});

export const CAMERA_FOLLOW_PRESET = Object.freeze({
  targetHeight: 0.45,
  followDamping: 6.25,
  leadDamping: 5.20,
  leadDistance: 0.48
});

export const TACTILE_CAMERA_PRESET = Object.freeze({
  normalHit: 0.55,
  heavyHit: 1.80,
  playerDamage: 1.00,
  bossSlam: 1.90
});

export function isFiniteVector3(value) {
  return Boolean(value) && Number.isFinite(value.x) &&
    Number.isFinite(value.y) && Number.isFinite(value.z);
}

export function enableProceduralWind(material, options = {}) {
  if (!material?.isMaterial) {
    throw new TypeError('Prosedürel rüzgâr geçerli bir Three.js materyali bekler.');
  }
  const amplitude = Math.max(0.005, Math.min(0.30, Number(options.amplitude) || 0.105));
  const speed = Math.max(0.1, Math.min(5, Number(options.speed) || 1.45));
  const windUniform = { value: 0 };
  material.userData.proceduralWindUniform = windUniform;
  material.userData.proceduralWindAmplitude = amplitude;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.proceduralWindTime = windUniform;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float windTip = clamp(position.y * 1.75, 0.0, 1.0);
      float windPhase = proceduralWindTime * ${speed.toFixed(3)}
        + instanceMatrix[3].x * 0.31
        + instanceMatrix[3].z * 0.27;
      transformed.x += sin(windPhase + position.y * 2.1) * ${amplitude.toFixed(4)} * windTip;
      transformed.z += cos(windPhase * 0.73 + position.y) * ${(amplitude * 0.36).toFixed(4)} * windTip;`
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      '#include <common>\nuniform float proceduralWindTime;'
    );
  };
  material.customProgramCacheKey = () => `procedural-wind-v1-${amplitude}-${speed}`;
  material.needsUpdate = true;
  return material;
}

export function updateProceduralWind(material, elapsed) {
  const uniform = material?.userData?.proceduralWindUniform;
  if (!uniform) return false;
  uniform.value = Number.isFinite(Number(elapsed)) ? Number(elapsed) : uniform.value;
  return true;
}

export const BLOOD_DECAL_PRESET = Object.freeze({
  maximumMarks: 50,
  elevation: 0.018,
  criticalDamageRatio: 0.25
});

function createIrregularBloodDecalGeometry() {
  const radii = [1.00, 0.67, 1.11, 0.76, 1.18, 0.64, 1.04, 0.82, 1.13, 0.71];
  const positions = [];
  for (let index = 0; index < radii.length; index += 1) {
    const nextIndex = (index + 1) % radii.length;
    const angle = (index / radii.length) * Math.PI * 2;
    const nextAngle = (nextIndex / radii.length) * Math.PI * 2;
    positions.push(
      0, 0, 0,
      Math.cos(nextAngle) * radii[nextIndex] * 0.5, 0,
      Math.sin(nextAngle) * radii[nextIndex] * 0.5,
      Math.cos(angle) * radii[index] * 0.5, 0,
      Math.sin(angle) * radii[index] * 0.5
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function deterministicVisualNoise(sequence, salt) {
  const value = Math.sin((sequence + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function normaliseDecalPalette(colors, fallback) {
  if (!Array.isArray(colors) || colors.length === 0) return [...fallback];
  const palette = colors
    .map((color) => Number(color))
    .filter((color) => Number.isFinite(color))
    .map((color) => Math.max(0, Math.min(0xffffff, Math.trunc(color))));
  return palette.length > 0 ? palette : [...fallback];
}

/**
 * Tek bir InstancedMesh içinde, katı 50 iz sınırıyla çalışan FIFO kan havuzu.
 * Kapasite dolunca en eski instance aynı slotta ezilir; iz başına geometri veya
 * materyal yaratılmadığı için uzun seanslarda GPU/bellek büyümesi oluşmaz.
 */
export class PersistentBloodDecalField {
  constructor(options = {}) {
    this.capacity = Math.max(1, Math.min(
      BLOOD_DECAL_PRESET.maximumMarks,
      Math.floor(Number(options.capacity) || BLOOD_DECAL_PRESET.maximumMarks)
    ));
    this.floorY = Number.isFinite(Number(options.floorY)) ? Number(options.floorY) : -0.04;
    this.elevation = Math.max(
      0.006,
      Number(options.elevation ?? BLOOD_DECAL_PRESET.elevation) || BLOOD_DECAL_PRESET.elevation
    );
    this.activeCount = 0;
    this.totalMarks = 0;
    this.evictedMarks = 0;
    this.writeCursor = 0;
    this.marks = new Array(this.capacity);
    this.transform = new THREE.Object3D();
    this.color = new THREE.Color();
    this.hitPalette = normaliseDecalPalette(
      options.hitPalette,
      [0x6b161b, 0x4a0d12, 0x7a2023]
    );
    this.deathPalette = normaliseDecalPalette(
      options.deathPalette,
      [0x3a090d, 0x540c13, 0x26070a]
    );

    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    this.mesh = new THREE.InstancedMesh(
      createIrregularBloodDecalGeometry(),
      material,
      this.capacity
    );
    this.mesh.name = 'phase-15-persistent-blood-decals-fifo';
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(0x4a0d12));
    this.mesh.instanceColor?.setUsage?.(THREE.DynamicDrawUsage);

    this.object3d = new THREE.Group();
    this.object3d.name = 'persistent-blood-decal-pool-max-50';
    this.object3d.add(this.mesh);
  }

  addMark(position, kind = 'critical') {
    if (!isFiniteVector3(position)) return -1;
    const index = this.writeCursor;
    const sequence = this.totalMarks;
    const isDeath = kind === 'death';
    const rotation = deterministicVisualNoise(
      sequence,
      position.x * 0.37 + position.z * 0.19
    ) * Math.PI * 2;
    const widthNoise = deterministicVisualNoise(sequence, 1.71);
    const depthNoise = deterministicVisualNoise(sequence, 2.93);
    const baseWidth = isDeath ? 1.30 : 0.82;
    const baseDepth = isDeath ? 1.02 : 0.61;
    const scaleX = baseWidth * THREE.MathUtils.lerp(0.78, 1.24, widthNoise);
    const scaleZ = baseDepth * THREE.MathUtils.lerp(0.74, 1.27, depthNoise);
    const y = this.floorY + this.elevation + (sequence % 4) * 0.001;

    this.transform.position.set(position.x, y, position.z);
    this.transform.rotation.set(0, rotation, 0);
    this.transform.scale.set(scaleX, 1, scaleZ);
    this.transform.updateMatrix();
    this.mesh.setMatrixAt(index, this.transform.matrix);

    const palette = isDeath ? this.deathPalette : this.hitPalette;
    this.color.setHex(palette[sequence % palette.length]);
    this.mesh.setColorAt(index, this.color);
    if (this.activeCount >= this.capacity && this.marks[index]) this.evictedMarks += 1;
    this.marks[index] = Object.freeze({
      sequence,
      kind: isDeath ? 'death' : 'critical',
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
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return index;
  }

  clear() {
    this.activeCount = 0;
    this.writeCursor = 0;
    this.marks.fill(undefined);
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  get drawCalls() {
    return this.activeCount > 0 ? 1 : 0;
  }

  get stats() {
    return Object.freeze({
      activeCount: this.activeCount,
      capacity: this.capacity,
      totalMarks: this.totalMarks,
      evictedMarks: this.evictedMarks,
      fifoBounded: true
    });
  }
}

export class PoisonStatusParticleField {
  constructor(options = {}) {
    this.maximumTargets = Math.max(1, Math.min(96, Math.floor(Number(options.maximumTargets) || 48)));
    this.particlesPerTarget = Math.max(2, Math.min(8, Math.floor(Number(options.particlesPerTarget) || 4)));
    this.capacity = this.maximumTargets * this.particlesPerTarget;
    this.targetProvider = typeof options.targetProvider === 'function'
      ? options.targetProvider
      : () => [];
    this.transform = new THREE.Object3D();
    this.elapsed = 0;
    this.activeTargetCount = 0;

    const geometry = new THREE.SphereGeometry(0.045, 5, 3);
    const material = new THREE.MeshBasicMaterial({
      color: options.color ?? 0x73ed68,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, this.capacity);
    this.mesh.name = 'phase-15-instanced-poison-status-bubbles';
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.object3d = new THREE.Group();
    this.object3d.name = 'poison-status-particle-field';
    this.object3d.add(this.mesh);
  }

  setTargetProvider(provider) {
    this.targetProvider = typeof provider === 'function' ? provider : () => [];
  }

  update(delta, elapsed = this.elapsed + delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    this.elapsed = Number.isFinite(Number(elapsed)) ? Number(elapsed) : this.elapsed + safeDelta;
    let targets = [];
    try {
      const supplied = this.targetProvider();
      if (Array.isArray(supplied)) targets = supplied;
    } catch (error) {
      console.error('Zehir statü hedefleri okunamadı.', error);
    }
    const activeTargets = targets
      .filter((target) => target?.active !== false && isFiniteVector3(target?.position))
      .slice(0, this.maximumTargets);
    this.activeTargetCount = activeTargets.length;
    let instanceIndex = 0;

    for (let targetIndex = 0; targetIndex < activeTargets.length; targetIndex += 1) {
      const target = activeTargets[targetIndex];
      const radius = Math.max(0.18, Number(target.radius) || 0.36);
      const identity = Number.isFinite(Number(target.id))
        ? Number(target.id)
        : String(target.id ?? targetIndex).length * 1.713 + targetIndex;
      for (let particleIndex = 0; particleIndex < this.particlesPerTarget; particleIndex += 1) {
        const speed = 0.42 + particleIndex * 0.055;
        const cycle = (this.elapsed * speed + identity * 0.173 + particleIndex * 0.233) % 1;
        const phase = this.elapsed * (2.2 + particleIndex * 0.31) + identity + particleIndex * 1.71;
        const orbit = radius * (0.58 + particleIndex * 0.07);
        const pulse = 0.68 + Math.sin(phase * 2.1) * 0.18;
        this.transform.position.set(
          target.position.x + Math.cos(phase) * orbit,
          (Number(target.position.y) || 0) + 0.16 + cycle * 1.42,
          target.position.z + Math.sin(phase) * orbit
        );
        this.transform.rotation.set(phase * 0.21, phase, -phase * 0.14);
        this.transform.scale.setScalar(Math.max(0.12, pulse * (1 - cycle * 0.32)));
        this.transform.updateMatrix();
        this.mesh.setMatrixAt(instanceIndex, this.transform.matrix);
        instanceIndex += 1;
      }
    }

    this.mesh.count = instanceIndex;
    this.mesh.visible = instanceIndex > 0;
    if (instanceIndex > 0) this.mesh.instanceMatrix.needsUpdate = true;
    return Object.freeze({ targets: this.activeTargetCount, particles: instanceIndex });
  }

  get drawCalls() {
    return this.mesh.visible ? 1 : 0;
  }
}

export class HitStopController {
  constructor(options = {}) {
    this.maximumDuration = Math.max(
      0.001,
      Number(options.maximumDuration ?? HIT_STOP_PRESET.maximumDuration) ||
        HIT_STOP_PRESET.maximumDuration
    );
    this.remaining = 0;
    this.requestCount = 0;
    this.completedCount = 0;
    this.totalFrozenSeconds = 0;
    this.lastRequestedDuration = 0;
  }

  request(duration = HIT_STOP_PRESET.defaultDuration) {
    const requested = THREE.MathUtils.clamp(
      Number(duration) || 0,
      0,
      this.maximumDuration
    );
    if (requested <= 0) return false;
    this.remaining = Math.max(this.remaining, requested);
    this.lastRequestedDuration = requested;
    this.requestCount += 1;
    return true;
  }

  advance(realDelta) {
    if (this.remaining <= 0) return false;
    const safeDelta = Math.max(0, Math.min(Number(realDelta) || 0, 0.25));
    const consumed = Math.min(this.remaining, safeDelta);
    this.remaining = Math.max(0, this.remaining - safeDelta);
    this.totalFrozenSeconds += consumed;
    if (this.remaining <= 0) {
      this.remaining = 0;
      this.completedCount += 1;
    }
    return true;
  }

  cancel() {
    const wasActive = this.remaining > 0;
    this.remaining = 0;
    return wasActive;
  }

  get active() {
    return this.remaining > 0;
  }

  get state() {
    return Object.freeze({
      active: this.active,
      remaining: this.remaining,
      requestCount: this.requestCount,
      completedCount: this.completedCount,
      totalFrozenSeconds: this.totalFrozenSeconds,
      lastRequestedDuration: this.lastRequestedDuration,
      maximumDuration: this.maximumDuration
    });
  }
}

function finiteNumber(value, fallback, minimum = -Infinity, maximum = Infinity) {
  const parsed = Number(value);
  const safeValue = Number.isFinite(parsed) ? parsed : fallback;
  return THREE.MathUtils.clamp(safeValue, minimum, maximum);
}

function finiteColor(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? THREE.MathUtils.clamp(Math.trunc(parsed), 0, 0xffffff)
    : fallback;
}

export const ATMOSPHERE_PRESETS = Object.freeze({
  DEBUG: Object.freeze({
    ambientColor: LIGHTING_PRESET.ambientColor,
    ambientIntensity: LIGHTING_PRESET.ambientIntensity,
    directionalColor: LIGHTING_PRESET.directionalColor,
    directionalIntensity: LIGHTING_PRESET.directionalIntensity,
    playerIntensity: LIGHTING_PRESET.playerIntensity,
    playerDistance: LIGHTING_PRESET.playerDistance,
    playerDecay: LIGHTING_PRESET.playerDecay,
    toneMappingExposure: 1.05,
    fog: Object.freeze({
      type: 'linear',
      color: FOG_PRESET.color,
      near: FOG_PRESET.near,
      far: FOG_PRESET.far
    }),
    post: POST_PRESET
  }),
  GRIMDARK: Object.freeze({
    ambientColor: 0x151520,
    ambientIntensity: 0.04,
    directionalColor: 0x6d6478,
    directionalIntensity: 0.12,
    playerIntensity: 62.1,
    playerDistance: 7.3,
    playerDecay: 2.0,
    toneMappingExposure: 0.72,
    fog: Object.freeze({
      type: 'exp2',
      color: 0x030304,
      density: 0.085
    }),
    post: Object.freeze({
      ditherStrength: 0.82,
      grainStrength: 0.045,
      colorSteps: 7.0,
      quantizationBias: 0.50,
      vignetteFloor: 0.48,
      vignetteRange: Object.freeze({ x: 0.18, y: 0.93 }),
      shadowLift: Object.freeze({ x: 0.0, y: 0.0, z: 0.0 }),
      colorTint: Object.freeze({ x: 1.02, y: 0.94, z: 0.88 })
    })
  })
});

const INK_MATERIAL = new THREE.MeshBasicMaterial({
  color: PALETTE.ink,
  side: THREE.BackSide,
  depthWrite: true,
  toneMapped: false
});

const EDGE_MATERIAL = new THREE.LineBasicMaterial({
  color: PALETTE.ink,
  transparent: false,
  toneMapped: false
});
INK_MATERIAL.userData.preserveAcrossStates = true;
EDGE_MATERIAL.userData.preserveAcrossStates = true;

/**
 * Her düşük-poligon parçaya iki katmanlı mürekkep görünümü verir:
 * ters-yüz genişletilmiş kabuk silüeti kalınlaştırır, EdgesGeometry ise
 * içte kalan sert yüzey sınırlarını belirginleştirir.
 */
export function createInkMesh(geometry, material, options = {}) {
  const {
    outlineScale = 1.055,
    edgeThreshold = 24,
    castShadow = false,
    receiveShadow = false
  } = options;

  const group = new THREE.Group();

  const outline = new THREE.Mesh(geometry, INK_MATERIAL);
  outline.name = 'ink-silhouette';
  outline.scale.setScalar(outlineScale);
  outline.renderOrder = 0;
  outline.frustumCulled = true;

  const surface = new THREE.Mesh(geometry, material);
  surface.name = 'ink-surface';
  surface.castShadow = castShadow;
  surface.receiveShadow = receiveShadow;
  surface.renderOrder = 1;

  const edgesGeometry = new THREE.EdgesGeometry(geometry, edgeThreshold);
  const edges = new THREE.LineSegments(edgesGeometry, EDGE_MATERIAL);
  edges.name = 'ink-edges';
  edges.renderOrder = 2;

  group.add(outline, surface, edges);
  group.userData.surface = surface;
  group.userData.outline = outline;
  group.userData.edges = edges;
  return group;
}

const POST_VERTEX_SHADER = /* glsl */`
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POST_FRAGMENT_SHADER = /* glsl */`
  precision mediump float;

  uniform sampler2D tScene;
  uniform vec2 resolution;
  uniform float time;
  uniform float ditherStrength;
  uniform float grainStrength;
  uniform float colorSteps;
  uniform float quantizationBias;
  uniform float vignetteFloor;
  uniform vec2 vignetteRange;
  uniform vec3 shadowLift;
  uniform vec3 colorTint;
  uniform float damageFlash;
  varying vec2 vUv;

  float bayer4(vec2 pixel) {
    vec2 p = mod(floor(pixel), 4.0);
    float x = p.x;
    float y = p.y;

    if (y < 1.0) {
      if (x < 1.0) return 0.0 / 16.0;
      if (x < 2.0) return 8.0 / 16.0;
      if (x < 3.0) return 2.0 / 16.0;
      return 10.0 / 16.0;
    }
    if (y < 2.0) {
      if (x < 1.0) return 12.0 / 16.0;
      if (x < 2.0) return 4.0 / 16.0;
      if (x < 3.0) return 14.0 / 16.0;
      return 6.0 / 16.0;
    }
    if (y < 3.0) {
      if (x < 1.0) return 3.0 / 16.0;
      if (x < 2.0) return 11.0 / 16.0;
      if (x < 3.0) return 1.0 / 16.0;
      return 9.0 / 16.0;
    }

    if (x < 1.0) return 15.0 / 16.0;
    if (x < 2.0) return 7.0 / 16.0;
    if (x < 3.0) return 13.0 / 16.0;
    return 5.0 / 16.0;
  }

  float hash21(vec2 value) {
    vec3 p3 = fract(vec3(value.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 sourcePixel = floor(vUv * resolution);
    vec2 sourceUv = (sourcePixel + 0.5) / resolution;
    vec3 color = texture2D(tScene, sourceUv).rgb;
    float sourceLuminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
    // Preserve intentional ink while lifting shaded surfaces above the black floor.
    float surfaceMask = smoothstep(0.008, 0.045, sourceLuminance);

    float vignette = 1.0 - smoothstep(
      vignetteRange.x,
      vignetteRange.y,
      distance(vUv, vec2(0.5))
    );
    color *= mix(vignetteFloor, 1.0, vignette);

    float temporalFrame = floor(time * 12.0);
    float grain = hash21(sourcePixel + temporalFrame * vec2(17.0, 31.0)) - 0.5;
    color += grain * grainStrength * (0.35 + 0.65 * (1.0 - vignette));

    float ordered = bayer4(gl_FragCoord.xy) - 0.5;
    color = floor(
      clamp(color, 0.0, 1.0) * colorSteps + quantizationBias + ordered * ditherStrength
    ) / colorSteps;

    color *= colorTint;
    color = max(color, shadowLift * surfaceMask);
    color = mix(
      color,
      vec3(0.72, 0.012, 0.008),
      clamp(damageFlash, 0.0, 1.0) * 0.32
    );
    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export class RenderEngine {
  constructor(container, options = {}) {
    if (!(container instanceof HTMLElement)) {
      throw new TypeError('RenderEngine geçerli bir HTML kapsayıcısı bekler.');
    }

    this.container = container;
    this.options = {
      renderScale: options.renderScale ?? 0.58,
      maxPixelRatio: options.maxPixelRatio ?? 1.25,
      cameraSize: options.cameraSize ?? 7.2,
      fogColor: options.fogColor ?? FOG_PRESET.color,
      fogNear: options.fogNear ?? FOG_PRESET.near,
      fogFar: options.fogFar ?? FOG_PRESET.far,
      createStarterTile: options.createStarterTile ?? true
    };
    this.dungeonBiome = getDungeonBiome(options.dungeonBiome);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.options.fogColor);
    this.scene.fog = new THREE.Fog(
      this.options.fogColor,
      this.options.fogNear,
      this.options.fogFar
    );
    this.ambientLight = new THREE.AmbientLight(
      options.ambientColor ?? LIGHTING_PRESET.ambientColor,
      options.ambientIntensity ?? LIGHTING_PRESET.ambientIntensity
    );
    this.ambientLight.name = 'low-visibility-fill';
    this.scene.add(this.ambientLight);
    this.directionalLight = new THREE.DirectionalLight(
      LIGHTING_PRESET.directionalColor,
      LIGHTING_PRESET.directionalIntensity
    );
    this.directionalLight.name = 'failsafe-world-key-light';
    this.directionalLight.position.set(4.5, 8.0, 3.5);
    this.directionalLight.castShadow = false;
    this.directionalLight.target.name = 'failsafe-world-key-target';
    this.directionalLight.target.position.set(0, 0, 0);
    this.scene.add(this.directionalLight, this.directionalLight.target);
    this.coreLightingGeneration = 1;

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      precision: 'mediump'
    });
    this.renderer.setClearColor(this.options.fogColor, 1);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.options.maxPixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = false;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 35);
    this.camera.up.set(0, 1, 0);
    this.cameraOffset = new THREE.Vector3(6.6, 6.6, 6.6);
    this.cameraTargetHeight = Number(options.cameraTargetHeight) ||
      CAMERA_FOLLOW_PRESET.targetHeight;
    this.cameraFollowDamping = Math.max(
      0.1,
      Number(options.cameraFollowDamping) || CAMERA_FOLLOW_PRESET.followDamping
    );
    this.cameraLeadDamping = Math.max(
      0.1,
      Number(options.cameraLeadDamping) || CAMERA_FOLLOW_PRESET.leadDamping
    );
    this.cameraLeadDistance = THREE.MathUtils.clamp(
      Number(options.cameraLeadDistance) || CAMERA_FOLLOW_PRESET.leadDistance,
      0,
      1.25
    );
    this.cameraTarget = new THREE.Vector3(0, this.cameraTargetHeight, 0);
    this.smoothedTarget = this.cameraTarget.clone();
    this.lastValidCameraTarget = this.smoothedTarget.clone();
    this.safeLookAtTarget = this.smoothedTarget.clone();
    this.camera.position.copy(this.smoothedTarget).add(this.cameraOffset);
    this.#lookAtSafely(this.smoothedTarget);

    this.trackedObject = null;
    this.trackedWorldPosition = new THREE.Vector3();
    this.lastTrackedWorldPosition = new THREE.Vector3();
    this.cameraLeadSample = new THREE.Vector3();
    this.cameraLeadTarget = new THREE.Vector3();
    this.cameraLeadOffset = new THREE.Vector3();
    this.cameraLeadProvider = null;
    this.followTarget = new THREE.Vector3();
    this.damageFeedbackDuration = Math.max(0.08, options.damageFeedbackDuration ?? 0.24);
    this.damageFeedbackRemaining = 0;
    this.damageFeedbackStrength = 0;
    this.damageFeedbackWatchdog = 0;
    this.damageShakeAmplitude = Math.max(0, options.damageShakeAmplitude ?? 0.14);
    this.damageShakeOffset = new THREE.Vector3();
    this.impactFeedbackDuration = Math.max(0.06, options.impactFeedbackDuration ?? 0.20);
    this.impactFeedbackRemaining = 0;
    this.impactFeedbackStrength = 0;
    this.impactShakeAmplitude = Math.max(0, options.impactShakeAmplitude ?? 0.12);
    this.impactShakeOffset = new THREE.Vector3();

    this.torchBaseIntensity = options.torchIntensity ?? LIGHTING_PRESET.playerIntensity;
    this.torchDistance = options.torchDistance ?? LIGHTING_PRESET.playerDistance;
    this.playerLightRadiusMultiplier = 1;
    this.torchDecay = options.torchDecay ?? LIGHTING_PRESET.playerDecay;
    this.torchOffset = new THREE.Vector3(
      LIGHTING_PRESET.playerOffset.x,
      LIGHTING_PRESET.playerOffset.y,
      LIGHTING_PRESET.playerOffset.z
    );
    this.torchLight = new THREE.PointLight(
      this.dungeonBiome.torch.playerColor,
      this.torchBaseIntensity,
      this.torchDistance,
      this.torchDecay
    );
    this.torchLight.name = 'pawn-torch';
    this.torchLight.position.copy(this.torchOffset);
    this.torchLight.castShadow = false;
    this.scene.add(this.torchLight);

    this.dungeonTorchGroup = new THREE.Group();
    this.dungeonTorchGroup.name = 'room-point-lights';
    this.dungeonTorchLights = [];
    this.maximumDungeonPointLights = Math.max(
      4,
      Math.min(32, Math.floor(Number(options.maximumDungeonPointLights) || 24))
    );
    this.scene.add(this.dungeonTorchGroup);

    this.renderTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
      stencilBuffer: false
    });
    this.renderTarget.texture.colorSpace = THREE.SRGBColorSpace;

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.renderTarget.texture },
        resolution: { value: new THREE.Vector2(1, 1) },
        time: { value: 0 },
        ditherStrength: { value: options.ditherStrength ?? POST_PRESET.ditherStrength },
        grainStrength: { value: options.grainStrength ?? POST_PRESET.grainStrength },
        colorSteps: { value: options.colorSteps ?? POST_PRESET.colorSteps },
        quantizationBias: { value: options.quantizationBias ?? POST_PRESET.quantizationBias },
        vignetteFloor: { value: options.vignetteFloor ?? POST_PRESET.vignetteFloor },
        vignetteRange: {
          value: new THREE.Vector2(
            POST_PRESET.vignetteRange.x,
            POST_PRESET.vignetteRange.y
          )
        },
        shadowLift: {
          value: new THREE.Vector3(
            POST_PRESET.shadowLift.x,
            POST_PRESET.shadowLift.y,
            POST_PRESET.shadowLift.z
          )
        },
        colorTint: {
          value: new THREE.Vector3(
            POST_PRESET.colorTint.x,
            POST_PRESET.colorTint.y,
            POST_PRESET.colorTint.z
          )
        },
        damageFlash: { value: 0 }
      },
      vertexShader: POST_VERTEX_SHADER,
      fragmentShader: POST_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    this.postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postQuad.frustumCulled = false;
    this.postScene.add(this.postQuad);

    this.tile = null;
    if (this.options.createStarterTile) {
      this.tile = this.#createFloorTile();
      this.scene.add(this.tile);
    }

    this.clock = new THREE.Clock(false);
    this.simulationElapsed = 0;
    this.hitStop = new HitStopController({
      maximumDuration: options.maximumHitStopDuration ?? HIT_STOP_PRESET.maximumDuration
    });
    this.updateCallbacks = new Set();
    this.animationFrame = 0;
    this.isRunning = false;
    this.worldPaused = false;
    this.atmosphereMode = ATMOSPHERE_MODES.DEBUG;
    this.setAtmosphereMode(options.atmosphereMode ?? ATMOSPHERE_MODES.DEBUG);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  #createFloorTile() {
    const tileGeometry = new THREE.BoxGeometry(4, 0.30, 4, 1, 1, 1);
    const tileMaterial = new THREE.MeshStandardMaterial({
      color: PALETTE.coal,
      roughness: 0.98,
      metalness: 0.02,
      flatShading: true
    });
    const tile = createInkMesh(tileGeometry, tileMaterial, {
      outlineScale: 1.018,
      edgeThreshold: 18,
      receiveShadow: false
    });
    tile.name = 'stone-floor-tile-4x4';
    tile.position.y = -0.19;

    const scarMaterial = new THREE.LineBasicMaterial({
      color: 0x080708,
      transparent: true,
      opacity: 0.88,
      toneMapped: false
    });
    const scars = [
      [-1.38, -0.82, -0.68, -0.34, -0.22, -0.56],
      [0.28, 0.96, 0.82, 0.62, 1.36, 0.86],
      [-0.24, 1.42, -0.02, 0.94, 0.44, 0.78]
    ];
    const points = [];
    for (const scar of scars) {
      points.push(
        new THREE.Vector3(scar[0], 0.155, scar[1]),
        new THREE.Vector3(scar[2], 0.155, scar[3]),
        new THREE.Vector3(scar[2], 0.155, scar[3]),
        new THREE.Vector3(scar[4], 0.155, scar[5])
      );
    }
    const scarGeometry = new THREE.BufferGeometry().setFromPoints(points);
    const scarLines = new THREE.LineSegments(scarGeometry, scarMaterial);
    scarLines.name = 'procedural-stone-scars';
    scarLines.renderOrder = 3;
    tile.add(scarLines);

    return tile;
  }

  add(object) {
    this.scene.add(object);
    return object;
  }

  #removeCoreLighting() {
    const ambient = this.ambientLight;
    const directional = this.directionalLight;
    const directionalTarget = directional?.target;

    if (ambient?.parent) ambient.parent.remove(ambient);
    if (directional?.parent) directional.parent.remove(directional);
    if (directionalTarget?.parent) directionalTarget.parent.remove(directionalTarget);

    // DirectionalLight gölge kullanmasa bile gelecekte etkinleştirilebilecek
    // shadow map kaynaklarını sahne geçişinde güvenle serbest bırak.
    directional?.shadow?.map?.dispose?.();
    if (directional?.shadow) directional.shadow.map = null;

    this.ambientLight = null;
    this.directionalLight = null;
  }

  #recreateCoreLightingAndFog() {
    const mode = ATMOSPHERE_PRESETS[this.atmosphereMode]
      ? this.atmosphereMode
      : ATMOSPHERE_MODES.DEBUG;
    const preset = ATMOSPHERE_PRESETS[mode];
    const biomeAtmosphere = this.dungeonBiome?.atmosphere?.[mode] ?? {};
    const fog = biomeAtmosphere.fog ?? preset.fog;
    const fogColor = finiteColor(fog?.color, this.options.fogColor);
    const outdoors = this.dungeonBiome?.outdoors === true;

    this.#removeCoreLighting();

    this.ambientLight = new THREE.AmbientLight(
      finiteColor(biomeAtmosphere.ambientColor, preset.ambientColor),
      Math.max(0.04, finiteNumber(
        biomeAtmosphere.ambientIntensity,
        preset.ambientIntensity,
        0,
        20
      ))
    );
    this.ambientLight.name = `core-ambient-light-${this.coreLightingGeneration + 1}`;

    this.directionalLight = new THREE.DirectionalLight(
      finiteColor(
        biomeAtmosphere.directionalColor,
        preset.directionalColor ?? LIGHTING_PRESET.directionalColor
      ),
      Math.max(0.025, finiteNumber(
        biomeAtmosphere.directionalIntensity,
        preset.directionalIntensity ?? LIGHTING_PRESET.directionalIntensity,
        0,
        10
      ))
    );
    this.directionalLight.name = outdoors
      ? `procedural-pale-moon-directional-light-${this.coreLightingGeneration + 1}`
      : `failsafe-world-key-light-${this.coreLightingGeneration + 1}`;
    this.directionalLight.position.set(
      outdoors ? -7.5 : 4.5,
      outdoors ? 12.0 : 8.0,
      outdoors ? 5.0 : 3.5
    );
    this.directionalLight.castShadow = false;
    this.directionalLight.target.name =
      `failsafe-world-key-target-${this.coreLightingGeneration + 1}`;
    this.directionalLight.target.position.set(0, 0, 0);
    this.scene.add(
      this.ambientLight,
      this.directionalLight,
      this.directionalLight.target
    );
    this.directionalLight.target.updateMatrixWorld();

    // Fog da dispose sırasında kopmuş/eski referansa bağlı kalmasın: her oda
    // yüklemesinde yeni bir Fog/FogExp2 örneği kurulur.
    if (fog.type === 'exp2') {
      this.scene.fog = new THREE.FogExp2(
        fogColor,
        finiteNumber(fog.density, 0.085, 0.0001, 0.5)
      );
    } else {
      const near = finiteNumber(fog.near, FOG_PRESET.near, 0.01, 1000);
      const far = finiteNumber(fog.far, FOG_PRESET.far, near + 0.1, 2000);
      this.scene.fog = new THREE.Fog(fogColor, near, far);
    }
    if (!this.scene.background?.isColor) this.scene.background = new THREE.Color(fogColor);
    else this.scene.background.setHex(fogColor);
    this.renderer?.setClearColor?.(fogColor, 1);

    this.coreLightingGeneration += 1;
    this.scene.userData.coreLightingGeneration = this.coreLightingGeneration;
    return this.coreLightingGeneration;
  }

  setAtmosphereMode(mode) {
    const normalizedMode = String(mode ?? '').trim().toUpperCase();
    const preset = ATMOSPHERE_PRESETS[normalizedMode];
    if (!preset) {
      throw new RangeError(`Bilinmeyen atmosfer modu: ${mode}`);
    }

    const coreLightsDetached = !this.ambientLight || !this.directionalLight ||
      this.ambientLight.parent !== this.scene ||
      this.directionalLight.parent !== this.scene ||
      this.directionalLight.target?.parent !== this.scene;
    if (coreLightsDetached) this.#recreateCoreLightingAndFog();

    const biomeAtmosphere = this.dungeonBiome?.atmosphere?.[normalizedMode] ?? {};
    const fog = biomeAtmosphere.fog ?? preset.fog;
    const fogColor = finiteColor(fog?.color, this.options.fogColor);
    const previousFogWasExp2 = this.scene.fog?.isFogExp2 === true;
    if (fog.type === 'exp2') {
      this.scene.fog = new THREE.FogExp2(
        fogColor,
        finiteNumber(fog.density, 0.085, 0.0001, 0.5)
      );
    } else {
      const near = finiteNumber(fog.near, FOG_PRESET.near, 0.01, 1000);
      const far = finiteNumber(fog.far, FOG_PRESET.far, near + 0.1, 2000);
      this.scene.fog = new THREE.Fog(fogColor, near, far);
    }

    if (!this.scene.background?.isColor) this.scene.background = new THREE.Color(fogColor);
    else this.scene.background.setHex(fogColor);
    this.renderer.setClearColor(fogColor, 1);
    this.ambientLight.color.setHex(finiteColor(
      biomeAtmosphere.ambientColor,
      preset.ambientColor
    ));
    this.ambientLight.intensity = Math.max(0.04, finiteNumber(
      biomeAtmosphere.ambientIntensity,
      preset.ambientIntensity,
      0,
      20
    ));
    this.directionalLight.color.setHex(finiteColor(
      biomeAtmosphere.directionalColor,
      preset.directionalColor ?? LIGHTING_PRESET.directionalColor
    ));
    this.directionalLight.intensity = Math.max(0.025, finiteNumber(
      biomeAtmosphere.directionalIntensity,
      preset.directionalIntensity ?? LIGHTING_PRESET.directionalIntensity,
      0,
      10
    ));
    this.renderer.toneMappingExposure = finiteNumber(
      preset.toneMappingExposure,
      1,
      0.1,
      4
    );

    const playerIntensityMultiplier = this.dungeonBiome?.torch?.playerIntensityMultiplier ?? 1;
    this.torchBaseIntensity = preset.playerIntensity * playerIntensityMultiplier;
    this.torchDistance = preset.playerDistance;
    this.torchDecay = preset.playerDecay;
    this.torchLight.color.setHex(this.dungeonBiome?.torch?.playerColor ?? PALETTE.amber);
    this.torchLight.intensity = this.torchBaseIntensity;
    this.torchLight.distance = preset.playerDistance * this.playerLightRadiusMultiplier;
    this.torchLight.decay = preset.playerDecay;

    const post = preset.post;
    const uniforms = this.postMaterial.uniforms;
    uniforms.ditherStrength.value = post.ditherStrength;
    uniforms.grainStrength.value = post.grainStrength;
    uniforms.colorSteps.value = post.colorSteps;
    uniforms.quantizationBias.value = post.quantizationBias;
    uniforms.vignetteFloor.value = post.vignetteFloor;
    uniforms.vignetteRange.value.set(post.vignetteRange.x, post.vignetteRange.y);
    uniforms.shadowLift.value.set(post.shadowLift.x, post.shadowLift.y, post.shadowLift.z);
    const colorTint = biomeAtmosphere.colorTint ?? post.colorTint;
    uniforms.colorTint.value.set(colorTint.x, colorTint.y, colorTint.z);

    const nextFogIsExp2 = fog.type === 'exp2';
    if (previousFogWasExp2 !== nextFogIsExp2) this.#invalidateFogPrograms();
    this.atmosphereMode = normalizedMode;
    return this.atmosphereMode;
  }

  setPlayerLightRadiusMultiplier(multiplier = 1) {
    this.playerLightRadiusMultiplier = THREE.MathUtils.clamp(
      Number.isFinite(Number(multiplier)) ? Number(multiplier) : 1,
      0.5,
      2.0
    );
    if (this.torchLight) {
      this.torchLight.distance = this.torchDistance * this.playerLightRadiusMultiplier;
    }
    return this.playerLightRadiusMultiplier;
  }

  setDungeonBiome(biomeId = DUNGEON_BIOME_IDS.ASH_CRYPT) {
    this.dungeonBiome = getDungeonBiome(biomeId);
    const outdoors = this.dungeonBiome.outdoors === true;
    this.scene.userData.outdoors = outdoors;
    this.scene.userData.hasCeiling = this.dungeonBiome.hasCeiling !== false;
    // Sahne temizliği eski ışık referanslarını silebildiği için burada hiçbir
    // ışık örneğini yeniden kullanma. Geçişin kendisi taze nesneler kurar.
    this.resetTransientVisualState();
    return this.dungeonBiome;
  }

  resetSceneLighting() {
    const mode = ATMOSPHERE_PRESETS[this.atmosphereMode]
      ? this.atmosphereMode
      : ATMOSPHERE_MODES.DEBUG;
    const generation = this.#recreateCoreLightingAndFog();
    this.setAtmosphereMode(mode);
    return Object.freeze({
      mode,
      generation,
      ambientIntensity: this.ambientLight.intensity,
      directionalIntensity: this.directionalLight.intensity,
      fogType: this.scene.fog?.isFogExp2 ? 'exp2' : 'linear'
    });
  }

  toggleAtmosphereMode() {
    const nextMode = this.atmosphereMode === ATMOSPHERE_MODES.DEBUG
      ? ATMOSPHERE_MODES.GRIMDARK
      : ATMOSPHERE_MODES.DEBUG;
    return this.setAtmosphereMode(nextMode);
  }

  #invalidateFogPrograms() {
    this.scene.traverse((object) => {
      if (!object.material) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material.fog !== false) material.needsUpdate = true;
      }
    });
  }

  setDungeonTorches(descriptors = []) {
    if (!Array.isArray(descriptors)) {
      throw new TypeError('setDungeonTorches bir tanım dizisi bekler.');
    }

    this.resetSceneLighting();
    this.dungeonTorchGroup.clear();
    this.dungeonTorchLights.length = 0;

    const lightCount = Math.min(descriptors.length, this.maximumDungeonPointLights);
    for (let index = 0; index < lightCount; index += 1) {
      const descriptor = descriptors[index];
      const baseIntensity = descriptor.intensity ?? 20.5;
      const light = new THREE.PointLight(
        descriptor.color ?? PALETTE.amber,
        baseIntensity,
        descriptor.distance ?? 4.8,
        descriptor.decay ?? 2.0
      );
      light.name = `room-torch-light-${index}`;
      light.position.copy(descriptor.position);
      light.castShadow = false;
      light.userData.baseIntensity = baseIntensity;
      light.userData.flickerPhase = descriptor.phase ?? index * 1.618;
      this.dungeonTorchGroup.add(light);
      this.dungeonTorchLights.push(light);
    }

    return this.dungeonTorchLights.length;
  }

  setPlayerTorchEnabled(enabled) {
    this.torchLight.visible = Boolean(enabled);
    return this.torchLight.visible;
  }

  follow(object, options = {}) {
    if (!object) {
      this.trackedObject = null;
      this.cameraLeadProvider = null;
      this.cameraLeadTarget.set(0, 0, 0);
      this.cameraLeadOffset.set(0, 0, 0);
      return null;
    }
    if (!object.isObject3D) {
      throw new TypeError('follow bir THREE.Object3D veya null bekler.');
    }
    this.trackedObject = object;
    this.cameraLeadProvider = typeof options.leadProvider === 'function'
      ? options.leadProvider
      : null;
    object.getWorldPosition(this.trackedWorldPosition);
    if (!isFiniteVector3(this.trackedWorldPosition)) {
      this.trackedWorldPosition.copy(this.lastValidCameraTarget);
      this.trackedWorldPosition.y = 0;
    }
    this.lastTrackedWorldPosition.copy(this.trackedWorldPosition);
    this.cameraLeadTarget.set(0, 0, 0);
    this.cameraLeadOffset.set(0, 0, 0);
    this.followTarget.set(
      this.trackedWorldPosition.x,
      this.cameraTargetHeight,
      this.trackedWorldPosition.z
    );
    this.smoothedTarget.copy(this.followTarget);
    return this.trackedObject;
  }

  triggerDamageFeedback(strength = 1) {
    if (this.worldPaused) return false;
    const safeStrength = THREE.MathUtils.clamp(Number(strength) || 0, 0, 1.5);
    if (safeStrength <= 0) return false;
    this.damageFeedbackRemaining = this.damageFeedbackDuration;
    this.damageFeedbackWatchdog = 0;
    this.damageFeedbackStrength = Math.max(this.damageFeedbackStrength, safeStrength);
    this.postMaterial.uniforms.damageFlash.value = Math.min(1, safeStrength);
    return true;
  }

  resetDamageFeedback() {
    this.damageFeedbackRemaining = 0;
    this.damageFeedbackStrength = 0;
    this.damageFeedbackWatchdog = 0;
    this.damageShakeOffset.set(0, 0, 0);
    if (this.postMaterial?.uniforms?.damageFlash) {
      this.postMaterial.uniforms.damageFlash.value = 0;
    }
    return true;
  }

  resetTransientVisualState() {
    this.hitStop?.cancel();
    this.resetDamageFeedback();
    this.impactFeedbackRemaining = 0;
    this.impactFeedbackStrength = 0;
    this.impactShakeOffset.set(0, 0, 0);
    if (this.ambientLight && this.directionalLight && this.postMaterial) {
      this.resetSceneLighting();
    }
    return true;
  }

  requestHitStop(duration = HIT_STOP_PRESET.defaultDuration) {
    if (this.worldPaused) return false;
    return this.hitStop.request(duration);
  }

  cancelHitStop() {
    return this.hitStop.cancel();
  }

  triggerCameraShake(strength = 1) {
    if (this.worldPaused) return false;
    const safeStrength = THREE.MathUtils.clamp(Number(strength) || 0, 0, 2.0);
    if (safeStrength <= 0) return false;
    this.impactFeedbackRemaining = this.impactFeedbackDuration;
    this.impactFeedbackStrength = Math.max(this.impactFeedbackStrength, safeStrength);
    return true;
  }

  triggerTactileCameraFeedback(kind = 'normalHit') {
    const strength = TACTILE_CAMERA_PRESET[kind] ?? TACTILE_CAMERA_PRESET.normalHit;
    return this.triggerCameraShake(strength);
  }

  setWorldPaused(paused) {
    const nextPaused = Boolean(paused);
    if (nextPaused === this.worldPaused) return this.worldPaused;
    this.worldPaused = nextPaused;

    if (this.worldPaused) {
      this.resetTransientVisualState();
      if (this.trackedObject) {
        this.trackedObject.getWorldPosition(this.trackedWorldPosition);
        if (!isFiniteVector3(this.trackedWorldPosition)) {
          this.trackedWorldPosition.copy(this.lastValidCameraTarget);
          this.trackedWorldPosition.y = 0;
        }
        this.followTarget.set(
          this.trackedWorldPosition.x,
          this.cameraTargetHeight,
          this.trackedWorldPosition.z
        );
        this.lastTrackedWorldPosition.copy(this.trackedWorldPosition);
        this.cameraLeadTarget.set(0, 0, 0);
        this.cameraLeadOffset.set(0, 0, 0);
        this.smoothedTarget.copy(this.followTarget);
        this.camera.position.copy(this.smoothedTarget).add(this.cameraOffset);
        this.#lookAtSafely(this.smoothedTarget);
        this.torchLight.position.copy(this.trackedWorldPosition).add(this.torchOffset);
      }
    }
    return this.worldPaused;
  }

  onUpdate(callback) {
    if (typeof callback !== 'function') {
      throw new TypeError('onUpdate bir fonksiyon bekler.');
    }
    this.updateCallbacks.add(callback);
    return () => this.updateCallbacks.delete(callback);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.simulationElapsed = 0;
    this.hitStop.cancel();
    this.clock.start();
    this.#frame();
  }

  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    cancelAnimationFrame(this.animationFrame);
    this.clock.stop();
  }

  #frame = () => {
    if (!this.isRunning) return;

    const realDelta = Math.max(0, this.clock.getDelta());
    const delta = Math.min(realDelta, 1 / 20);
    const frozenAtFrameStart = !this.worldPaused && this.hitStop.advance(realDelta);

    if (!this.worldPaused && !frozenAtFrameStart) {
      this.simulationElapsed += delta;
      for (const callback of this.updateCallbacks) {
        callback(delta, this.simulationElapsed);
        if (this.worldPaused) break;
      }
    }

    const frozenAfterUpdate = !this.worldPaused && this.hitStop.active;
    if (!this.worldPaused && !frozenAtFrameStart && !frozenAfterUpdate) {
      this.#updateTrackedEffects(delta, this.simulationElapsed);
      this.postMaterial.uniforms.time.value = this.simulationElapsed;
    }
    this.#enforceVisualFailsafes(delta);

    // Çarpışmanın gerçekleştiği kare bir kez çizilir. Sonraki hit-stop
    // karelerinde tuval bu görüntüyü korur; hem güncelleme hem çizim donar.
    if (!frozenAtFrameStart) {
      this.renderer.setRenderTarget(this.renderTarget);
      this.renderer.clear();
      this.renderer.render(this.scene, this.camera);

      this.renderer.setRenderTarget(null);
      this.renderer.clear();
      this.renderer.render(this.postScene, this.postCamera);
    }

    this.animationFrame = requestAnimationFrame(this.#frame);
  };

  #updateTrackedEffects(delta, elapsed) {
    if (this.trackedObject) {
      this.trackedObject.getWorldPosition(this.trackedWorldPosition);
      if (isFiniteVector3(this.trackedWorldPosition)) {
        this.#updateCameraLead(delta);
        this.followTarget.set(
          this.trackedWorldPosition.x + this.cameraLeadOffset.x,
          this.cameraTargetHeight,
          this.trackedWorldPosition.z + this.cameraLeadOffset.z
        );
      } else {
        this.followTarget.copy(this.lastValidCameraTarget);
        this.trackedWorldPosition.set(
          this.lastValidCameraTarget.x,
          0,
          this.lastValidCameraTarget.z
        );
      }

      if (!isFiniteVector3(this.smoothedTarget)) {
        this.smoothedTarget.copy(this.lastValidCameraTarget);
      }

      const followBlend = 1 - Math.exp(-delta * this.cameraFollowDamping);
      this.smoothedTarget.lerp(this.followTarget, followBlend);
      this.camera.position.copy(this.smoothedTarget).add(this.cameraOffset);
      this.#lookAtSafely(this.smoothedTarget);

      this.torchLight.position.copy(this.trackedWorldPosition).add(this.torchOffset);
    }

    const damageProgress = this.damageFeedbackRemaining > 0
      ? this.damageFeedbackRemaining / this.damageFeedbackDuration
      : 0;
    const damageEnvelope = damageProgress * damageProgress * this.damageFeedbackStrength;
    if (damageEnvelope > 0) {
      const amplitude = this.damageShakeAmplitude * damageEnvelope;
      this.damageShakeOffset.set(
        Math.sin(elapsed * 101.3) * amplitude,
        Math.sin(elapsed * 73.7 + 1.2) * amplitude * 0.55,
        Math.sin(elapsed * 89.9 + 2.4) * amplitude
      );
      this.camera.position.add(this.damageShakeOffset);
      this.#lookAtSafely(
        this.smoothedTarget.x + Math.sin(elapsed * 83.1) * amplitude * 0.18,
        this.smoothedTarget.y,
        this.smoothedTarget.z + Math.sin(elapsed * 109.7) * amplitude * 0.18
      );
      this.postMaterial.uniforms.damageFlash.value = Math.min(1, damageEnvelope);
      this.damageFeedbackRemaining = Math.max(0, this.damageFeedbackRemaining - delta);
      this.damageFeedbackWatchdog += delta;
      if (this.damageFeedbackRemaining <= 0) this.damageFeedbackStrength = 0;
    } else {
      this.damageShakeOffset.set(0, 0, 0);
      this.postMaterial.uniforms.damageFlash.value = 0;
      this.damageFeedbackStrength = 0;
    }

    const impactProgress = this.impactFeedbackRemaining > 0
      ? this.impactFeedbackRemaining / this.impactFeedbackDuration
      : 0;
    const impactEnvelope = impactProgress * impactProgress * this.impactFeedbackStrength;
    if (impactEnvelope > 0) {
      const amplitude = this.impactShakeAmplitude * impactEnvelope;
      this.impactShakeOffset.set(
        Math.sin(elapsed * 137.1 + 0.6) * amplitude,
        Math.sin(elapsed * 97.3 + 1.8) * amplitude * 0.42,
        Math.sin(elapsed * 121.7 + 2.9) * amplitude
      );
      this.camera.position.add(this.impactShakeOffset);
      this.#lookAtSafely(
        this.smoothedTarget.x + Math.sin(elapsed * 113.9) * amplitude * 0.20,
        this.smoothedTarget.y,
        this.smoothedTarget.z + Math.sin(elapsed * 149.3) * amplitude * 0.20
      );
      this.impactFeedbackRemaining = Math.max(0, this.impactFeedbackRemaining - delta);
      if (this.impactFeedbackRemaining <= 0) this.impactFeedbackStrength = 0;
    } else {
      this.impactShakeOffset.set(0, 0, 0);
      this.impactFeedbackStrength = 0;
    }

    const slowPulse = Math.sin(elapsed * 8.3) * 0.045;
    const quickFlicker = Math.sin(elapsed * 23.7 + Math.sin(elapsed * 3.1)) * 0.035;
    const emberFlutter = Math.sin(elapsed * 41.3) * 0.018;
    this.torchLight.intensity = this.torchBaseIntensity * (0.94 + slowPulse + quickFlicker + emberFlutter);

    for (const light of this.dungeonTorchLights) {
      const phase = light.userData.flickerPhase;
      const roomPulse = Math.sin(elapsed * 6.7 + phase) * 0.035;
      const roomFlutter = Math.sin(elapsed * 19.1 + phase * 1.73) * 0.024;
      light.intensity = light.userData.baseIntensity * (0.95 + roomPulse + roomFlutter);
    }
  }

  #updateCameraLead(delta) {
    const sample = this.cameraLeadSample.set(0, 0, 0);
    if (this.cameraLeadProvider) {
      try {
        const provided = this.cameraLeadProvider(sample, this.trackedObject);
        if (provided && provided !== sample && isFiniteVector3(provided)) {
          sample.copy(provided);
        }
      } catch (error) {
        console.warn('Kamera yön öngörüsü devre dışı bırakıldı.', error);
        this.cameraLeadProvider = null;
        sample.set(0, 0, 0);
      }
    } else {
      sample.subVectors(this.trackedWorldPosition, this.lastTrackedWorldPosition);
      const distance = sample.length();
      if (distance > 1e-6) {
        const expectedDistance = Math.max(0.001, delta * 2.4);
        sample.normalize().multiplyScalar(
          THREE.MathUtils.clamp(distance / expectedDistance, 0, 1)
        );
      }
    }
    this.lastTrackedWorldPosition.copy(this.trackedWorldPosition);
    sample.y = 0;
    if (!isFiniteVector3(sample)) sample.set(0, 0, 0);
    if (sample.lengthSq() > 1) sample.normalize();
    this.cameraLeadTarget.copy(sample).multiplyScalar(this.cameraLeadDistance);
    const leadBlend = 1 - Math.exp(-delta * this.cameraLeadDamping);
    this.cameraLeadOffset.lerp(this.cameraLeadTarget, leadBlend);
    if (!isFiniteVector3(this.cameraLeadOffset)) this.cameraLeadOffset.set(0, 0, 0);
  }

  #lookAtSafely(targetOrX, y = null, z = null) {
    if (targetOrX && typeof targetOrX === 'object') {
      this.safeLookAtTarget.copy(targetOrX);
    } else {
      this.safeLookAtTarget.set(Number(targetOrX), Number(y), Number(z));
    }
    if (!isFiniteVector3(this.safeLookAtTarget)) {
      this.safeLookAtTarget.copy(this.lastValidCameraTarget);
    }
    if (!isFiniteVector3(this.camera.position)) {
      this.camera.position.copy(this.safeLookAtTarget).add(this.cameraOffset);
    }
    if (!isFiniteVector3(this.camera.position)) {
      this.camera.position.set(6.6, 7.05, 6.6);
    }
    this.lastValidCameraTarget.copy(this.safeLookAtTarget);
    this.camera.lookAt(this.safeLookAtTarget);
    return this.safeLookAtTarget;
  }

  #enforceVisualFailsafes(delta) {
    const damageUniform = this.postMaterial?.uniforms?.damageFlash;
    const damageValue = Number(damageUniform?.value);
    const damageStateInvalid = !Number.isFinite(this.damageFeedbackRemaining) ||
      !Number.isFinite(this.damageFeedbackStrength) ||
      !Number.isFinite(damageValue) ||
      damageValue < 0 || damageValue > 1.001;
    const damageExpiredButVisible = this.damageFeedbackRemaining <= 0 && damageValue > 0.001;
    const damageWatchdogExpired = this.damageFeedbackWatchdog >
      this.damageFeedbackDuration + 0.35;
    if (damageStateInvalid || damageExpiredButVisible || damageWatchdogExpired) {
      this.resetDamageFeedback();
    }

    const fog = this.scene.fog;
    const fogColorInvalid = !fog?.color?.isColor ||
      !Number.isFinite(fog.color.r) ||
      !Number.isFinite(fog.color.g) ||
      !Number.isFinite(fog.color.b);
    const coreLightsDetached = !this.ambientLight || !this.directionalLight ||
      this.ambientLight.parent !== this.scene ||
      this.directionalLight.parent !== this.scene ||
      this.directionalLight.target?.parent !== this.scene;
    const lightColorInvalid = coreLightsDetached || !this.ambientLight?.color?.isColor ||
      !Number.isFinite(this.ambientLight.color.r) ||
      !Number.isFinite(this.ambientLight.color.g) ||
      !Number.isFinite(this.ambientLight.color.b) ||
      !this.directionalLight?.color?.isColor ||
      !Number.isFinite(this.directionalLight.color.r) ||
      !Number.isFinite(this.directionalLight.color.g) ||
      !Number.isFinite(this.directionalLight.color.b);
    const fogInvalid = fogColorInvalid || (fog.isFogExp2
      ? !Number.isFinite(fog.density) || fog.density <= 0
      : !Number.isFinite(fog.near) || !Number.isFinite(fog.far) || fog.far <= fog.near);
    if (
      fogInvalid ||
      lightColorInvalid ||
      coreLightsDetached ||
      !Number.isFinite(this.ambientLight.intensity) ||
      this.ambientLight.intensity <= 0.001 ||
      !Number.isFinite(this.directionalLight.intensity) ||
      this.directionalLight.intensity <= 0.001 ||
      !Number.isFinite(this.renderer.toneMappingExposure) ||
      this.renderer.toneMappingExposure <= 0.01
    ) {
      this.resetSceneLighting();
    }
    if (!isFiniteVector3(this.camera.position)) {
      this.camera.position.copy(this.lastValidCameraTarget).add(this.cameraOffset);
    }
    if (!Number.isFinite(this.hitStop.remaining) || this.hitStop.remaining < 0) {
      this.hitStop.cancel();
    }
    this.#lookAtSafely(this.lastValidCameraTarget);
    if (!Number.isFinite(delta) || delta < 0) this.resetTransientVisualState();
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;
    const cameraSize = this.options.cameraSize;

    this.camera.left = -(cameraSize * aspect) / 2;
    this.camera.right = (cameraSize * aspect) / 2;
    this.camera.top = cameraSize / 2;
    this.camera.bottom = -cameraSize / 2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);

    const targetWidth = Math.max(160, Math.round(width * this.options.renderScale));
    const targetHeight = Math.max(120, Math.round(height * this.options.renderScale));
    this.renderTarget.setSize(targetWidth, targetHeight);
    this.postMaterial.uniforms.resolution.value.set(targetWidth, targetHeight);
  }

  dispose() {
    this.stop();
    this.resizeObserver.disconnect();

    this.#removeCoreLighting();

    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (Array.isArray(object.material)) {
        object.material.forEach((material) => {
          if (material !== INK_MATERIAL && material !== EDGE_MATERIAL) material.dispose();
        });
      } else if (object.material && object.material !== INK_MATERIAL && object.material !== EDGE_MATERIAL) {
        object.material.dispose();
      }
    });

    this.postQuad.geometry.dispose();
    this.postMaterial.dispose();
    this.renderTarget.dispose();
    INK_MATERIAL.dispose();
    EDGE_MATERIAL.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.dungeonTorchLights.length = 0;
    this.dungeonTorchGroup.clear();
    this.updateCallbacks.clear();
    this.hitStop.cancel();
    this.cameraLeadProvider = null;
  }

  releaseSceneCaches() {
    this.renderer.renderLists.dispose();
  }
}
