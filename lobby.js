import * as THREE from 'three';
import { createInkMesh, PALETTE } from './renderEngine.js';

export const LOBBY_PRESET = Object.freeze({
  platformSize: 6,
  platformHeight: 0.30,
  campfireRadius: 0.78,
  pawnRadius: 0.28,
  originInteractionDistance: 2.05,
  altarInteractionDistance: 2.0,
  altarCollisionRadius: 0.48,
  altarPosition: Object.freeze({ x: -1.70, y: 0, z: -1.70 }),
  blacksmithInteractionDistance: 2.0,
  blacksmithCollisionRadius: 0.46,
  blacksmithPosition: Object.freeze({ x: 1.70, y: 0, z: -1.70 }),
  lightIntensity: 58,
  lightDistance: 8.5,
  lightDecay: 1.55
});

const FLAME_COLORS = Object.freeze([0xff4a18, 0xff7a28, 0xffb14b]);

function makeFlatMaterial(color, roughness = 0.94, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true
  });
}

export class LobbyScene {
  constructor(options = {}) {
    this.platformSize = options.platformSize ?? LOBBY_PRESET.platformSize;
    this.platformHeight = options.platformHeight ?? LOBBY_PRESET.platformHeight;
    this.pawnRadius = options.pawnRadius ?? LOBBY_PRESET.pawnRadius;
    this.originInteractionDistance = options.originInteractionDistance ??
      LOBBY_PRESET.originInteractionDistance;
    this.altarInteractionDistance = options.altarInteractionDistance ??
      LOBBY_PRESET.altarInteractionDistance;
    this.altarCollisionRadius = options.altarCollisionRadius ??
      LOBBY_PRESET.altarCollisionRadius;
    this.blacksmithInteractionDistance = options.blacksmithInteractionDistance ??
      LOBBY_PRESET.blacksmithInteractionDistance;
    this.blacksmithCollisionRadius = options.blacksmithCollisionRadius ??
      LOBBY_PRESET.blacksmithCollisionRadius;
    this.totalWins = Math.max(
      0,
      Math.min(10, Math.floor(Number(options.totalWins) || 0))
    );
    const altarPosition = options.altarPosition ?? LOBBY_PRESET.altarPosition;
    this.altarPosition = new THREE.Vector3(
      altarPosition.x,
      altarPosition.y ?? 0,
      altarPosition.z
    );
    const blacksmithPosition = options.blacksmithPosition ?? LOBBY_PRESET.blacksmithPosition;
    this.blacksmithPosition = new THREE.Vector3(
      blacksmithPosition.x,
      blacksmithPosition.y ?? 0,
      blacksmithPosition.z
    );
    this.worldBounds = this.platformSize * 0.5 - this.pawnRadius - 0.10;
    this.floorTop = -0.04;
    this.spawnPosition = new THREE.Vector3(1.42, 0, 0.82);
    this.object3d = new THREE.Group();
    this.object3d.name = 'procedural-safe-zone-lobby';
    this.flameTransform = new THREE.Object3D();
    this.flameCount = 3;
    this.flameSurface = null;
    this.flameOutline = null;
    this.campfireLight = null;
    this.statAltar = null;
    this.blacksmithAnvil = null;
    this.victorySkulls = null;
    this.disposed = false;
    this.#build();
  }

  #build() {
    const platformGeometry = new THREE.BoxGeometry(
      this.platformSize,
      this.platformHeight,
      this.platformSize,
      1,
      1,
      1
    );
    const platformMaterial = makeFlatMaterial(0x3f3b3c, 0.99, 0.01);
    const platform = createInkMesh(platformGeometry, platformMaterial, {
      outlineScale: 1.018,
      edgeThreshold: 16
    });
    platform.name = 'safe-zone-stone-earth-platform';
    platform.position.y = this.floorTop - this.platformHeight * 0.5;
    this.object3d.add(platform);

    this.#buildFireRing();
    this.#buildLogs();
    this.#buildFlames();
    this.#buildStatAltar();
    this.#buildBlacksmithAnvil();
    this.#buildVictorySkulls();

    this.campfireLight = new THREE.PointLight(
      PALETTE.amber,
      LOBBY_PRESET.lightIntensity,
      LOBBY_PRESET.lightDistance,
      LOBBY_PRESET.lightDecay
    );
    this.campfireLight.name = 'safe-zone-campfire-light';
    this.campfireLight.position.set(0, 1.18, 0);
    this.campfireLight.castShadow = false;
    this.object3d.add(this.campfireLight);
  }

  #buildStatAltar() {
    this.statAltar = new THREE.Group();
    this.statAltar.name = 'persistent-stat-upgrade-altar';
    this.statAltar.position.copy(this.altarPosition);

    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x484851,
      emissive: 0x171725,
      emissiveIntensity: 0.22,
      roughness: 0.99,
      metalness: 0.015,
      flatShading: true
    });
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x686976,
      emissive: 0x292744,
      emissiveIntensity: 0.34,
      roughness: 0.97,
      metalness: 0.025,
      flatShading: true
    });
    const crownMaterial = new THREE.MeshStandardMaterial({
      color: 0x565866,
      emissive: 0x25243e,
      emissiveIntensity: 0.38,
      roughness: 0.95,
      metalness: 0.035,
      flatShading: true
    });
    const runeMaterial = new THREE.MeshStandardMaterial({
      color: 0xa6abc3,
      emissive: 0x586092,
      emissiveIntensity: 1.12,
      roughness: 0.82,
      metalness: 0.05,
      flatShading: true
    });

    const base = createInkMesh(
      new THREE.BoxGeometry(1.05, 0.24, 1.05),
      baseMaterial,
      { outlineScale: 1.04, edgeThreshold: 14 }
    );
    base.name = 'stat-altar-base';
    base.position.y = this.floorTop + 0.12;

    const pillar = createInkMesh(
      new THREE.BoxGeometry(0.62, 1.05, 0.62),
      stoneMaterial,
      { outlineScale: 1.05, edgeThreshold: 14 }
    );
    pillar.name = 'stat-altar-pillar';
    pillar.position.y = this.floorTop + 0.765;
    pillar.rotation.y = Math.PI * 0.25;

    const crown = createInkMesh(
      new THREE.ConeGeometry(0.48, 0.72, 5, 1, false),
      crownMaterial,
      { outlineScale: 1.06, edgeThreshold: 15 }
    );
    crown.name = 'stat-altar-crown';
    crown.position.y = this.floorTop + 1.65;
    crown.rotation.y = Math.PI * 0.20;

    const rune = createInkMesh(
      new THREE.OctahedronGeometry(0.17, 0),
      runeMaterial,
      { outlineScale: 1.10, edgeThreshold: 12 }
    );
    rune.name = 'stat-altar-ash-rune';
    rune.position.set(0, this.floorTop + 0.92, -0.42);
    rune.rotation.set(0.18, Math.PI * 0.25, 0.08);

    this.statAltar.add(base, pillar, crown, rune);
    this.object3d.add(this.statAltar);
  }

  #buildBlacksmithAnvil() {
    this.blacksmithAnvil = new THREE.Group();
    this.blacksmithAnvil.name = 'persistent-starting-weapon-blacksmith-anvil';
    this.blacksmithAnvil.position.copy(this.blacksmithPosition);
    this.blacksmithAnvil.rotation.y = -Math.PI * 0.18;
    const stoneMaterial = makeFlatMaterial(0x3e3735, 0.99, 0.01);
    const steelMaterial = new THREE.MeshStandardMaterial({
      color: 0x4d5055,
      emissive: 0x28100b,
      emissiveIntensity: 0.24,
      roughness: 0.58,
      metalness: 0.62,
      flatShading: true
    });
    const emberMaterial = new THREE.MeshStandardMaterial({
      color: 0xd06c31,
      emissive: 0xff4f1e,
      emissiveIntensity: 1.35,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true
    });
    const base = createInkMesh(
      new THREE.BoxGeometry(0.94, 0.24, 0.82),
      stoneMaterial,
      { outlineScale: 1.045, edgeThreshold: 12 }
    );
    base.name = 'blacksmith-anvil-stone-base';
    base.position.y = this.floorTop + 0.12;
    const stem = createInkMesh(
      new THREE.BoxGeometry(0.38, 0.56, 0.42),
      steelMaterial,
      { outlineScale: 1.06, edgeThreshold: 10 }
    );
    stem.name = 'blacksmith-anvil-steel-stem';
    stem.position.y = this.floorTop + 0.50;
    const top = createInkMesh(
      new THREE.BoxGeometry(1.08, 0.26, 0.48),
      steelMaterial,
      { outlineScale: 1.055, edgeThreshold: 10 }
    );
    top.name = 'blacksmith-anvil-forging-face';
    top.position.y = this.floorTop + 0.87;
    const horn = createInkMesh(
      new THREE.ConeGeometry(0.25, 0.62, 5, 1, false),
      steelMaterial,
      { outlineScale: 1.07, edgeThreshold: 10 }
    );
    horn.name = 'blacksmith-anvil-horn';
    horn.position.set(0.72, this.floorTop + 0.87, 0);
    horn.rotation.z = -Math.PI * 0.5;
    const ember = createInkMesh(
      new THREE.OctahedronGeometry(0.10, 0),
      emberMaterial,
      { outlineScale: 1.12, edgeThreshold: 10 }
    );
    ember.name = 'blacksmith-anvil-hot-ember';
    ember.position.set(-0.18, this.floorTop + 1.07, -0.06);
    ember.rotation.z = Math.PI * 0.25;
    this.blacksmithAnvil.add(base, stem, top, horn, ember);
    this.object3d.add(this.blacksmithAnvil);
  }

  #buildVictorySkulls() {
    const count = this.totalWins;
    if (count <= 0) return;
    this.victorySkulls = new THREE.Group();
    this.victorySkulls.name = `procedural-victory-skulls-${count}`;

    const craniumGeometry = new THREE.DodecahedronGeometry(0.14, 0);
    const jawGeometry = new THREE.BoxGeometry(0.13, 0.065, 0.10);
    const eyeGeometry = new THREE.SphereGeometry(0.032, 5, 3);
    const boneMaterial = makeFlatMaterial(0xb9a884, 0.98, 0.01);
    const jawMaterial = makeFlatMaterial(0x8f8168, 0.99, 0.01);
    const eyeMaterial = new THREE.MeshBasicMaterial({
      color: 0x120f10,
      toneMapped: false
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const craniums = new THREE.InstancedMesh(craniumGeometry, boneMaterial, count);
    const craniumOutlines = new THREE.InstancedMesh(
      craniumGeometry,
      outlineMaterial,
      count
    );
    const jaws = new THREE.InstancedMesh(jawGeometry, jawMaterial, count);
    const eyes = new THREE.InstancedMesh(eyeGeometry, eyeMaterial, count * 2);
    craniums.name = 'instanced-act-victory-skull-craniums';
    craniumOutlines.name = 'instanced-act-victory-skull-outlines';
    jaws.name = 'instanced-act-victory-skull-jaws';
    eyes.name = 'instanced-act-victory-skull-eye-sockets';

    const transform = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const angle = index / Math.max(1, count) * Math.PI * 2 - Math.PI * 0.18;
      const radius = 0.75 + (index % 2) * 0.11;
      const x = this.altarPosition.x + Math.cos(angle) * radius;
      const z = this.altarPosition.z + Math.sin(angle) * radius;
      const yaw = Math.PI * 0.5 - angle;
      const baseY = this.floorTop + 0.15 + (index % 3) * 0.018;

      transform.position.set(x, baseY, z);
      transform.rotation.set(0.04 * (index % 2), yaw, (index % 2 ? -1 : 1) * 0.05);
      transform.scale.set(1, 0.90, 0.82);
      transform.updateMatrix();
      craniums.setMatrixAt(index, transform.matrix);
      transform.scale.multiplyScalar(1.12);
      transform.updateMatrix();
      craniumOutlines.setMatrixAt(index, transform.matrix);

      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      transform.position.set(
        x + forwardX * 0.075,
        baseY - 0.105,
        z + forwardZ * 0.075
      );
      transform.rotation.set(0, yaw, 0);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      jaws.setMatrixAt(index, transform.matrix);

      for (let eyeIndex = 0; eyeIndex < 2; eyeIndex += 1) {
        const side = eyeIndex === 0 ? -1 : 1;
        transform.position.set(
          x + forwardX * 0.115 + rightX * side * 0.052,
          baseY + 0.018,
          z + forwardZ * 0.115 + rightZ * side * 0.052
        );
        transform.rotation.set(0, 0, 0);
        transform.scale.set(1, 0.82, 0.62);
        transform.updateMatrix();
        eyes.setMatrixAt(index * 2 + eyeIndex, transform.matrix);
      }
    }

    for (const mesh of [craniumOutlines, craniums, jaws, eyes]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.frustumCulled = false;
    }
    craniumOutlines.renderOrder = 0;
    craniums.renderOrder = 1;
    jaws.renderOrder = 2;
    eyes.renderOrder = 3;
    this.victorySkulls.add(craniumOutlines, craniums, jaws, eyes);
    this.object3d.add(this.victorySkulls);
  }

  #buildFireRing() {
    const count = 10;
    const geometry = new THREE.DodecahedronGeometry(0.20, 0);
    const stoneMaterial = makeFlatMaterial(0x51494a, 0.98, 0.015);
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const surface = new THREE.InstancedMesh(geometry, stoneMaterial, count);
    const outline = new THREE.InstancedMesh(geometry, outlineMaterial, count);
    surface.name = 'instanced-campfire-ring-stones';
    outline.name = 'instanced-campfire-ring-stone-outlines';
    const transform = new THREE.Object3D();

    for (let index = 0; index < count; index += 1) {
      const angle = index / count * Math.PI * 2;
      transform.position.set(
        Math.cos(angle) * LOBBY_PRESET.campfireRadius,
        this.floorTop + 0.12,
        Math.sin(angle) * LOBBY_PRESET.campfireRadius
      );
      transform.rotation.set(index * 0.17, -angle, index * 0.11);
      transform.scale.set(1.15, 0.68, 0.86);
      transform.updateMatrix();
      surface.setMatrixAt(index, transform.matrix);
      transform.scale.multiplyScalar(1.10);
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);
    }

    for (const mesh of [surface, outline]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }
    outline.renderOrder = 0;
    surface.renderOrder = 1;
    this.object3d.add(outline, surface);
  }

  #buildLogs() {
    const count = 3;
    const geometry = new THREE.CylinderGeometry(0.13, 0.17, 1.42, 6, 1, false);
    const woodMaterial = makeFlatMaterial(0x59301f, 0.96, 0.01);
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const surface = new THREE.InstancedMesh(geometry, woodMaterial, count);
    const outline = new THREE.InstancedMesh(geometry, outlineMaterial, count);
    surface.name = 'instanced-crossed-campfire-logs';
    outline.name = 'instanced-crossed-campfire-log-outlines';
    const transform = new THREE.Object3D();

    for (let index = 0; index < count; index += 1) {
      const yaw = index / count * Math.PI;
      transform.position.set(0, this.floorTop + 0.22 + index * 0.025, 0);
      transform.rotation.set(Math.PI * 0.5, yaw, 0);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      surface.setMatrixAt(index, transform.matrix);
      transform.scale.set(1.10, 1.04, 1.10);
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);
    }

    for (const mesh of [surface, outline]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }
    outline.renderOrder = 2;
    surface.renderOrder = 3;
    this.object3d.add(outline, surface);
  }

  #buildFlames() {
    const geometry = new THREE.OctahedronGeometry(0.28, 0);
    const flameMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xff4d16,
      emissiveIntensity: 2.15,
      roughness: 1,
      metalness: 0,
      flatShading: true,
      vertexColors: true
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.88,
      toneMapped: false
    });
    this.flameSurface = new THREE.InstancedMesh(
      geometry,
      flameMaterial,
      this.flameCount
    );
    this.flameOutline = new THREE.InstancedMesh(
      geometry,
      outlineMaterial,
      this.flameCount
    );
    this.flameSurface.name = 'animated-instanced-campfire-flames';
    this.flameOutline.name = 'animated-instanced-campfire-flame-outlines';
    this.flameSurface.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.flameOutline.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let index = 0; index < this.flameCount; index += 1) {
      this.flameSurface.setColorAt(index, new THREE.Color(FLAME_COLORS[index]));
    }
    this.flameSurface.instanceColor.setUsage(THREE.StaticDrawUsage);
    this.flameSurface.instanceColor.needsUpdate = true;
    this.flameSurface.frustumCulled = false;
    this.flameOutline.frustumCulled = false;
    this.flameOutline.renderOrder = 4;
    this.flameSurface.renderOrder = 5;
    this.object3d.add(this.flameOutline, this.flameSurface);
    this.#writeFlameMatrices(0);
  }

  #writeFlameMatrices(elapsed) {
    if (!this.flameSurface || !this.flameOutline) return;
    for (let index = 0; index < this.flameCount; index += 1) {
      const phase = elapsed * (7.8 + index * 0.9) + index * 2.13;
      const flutter = Math.sin(phase) * 0.10 + Math.sin(phase * 2.37) * 0.035;
      const orbit = elapsed * (0.52 + index * 0.08) + index * Math.PI * 0.66;
      const radius = index === 0 ? 0 : 0.19 + index * 0.035;
      const baseScale = 1 - index * 0.13;
      this.flameTransform.position.set(
        Math.cos(orbit) * radius,
        this.floorTop + 0.58 + index * 0.10 + flutter * 0.22,
        Math.sin(orbit) * radius
      );
      this.flameTransform.rotation.set(
        0.08 + flutter * 0.25,
        orbit * 1.7,
        -0.06 + Math.sin(phase * 0.73) * 0.12
      );
      this.flameTransform.scale.set(
        baseScale * (0.72 - flutter * 0.30),
        baseScale * (1.72 + flutter),
        baseScale * (0.72 - flutter * 0.22)
      );
      this.flameTransform.updateMatrix();
      this.flameSurface.setMatrixAt(index, this.flameTransform.matrix);
      this.flameTransform.scale.multiplyScalar(1.12);
      this.flameTransform.updateMatrix();
      this.flameOutline.setMatrixAt(index, this.flameTransform.matrix);
    }
    this.flameSurface.instanceMatrix.needsUpdate = true;
    this.flameOutline.instanceMatrix.needsUpdate = true;
  }

  update(delta, elapsed) {
    if (this.disposed) return;
    this.#writeFlameMatrices(elapsed);
    const slowPulse = Math.sin(elapsed * 7.1) * 0.055;
    const fastFlutter = Math.sin(elapsed * 21.7 + Math.sin(elapsed * 2.9)) * 0.038;
    this.campfireLight.intensity = LOBBY_PRESET.lightIntensity * (
      0.95 + slowPulse + fastFlutter
    );
  }

  resolvePawnMovement(position, velocity = null) {
    const clampedX = THREE.MathUtils.clamp(position.x, -this.worldBounds, this.worldBounds);
    const clampedZ = THREE.MathUtils.clamp(position.z, -this.worldBounds, this.worldBounds);
    let collisionMask = 0;
    if (clampedX !== position.x) {
      position.x = clampedX;
      if (velocity) velocity.x = 0;
      collisionMask |= 1;
    }
    if (clampedZ !== position.z) {
      position.z = clampedZ;
      if (velocity) velocity.z = 0;
      collisionMask |= 2;
    }
    collisionMask |= this.#resolveCircularObstacle(
      position,
      velocity,
      0,
      0,
      LOBBY_PRESET.campfireRadius + 0.12,
      4
    );
    collisionMask |= this.#resolveCircularObstacle(
      position,
      velocity,
      this.altarPosition.x,
      this.altarPosition.z,
      this.altarCollisionRadius,
      8
    );
    collisionMask |= this.#resolveCircularObstacle(
      position,
      velocity,
      this.blacksmithPosition.x,
      this.blacksmithPosition.z,
      this.blacksmithCollisionRadius,
      16
    );
    return collisionMask;
  }

  #resolveCircularObstacle(position, velocity, centerX, centerZ, obstacleRadius, mask) {
    const minimumDistance = obstacleRadius + this.pawnRadius;
    const deltaX = position.x - centerX;
    const deltaZ = position.z - centerZ;
    const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
    if (distanceSquared >= minimumDistance * minimumDistance) return 0;

    const distance = Math.sqrt(distanceSquared);
    const normalX = distance > 1e-5 ? deltaX / distance : 1;
    const normalZ = distance > 1e-5 ? deltaZ / distance : 0;
    position.x = centerX + normalX * minimumDistance;
    position.z = centerZ + normalZ * minimumDistance;
    if (velocity) {
      velocity.x = 0;
      velocity.z = 0;
    }
    return mask;
  }

  getSpawnPosition() {
    return this.spawnPosition.clone();
  }

  getAltarPosition() {
    return this.altarPosition.clone();
  }

  getBlacksmithPosition() {
    return this.blacksmithPosition.clone();
  }

  isPawnNearBlacksmith(position, distance = this.blacksmithInteractionDistance) {
    if (!position) return false;
    const safeDistance = Math.max(0, Number(distance) || 0);
    const deltaX = position.x - this.blacksmithPosition.x;
    const deltaZ = position.z - this.blacksmithPosition.z;
    return deltaX * deltaX + deltaZ * deltaZ <= safeDistance * safeDistance;
  }

  isPawnNearAltar(position, distance = this.altarInteractionDistance) {
    if (!position) return false;
    const safeDistance = Math.max(0, Number(distance) || 0);
    const deltaX = position.x - this.altarPosition.x;
    const deltaZ = position.z - this.altarPosition.z;
    return deltaX * deltaX + deltaZ * deltaZ <= safeDistance * safeDistance;
  }

  isPawnNearCampfire(position, distance = this.originInteractionDistance) {
    if (!position) return false;
    const safeDistance = Math.max(0, Number(distance) || 0);
    return position.x * position.x + position.z * position.z <=
      safeDistance * safeDistance;
  }

  dispose() {
    this.disposed = true;
    if (this.campfireLight) this.campfireLight.intensity = 0;
    this.flameSurface = null;
    this.flameOutline = null;
    this.campfireLight = null;
    this.statAltar = null;
    this.blacksmithAnvil = null;
    this.victorySkulls = null;
  }
}
