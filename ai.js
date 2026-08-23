import * as THREE from 'three';

export const AI_PRESET = Object.freeze({
  tickRate: 10,
  wakeDistance: 12,
  loseAggroDistance: 16,
  viewConeDegrees: 150,
  memoryDuration: 3.5,
  wakeFlashDuration: 0.36,
  moveSpeed: 1.12,
  attackStopDistance: 1.20,
  attackHitDistance: 1.42,
  attackInterval: 1.75,
  attackWindupDuration: 0.50,
  attackStrikeDuration: 0.18,
  attackRecoveryDuration: 0.34,
  skeletonImpactFraction: 0.52,
  crawlerImpactFraction: 0.42,
  enemyDamage: 20,
  playerRadius: 0.28,
  waypointTolerance: 0.16,
  repathInterval: 0.40,
  stalledRepathDelay: 0.28,
  lineOfSightSampleSpacing: 0.22,
  lineOfSightProbeRadius: 0.055,
  maximumSearchNodes: 625,
  maximumDecisionStepsPerFrame: 2,
  roamingSpeedMultiplier: 0.42,
  roamingWaitMinimum: 1.20,
  roamingWaitMaximum: 3.40,
  roamingRadiusCells: 5,
  roamingCandidateAttempts: 10,
  wolfWakeDistance: 15,
  wolfViewConeDegrees: 220,
  wolfFlankDuration: 1.05,
  wolfFlankRadius: 2.65,
  wolfAttackStartDistance: 3.35,
  wolfAttackHitDistance: 1.58,
  wolfAttackWindupDuration: 0.40,
  wolfAttackStrikeDuration: 0.26,
  wolfAttackRecoveryDuration: 0.42,
  wolfDamage: 20,
  wolfLungeSpeed: 7.4,
  treantWakeDistance: 14,
  treantViewConeDegrees: 220,
  treantAttackRange: 10.5,
  treantAttackWindupDuration: 1.50,
  treantAttackStrikeDuration: 0.34,
  treantAttackRecoveryDuration: 0.62,
  treantProjectileDuration: 0.78,
  treantProjectileArcHeight: 2.45,
  poisonPuddleDuration: 3,
  poisonPuddleRadius: 1.05,
  poisonPuddleDamagePerSecond: 5
});

const NEIGHBOUR_OFFSETS = Object.freeze([
  Object.freeze({ column: 1, row: 0 }),
  Object.freeze({ column: 0, row: 1 }),
  Object.freeze({ column: -1, row: 0 }),
  Object.freeze({ column: 0, row: -1 })
]);

class NodeMinHeap {
  constructor(capacity) {
    this.nodes = new Int32Array(capacity);
    this.priorities = new Float32Array(capacity);
    this.positions = new Int32Array(capacity);
    this.positions.fill(-1);
    this.size = 0;
  }

  reset() {
    this.positions.fill(-1);
    this.size = 0;
  }

  pushOrDecrease(node, priority) {
    const existingPosition = this.positions[node];
    if (existingPosition >= 0) {
      if (priority >= this.priorities[existingPosition]) return;
      this.priorities[existingPosition] = priority;
      this.#bubbleUp(existingPosition);
      return;
    }

    const position = this.size;
    this.size += 1;
    this.nodes[position] = node;
    this.priorities[position] = priority;
    this.positions[node] = position;
    this.#bubbleUp(position);
  }

  pop() {
    if (this.size <= 0) return -1;
    const root = this.nodes[0];
    this.positions[root] = -1;
    this.size -= 1;
    if (this.size > 0) {
      const lastNode = this.nodes[this.size];
      this.nodes[0] = lastNode;
      this.priorities[0] = this.priorities[this.size];
      this.positions[lastNode] = 0;
      this.#sinkDown(0);
    }
    return root;
  }

  #bubbleUp(startPosition) {
    let position = startPosition;
    while (position > 0) {
      const parent = (position - 1) >> 1;
      if (this.priorities[parent] <= this.priorities[position]) break;
      this.#swap(parent, position);
      position = parent;
    }
  }

  #sinkDown(startPosition) {
    let position = startPosition;
    while (true) {
      const left = position * 2 + 1;
      if (left >= this.size) break;
      const right = left + 1;
      let smallest = left;
      if (right < this.size && this.priorities[right] < this.priorities[left]) {
        smallest = right;
      }
      if (this.priorities[position] <= this.priorities[smallest]) break;
      this.#swap(position, smallest);
      position = smallest;
    }
  }

  #swap(first, second) {
    const firstNode = this.nodes[first];
    const firstPriority = this.priorities[first];
    this.nodes[first] = this.nodes[second];
    this.priorities[first] = this.priorities[second];
    this.nodes[second] = firstNode;
    this.priorities[second] = firstPriority;
    this.positions[this.nodes[first]] = first;
    this.positions[this.nodes[second]] = second;
  }
}

export function hasDungeonLineOfSight(dungeon, start, end, options = {}) {
  if (!dungeon || typeof dungeon.isCircleBlocked !== 'function') return false;
  const deltaX = end.x - start.x;
  const deltaZ = end.z - start.z;
  const distance = Math.hypot(deltaX, deltaZ);
  if (distance < 1e-5) return true;

  const sampleSpacing = Math.max(
    0.08,
    options.sampleSpacing ?? AI_PRESET.lineOfSightSampleSpacing
  );
  const probeRadius = Math.max(
    0,
    options.probeRadius ?? AI_PRESET.lineOfSightProbeRadius
  );
  const steps = Math.max(2, Math.ceil(distance / sampleSpacing));
  for (let step = 1; step < steps; step += 1) {
    const progress = step / steps;
    const x = start.x + deltaX * progress;
    const z = start.z + deltaZ * progress;
    if (dungeon.isCircleBlocked(x, z, probeRadius)) return false;
  }
  return true;
}

export function getDungeonRoomIndexAtPosition(dungeon, position) {
  if (
    !Array.isArray(dungeon?.rooms) ||
    typeof dungeon.worldToCell !== 'function' ||
    !position
  ) return -1;
  const x = Number(position.x);
  const z = Number(position.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return -1;
  const cell = dungeon.worldToCell(x, z);
  return dungeon.rooms.findIndex((room) => (
    cell.column >= room.column &&
    cell.column < room.column + room.width &&
    cell.row >= room.row &&
    cell.row < room.row + room.height
  ));
}

export function isWithinViewCone(rotation, origin, target, viewConeDegrees = 120) {
  const deltaX = target.x - origin.x;
  const deltaZ = target.z - origin.z;
  const distance = Math.hypot(deltaX, deltaZ);
  if (distance < 1e-5) return true;
  const forwardX = -Math.sin(rotation);
  const forwardZ = -Math.cos(rotation);
  const directionalDot = (deltaX * forwardX + deltaZ * forwardZ) / distance;
  const halfAngleCosine = Math.cos(
    THREE.MathUtils.degToRad(THREE.MathUtils.clamp(viewConeDegrees, 1, 360) * 0.5)
  );
  return directionalDot >= halfAngleCosine;
}

export function createVisionConeGeometry(
  range = AI_PRESET.wakeDistance,
  viewConeDegrees = AI_PRESET.viewConeDegrees,
  segments = 12
) {
  const safeRange = Math.max(0.1, Number(range) || AI_PRESET.wakeDistance);
  const safeAngle = THREE.MathUtils.degToRad(
    THREE.MathUtils.clamp(Number(viewConeDegrees) || AI_PRESET.viewConeDegrees, 1, 359)
  );
  const safeSegments = Math.max(3, Math.min(32, Math.floor(segments)));
  const halfAngle = safeAngle * 0.5;
  const positions = [];

  for (let segment = 0; segment < safeSegments; segment += 1) {
    const firstAngle = -halfAngle + (segment / safeSegments) * safeAngle;
    const secondAngle = -halfAngle + ((segment + 1) / safeSegments) * safeAngle;
    positions.push(
      0, 0, 0,
      Math.sin(firstAngle) * safeRange, 0, -Math.cos(firstAngle) * safeRange,
      Math.sin(secondAngle) * safeRange, 0, -Math.cos(secondAngle) * safeRange
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export class GridPathfinder {
  constructor(dungeon, options = {}) {
    if (
      !Number.isInteger(dungeon?.width) ||
      !Number.isInteger(dungeon?.height) ||
      typeof dungeon.isFloorCell !== 'function' ||
      typeof dungeon.cellToWorld !== 'function' ||
      typeof dungeon.worldToCell !== 'function'
    ) {
      throw new TypeError('GridPathfinder geçerli bir zindan grid arayüzü bekler.');
    }

    this.dungeon = dungeon;
    this.isNavigationCell = typeof dungeon.isNavigationCell === 'function'
      ? (column, row) => dungeon.isNavigationCell(column, row)
      : (column, row) => dungeon.isFloorCell(column, row);
    this.width = dungeon.width;
    this.height = dungeon.height;
    this.nodeCount = this.width * this.height;
    this.maximumSearchNodes = Math.max(
      1,
      Math.min(this.nodeCount, options.maximumSearchNodes ?? AI_PRESET.maximumSearchNodes)
    );
    this.gScores = new Float32Array(this.nodeCount);
    this.cameFrom = new Int32Array(this.nodeCount);
    this.closed = new Uint8Array(this.nodeCount);
    this.heap = new NodeMinHeap(this.nodeCount);
    this.lastExpandedNodes = 0;
  }

  findPath(startPosition, goalPosition, radius = 0.40) {
    const start = this.dungeon.worldToCell(startPosition.x, startPosition.z);
    const goal = this.dungeon.worldToCell(goalPosition.x, goalPosition.z);
    if (
      !this.isNavigationCell(start.column, start.row) ||
      !this.isNavigationCell(goal.column, goal.row)
    ) {
      this.lastExpandedNodes = 0;
      return [];
    }

    const startIndex = this.#toIndex(start.column, start.row);
    const goalIndex = this.#toIndex(goal.column, goal.row);
    if (startIndex === goalIndex) {
      this.lastExpandedNodes = 0;
      return [];
    }

    this.gScores.fill(Number.POSITIVE_INFINITY);
    this.cameFrom.fill(-1);
    this.closed.fill(0);
    this.heap.reset();
    this.gScores[startIndex] = 0;
    this.heap.pushOrDecrease(
      startIndex,
      this.#heuristic(start.column, start.row, goal.column, goal.row)
    );

    let expandedNodes = 0;
    while (this.heap.size > 0 && expandedNodes < this.maximumSearchNodes) {
      const currentIndex = this.heap.pop();
      if (currentIndex < 0 || this.closed[currentIndex]) continue;
      if (currentIndex === goalIndex) {
        this.lastExpandedNodes = expandedNodes;
        return this.#reconstructPath(startIndex, goalIndex);
      }

      this.closed[currentIndex] = 1;
      expandedNodes += 1;
      const column = currentIndex % this.width;
      const row = Math.floor(currentIndex / this.width);

      for (const offset of NEIGHBOUR_OFFSETS) {
        const nextColumn = column + offset.column;
        const nextRow = row + offset.row;
        if (!this.#isWalkable(nextColumn, nextRow, radius)) continue;
        const nextIndex = this.#toIndex(nextColumn, nextRow);
        if (this.closed[nextIndex]) continue;

        const tentativeScore = this.gScores[currentIndex] + 1;
        if (tentativeScore >= this.gScores[nextIndex]) continue;
        this.cameFrom[nextIndex] = currentIndex;
        this.gScores[nextIndex] = tentativeScore;
        const estimatedScore = tentativeScore +
          this.#heuristic(nextColumn, nextRow, goal.column, goal.row);
        this.heap.pushOrDecrease(nextIndex, estimatedScore);
      }
    }

    this.lastExpandedNodes = expandedNodes;
    return [];
  }

  #isWalkable(column, row, radius) {
    if (!this.isNavigationCell(column, row)) return false;
    const world = this.dungeon.cellToWorld(column, row);
    return !this.dungeon.isCircleBlocked(world.x, world.z, radius);
  }

  #reconstructPath(startIndex, goalIndex) {
    const reversedIndices = [];
    let current = goalIndex;
    while (current >= 0 && current !== startIndex && reversedIndices.length < this.nodeCount) {
      reversedIndices.push(current);
      current = this.cameFrom[current];
    }
    if (current !== startIndex) return [];

    const path = [];
    for (let index = reversedIndices.length - 1; index >= 0; index -= 1) {
      const nodeIndex = reversedIndices[index];
      const column = nodeIndex % this.width;
      const row = Math.floor(nodeIndex / this.width);
      const world = this.dungeon.cellToWorld(column, row);
      path.push(Object.freeze({ column, row, x: world.x, z: world.z }));
    }
    return path;
  }

  #heuristic(column, row, goalColumn, goalRow) {
    return Math.abs(goalColumn - column) + Math.abs(goalRow - row);
  }

  #toIndex(column, row) {
    return row * this.width + column;
  }
}

function resolveEnemyAIProfile(type, controller) {
  if (type === 'shadow_wolf') {
    return Object.freeze({
      detectionDistance: AI_PRESET.wolfWakeDistance,
      loseAggroDistance: Math.max(controller.loseAggroDistance, AI_PRESET.wolfWakeDistance + 4),
      viewConeDegrees: AI_PRESET.wolfViewConeDegrees,
      attackStartDistance: AI_PRESET.wolfAttackStartDistance,
      attackHitDistance: AI_PRESET.wolfAttackHitDistance,
      windupDuration: AI_PRESET.wolfAttackWindupDuration,
      strikeDuration: AI_PRESET.wolfAttackStrikeDuration,
      recoveryDuration: AI_PRESET.wolfAttackRecoveryDuration,
      attackInterval: 2.10,
      damage: AI_PRESET.wolfDamage * controller.enemyDamageMultiplier,
      impactFraction: 0.58,
      ranged: false,
      flanker: true
    });
  }
  if (type === 'corrupted_treant') {
    return Object.freeze({
      detectionDistance: AI_PRESET.treantWakeDistance,
      loseAggroDistance: Math.max(controller.loseAggroDistance, AI_PRESET.treantAttackRange + 5),
      viewConeDegrees: AI_PRESET.treantViewConeDegrees,
      attackStartDistance: AI_PRESET.treantAttackRange,
      attackHitDistance: AI_PRESET.treantAttackRange,
      windupDuration: AI_PRESET.treantAttackWindupDuration,
      strikeDuration: AI_PRESET.treantAttackStrikeDuration,
      recoveryDuration: AI_PRESET.treantAttackRecoveryDuration,
      attackInterval: 3.35,
      damage: 0,
      impactFraction: 0.48,
      ranged: true,
      flanker: false
    });
  }
  return Object.freeze({
    detectionDistance: controller.wakeDistance,
    loseAggroDistance: controller.loseAggroDistance,
    viewConeDegrees: controller.viewConeDegrees,
    attackStartDistance: controller.attackStopDistance,
    attackHitDistance: controller.attackHitDistance,
    windupDuration: controller.attackWindupDuration,
    strikeDuration: controller.attackStrikeDuration,
    recoveryDuration: controller.attackRecoveryDuration,
    attackInterval: controller.attackInterval,
    damage: controller.enemyDamage,
    impactFraction: type === 'crawler'
      ? AI_PRESET.crawlerImpactFraction
      : AI_PRESET.skeletonImpactFraction,
    ranged: false,
    flanker: false
  });
}

export class ForestHazardField {
  constructor(options = {}) {
    this.playerHealth = options.playerHealth ?? null;
    this.pawn = options.pawn ?? null;
    this.floorY = Number(options.floorY) || 0.035;
    this.projectileDuration = Math.max(
      0.25,
      Number(options.projectileDuration ?? AI_PRESET.treantProjectileDuration) || 0.78
    );
    this.projectileArcHeight = Math.max(
      0.4,
      Number(options.projectileArcHeight ?? AI_PRESET.treantProjectileArcHeight) || 2.45
    );
    this.puddleDuration = Math.max(
      0.5,
      Number(options.puddleDuration ?? AI_PRESET.poisonPuddleDuration) || 3
    );
    this.puddleRadius = Math.max(
      0.2,
      Number(options.puddleRadius ?? AI_PRESET.poisonPuddleRadius) || 1.05
    );
    this.damagePerSecond = Math.max(
      0,
      Number(options.damagePerSecond ?? AI_PRESET.poisonPuddleDamagePerSecond) || 5
    );
    this.object3d = new THREE.Group();
    this.object3d.name = 'forest-poison-projectiles-and-puddles';
    this.projectiles = [];
    this.puddles = [];
    this.totalProjectiles = 0;
    this.totalPuddles = 0;
    this.totalDotTicks = 0;
    this.projectileGeometry = new THREE.IcosahedronGeometry(0.16, 1);
    this.projectileMaterial = new THREE.MeshBasicMaterial({
      color: 0x73e458,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.puddleGeometry = new THREE.CircleGeometry(this.puddleRadius, 22);
    this.puddleMaterial = new THREE.MeshBasicMaterial({
      color: 0x315f20,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.playerPosition = new THREE.Vector3();
  }

  launch(start, target, sourceIndex = -1) {
    if (!start || !target) return false;
    const mesh = new THREE.Mesh(this.projectileGeometry, this.projectileMaterial);
    mesh.name = 'treant-airborne-poison-orb';
    mesh.position.set(start.x, Math.max(1.15, Number(start.y) || 0), start.z);
    mesh.renderOrder = 6;
    this.object3d.add(mesh);
    this.projectiles.push({
      mesh,
      start: mesh.position.clone(),
      target: new THREE.Vector3(target.x, this.floorY, target.z),
      sourceIndex,
      elapsed: 0,
      duration: this.projectileDuration
    });
    this.totalProjectiles += 1;
    return true;
  }

  update(delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 1 / 15));
    for (let index = this.projectiles.length - 1; index >= 0; index -= 1) {
      const projectile = this.projectiles[index];
      projectile.elapsed = Math.min(projectile.duration, projectile.elapsed + safeDelta);
      const progress = projectile.duration > 0 ? projectile.elapsed / projectile.duration : 1;
      projectile.mesh.position.lerpVectors(projectile.start, projectile.target, progress);
      projectile.mesh.position.y += Math.sin(progress * Math.PI) * this.projectileArcHeight;
      const pulse = 0.82 + Math.sin(projectile.elapsed * 25) * 0.16;
      projectile.mesh.scale.setScalar(pulse);
      projectile.mesh.rotation.y += safeDelta * 5.5;
      if (progress >= 1) {
        this.#createPuddle(projectile.target, projectile.sourceIndex);
        this.object3d.remove(projectile.mesh);
        this.projectiles.splice(index, 1);
      }
    }

    if (this.pawn?.object3d?.isObject3D) {
      this.pawn.object3d.getWorldPosition(this.playerPosition);
    }
    for (let index = this.puddles.length - 1; index >= 0; index -= 1) {
      const puddle = this.puddles[index];
      puddle.elapsed = Math.min(puddle.duration, puddle.elapsed + safeDelta);
      puddle.tickAccumulator += safeDelta;
      const progress = puddle.duration > 0 ? puddle.elapsed / puddle.duration : 1;
      const pulse = 0.92 + Math.sin(puddle.elapsed * 5.2) * 0.08;
      puddle.mesh.scale.setScalar(pulse);
      puddle.mesh.material = this.puddleMaterial;
      while (puddle.tickAccumulator + 1e-6 >= 1 && progress <= 1) {
        puddle.tickAccumulator -= 1;
        const distance = Math.hypot(
          this.playerPosition.x - puddle.position.x,
          this.playerPosition.z - puddle.position.z
        );
        if (distance <= this.puddleRadius && !this.playerHealth?.isDead) {
          const result = this.playerHealth?.takeDamage(
            this.damagePerSecond,
            puddle.sourceIndex,
            {
              damageType: 'poison',
              poisonDuration: 1.15
            }
          );
          if (result?.applied) this.totalDotTicks += 1;
        }
      }
      if (progress >= 1) {
        this.object3d.remove(puddle.mesh);
        this.puddles.splice(index, 1);
      }
    }
  }

  #createPuddle(position, sourceIndex) {
    const mesh = new THREE.Mesh(this.puddleGeometry, this.puddleMaterial);
    mesh.name = 'three-second-treant-poison-puddle';
    mesh.position.set(position.x, this.floorY, position.z);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.renderOrder = 4;
    this.object3d.add(mesh);
    this.puddles.push({
      mesh,
      position: mesh.position.clone(),
      sourceIndex,
      elapsed: 0,
      duration: this.puddleDuration,
      tickAccumulator: 0
    });
    this.totalPuddles += 1;
  }

  get stats() {
    return Object.freeze({
      activeProjectiles: this.projectiles.length,
      activePuddles: this.puddles.length,
      totalProjectiles: this.totalProjectiles,
      totalPuddles: this.totalPuddles,
      totalDotTicks: this.totalDotTicks,
      puddleDuration: this.puddleDuration,
      puddleRadius: this.puddleRadius,
      damagePerSecond: this.damagePerSecond
    });
  }

  dispose() {
    this.object3d.clear();
    this.projectiles.length = 0;
    this.puddles.length = 0;
    this.projectileGeometry.dispose();
    this.projectileMaterial.dispose();
    this.puddleGeometry.dispose();
    this.puddleMaterial.dispose();
  }
}

export class EnemyAIController {
  constructor(options = {}) {
    const { dummyField, dungeon, pawn, playerHealth = null } = options;
    if (!Array.isArray(dummyField?.targets) || typeof dummyField.moveTarget !== 'function') {
      throw new TypeError('EnemyAIController hareket edebilir bir EnemyDummyField bekler.');
    }
    if (
      !dungeon ||
      typeof dungeon.isCircleBlocked !== 'function' ||
      typeof dungeon.worldToCell !== 'function'
    ) {
      throw new TypeError('EnemyAIController geçerli bir DungeonGenerator bekler.');
    }
    if (!pawn?.object3d?.isObject3D) {
      throw new TypeError('EnemyAIController geçerli bir Pawn bekler.');
    }
    if (playerHealth && typeof playerHealth.takeDamage !== 'function') {
      throw new TypeError('EnemyAIController hasar için PlayerHealthSystem bekler.');
    }

    this.dummyField = dummyField;
    this.dungeon = dungeon;
    this.pawn = pawn;
    this.playerHealth = playerHealth;
    this.tickRate = Math.max(1, Math.min(30, options.tickRate ?? AI_PRESET.tickRate));
    this.tickInterval = 1 / this.tickRate;
    this.wakeDistance = options.wakeDistance ?? AI_PRESET.wakeDistance;
    this.wakeDistanceSquared = this.wakeDistance * this.wakeDistance;
    this.loseAggroDistance = options.loseAggroDistance ?? AI_PRESET.loseAggroDistance;
    this.loseAggroDistanceSquared = this.loseAggroDistance * this.loseAggroDistance;
    this.viewConeDegrees = options.viewConeDegrees ?? AI_PRESET.viewConeDegrees;
    this.memoryDuration = options.memoryDuration ?? AI_PRESET.memoryDuration;
    this.wakeFlashDuration = options.wakeFlashDuration ?? AI_PRESET.wakeFlashDuration;
    this.moveSpeed = options.moveSpeed ?? AI_PRESET.moveSpeed;
    this.attackStopDistance = options.attackStopDistance ?? AI_PRESET.attackStopDistance;
    this.attackHitDistance = options.attackHitDistance ?? AI_PRESET.attackHitDistance;
    this.attackInterval = options.attackInterval ?? AI_PRESET.attackInterval;
    this.attackWindupDuration = options.attackWindupDuration ?? AI_PRESET.attackWindupDuration;
    this.attackStrikeDuration = Math.max(
      0.06,
      Number(options.attackStrikeDuration ?? AI_PRESET.attackStrikeDuration) || 0.18
    );
    this.attackRecoveryDuration = Math.max(
      0.10,
      Number(options.attackRecoveryDuration ?? AI_PRESET.attackRecoveryDuration) || 0.34
    );
    this.enemyDamage = options.enemyDamage ?? AI_PRESET.enemyDamage;
    this.enemyDamageMultiplier = Math.max(
      0.1,
      this.enemyDamage / Math.max(1, AI_PRESET.enemyDamage)
    );
    this.playerRadius = options.playerRadius ?? AI_PRESET.playerRadius;
    this.waypointTolerance = options.waypointTolerance ?? AI_PRESET.waypointTolerance;
    this.repathInterval = options.repathInterval ?? AI_PRESET.repathInterval;
    this.stalledRepathDelay = options.stalledRepathDelay ?? AI_PRESET.stalledRepathDelay;
    this.lineOfSightSampleSpacing = options.lineOfSightSampleSpacing ??
      AI_PRESET.lineOfSightSampleSpacing;
    this.lineOfSightProbeRadius = options.lineOfSightProbeRadius ??
      AI_PRESET.lineOfSightProbeRadius;
    this.maximumDecisionStepsPerFrame = options.maximumDecisionStepsPerFrame ??
      AI_PRESET.maximumDecisionStepsPerFrame;
    this.roamingSpeedMultiplier = THREE.MathUtils.clamp(
      Number(options.roamingSpeedMultiplier ?? AI_PRESET.roamingSpeedMultiplier) || 0.42,
      0.15,
      0.80
    );
    this.roamingWaitMinimum = Math.max(
      0.25,
      Number(options.roamingWaitMinimum ?? AI_PRESET.roamingWaitMinimum) || 1.20
    );
    this.roamingWaitMaximum = Math.max(
      this.roamingWaitMinimum,
      Number(options.roamingWaitMaximum ?? AI_PRESET.roamingWaitMaximum) || 3.40
    );
    this.roamingRadiusCells = Math.max(
      2,
      Math.floor(Number(options.roamingRadiusCells ?? AI_PRESET.roamingRadiusCells) || 5)
    );
    this.roamingCandidateAttempts = Math.max(
      3,
      Math.floor(Number(options.roamingCandidateAttempts ?? AI_PRESET.roamingCandidateAttempts) || 10)
    );
    this.pathfinder = new GridPathfinder(dungeon, {
      maximumSearchNodes: options.maximumSearchNodes ?? AI_PRESET.maximumSearchNodes
    });

    this.states = dummyField.targets.map((target, index) => {
      const type = target.type ?? 'skeleton';
      const profile = resolveEnemyAIProfile(type, this);
      return {
        index,
        id: target.id,
        type,
        profile,
        moveSpeedMultiplier: target.moveSpeedMultiplier ?? 1,
        awake: false,
        mode: 'ROAM_WAIT',
        hasLineOfSight: false,
        attackReady: false,
        path: [],
        waypointIndex: 0,
        repathRemaining: 0,
        lastGoalKey: -1,
        memoryRemaining: 0,
        stalledTime: 0,
        distanceTravelled: 0,
        lastSeenPosition: target.position.clone(),
        attackPhase: 'IDLE',
        attackCooldownRemaining: index * 0.16,
        attackWindupElapsed: 0,
        attackStrikeElapsed: 0,
        attackRecoveryElapsed: 0,
        attackDamageResolved: false,
        attacksLanded: 0,
        roamWaitRemaining: 0.35 + (index % 5) * 0.31,
        roamTarget: null,
        roamSeed: ((index + 1) * 2654435761) >>> 0,
        roamTrips: 0,
        flankRemaining: type === 'shadow_wolf'
          ? AI_PRESET.wolfFlankDuration * (0.82 + (index % 4) * 0.10)
          : 0,
        flankDirection: index % 2 === 0 ? 1 : -1,
        lunges: 0,
        poisonCasts: 0
      };
    });

    this.accumulator = this.tickInterval;
    this.playerPosition = new THREE.Vector3();
    this.movement = new THREE.Vector3();
    this.decisionTicks = 0;
    this.pathSearches = 0;
    this.totalExpandedNodes = 0;
    this.totalWakeEvents = 0;
    this.totalSleepEvents = 0;
    this.totalTelegraphs = 0;
    this.totalEnemyAttacks = 0;
    this.totalDamageDealt = 0;
    this.totalWolfLunges = 0;
    this.totalTreantCasts = 0;
    this.awakeCount = 0;
    this.attackReadyCount = 0;
    this.telegraphCount = 0;
    this.enabled = true;
    this.debugVisionVisible = false;
    this.debugVisionElevation = options.debugVisionElevation ?? 0.035;
    this.debugObject3d = new THREE.Group();
    this.debugObject3d.name = 'enemy-vision-debug-field';
    this.debugTransform = new THREE.Object3D();
    this.debugColor = new THREE.Color();
    this.debugVisionMesh = null;
    this.hazardField = new ForestHazardField({
      playerHealth: this.playerHealth,
      pawn: this.pawn,
      floorY: options.floorY ?? 0.035,
      projectileDuration: options.treantProjectileDuration,
      projectileArcHeight: options.treantProjectileArcHeight,
      puddleDuration: options.poisonPuddleDuration,
      puddleRadius: options.poisonPuddleRadius,
      damagePerSecond: options.poisonPuddleDamagePerSecond ??
        AI_PRESET.poisonPuddleDamagePerSecond * this.enemyDamageMultiplier
    });
    this.object3d = this.hazardField.object3d;
    this.wolfLungeTelegraphGeometry = null;
    this.wolfLungeTelegraphMaterial = null;
    this.wolfLungeTelegraphMesh = null;
    this.wolfLungeTelegraphPositions = null;
    this.wolfLungeTelegraphCount = 0;
    this.#buildWolfLungeTelegraphs();
    this.#buildVisionDebug();
  }

  update(delta) {
    if (!this.enabled) return;
    const safeDelta = Math.max(0, Math.min(delta, 1 / 15));
    this.hazardField.update(safeDelta);
    if (this.playerHealth?.isDead) return;
    this.pawn.object3d.getWorldPosition(this.playerPosition);
    this.accumulator = Math.min(
      this.accumulator + safeDelta,
      this.tickInterval * this.maximumDecisionStepsPerFrame
    );

    let decisionSteps = 0;
    while (
      this.accumulator >= this.tickInterval &&
      decisionSteps < this.maximumDecisionStepsPerFrame
    ) {
      this.accumulator -= this.tickInterval;
      this.#decisionTick();
      decisionSteps += 1;
    }

    this.#integrateMovement(safeDelta);
    this.#updateAttacks(safeDelta);
    if (this.debugVisionVisible) this.#updateVisionDebug();
  }

  #buildVisionDebug() {
    const count = this.dummyField.targets.length;
    if (count <= 0) return;
    const geometry = createVisionConeGeometry(
      this.wakeDistance,
      this.viewConeDegrees,
      12
    );
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false
    });
    this.debugVisionMesh = new THREE.InstancedMesh(geometry, material, count);
    this.debugVisionMesh.name = `instanced-${Math.round(this.viewConeDegrees)}-degree-enemy-view-cones`;
    this.debugVisionMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.debugVisionMesh.frustumCulled = false;
    this.debugVisionMesh.renderOrder = 3;
    this.debugObject3d.add(this.debugVisionMesh);
    this.debugObject3d.visible = false;
    this.#updateVisionDebug();
    this.debugVisionMesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
  }

  #buildWolfLungeTelegraphs() {
    const wolfCount = this.states.filter((state) => state.type === 'shadow_wolf').length;
    if (wolfCount <= 0) return;
    this.wolfLungeTelegraphPositions = new Float32Array(wolfCount * 2 * 3);
    this.wolfLungeTelegraphGeometry = new THREE.BufferGeometry();
    this.wolfLungeTelegraphGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.wolfLungeTelegraphPositions, 3)
    );
    this.wolfLungeTelegraphGeometry.setDrawRange(0, 0);
    this.wolfLungeTelegraphMaterial = new THREE.LineBasicMaterial({
      color: 0xff2738,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.wolfLungeTelegraphMesh = new THREE.LineSegments(
      this.wolfLungeTelegraphGeometry,
      this.wolfLungeTelegraphMaterial
    );
    this.wolfLungeTelegraphMesh.name = 'shadow-wolf-lunge-ground-target-lines';
    this.wolfLungeTelegraphMesh.frustumCulled = false;
    this.wolfLungeTelegraphMesh.renderOrder = 7;
    this.object3d.add(this.wolfLungeTelegraphMesh);
  }

  #beginWolfLungeTelegraphs() {
    this.wolfLungeTelegraphCount = 0;
    this.wolfLungeTelegraphGeometry?.setDrawRange(0, 0);
  }

  #appendWolfLungeTelegraph(target, progress = 0) {
    if (!this.wolfLungeTelegraphPositions || !target) return;
    const offset = this.wolfLungeTelegraphCount * 6;
    if (offset + 5 >= this.wolfLungeTelegraphPositions.length) return;
    const y = 0.058;
    this.wolfLungeTelegraphPositions[offset] = target.position.x;
    this.wolfLungeTelegraphPositions[offset + 1] = y;
    this.wolfLungeTelegraphPositions[offset + 2] = target.position.z;
    this.wolfLungeTelegraphPositions[offset + 3] = this.playerPosition.x;
    this.wolfLungeTelegraphPositions[offset + 4] = y;
    this.wolfLungeTelegraphPositions[offset + 5] = this.playerPosition.z;
    this.wolfLungeTelegraphCount += 1;
    if (this.wolfLungeTelegraphMaterial) {
      this.wolfLungeTelegraphMaterial.opacity = Math.max(
        this.wolfLungeTelegraphMaterial.opacity,
        THREE.MathUtils.lerp(0.34, 0.88, THREE.MathUtils.clamp(progress, 0, 1))
      );
    }
  }

  #commitWolfLungeTelegraphs() {
    if (!this.wolfLungeTelegraphGeometry) return;
    this.wolfLungeTelegraphGeometry.setDrawRange(0, this.wolfLungeTelegraphCount * 2);
    const position = this.wolfLungeTelegraphGeometry.getAttribute('position');
    if (position) position.needsUpdate = true;
  }

  #updateVisionDebug() {
    if (!this.debugVisionMesh) return;
    for (const state of this.states) {
      const target = this.dummyField.targets[state.index];
      if (!target?.alive) {
        this.debugTransform.position.set(0, -1000 - state.index * 2, 0);
        this.debugTransform.rotation.set(0, 0, 0);
        this.debugTransform.scale.setScalar(0.001);
      } else {
        this.debugTransform.position.set(
          target.position.x,
          this.debugVisionElevation,
          target.position.z
        );
        this.debugTransform.rotation.set(0, target.rotation, 0);
        const visionScale = state.profile.detectionDistance / Math.max(0.1, this.wakeDistance);
        this.debugTransform.scale.set(visionScale, 1, visionScale);
      }
      this.debugTransform.updateMatrix();
      this.debugVisionMesh.setMatrixAt(state.index, this.debugTransform.matrix);

      const colorHex = target?.stunTimer > 0
        ? 0xffd170
        : state.attackReady
          ? 0xff1610
          : state.hasLineOfSight
            ? 0xf05a35
            : state.awake
              ? 0xc47732
              : 0xd0aa55;
      this.debugColor.setHex(colorHex);
      this.debugVisionMesh.setColorAt(state.index, this.debugColor);
    }
    this.debugVisionMesh.instanceMatrix.needsUpdate = true;
    if (this.debugVisionMesh.instanceColor) {
      this.debugVisionMesh.instanceColor.needsUpdate = true;
    }
  }

  #nextRoamRandom(state) {
    state.roamSeed = (Math.imul(state.roamSeed, 1664525) + 1013904223) >>> 0;
    return state.roamSeed / 0x100000000;
  }

  #beginRoamWait(state) {
    const random = this.#nextRoamRandom(state);
    state.mode = 'ROAM_WAIT';
    state.roamTarget = null;
    state.roamWaitRemaining = THREE.MathUtils.lerp(
      this.roamingWaitMinimum,
      this.roamingWaitMaximum,
      random
    );
    state.path.length = 0;
    state.waypointIndex = 0;
    state.lastGoalKey = -1;
    state.repathRemaining = 0;
  }

  #chooseRoamPath(state, target) {
    const currentCell = this.dungeon.worldToCell(target.position.x, target.position.z);
    const roomIndex = getDungeonRoomIndexAtPosition(this.dungeon, target.position);
    const room = roomIndex >= 0 ? this.dungeon.rooms[roomIndex] : null;
    for (let attempt = 0; attempt < this.roamingCandidateAttempts; attempt += 1) {
      let column;
      let row;
      const useRoom = room && attempt % 4 !== 3;
      if (useRoom) {
        const horizontalMargin = room.width >= 4 ? 1 : 0;
        const verticalMargin = room.height >= 4 ? 1 : 0;
        const availableWidth = Math.max(1, room.width - horizontalMargin * 2);
        const availableHeight = Math.max(1, room.height - verticalMargin * 2);
        column = room.column + horizontalMargin +
          Math.floor(this.#nextRoamRandom(state) * availableWidth);
        row = room.row + verticalMargin +
          Math.floor(this.#nextRoamRandom(state) * availableHeight);
      } else {
        const radius = this.roamingRadiusCells;
        column = currentCell.column + Math.floor(
          THREE.MathUtils.lerp(-radius, radius + 1, this.#nextRoamRandom(state))
        );
        row = currentCell.row + Math.floor(
          THREE.MathUtils.lerp(-radius, radius + 1, this.#nextRoamRandom(state))
        );
      }
      if (
        column < 0 || row < 0 ||
        column >= this.dungeon.width || row >= this.dungeon.height ||
        (column === currentCell.column && row === currentCell.row)
      ) continue;
      const world = this.dungeon.cellToWorld(column, row);
      if (this.dungeon.isCircleBlocked(world.x, world.z, target.radius)) continue;
      const path = this.pathfinder.findPath(target.position, world, target.radius);
      this.pathSearches += 1;
      this.totalExpandedNodes += this.pathfinder.lastExpandedNodes;
      if (path.length === 0) continue;
      state.path = path;
      state.waypointIndex = 0;
      state.lastGoalKey = row * this.dungeon.width + column;
      state.roamTarget = Object.freeze({ column, row, x: world.x, z: world.z });
      state.roamWaitRemaining = 0;
      state.roamTrips += 1;
      state.mode = 'ROAM';
      return true;
    }
    this.#beginRoamWait(state);
    return false;
  }

  #updateRoamingDecision(state, target) {
    state.attackReady = false;
    if (state.roamTarget) {
      const distance = Math.hypot(
        state.roamTarget.x - target.position.x,
        state.roamTarget.z - target.position.z
      );
      if (distance <= this.waypointTolerance * 1.75) {
        this.#beginRoamWait(state);
        return;
      }
    }
    if (state.mode === 'ROAM' && state.waypointIndex < state.path.length) return;
    state.roamWaitRemaining = Math.max(0, state.roamWaitRemaining - this.tickInterval);
    if (state.roamWaitRemaining > 0) {
      state.mode = 'ROAM_WAIT';
      return;
    }
    this.#chooseRoamPath(state, target);
  }

  #decisionTick() {
    this.decisionTicks += 1;
    this.awakeCount = 0;
    this.attackReadyCount = 0;

    for (const state of this.states) {
      const target = this.dummyField.targets[state.index];
      if (!target?.alive) {
        this.#cancelAttack(state);
        state.awake = false;
        state.mode = 'DEAD';
        state.attackReady = false;
        state.path.length = 0;
        continue;
      }
      if (target.stunTimer > 0) {
        state.mode = 'STUNNED';
        if (state.awake) this.awakeCount += 1;
        continue;
      }

      const deltaX = this.playerPosition.x - target.position.x;
      const deltaZ = this.playerPosition.z - target.position.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      const playerInsideCone = isWithinViewCone(
        target.rotation,
        target.position,
        this.playerPosition,
        state.profile.viewConeDegrees
      );
      const sightDistance = state.awake
        ? state.profile.loseAggroDistance
        : state.profile.detectionDistance;
      const sightDistanceSquared = sightDistance * sightDistance;
      state.hasLineOfSight = distanceSquared <= sightDistanceSquared &&
        playerInsideCone &&
        hasDungeonLineOfSight(this.dungeon, target.position, this.playerPosition, {
          sampleSpacing: this.lineOfSightSampleSpacing,
          probeRadius: this.lineOfSightProbeRadius
        });

      if (!state.awake && state.hasLineOfSight) {
        state.awake = true;
        state.mode = 'WAKE';
        state.roamTarget = null;
        state.path.length = 0;
        state.waypointIndex = 0;
        state.repathRemaining = 0;
        if (state.type === 'shadow_wolf') {
          state.flankRemaining = AI_PRESET.wolfFlankDuration *
            (0.84 + this.#nextRoamRandom(state) * 0.28);
        }
        this.totalWakeEvents += 1;
        this.dummyField.flashWake(state.index, this.wakeFlashDuration);
      }
      if (state.hasLineOfSight) {
        state.lastSeenPosition.copy(this.playerPosition);
        state.memoryRemaining = this.memoryDuration;
      } else if (state.awake) {
        state.memoryRemaining = Math.max(0, state.memoryRemaining - this.tickInterval);
        if (state.memoryRemaining <= 0) {
          this.#putToSleep(state);
          continue;
        }
      }
      if (!state.awake) {
        this.#updateRoamingDecision(state, target);
        continue;
      }

      this.awakeCount += 1;
      const distance = Math.sqrt(distanceSquared);
      state.attackReady = state.hasLineOfSight &&
        distance <= state.profile.attackStartDistance &&
        (!state.profile.flanker || state.flankRemaining <= 0);
      if (state.attackReady) {
        state.mode = state.attackPhase === 'IDLE' ? 'ATTACK_READY' : state.attackPhase;
        state.path.length = 0;
        state.waypointIndex = 0;
        this.attackReadyCount += 1;
        this.dummyField.faceTarget(state.index, this.playerPosition, 0.52);
        continue;
      }

      if (state.profile.ranged) {
        state.mode = state.hasLineOfSight ? 'ROOTED_AIM' : 'ROOTED_SEARCH';
        state.path.length = 0;
        state.waypointIndex = 0;
        if (state.hasLineOfSight) {
          this.dummyField.faceTarget(state.index, this.playerPosition, 0.22);
        }
        continue;
      }

      if (state.profile.flanker && state.hasLineOfSight && state.flankRemaining > 0) {
        state.mode = 'FLANK';
        state.path.length = 0;
        state.waypointIndex = 0;
        this.dummyField.faceTarget(state.index, this.playerPosition, 0.25);
        continue;
      }

      const navigationTarget = state.hasLineOfSight
        ? this.playerPosition
        : state.lastSeenPosition;
      const goalCell = this.dungeon.worldToCell(navigationTarget.x, navigationTarget.z);
      const goalKey = goalCell.row * this.dungeon.width + goalCell.column;
      state.repathRemaining = Math.max(0, state.repathRemaining - this.tickInterval);
      const pathExhausted = state.waypointIndex >= state.path.length;
      const goalChanged = state.lastGoalKey !== goalKey;
      if (goalChanged || pathExhausted || state.repathRemaining <= 0) {
        state.path = this.pathfinder.findPath(
          target.position,
          navigationTarget,
          target.radius
        );
        state.waypointIndex = 0;
        state.lastGoalKey = goalKey;
        state.repathRemaining = this.repathInterval;
        this.pathSearches += 1;
        this.totalExpandedNodes += this.pathfinder.lastExpandedNodes;
      }
      state.mode = state.hasLineOfSight
        ? (state.path.length > 0 ? 'CHASE' : 'BLOCKED')
        : 'SEARCH';
    }
  }

  #integrateMovement(delta) {
    for (const state of this.states) {
      const target = this.dummyField.targets[state.index];
      const roaming = !state.awake && state.mode === 'ROAM';
      const flanking = state.awake && state.mode === 'FLANK' && state.flankRemaining > 0;
      if (
        !target?.alive ||
        target.stunTimer > 0 ||
        state.profile.ranged ||
        (!state.awake && !roaming) ||
        state.attackReady ||
        state.attackPhase !== 'IDLE' ||
        target.knockbackVelocity.lengthSq() > 1e-5
      ) continue;

      if (flanking) {
        state.flankRemaining = Math.max(0, state.flankRemaining - delta);
        const radialX = target.position.x - this.playerPosition.x;
        const radialZ = target.position.z - this.playerPosition.z;
        const radialDistance = Math.max(0.001, Math.hypot(radialX, radialZ));
        const unitX = radialX / radialDistance;
        const unitZ = radialZ / radialDistance;
        const radialCorrection = THREE.MathUtils.clamp(
          (AI_PRESET.wolfFlankRadius - radialDistance) * 0.78,
          -0.8,
          0.8
        );
        let directionX = -unitZ * state.flankDirection + unitX * radialCorrection;
        let directionZ = unitX * state.flankDirection + unitZ * radialCorrection;
        const directionLength = Math.max(0.001, Math.hypot(directionX, directionZ));
        directionX /= directionLength;
        directionZ /= directionLength;
        const step = this.moveSpeed * state.moveSpeedMultiplier * delta;
        this.movement.set(directionX * step, 0, directionZ * step);
        const moved = this.dummyField.moveTarget(
          state.index,
          this.movement,
          this.dungeon,
          this.playerPosition,
          this.playerRadius
        );
        if (!moved) state.flankDirection *= -1;
        else state.distanceTravelled += step;
        continue;
      }

      let waypoint = state.path[state.waypointIndex] ?? null;
      while (waypoint) {
        const waypointDistance = Math.hypot(
          waypoint.x - target.position.x,
          waypoint.z - target.position.z
        );
        if (waypointDistance > this.waypointTolerance) break;
        state.waypointIndex += 1;
        waypoint = state.path[state.waypointIndex] ?? null;
      }

      if (!waypoint && roaming) {
        this.#beginRoamWait(state);
        continue;
      }
      const destination = waypoint ?? (state.hasLineOfSight
        ? this.playerPosition
        : state.lastSeenPosition);
      if (!destination) {
        state.repathRemaining = 0;
        continue;
      }

      const deltaX = destination.x - target.position.x;
      const deltaZ = destination.z - target.position.z;
      const distance = Math.hypot(deltaX, deltaZ);
      if (distance < 1e-5) continue;
      const movementMultiplier = roaming ? this.roamingSpeedMultiplier : 1;
      const step = Math.min(
        this.moveSpeed * state.moveSpeedMultiplier * movementMultiplier * delta,
        distance
      );
      this.movement.set(deltaX / distance * step, 0, deltaZ / distance * step);
      const moved = this.dummyField.moveTarget(
        state.index,
        this.movement,
        this.dungeon,
        this.playerPosition,
        this.playerRadius
      );

      if (moved) {
        state.stalledTime = 0;
        state.distanceTravelled += step;
      } else {
        state.stalledTime += delta;
        if (state.stalledTime >= this.stalledRepathDelay) {
          state.repathRemaining = 0;
          state.mode = 'BLOCKED';
        }
      }
    }
  }

  #updateAttacks(delta) {
    this.telegraphCount = 0;
    this.#beginWolfLungeTelegraphs();
    if (this.wolfLungeTelegraphMaterial) this.wolfLungeTelegraphMaterial.opacity = 0.34;
    for (const state of this.states) {
      const target = this.dummyField.targets[state.index];
      if (target?.alive && target.stunTimer > 0) {
        state.mode = 'STUNNED';
        if (state.attackPhase === 'WINDUP') {
          this.telegraphCount += 1;
          if (state.type === 'shadow_wolf') {
            const frozenProgress = state.profile.windupDuration > 0
              ? state.attackWindupElapsed / state.profile.windupDuration
              : 0;
            this.#appendWolfLungeTelegraph(target, frozenProgress);
          }
        }
        continue;
      }
      if (!target?.alive || !state.awake || this.playerHealth?.isDead) {
        this.#cancelAttack(state);
        continue;
      }

      if (state.attackPhase === 'WINDUP') {
        if (!state.attackReady) {
          this.#cancelAttack(state, 0.12);
          continue;
        }

        state.attackWindupElapsed = Math.min(
          state.profile.windupDuration,
          state.attackWindupElapsed + delta
        );
        const progress = state.profile.windupDuration > 0
          ? THREE.MathUtils.clamp(
              state.attackWindupElapsed / state.profile.windupDuration,
              0,
              1
            )
          : 1;
        const telegraphStrength = THREE.MathUtils.lerp(0.28, 1, progress);
        this.dummyField.setAttackTelegraph(state.index, telegraphStrength);
        this.dummyField.setAttackAnimation(state.index, 'WINDUP', progress);
        const windupTurnResponse = 1 - Math.exp(-delta * 1.8);
        this.dummyField.faceTarget(state.index, this.playerPosition, windupTurnResponse);
        state.mode = 'WINDUP';
        this.telegraphCount += 1;
        if (state.type === 'shadow_wolf') {
          this.#appendWolfLungeTelegraph(target, progress);
        }

        if (progress >= 1) {
          state.attackPhase = 'STRIKE';
          state.attackStrikeElapsed = 0;
          state.attackDamageResolved = false;
          state.mode = 'STRIKE';
          this.dummyField.setAttackTelegraph(state.index, 0);
          this.dummyField.setAttackAnimation(state.index, 'STRIKE', 0);
          if (state.type === 'shadow_wolf') {
            state.lunges += 1;
            this.totalWolfLunges += 1;
          }
        }
        continue;
      }

      if (state.attackPhase === 'STRIKE') {
        state.attackStrikeElapsed = Math.min(
          state.profile.strikeDuration,
          state.attackStrikeElapsed + delta
        );
        const progress = state.profile.strikeDuration > 0
          ? THREE.MathUtils.clamp(state.attackStrikeElapsed / state.profile.strikeDuration, 0, 1)
          : 1;
        this.dummyField.setAttackAnimation(state.index, 'STRIKE', progress);
        state.mode = 'STRIKE';
        if (state.type === 'shadow_wolf' && progress <= 0.82) {
          const deltaX = this.playerPosition.x - target.position.x;
          const deltaZ = this.playerPosition.z - target.position.z;
          const distance = Math.hypot(deltaX, deltaZ);
          if (distance > 1e-5) {
            const step = Math.min(AI_PRESET.wolfLungeSpeed * delta, distance);
            this.movement.set(deltaX / distance * step, 0, deltaZ / distance * step);
            this.dummyField.moveTarget(
              state.index,
              this.movement,
              this.dungeon,
              this.playerPosition,
              this.playerRadius
            );
          }
        }
        if (!state.attackDamageResolved && progress >= state.profile.impactFraction) {
          state.attackDamageResolved = true;
          this.#resolveEnemyAttack(state, target);
          if (!this.enabled || this.playerHealth?.isDead) break;
        }
        if (progress >= 1) {
          state.attackPhase = 'RECOVER';
          state.attackRecoveryElapsed = 0;
          state.mode = 'RECOVER';
          this.dummyField.setAttackAnimation(state.index, 'RECOVER', 0);
        }
        continue;
      }

      if (state.attackPhase === 'RECOVER') {
        state.attackRecoveryElapsed = Math.min(
          state.profile.recoveryDuration,
          state.attackRecoveryElapsed + delta
        );
        const progress = state.profile.recoveryDuration > 0
          ? THREE.MathUtils.clamp(
              state.attackRecoveryElapsed / state.profile.recoveryDuration,
              0,
              1
            )
          : 1;
        this.dummyField.setAttackAnimation(state.index, 'RECOVER', progress);
        state.mode = 'RECOVER';
        if (progress >= 1) {
          state.attackPhase = 'IDLE';
          state.attackRecoveryElapsed = 0;
          state.attackDamageResolved = false;
          state.attackCooldownRemaining = Math.max(
            0,
            state.profile.attackInterval - state.profile.windupDuration -
              state.profile.strikeDuration - state.profile.recoveryDuration
          );
          if (state.type === 'shadow_wolf') {
            state.flankRemaining = AI_PRESET.wolfFlankDuration * 0.72;
          }
          this.dummyField.setAttackAnimation(state.index, 'IDLE', 0);
        }
        continue;
      }

      state.attackCooldownRemaining = Math.max(
        0,
        state.attackCooldownRemaining - delta
      );
      if (!state.attackReady || state.attackCooldownRemaining > 0) continue;

      state.attackPhase = 'WINDUP';
      state.attackWindupElapsed = 0;
      state.attackStrikeElapsed = 0;
      state.attackRecoveryElapsed = 0;
      state.attackDamageResolved = false;
      state.mode = 'WINDUP';
      this.totalTelegraphs += 1;
      this.dummyField.setAttackTelegraph(state.index, 0.28);
      this.telegraphCount += 1;
    }
    this.#commitWolfLungeTelegraphs();
  }

  #resolveEnemyAttack(state, target) {
    if (state.type === 'corrupted_treant') {
      const clearCast = state.hasLineOfSight && hasDungeonLineOfSight(
        this.dungeon,
        target.position,
        this.playerPosition,
        {
          sampleSpacing: this.lineOfSightSampleSpacing,
          probeRadius: this.lineOfSightProbeRadius
        }
      );
      if (clearCast && !this.playerHealth?.isDead) {
        const start = new THREE.Vector3(target.position.x, 2.12, target.position.z);
        if (this.hazardField.launch(start, this.playerPosition, state.index)) {
          state.poisonCasts += 1;
          this.totalTreantCasts += 1;
          this.totalEnemyAttacks += 1;
        }
      }
      return;
    }

    const deltaX = this.playerPosition.x - target.position.x;
    const deltaZ = this.playerPosition.z - target.position.z;
    const distance = Math.hypot(deltaX, deltaZ);
    const clearStrike = distance <= state.profile.attackHitDistance &&
      isWithinViewCone(
        target.rotation,
        target.position,
        this.playerPosition,
        state.profile.viewConeDegrees
      ) &&
      hasDungeonLineOfSight(this.dungeon, target.position, this.playerPosition, {
        sampleSpacing: this.lineOfSightSampleSpacing,
        probeRadius: this.lineOfSightProbeRadius
      });

    if (clearStrike && !this.playerHealth?.isDead) {
      const result = this.playerHealth?.takeDamage(state.profile.damage, state.index);
      this.totalEnemyAttacks += 1;
      if (result?.applied) {
        state.attacksLanded += 1;
        this.totalDamageDealt += result.damage;
      }
    }

  }

  #cancelAttack(state, recovery = 0) {
    if (state.attackPhase !== 'IDLE') {
      this.dummyField.setAttackTelegraph(state.index, 0);
      this.dummyField.setAttackAnimation(state.index, 'IDLE', 0);
    }
    state.attackPhase = 'IDLE';
    state.attackWindupElapsed = 0;
    state.attackStrikeElapsed = 0;
    state.attackRecoveryElapsed = 0;
    state.attackDamageResolved = false;
    state.attackCooldownRemaining = Math.max(state.attackCooldownRemaining, recovery);
  }

  #putToSleep(state) {
    this.#cancelAttack(state);
    state.awake = false;
    state.mode = 'ROAM_WAIT';
    state.hasLineOfSight = false;
    state.attackReady = false;
    state.memoryRemaining = 0;
    state.path.length = 0;
    state.waypointIndex = 0;
    state.lastGoalKey = -1;
    state.repathRemaining = 0;
    state.stalledTime = 0;
    state.roamTarget = null;
    state.roamWaitRemaining = THREE.MathUtils.lerp(
      this.roamingWaitMinimum,
      this.roamingWaitMaximum,
      this.#nextRoamRandom(state)
    );
    this.totalSleepEvents += 1;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.accumulator = 0;
      this.awakeCount = 0;
      this.attackReadyCount = 0;
      this.telegraphCount = 0;
      this.#beginWolfLungeTelegraphs();
      this.#commitWolfLungeTelegraphs();
      for (const state of this.states) {
        state.attackReady = false;
        this.#cancelAttack(state);
      }
    }
    return this.enabled;
  }

  setDebugVisible(visible) {
    this.debugVisionVisible = Boolean(visible);
    this.debugObject3d.visible = this.debugVisionVisible;
    if (this.debugVisionVisible) this.#updateVisionDebug();
    return this.debugVisionVisible;
  }

  getAttackReadyIndices() {
    return this.states
      .filter((state) => state.attackReady && this.dummyField.targets[state.index]?.alive)
      .map((state) => state.index);
  }

  getCurrentRoomThreatState(options = {}) {
    const position = options.position ?? this.pawn.object3d.position;
    const roomIndex = getDungeonRoomIndexAtPosition(this.dungeon, position);
    let liveEnemyCount = 0;
    for (const state of this.states) {
      const target = this.dummyField.targets[state.index];
      if (!target?.alive) continue;
      if (roomIndex >= 0) {
        if (getDungeonRoomIndexAtPosition(this.dungeon, target.position) === roomIndex) {
          liveEnemyCount += 1;
        }
      } else if (state.awake) {
        // Koridorlar oda değildir; yine de peşindeki uyanık bir düşman kaçışı kilitler.
        liveEnemyCount += 1;
      }
    }
    const additionalLivingEnemies = Math.max(
      0,
      Math.floor(Number(options.additionalLivingEnemies) || 0)
    );
    liveEnemyCount += additionalLivingEnemies;
    return Object.freeze({
      roomIndex,
      liveEnemyCount,
      escapeAllowed: liveEnemyCount === 0,
      inCorridor: roomIndex < 0
    });
  }

  getStateSnapshot() {
    return this.states.map((state) => Object.freeze({
      index: state.index,
      id: state.id,
      type: state.type,
      moveSpeedMultiplier: state.moveSpeedMultiplier,
      awake: state.awake,
      mode: state.mode,
      hasLineOfSight: state.hasLineOfSight,
      attackReady: state.attackReady,
      memoryRemaining: state.memoryRemaining,
      attackPhase: state.attackPhase,
      attacksLanded: state.attacksLanded,
      flankRemaining: state.flankRemaining,
      lunges: state.lunges,
      poisonCasts: state.poisonCasts,
      stunRemaining: this.dummyField.targets[state.index]?.stunTimer ?? 0,
      waypointIndex: state.waypointIndex,
      pathLength: state.path.length,
      distanceTravelled: state.distanceTravelled,
      roamWaitRemaining: state.roamWaitRemaining,
      roamTarget: state.roamTarget ? Object.freeze({ ...state.roamTarget }) : null,
      roamTrips: state.roamTrips
    }));
  }

  get stats() {
    return Object.freeze({
      tickRate: this.tickRate,
      viewConeDegrees: this.viewConeDegrees,
      memoryDuration: this.memoryDuration,
      enemyDamage: this.enemyDamage,
      enabled: this.enabled,
      decisionTicks: this.decisionTicks,
      pathSearches: this.pathSearches,
      totalExpandedNodes: this.totalExpandedNodes,
      totalWakeEvents: this.totalWakeEvents,
      totalSleepEvents: this.totalSleepEvents,
      roamingEnemies: this.states.filter((state) => !state.awake && state.mode === 'ROAM').length,
      roamingTrips: this.states.reduce((total, state) => total + state.roamTrips, 0),
      totalTelegraphs: this.totalTelegraphs,
      totalEnemyAttacks: this.totalEnemyAttacks,
      totalDamageDealt: this.totalDamageDealt,
      shadowWolves: this.states.filter((state) => state.type === 'shadow_wolf').length,
      corruptedTreants: this.states.filter((state) => state.type === 'corrupted_treant').length,
      totalWolfLunges: this.totalWolfLunges,
      activeWolfLungeTelegraphs: this.wolfLungeTelegraphCount,
      totalTreantCasts: this.totalTreantCasts,
      poisonHazards: this.hazardField.stats,
      awakeEnemies: this.awakeCount,
      attackReadyEnemies: this.attackReadyCount,
      telegraphingEnemies: this.telegraphCount,
      stunnedEnemies: this.dummyField.targets.filter(
        (target) => target.alive && target.stunTimer > 0
      ).length
    });
  }

  get debugDrawCalls() {
    return this.debugVisionVisible && this.debugVisionMesh ? 1 : 0;
  }

  dispose() {
    this.setEnabled(false);
    if (this.wolfLungeTelegraphMesh) {
      this.object3d.remove(this.wolfLungeTelegraphMesh);
      this.wolfLungeTelegraphGeometry?.dispose();
      this.wolfLungeTelegraphMaterial?.dispose();
      this.wolfLungeTelegraphMesh = null;
      this.wolfLungeTelegraphGeometry = null;
      this.wolfLungeTelegraphMaterial = null;
      this.wolfLungeTelegraphPositions = null;
    }
    this.hazardField.dispose();
    if (this.debugVisionMesh) {
      this.debugVisionMesh.geometry.dispose();
      this.debugVisionMesh.material.dispose();
      this.debugObject3d.clear();
      this.debugVisionMesh = null;
    }
  }
}
