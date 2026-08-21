import * as THREE from 'three';
import {
  DUNGEON_BIOME_IDS,
  getDungeonBiome,
  PALETTE
} from './renderEngine.js';
import { ASH_HEART_ITEM_ID, CHEST_LOOT_TABLE } from './items.js';

const CELL_WALL = 0;
const CELL_FLOOR = 1;
export const DUNGEON_ENCOUNTER_TYPES = Object.freeze({
  BATTLE: 'BATTLE',
  ELITE: 'ELITE',
  TREASURE: 'TREASURE',
  REST: 'REST',
  BOSS: 'BOSS'
});
const DUNGEON_ENCOUNTER_TYPE_SET = new Set(Object.values(DUNGEON_ENCOUNTER_TYPES));
const STATIC_QUATERNION = new THREE.Quaternion();
const HALF_PI = Math.PI * 0.5;
const CARDINAL_DIRECTIONS = Object.freeze([
  Object.freeze({ column: 1, row: 0 }),
  Object.freeze({ column: -1, row: 0 }),
  Object.freeze({ column: 0, row: 1 }),
  Object.freeze({ column: 0, row: -1 })
]);
const DOOR_SIDES = Object.freeze([
  Object.freeze({ name: 'north', deltaColumn: 0, deltaRow: -1, horizontal: true }),
  Object.freeze({ name: 'south', deltaColumn: 0, deltaRow: 1, horizontal: true }),
  Object.freeze({ name: 'west', deltaColumn: -1, deltaRow: 0, horizontal: false }),
  Object.freeze({ name: 'east', deltaColumn: 1, deltaRow: 0, horizontal: false })
]);

const OCCLUSION_EDGE_VERTEX_SHADER = /* glsl */`
  attribute float edgeOpacity;
  varying float vEdgeOpacity;
  #include <fog_pars_vertex>

  void main() {
    vEdgeOpacity = edgeOpacity;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const OCCLUSION_EDGE_FRAGMENT_SHADER = /* glsl */`
  uniform vec3 inkColor;
  varying float vEdgeOpacity;
  #include <fog_pars_fragment>

  void main() {
    float resolvedOpacity = vEdgeOpacity < 0.999
      ? vEdgeOpacity * 0.55
      : 1.0;
    gl_FragColor = vec4(inkColor, resolvedOpacity);
    #include <fog_fragment>
  }
`;

function enableInstancedOpacity(material, mode) {
  material.transparent = true;
  material.depthWrite = true;
  material.userData.occlusionMode = mode;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float instanceOpacity;\nvarying float vInstanceOpacity;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvInstanceOpacity = instanceOpacity;'
      );

    const opacityExpression = mode === 'outline'
      ? '(vInstanceOpacity < 0.999 ? vInstanceOpacity * 0.55 : 1.0)'
      : 'vInstanceOpacity';
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vInstanceOpacity;'
      )
      .replace(
        '#include <opaque_fragment>',
        `diffuseColor.a *= clamp(${opacityExpression}, 0.0, 1.0);\n#include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => `instanced-opacity-${mode}-v1`;
  material.needsUpdate = true;
  return material;
}

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createSeed(seed) {
  if (typeof seed === 'string' && seed.trim() !== '') {
    const trimmedSeed = seed.trim();
    const numericSeed = Number(trimmedSeed);
    return Number.isFinite(numericSeed) ? Math.trunc(numericSeed) >>> 0 : hashString(trimmedSeed);
  }
  if (Number.isFinite(seed)) return Math.trunc(seed) >>> 0;

  if (globalThis.crypto?.getRandomValues) {
    const randomSeed = new Uint32Array(1);
    globalThis.crypto.getRandomValues(randomSeed);
    return randomSeed[0] >>> 0;
  }

  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function mixUint32(value) {
  let mixed = value >>> 0;
  mixed ^= mixed >>> 16;
  mixed = Math.imul(mixed, 0x7feb352d);
  mixed ^= mixed >>> 15;
  mixed = Math.imul(mixed, 0x846ca68b);
  mixed ^= mixed >>> 16;
  return mixed >>> 0;
}

const DUNGEON_BIOME_ORDER = Object.freeze([
  DUNGEON_BIOME_IDS.ASH_CRYPT,
  DUNGEON_BIOME_IDS.MOSSY_CELLAR,
  DUNGEON_BIOME_IDS.BLOOD_SHRINE
]);

export function selectDungeonBiome(seed) {
  const normalizedSeed = createSeed(seed);
  const biomeIndex = mixUint32(normalizedSeed ^ 0xb10b5eed) % DUNGEON_BIOME_ORDER.length;
  return getDungeonBiome(DUNGEON_BIOME_ORDER[biomeIndex]);
}

export function selectWeightedChestLoot(roll, lootTable = CHEST_LOOT_TABLE) {
  const entries = lootTable.filter((entry) => (
    typeof entry?.itemId === 'string' &&
    Number.isFinite(entry.weight) &&
    entry.weight > 0
  ));
  if (entries.length === 0) return null;

  const totalWeight = entries.reduce((total, entry) => total + entry.weight, 0);
  const safeRoll = Math.min(1 - Number.EPSILON, Math.max(0, Number(roll) || 0));
  const threshold = safeRoll * totalWeight;
  let cumulativeWeight = 0;
  for (const entry of entries) {
    cumulativeWeight += entry.weight;
    if (threshold < cumulativeWeight) return entry.itemId;
  }
  return entries.at(-1).itemId;
}

function clampOddSize(value, fallback) {
  let result = Math.max(15, Math.min(41, Math.floor(value ?? fallback)));
  if (result % 2 === 0) result += result === 41 ? -1 : 1;
  return result;
}

export class DungeonGenerator {
  constructor(options = {}) {
    this.encounterType = DUNGEON_ENCOUNTER_TYPE_SET.has(options.encounterType)
      ? options.encounterType
      : DUNGEON_ENCOUNTER_TYPES.BATTLE;
    this.isBossEncounter = this.encounterType === DUNGEON_ENCOUNTER_TYPES.BOSS;
    this.isTreasureEncounter = this.encounterType === DUNGEON_ENCOUNTER_TYPES.TREASURE;
    this.isRestEncounter = this.encounterType === DUNGEON_ENCOUNTER_TYPES.REST;
    this.isSafeEncounter = this.isTreasureEncounter || this.isRestEncounter;
    this.isEliteEncounter = this.encounterType === DUNGEON_ENCOUNTER_TYPES.ELITE;
    this.enemyHpMultiplier = Math.max(
      0.1,
      Number(options.enemyHpMultiplier ?? (this.isEliteEncounter ? 1.25 : 1)) || 1
    );
    this.width = clampOddSize(options.width, 25);
    this.height = clampOddSize(options.height, 25);
    this.cellSize = options.cellSize ?? 2;
    this.wallHeight = options.wallHeight ?? 3.25;
    this.floorHeight = options.floorHeight ?? 0.30;
    this.maxDepth = options.maxDepth ?? 4;
    this.minLeafSize = options.minLeafSize ?? 6;
    this.minRoomSize = options.minRoomSize ?? 4;
    this.splitStopChance = options.splitStopChance ?? 0.20;
    this.seed = createSeed(options.seed);
    this.biome = selectDungeonBiome(this.seed);
    this.random = mulberry32(this.seed);

    this.object3d = new THREE.Group();
    this.object3d.name = `procedural-dungeon-${this.seed}`;
    this.grid = Array.from({ length: this.height }, () => new Uint8Array(this.width));
    this.rooms = [];
    this.spawnCell = null;
    this.exitPortal = null;
    this.exitPortalActive = this.isSafeEncounter;
    this.exitPortalObject3d = null;
    this.exitPortalSpinner = null;
    this.exitPortalSurface = null;
    this.exitPortalOutline = null;
    this.exitPortalSpinnerSurface = null;
    this.exitPortalLight = null;
    this.exitPortalElapsed = 0;
    this.exitPortalInteractionDistance = options.exitPortalInteractionDistance ?? 1.5;
    this.exitPortalRotationSpeed = options.exitPortalRotationSpeed ?? 0.62;
    this.floorCells = [];
    this.wallCells = [];
    this.roomTorches = [];
    this.pillars = [];
    this.rubbleDecor = [];
    this.boneDecor = [];
    this.pillarCellKeys = new Set();
    this.environmentDecorMeshes = [];
    this.decorTransform = new THREE.Object3D();
    this.chests = [];
    this.minimumChests = Math.min(2, Math.max(1, Math.floor(options.minimumChests ?? 1)));
    this.maximumChests = Math.min(2, Math.max(
      this.minimumChests,
      Math.floor(options.maximumChests ?? 2)
    ));
    this.chestInteractionDistance = options.chestInteractionDistance ?? 1.5;
    this.chestOpenSpeed = options.chestOpenSpeed ?? 1.9;
    this.openedChestCount = 0;
    this.chestMeshes = null;
    this.chestTransform = new THREE.Object3D();
    this.bossChest = null;
    this.bossChestObject3d = null;
    this.bossChestLidPivot = null;
    this.bossChestAura = null;
    this.bossChestLight = null;
    this.bossChestRevealSpeed = options.bossChestRevealSpeed ?? 2.4;
    this.dummySpawns = [];
    this.dummyRoomChance = options.dummyRoomChance ?? 0.42;
    this.minimumDummies = options.minimumDummies ?? 2;
    this.maximumDummies = options.maximumDummies ?? 4;
    this.doors = [];
    this.bossRoom = null;
    this.bossGates = [];
    this.bossGatesLocked = false;
    this.bossGateObject3d = null;
    this.bossGateLights = [];
    this.doorPortalCount = 0;
    this.openedDoorCount = 0;
    this.doorOpenDistance = options.doorOpenDistance ?? 1.9;
    this.doorOpenSpeed = options.doorOpenSpeed ?? 1.9;
    this.doorCollisionReleaseProgress = options.doorCollisionReleaseProgress ?? 0.62;
    this.doorHeight = options.doorHeight ?? 2.45;
    this.doorThickness = options.doorThickness ?? 0.20;
    this.doorWidth = options.doorWidth ?? this.cellSize - 0.24;
    this.doorFloorTop = -0.04;
    this.doorMeshes = null;
    this.doorTransform = new THREE.Object3D();
    this.doorTangent = new THREE.Vector3();
    this.wallOpacityAttribute = null;
    this.wallEdgeOpacityAttribute = null;
    this.wallEdgeVerticesPerCell = 0;
    this.occlusionTargetOpacity = options.occlusionTargetOpacity ?? 0.25;
    this.occlusionCheckInterval = options.occlusionCheckInterval ?? 1 / 12;
    this.occlusionCheckAccumulator = this.occlusionCheckInterval;
    this.occludedWallCount = 0;
    this.worldBounds = Math.min(this.width, this.height) * this.cellSize * 0.5 - 0.34;

    if (this.isSafeEncounter || this.isBossEncounter) {
      this.#carveDirectEncounterLayout();
    } else {
      const root = {
        column: 1,
        row: 1,
        width: this.width - 2,
        height: this.height - 2,
        left: null,
        right: null
      };
      this.#split(root, 0);
      this.#carveTree(root);
    }
    this.#sealOuterBorder();
    if (this.isSafeEncounter || this.isBossEncounter) {
      this.#createDirectEncounterDescriptors();
    } else {
      this.#chooseSpawn();
      this.#createExitPortalDescriptor();
    }
    this.#createBossChestDescriptor();
    this.#createChestDescriptors();
    this.#createRoomTorchDescriptors();
    this.#createDoorDescriptors();
    this.#createPillarDescriptors();
    this.#createDummyDescriptors();
    this.#collectRenderableCells();
    this.#createGroundDecorDescriptors();
    this.wallCurrentOpacities = new Float32Array(this.wallCells.length).fill(1);
    this.wallTargetOpacities = new Float32Array(this.wallCells.length).fill(1);
    this.#buildGeometry();
  }

  #randomInt(minimum, maximum) {
    if (maximum <= minimum) return minimum;
    return minimum + Math.floor(this.random() * (maximum - minimum + 1));
  }

  #carveDirectEncounterLayout() {
    const roomWidth = this.isBossEncounter ? 7 : Math.min(9, this.width - 4);
    const roomHeight = this.isBossEncounter ? 7 : Math.min(9, this.height - 4);
    const roomColumn = Math.floor((this.width - roomWidth) * 0.5);
    const roomRow = this.isBossEncounter
      ? 2
      : Math.floor((this.height - roomHeight) * 0.5);
    const room = {
      column: roomColumn,
      row: roomRow,
      width: roomWidth,
      height: roomHeight,
      centerColumn: roomColumn + Math.floor(roomWidth / 2),
      centerRow: roomRow + Math.floor(roomHeight / 2)
    };
    for (let row = room.row; row < room.row + room.height; row += 1) {
      for (let column = room.column; column < room.column + room.width; column += 1) {
        this.#setFloor(column, row);
      }
    }
    this.rooms.push(room);

    if (this.isBossEncounter) {
      for (let row = room.row + room.height; row < this.height - 1; row += 1) {
        this.#setFloor(room.centerColumn, row);
      }
    }
  }

  #createDirectEncounterDescriptors() {
    const room = this.rooms[0];
    if (this.isBossEncounter) {
      this.spawnCell = Object.freeze({
        column: room.centerColumn,
        row: this.height - 2,
        roomIndex: -1
      });
    } else {
      this.spawnCell = Object.freeze({
        column: room.column + 1,
        row: room.row + room.height - 2,
        roomIndex: 0
      });
    }

    const portalCell = this.isBossEncounter
      ? { column: room.column + room.width - 2, row: room.row + 1 }
      : { column: room.column + room.width - 2, row: room.row + 1 };
    const portalWorld = this.cellToWorld(portalCell.column, portalCell.row);
    this.exitPortal = Object.freeze({
      roomIndex: 0,
      column: portalCell.column,
      row: portalCell.row,
      distanceFromSpawnCells: Math.abs(portalCell.column - this.spawnCell.column) +
        Math.abs(portalCell.row - this.spawnCell.row),
      position: new THREE.Vector3(portalWorld.x, this.doorFloorTop + 0.04, portalWorld.z)
    });

    if (this.isBossEncounter) this.#setBossRoomDescriptor(0);
  }

  #setBossRoomDescriptor(roomIndex) {
    const room = this.rooms[roomIndex];
    if (!room) {
      this.bossRoom = null;
      return;
    }
    const bossWorld = this.cellToWorld(room.centerColumn, room.centerRow);
    this.bossRoom = Object.freeze({
      roomIndex,
      column: room.column,
      row: room.row,
      width: room.width,
      height: room.height,
      centerColumn: room.centerColumn,
      centerRow: room.centerRow,
      minimumX: (room.column - this.width * 0.5) * this.cellSize,
      maximumX: (room.column + room.width - this.width * 0.5) * this.cellSize,
      minimumZ: (room.row - this.height * 0.5) * this.cellSize,
      maximumZ: (room.row + room.height - this.height * 0.5) * this.cellSize,
      position: new THREE.Vector3(bossWorld.x, this.doorFloorTop, bossWorld.z)
    });
  }

  #split(node, depth) {
    if (depth >= this.maxDepth) return;

    const canSplitVertically = node.width >= this.minLeafSize * 2;
    const canSplitHorizontally = node.height >= this.minLeafSize * 2;
    if (!canSplitVertically && !canSplitHorizontally) return;
    if (depth >= 2 && this.random() < this.splitStopChance) return;

    let splitVertically;
    if (canSplitVertically && !canSplitHorizontally) {
      splitVertically = true;
    } else if (!canSplitVertically && canSplitHorizontally) {
      splitVertically = false;
    } else if (node.width / node.height > 1.24) {
      splitVertically = true;
    } else if (node.height / node.width > 1.24) {
      splitVertically = false;
    } else {
      splitVertically = this.random() < 0.5;
    }

    if (splitVertically) {
      const split = this.#randomInt(this.minLeafSize, node.width - this.minLeafSize);
      node.left = {
        column: node.column,
        row: node.row,
        width: split,
        height: node.height,
        left: null,
        right: null
      };
      node.right = {
        column: node.column + split,
        row: node.row,
        width: node.width - split,
        height: node.height,
        left: null,
        right: null
      };
    } else {
      const split = this.#randomInt(this.minLeafSize, node.height - this.minLeafSize);
      node.left = {
        column: node.column,
        row: node.row,
        width: node.width,
        height: split,
        left: null,
        right: null
      };
      node.right = {
        column: node.column,
        row: node.row + split,
        width: node.width,
        height: node.height - split,
        left: null,
        right: null
      };
    }

    this.#split(node.left, depth + 1);
    this.#split(node.right, depth + 1);
  }

  #carveTree(node) {
    if (!node.left || !node.right) return this.#carveRoom(node);

    const leftCenter = this.#carveTree(node.left);
    const rightCenter = this.#carveTree(node.right);
    this.#carveCorridor(leftCenter, rightCenter);
    return this.random() < 0.5 ? leftCenter : rightCenter;
  }

  #carveRoom(leaf) {
    const maximumWidth = Math.max(this.minRoomSize, leaf.width - 2);
    const maximumHeight = Math.max(this.minRoomSize, leaf.height - 2);
    const roomWidth = this.#randomInt(this.minRoomSize, maximumWidth);
    const roomHeight = this.#randomInt(this.minRoomSize, maximumHeight);
    const roomColumn = this.#randomInt(
      leaf.column + 1,
      leaf.column + leaf.width - roomWidth - 1
    );
    const roomRow = this.#randomInt(
      leaf.row + 1,
      leaf.row + leaf.height - roomHeight - 1
    );

    const room = {
      column: roomColumn,
      row: roomRow,
      width: roomWidth,
      height: roomHeight,
      centerColumn: roomColumn + Math.floor(roomWidth / 2),
      centerRow: roomRow + Math.floor(roomHeight / 2)
    };

    for (let row = room.row; row < room.row + room.height; row += 1) {
      for (let column = room.column; column < room.column + room.width; column += 1) {
        this.#setFloor(column, row);
      }
    }

    this.rooms.push(room);
    return { column: room.centerColumn, row: room.centerRow };
  }

  #carveCorridor(start, end) {
    const corridorWidth = this.random() < 0.24 ? 2 : 1;
    if (this.random() < 0.5) {
      this.#carveHorizontal(start.column, end.column, start.row, corridorWidth);
      this.#carveVertical(start.row, end.row, end.column, corridorWidth);
    } else {
      this.#carveVertical(start.row, end.row, start.column, corridorWidth);
      this.#carveHorizontal(start.column, end.column, end.row, corridorWidth);
    }
  }

  #carveHorizontal(startColumn, endColumn, row, width) {
    const minimum = Math.min(startColumn, endColumn);
    const maximum = Math.max(startColumn, endColumn);
    for (let column = minimum; column <= maximum; column += 1) {
      for (let offset = 0; offset < width; offset += 1) this.#setFloor(column, row + offset);
    }
  }

  #carveVertical(startRow, endRow, column, width) {
    const minimum = Math.min(startRow, endRow);
    const maximum = Math.max(startRow, endRow);
    for (let row = minimum; row <= maximum; row += 1) {
      for (let offset = 0; offset < width; offset += 1) this.#setFloor(column + offset, row);
    }
  }

  #setFloor(column, row) {
    if (column <= 0 || row <= 0 || column >= this.width - 1 || row >= this.height - 1) return;
    this.grid[row][column] = CELL_FLOOR;
  }

  #sealOuterBorder() {
    for (let column = 0; column < this.width; column += 1) {
      this.grid[0][column] = CELL_WALL;
      this.grid[this.height - 1][column] = CELL_WALL;
    }
    for (let row = 0; row < this.height; row += 1) {
      this.grid[row][0] = CELL_WALL;
      this.grid[row][this.width - 1] = CELL_WALL;
    }
  }

  #chooseSpawn() {
    const roomIndex = this.#randomInt(0, this.rooms.length - 1);
    const room = this.rooms[roomIndex];
    const minimumColumn = room.column + Math.min(1, room.width - 1);
    const maximumColumn = room.column + room.width - 1 - Math.min(1, room.width - 1);
    const minimumRow = room.row + Math.min(1, room.height - 1);
    const maximumRow = room.row + room.height - 1 - Math.min(1, room.height - 1);

    this.spawnCell = Object.freeze({
      column: this.#randomInt(minimumColumn, Math.max(minimumColumn, maximumColumn)),
      row: this.#randomInt(minimumRow, Math.max(minimumRow, maximumRow)),
      roomIndex
    });
  }

  #createExitPortalDescriptor() {
    const nodeCount = this.width * this.height;
    const distances = new Int16Array(nodeCount);
    distances.fill(-1);
    const queue = new Int32Array(nodeCount);
    const startIndex = this.spawnCell.row * this.width + this.spawnCell.column;
    distances[startIndex] = 0;
    queue[0] = startIndex;
    let queueHead = 0;
    let queueTail = 1;

    while (queueHead < queueTail) {
      const cellIndex = queue[queueHead];
      queueHead += 1;
      const column = cellIndex % this.width;
      const row = Math.floor(cellIndex / this.width);
      const nextDistance = distances[cellIndex] + 1;
      for (const direction of CARDINAL_DIRECTIONS) {
        const nextColumn = column + direction.column;
        const nextRow = row + direction.row;
        if (!this.isFloorCell(nextColumn, nextRow)) continue;
        const nextIndex = nextRow * this.width + nextColumn;
        if (distances[nextIndex] >= 0) continue;
        distances[nextIndex] = nextDistance;
        queue[queueTail] = nextIndex;
        queueTail += 1;
      }
    }

    let selectedRoomIndex = this.spawnCell.roomIndex;
    let selectedDistance = -1;
    let selectedTieBreaker = -1;
    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      if (this.rooms.length > 1 && roomIndex === this.spawnCell.roomIndex) continue;
      const room = this.rooms[roomIndex];
      const cellIndex = room.centerRow * this.width + room.centerColumn;
      const distance = distances[cellIndex];
      if (distance < 0) continue;
      const tieBreaker = mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0x85ebca6b));
      if (
        distance > selectedDistance ||
        (distance === selectedDistance && tieBreaker > selectedTieBreaker)
      ) {
        selectedRoomIndex = roomIndex;
        selectedDistance = distance;
        selectedTieBreaker = tieBreaker;
      }
    }

    if (this.isBossEncounter) this.#expandRoomToMinimum(selectedRoomIndex, 6);
    const room = this.rooms[selectedRoomIndex];
    const portalCandidates = [
      { column: room.column + 1, row: room.row + 1 },
      { column: room.column + room.width - 2, row: room.row + 1 },
      { column: room.column + room.width - 2, row: room.row + room.height - 2 },
      { column: room.column + 1, row: room.row + room.height - 2 }
    ];
    portalCandidates.sort((first, second) => {
      const firstDistance = Math.abs(first.column - this.spawnCell.column) +
        Math.abs(first.row - this.spawnCell.row);
      const secondDistance = Math.abs(second.column - this.spawnCell.column) +
        Math.abs(second.row - this.spawnCell.row);
      return secondDistance - firstDistance;
    });
    const portalCell = portalCandidates[0];
    const world = this.cellToWorld(portalCell.column, portalCell.row);
    this.exitPortal = Object.freeze({
      roomIndex: selectedRoomIndex,
      column: portalCell.column,
      row: portalCell.row,
      distanceFromSpawnCells: Math.max(0, selectedDistance),
      position: new THREE.Vector3(world.x, this.doorFloorTop + 0.04, world.z)
    });
    if (this.isBossEncounter) this.#setBossRoomDescriptor(selectedRoomIndex);
  }

  #createBossChestDescriptor() {
    if (!this.isBossEncounter || !this.bossRoom || !this.exitPortal) {
      this.bossChest = null;
      return;
    }
    const towardCenter = this.bossRoom.position.clone()
      .sub(this.exitPortal.position)
      .setY(0);
    if (towardCenter.lengthSq() <= 1e-8) towardCenter.set(0, 0, 1);
    towardCenter.normalize();
    const position = this.exitPortal.position.clone()
      .addScaledVector(towardCenter, 1.55);
    position.y = this.doorFloorTop;
    this.bossChest = {
      id: 'boss-ash-heart-chest',
      roomIndex: this.bossRoom.roomIndex,
      position,
      yaw: Math.atan2(towardCenter.x, towardCenter.z),
      itemId: ASH_HEART_ITEM_ID,
      isBossChest: true,
      revealed: false,
      revealProgress: 0,
      claimed: false,
      opening: false,
      opened: false,
      progress: 0
    };
  }

  #expandRoomToMinimum(roomIndex, minimumSize) {
    const room = this.rooms[roomIndex];
    if (!room) return null;
    const targetWidth = Math.min(this.width - 2, Math.max(room.width, minimumSize));
    const targetHeight = Math.min(this.height - 2, Math.max(room.height, minimumSize));
    const centerColumn = room.centerColumn;
    const centerRow = room.centerRow;
    room.column = THREE.MathUtils.clamp(
      centerColumn - Math.floor(targetWidth / 2),
      1,
      this.width - targetWidth - 1
    );
    room.row = THREE.MathUtils.clamp(
      centerRow - Math.floor(targetHeight / 2),
      1,
      this.height - targetHeight - 1
    );
    room.width = targetWidth;
    room.height = targetHeight;
    room.centerColumn = room.column + Math.floor(room.width / 2);
    room.centerRow = room.row + Math.floor(room.height / 2);
    for (let row = room.row; row < room.row + room.height; row += 1) {
      for (let column = room.column; column < room.column + room.width; column += 1) {
        this.#setFloor(column, row);
      }
    }
    return room;
  }

  #createRoomTorchDescriptors() {
    this.roomTorches = [];
    if (this.isBossEncounter && this.bossRoom) {
      const room = this.rooms[this.bossRoom.roomIndex];
      const cells = [
        { column: room.column + 1, row: room.row + 1 },
        { column: room.column + 1, row: room.row + room.height - 2 }
      ];
      for (let index = 0; index < cells.length; index += 1) {
        const cell = cells[index];
        const world = this.cellToWorld(cell.column, cell.row);
        this.roomTorches.push(Object.freeze({
          roomIndex: this.bossRoom.roomIndex,
          column: cell.column,
          row: cell.row,
          position: new THREE.Vector3(world.x, 0.86, world.z),
          color: this.biome.torch.color,
          intensity: this.biome.torch.intensity,
          distance: this.biome.torch.distance,
          decay: this.biome.torch.decay,
          phase: index * Math.PI
        }));
      }
      return;
    }
    const chestRooms = new Set(this.chests.map((chest) => chest.roomIndex));
    for (let index = 0; index < this.rooms.length; index += 1) {
      if (
        this.rooms.length > 1 &&
        index === this.exitPortal?.roomIndex
      ) continue;
      if (!this.isTreasureEncounter && chestRooms.has(index)) continue;
      const room = this.rooms[index];
      const world = this.cellToWorld(room.centerColumn, room.centerRow);
      const phaseBits = (this.seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0;
      this.roomTorches.push(Object.freeze({
        roomIndex: index,
        column: room.centerColumn,
        row: room.centerRow,
        position: new THREE.Vector3(world.x, 0.86, world.z),
        color: this.biome.torch.color,
        intensity: this.biome.torch.intensity,
        distance: this.biome.torch.distance,
        decay: this.biome.torch.decay,
        phase: (phaseBits / 4294967296) * Math.PI * 2
      }));
    }
  }

  #createChestDescriptors() {
    this.chests = [];
    if (this.isBossEncounter || this.isRestEncounter) return;
    if (this.isTreasureEncounter) {
      const room = this.rooms[0];
      const placements = [
        { column: room.centerColumn - 2, row: room.centerRow, yaw: HALF_PI },
        { column: room.centerColumn + 2, row: room.centerRow, yaw: -HALF_PI }
      ];
      for (let index = 0; index < placements.length; index += 1) {
        const placement = placements[index];
        const world = this.cellToWorld(placement.column, placement.row);
        const lootBits = mixUint32(this.seed ^ Math.imul(index + 1, 0x165667b1));
        this.chests.push({
          id: index,
          roomIndex: 0,
          column: placement.column,
          row: placement.row,
          position: new THREE.Vector3(world.x, this.doorFloorTop, world.z),
          yaw: placement.yaw,
          itemId: selectWeightedChestLoot(lootBits / 4294967296),
          claimed: false,
          opening: false,
          opened: false,
          progress: 0
        });
      }
      return;
    }
    let candidates = [];
    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      if (roomIndex === this.exitPortal?.roomIndex) continue;
      if (roomIndex === this.spawnCell.roomIndex) continue;
      candidates.push({
        roomIndex,
        score: mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0x27d4eb2d))
      });
    }

    // Çok küçük özel haritalarda yine en az bir sandık üret; çıkış portalının merkezi korunur.
    if (candidates.length === 0) {
      for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
        if (roomIndex === this.exitPortal?.roomIndex) continue;
        candidates.push({
          roomIndex,
          score: mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0x27d4eb2d))
        });
      }
    }

    candidates.sort((first, second) => first.score - second.score);
    const requestedRange = this.maximumChests - this.minimumChests + 1;
    const requestedCount = this.minimumChests + (
      mixUint32(this.seed ^ 0xc2b2ae35) % requestedRange
    );
    const chestCount = Math.min(requestedCount, candidates.length);

    for (let index = 0; index < chestCount; index += 1) {
      const candidate = candidates[index];
      const room = this.rooms[candidate.roomIndex];
      const world = this.cellToWorld(room.centerColumn, room.centerRow);
      const lootBits = mixUint32(candidate.score ^ 0x165667b1);
      const lootRoll = lootBits / 4294967296;
      this.chests.push({
        id: index,
        roomIndex: candidate.roomIndex,
        column: room.centerColumn,
        row: room.centerRow,
        position: new THREE.Vector3(world.x, this.doorFloorTop, world.z),
        yaw: (candidate.score & 1) === 0 ? 0 : HALF_PI,
        itemId: selectWeightedChestLoot(lootRoll),
        claimed: false,
        opening: false,
        opened: false,
        progress: 0
      });
    }
  }

  #createDoorDescriptors() {
    const roomIndexByCell = Array.from(
      { length: this.height },
      () => new Int16Array(this.width).fill(-1)
    );

    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      const room = this.rooms[roomIndex];
      for (let row = room.row; row < room.row + room.height; row += 1) {
        for (let column = room.column; column < room.column + room.width; column += 1) {
          roomIndexByCell[row][column] = roomIndex;
        }
      }
    }
    const bossRoom = this.isBossEncounter
      ? this.rooms[this.exitPortal?.roomIndex]
      : null;
    if (bossRoom) {
      for (let row = bossRoom.row; row < bossRoom.row + bossRoom.height; row += 1) {
        for (let column = bossRoom.column; column < bossRoom.column + bossRoom.width; column += 1) {
          roomIndexByCell[row][column] = this.exitPortal.roomIndex;
        }
      }
    }

    let portalId = 0;
    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      const room = this.rooms[roomIndex];
      for (const side of DOOR_SIDES) {
        const sideLength = side.horizontal ? room.width : room.height;
        let run = [];
        const flushRun = () => {
          // Koridorlar 1-2 hücre genişliğinde. Daha uzun açıklıklar choke point değildir.
          const isBossRoomOpening = this.isBossEncounter &&
            roomIndex === this.exitPortal?.roomIndex;
          if (run.length > 0 && (run.length <= 2 || isBossRoomOpening)) {
            this.#appendDoorPortal(run, roomIndex, side, portalId);
            portalId += 1;
          }
          run = [];
        };

        for (let offset = 0; offset < sideLength; offset += 1) {
          const insideColumn = side.horizontal
            ? room.column + offset
            : room.column + (side.name === 'west' ? 0 : room.width - 1);
          const insideRow = side.horizontal
            ? room.row + (side.name === 'north' ? 0 : room.height - 1)
            : room.row + offset;
          const outsideColumn = insideColumn + side.deltaColumn;
          const outsideRow = insideRow + side.deltaRow;
          const outsideIsCorridor = this.isFloorCell(outsideColumn, outsideRow) &&
            roomIndexByCell[outsideRow][outsideColumn] < 0;

          if (outsideIsCorridor) {
            run.push({ insideColumn, insideRow, outsideColumn, outsideRow });
          } else {
            flushRun();
          }
        }
        flushRun();
      }
    }

    this.doorPortalCount = portalId;
    this.bossGates = this.doors.filter((door) => door.isBossGate);
  }

  #appendDoorPortal(run, roomIndex, side, portalId) {
    let portalX = 0;
    let portalZ = 0;
    const transitionCenters = run.map((transition) => {
      const inside = this.cellToWorld(transition.insideColumn, transition.insideRow);
      const outside = this.cellToWorld(transition.outsideColumn, transition.outsideRow);
      const centerX = (inside.x + outside.x) * 0.5;
      const centerZ = (inside.z + outside.z) * 0.5;
      portalX += centerX;
      portalZ += centerZ;
      return { ...transition, centerX, centerZ };
    });
    portalX /= transitionCenters.length;
    portalZ /= transitionCenters.length;

    const closedYaw = side.horizontal ? 0 : HALF_PI;
    const tangentX = Math.cos(closedYaw);
    const tangentZ = -Math.sin(closedYaw);

    for (let leafIndex = 0; leafIndex < transitionCenters.length; leafIndex += 1) {
      const transition = transitionCenters[leafIndex];
      let hingeDirection;
      if (transitionCenters.length === 2) {
        const runDirection = side.horizontal ? 1 : -1;
        hingeDirection = (leafIndex === 0 ? 1 : -1) * runDirection;
      } else {
        const hingeBits = (
          this.seed ^ Math.imul(portalId + 1, 0x9e3779b1)
        ) >>> 0;
        hingeDirection = (hingeBits & 1) === 0 ? -1 : 1;
      }

      const halfWidth = this.doorWidth * 0.5;
      this.doors.push({
        id: this.doors.length,
        portalId,
        roomIndex,
        side: side.name,
        axis: side.horizontal ? 'x' : 'z',
        insideColumn: transition.insideColumn,
        insideRow: transition.insideRow,
        outsideColumn: transition.outsideColumn,
        outsideRow: transition.outsideRow,
        centerX: transition.centerX,
        centerZ: transition.centerZ,
        triggerX: portalX,
        triggerZ: portalZ,
        closedYaw,
        hingeDirection,
        hingeX: transition.centerX - tangentX * halfWidth * hingeDirection,
        hingeZ: transition.centerZ - tangentZ * halfWidth * hingeDirection,
        width: this.doorWidth,
        progress: 0,
        triggered: false,
        isOpen: false,
        isBossGate: this.isBossEncounter && roomIndex === this.exitPortal?.roomIndex
      });
    }
  }

  #cellIndex(column, row) {
    return row * this.width + column;
  }

  #isPillarPlacementReserved(column, row) {
    if (!this.isFloorCell(column, row)) return true;
    if (column === this.spawnCell.column && row === this.spawnCell.row) return true;
    if (column === this.exitPortal?.column && row === this.exitPortal?.row) return true;
    if (this.chests.some((chest) => chest.column === column && chest.row === row)) return true;
    if (this.roomTorches.some((torch) => torch.column === column && torch.row === row)) return true;

    for (const door of this.doors) {
      const columnDistance = Math.abs(column - door.insideColumn);
      const rowDistance = Math.abs(row - door.insideRow);
      if (columnDistance + rowDistance <= 1) return true;
    }
    return false;
  }

  #createPillarDescriptors() {
    this.pillars = [];
    this.pillarCellKeys.clear();

    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      if (roomIndex === this.exitPortal?.roomIndex) continue;
      const room = this.rooms[roomIndex];
      if (room.width < 4 || room.height < 4) continue;
      const left = room.column + 1;
      const right = room.column + room.width - 2;
      const top = room.row + 1;
      const bottom = room.row + room.height - 2;
      const candidates = [
        { column: left, row: top },
        { column: right, row: top },
        { column: right, row: bottom },
        { column: left, row: bottom }
      ];
      const roomBits = mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0x632be5ab));
      const pairOrder = (roomBits & 1) === 0
        ? [[0, 2], [1, 3]]
        : [[1, 3], [0, 2]];
      const valid = candidates.map((candidate) => (
        !this.#isPillarPlacementReserved(candidate.column, candidate.row)
      ));
      let chosenIndices = [];
      for (const pair of pairOrder) {
        if (pair.every((candidateIndex) => valid[candidateIndex])) {
          chosenIndices = pair;
          break;
        }
      }

      if (chosenIndices.length < 2) {
        const availableIndices = valid
          .map((isValid, candidateIndex) => isValid ? candidateIndex : -1)
          .filter((candidateIndex) => candidateIndex >= 0);
        let bestPair = null;
        let bestDistance = -1;
        for (let first = 0; first < availableIndices.length; first += 1) {
          for (let second = first + 1; second < availableIndices.length; second += 1) {
            const firstCandidate = candidates[availableIndices[first]];
            const secondCandidate = candidates[availableIndices[second]];
            const distance = Math.abs(firstCandidate.column - secondCandidate.column) +
              Math.abs(firstCandidate.row - secondCandidate.row);
            if (distance > bestDistance) {
              bestDistance = distance;
              bestPair = [availableIndices[first], availableIndices[second]];
            }
          }
        }
        chosenIndices = bestPair ?? [];
      }

      const canUseFour = room.width >= 6 && room.height >= 6 && valid.every(Boolean);
      if (canUseFour && (roomBits & 2) !== 0) chosenIndices = [0, 1, 2, 3];
      for (const candidateIndex of chosenIndices) {
        const candidate = candidates[candidateIndex];
        const key = this.#cellIndex(candidate.column, candidate.row);
        if (this.pillarCellKeys.has(key)) continue;
        const world = this.cellToWorld(candidate.column, candidate.row);
        const pillarBits = mixUint32(roomBits ^ Math.imul(candidateIndex + 1, 0x9e3779b1));
        this.pillars.push(Object.freeze({
          id: this.pillars.length,
          roomIndex,
          column: candidate.column,
          row: candidate.row,
          position: new THREE.Vector3(world.x, this.doorFloorTop, world.z),
          radius: 0.44,
          height: this.wallHeight,
          yaw: (pillarBits / 4294967296) * Math.PI * 2,
          scale: 0.94 + ((pillarBits >>> 24) / 255) * 0.12
        }));
        this.pillarCellKeys.add(key);
      }
    }
  }

  #createDummyDescriptors() {
    this.dummySpawns.length = 0;
    if (this.isSafeEncounter || this.isBossEncounter) return;
    const candidates = [];
    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      if (roomIndex === this.spawnCell.roomIndex) continue;
      if (roomIndex === this.exitPortal?.roomIndex) continue;
      const score = mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0x51ed270b));
      candidates.push({
        roomIndex,
        score,
        roll: score / 4294967296
      });
    }
    candidates.sort((first, second) => first.score - second.score);

    const selected = candidates
      .filter((candidate) => candidate.roll < this.dummyRoomChance)
      .slice(0, this.maximumDummies);
    const selectedRooms = new Set(selected.map((candidate) => candidate.roomIndex));
    const requiredCount = Math.min(this.minimumDummies, candidates.length, this.maximumDummies);
    for (const candidate of candidates) {
      if (selected.length >= requiredCount) break;
      if (selectedRooms.has(candidate.roomIndex)) continue;
      selected.push(candidate);
      selectedRooms.add(candidate.roomIndex);
    }
    selected.sort((first, second) => first.roomIndex - second.roomIndex);

    for (let selectedIndex = 0; selectedIndex < selected.length; selectedIndex += 1) {
      const candidate = selected[selectedIndex];
      const room = this.rooms[candidate.roomIndex];
      const placement = mixUint32(candidate.score ^ 0xa511e9b3);
      const minimumColumn = room.column + Math.min(1, room.width - 1);
      const maximumColumn = room.column + room.width - 1 - Math.min(1, room.width - 1);
      const minimumRow = room.row + Math.min(1, room.height - 1);
      const maximumRow = room.row + room.height - 1 - Math.min(1, room.height - 1);
      const columnSpan = Math.max(1, maximumColumn - minimumColumn + 1);
      const rowSpan = Math.max(1, maximumRow - minimumRow + 1);
      let column = minimumColumn + (placement % columnSpan);
      let row = minimumRow + ((placement >>> 9) % rowSpan);

      if (column === room.centerColumn && row === room.centerRow) {
        if (column < maximumColumn) column += 1;
        else if (column > minimumColumn) column -= 1;
        else if (row < maximumRow) row += 1;
        else if (row > minimumRow) row -= 1;
      }

      if (this.pillarCellKeys.has(this.#cellIndex(column, row))) {
        const candidateCount = columnSpan * rowSpan;
        for (let attempt = 0; attempt < candidateCount; attempt += 1) {
          const candidateOffset = (placement + attempt * 7) % candidateCount;
          const candidateColumn = minimumColumn + (candidateOffset % columnSpan);
          const candidateRow = minimumRow + Math.floor(candidateOffset / columnSpan);
          if (candidateColumn === room.centerColumn && candidateRow === room.centerRow) continue;
          if (this.pillarCellKeys.has(this.#cellIndex(candidateColumn, candidateRow))) continue;
          column = candidateColumn;
          row = candidateRow;
          break;
        }
      }

      const world = this.cellToWorld(column, row);
      const typeRoll = mixUint32(placement ^ 0x8f4d31a7) / 4294967296;
      const type = selectedIndex === 0
        ? 'skeleton'
        : selectedIndex === 1
          ? 'crawler'
          : typeRoll < 0.45
            ? 'crawler'
            : 'skeleton';
      const isCrawler = type === 'crawler';
      this.dummySpawns.push({
        id: this.dummySpawns.length,
        type,
        roomIndex: candidate.roomIndex,
        column,
        row,
        position: new THREE.Vector3(world.x, 0, world.z),
        rotation: ((placement >>> 16) / 65536) * Math.PI * 2,
        radius: isCrawler ? 0.36 : 0.40,
        maxHp: Math.max(1, Math.round((isCrawler ? 65 : 100) * this.enemyHpMultiplier)),
        moveSpeedMultiplier: isCrawler ? 1.35 : 1,
        gaitFrequency: isCrawler ? 15 : 9,
        elite: this.isEliteEncounter,
        eliteGlowColor: this.isEliteEncounter ? 0xd8642a : null
      });
    }
  }

  #collectRenderableCells() {
    for (let row = 0; row < this.height; row += 1) {
      for (let column = 0; column < this.width; column += 1) {
        if (this.grid[row][column] === CELL_FLOOR) {
          this.floorCells.push({ column, row });
        } else if (this.#touchesFloor(column, row)) {
          this.wallCells.push({ column, row });
        }
      }
    }
  }

  #createGroundDecorDescriptors() {
    this.rubbleDecor = [];
    this.boneDecor = [];
    const occupiedCells = new Set(this.pillarCellKeys);
    const reserve = (column, row) => occupiedCells.add(this.#cellIndex(column, row));
    reserve(this.spawnCell.column, this.spawnCell.row);
    if (this.exitPortal) reserve(this.exitPortal.column, this.exitPortal.row);
    for (const chest of this.chests) reserve(chest.column, chest.row);
    for (const torch of this.roomTorches) reserve(torch.column, torch.row);
    for (const enemy of this.dummySpawns) reserve(enemy.column, enemy.row);
    for (const door of this.doors) {
      reserve(door.insideColumn, door.insideRow);
      reserve(door.outsideColumn, door.outsideRow);
    }

    const roomCellKeys = new Set();
    for (let roomIndex = 0; roomIndex < this.rooms.length; roomIndex += 1) {
      const room = this.rooms[roomIndex];
      if (roomIndex === this.exitPortal?.roomIndex) {
        for (let row = room.row; row < room.row + room.height; row += 1) {
          for (let column = room.column; column < room.column + room.width; column += 1) {
            roomCellKeys.add(this.#cellIndex(column, row));
          }
        }
        continue;
      }
      const candidates = [];
      for (let row = room.row; row < room.row + room.height; row += 1) {
        for (let column = room.column; column < room.column + room.width; column += 1) {
          const key = this.#cellIndex(column, row);
          roomCellKeys.add(key);
          if (occupiedCells.has(key)) continue;
          const score = mixUint32(
            this.seed ^ Math.imul(key + 1, 0x27d4eb2d) ^ Math.imul(roomIndex + 1, 0x165667b1)
          );
          candidates.push({ column, row, key, score });
        }
      }
      candidates.sort((first, second) => first.score - second.score);
      const roomBits = mixUint32(this.seed ^ Math.imul(roomIndex + 1, 0xd3a2646c));
      const pileCount = Math.min(candidates.length, 1 + (roomBits % 3));
      for (let index = 0; index < pileCount; index += 1) {
        const candidate = candidates[index];
        occupiedCells.add(candidate.key);
        if (((candidate.score >>> 9) & 3) === 0) {
          this.#appendBonePile(candidate, roomIndex, candidate.score);
        } else {
          this.#appendRubblePile(candidate, roomIndex, candidate.score);
        }
      }
    }

    const corridorCandidates = this.floorCells
      .filter((cell) => {
        const key = this.#cellIndex(cell.column, cell.row);
        return !roomCellKeys.has(key) &&
          !occupiedCells.has(key) &&
          this.#isWideCorridorCell(cell.column, cell.row, roomCellKeys);
      })
      .map((cell) => ({
        ...cell,
        key: this.#cellIndex(cell.column, cell.row),
        score: mixUint32(
          this.seed ^ Math.imul(this.#cellIndex(cell.column, cell.row) + 1, 0x94d049bb)
        )
      }))
      .sort((first, second) => first.score - second.score);
    const corridorPileCount = Math.min(corridorCandidates.length, Math.max(1, Math.ceil(this.rooms.length * 0.5)));
    for (let index = 0; index < corridorPileCount; index += 1) {
      const candidate = corridorCandidates[index];
      occupiedCells.add(candidate.key);
      if ((candidate.score & 3) === 0) {
        this.#appendBonePile(candidate, -1, candidate.score);
      } else {
        this.#appendRubblePile(candidate, -1, candidate.score);
      }
    }
  }

  #isWideCorridorCell(column, row, roomCellKeys) {
    for (const columnOffset of [-1, 0]) {
      for (const rowOffset of [-1, 0]) {
        let floorCount = 0;
        let corridorCount = 0;
        for (let localRow = 0; localRow <= 1; localRow += 1) {
          for (let localColumn = 0; localColumn <= 1; localColumn += 1) {
            const candidateColumn = column + columnOffset + localColumn;
            const candidateRow = row + rowOffset + localRow;
            if (this.isFloorCell(candidateColumn, candidateRow)) floorCount += 1;
            if (!roomCellKeys.has(this.#cellIndex(candidateColumn, candidateRow))) {
              corridorCount += 1;
            }
          }
        }
        if (floorCount === 4 && corridorCount >= 3) return true;
      }
    }
    return false;
  }

  #appendRubblePile(cell, roomIndex, seedBits) {
    const world = this.cellToWorld(cell.column, cell.row);
    const pieceCount = 2 + (seedBits & 1);
    for (let pieceIndex = 0; pieceIndex < pieceCount; pieceIndex += 1) {
      const bits = mixUint32(seedBits ^ Math.imul(pieceIndex + 1, 0x9e3779b1));
      const offsetX = (((bits & 0xff) / 255) - 0.5) * 0.62;
      const offsetZ = ((((bits >>> 8) & 0xff) / 255) - 0.5) * 0.62;
      this.rubbleDecor.push(Object.freeze({
        id: this.rubbleDecor.length,
        roomIndex,
        column: cell.column,
        row: cell.row,
        position: new THREE.Vector3(world.x + offsetX, this.doorFloorTop + 0.11, world.z + offsetZ),
        yaw: ((bits >>> 16) / 65536) * Math.PI * 2,
        scaleX: 0.72 + ((bits >>> 24) / 255) * 0.72,
        scaleY: 0.44 + ((bits >>> 4) & 0xff) / 255 * 0.44,
        scaleZ: 0.68 + ((bits >>> 12) & 0xff) / 255 * 0.68
      }));
    }
  }

  #appendBonePile(cell, roomIndex, seedBits) {
    const world = this.cellToWorld(cell.column, cell.row);
    const pieceCount = 2 + ((seedBits >>> 2) & 1);
    for (let pieceIndex = 0; pieceIndex < pieceCount; pieceIndex += 1) {
      const bits = mixUint32(seedBits ^ Math.imul(pieceIndex + 1, 0x85ebca6b));
      const offsetX = (((bits & 0xff) / 255) - 0.5) * 0.54;
      const offsetZ = ((((bits >>> 8) & 0xff) / 255) - 0.5) * 0.54;
      this.boneDecor.push(Object.freeze({
        id: this.boneDecor.length,
        roomIndex,
        column: cell.column,
        row: cell.row,
        position: new THREE.Vector3(world.x + offsetX, this.doorFloorTop + 0.065, world.z + offsetZ),
        yaw: ((bits >>> 16) / 65536) * Math.PI * 2,
        roll: ((((bits >>> 3) & 0xff) / 255) - 0.5) * 0.36,
        scale: 0.72 + ((bits >>> 24) / 255) * 0.44
      }));
    }
  }

  #touchesFloor(column, row) {
    for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
      for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
        if (columnOffset === 0 && rowOffset === 0) continue;
        const neighbourColumn = column + columnOffset;
        const neighbourRow = row + rowOffset;
        if (
          neighbourColumn >= 0 && neighbourRow >= 0 &&
          neighbourColumn < this.width && neighbourRow < this.height &&
          this.grid[neighbourRow][neighbourColumn] === CELL_FLOOR
        ) return true;
      }
    }
    return false;
  }

  #buildGeometry() {
    const floorTop = this.doorFloorTop;
    const floorGroup = this.#createInstancedInkBoxes(this.floorCells, {
      name: 'instanced-dungeon-floors',
      size: new THREE.Vector3(this.cellSize * 0.965, this.floorHeight, this.cellSize * 0.965),
      y: floorTop - this.floorHeight * 0.5,
      outlineScale: new THREE.Vector3(1.018, 1.045, 1.018),
      edgeScale: new THREE.Vector3(1.002, 1.018, 1.002),
      baseColor: new THREE.Color(this.biome.palette.floor),
      hueVariation: 0.012,
      lightnessVariation: 0.035,
      roughness: 0.98,
      metalness: 0.02
    });

    const wallGroup = this.#createInstancedInkBoxes(this.wallCells, {
      name: 'instanced-dungeon-walls',
      size: new THREE.Vector3(this.cellSize * 0.985, this.wallHeight, this.cellSize * 0.985),
      y: floorTop + this.wallHeight * 0.5,
      outlineScale: new THREE.Vector3(1.018, 1.012, 1.018),
      edgeScale: new THREE.Vector3(1.002, 1.003, 1.002),
      baseColor: new THREE.Color(this.biome.palette.wall),
      hueVariation: 0.025,
      lightnessVariation: 0.055,
      roughness: 0.94,
      metalness: 0.035,
      dynamicOpacity: true
    });

    const torchVisuals = this.#createRoomTorchVisuals(floorTop);
    const environmentDecorVisuals = this.#createEnvironmentDecorVisuals();
    const doorVisuals = this.#createDoorVisuals();
    const bossGateVisuals = this.#createBossGateVisuals();
    const chestVisuals = this.#createChestVisuals();
    const bossChestVisual = this.#createBossChestVisual();
    const exitPortalVisual = this.#createExitPortalVisual();
    this.object3d.add(
      floorGroup,
      wallGroup,
      environmentDecorVisuals,
      torchVisuals,
      doorVisuals,
      bossGateVisuals,
      chestVisuals,
      bossChestVisual,
      exitPortalVisual
    );
  }

  #createRoomTorchVisuals(floorTop) {
    const count = this.roomTorches.length;
    const brazierGeometry = new THREE.CylinderGeometry(0.16, 0.23, 0.38, 6, 1, false);
    const flameGeometry = new THREE.OctahedronGeometry(0.16, 0);
    const brazierMaterial = new THREE.MeshStandardMaterial({
      color: this.biome.palette.brazier,
      roughness: 0.86,
      metalness: 0.12,
      flatShading: true
    });
    const flameMaterial = new THREE.MeshStandardMaterial({
      color: this.biome.palette.flame,
      emissive: this.biome.palette.flameEmissive,
      emissiveIntensity: 1.35,
      roughness: 1,
      metalness: 0,
      flatShading: true
    });
    const inkMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });

    const brazierSurface = new THREE.InstancedMesh(brazierGeometry, brazierMaterial, count);
    const brazierOutline = new THREE.InstancedMesh(brazierGeometry, inkMaterial, count);
    const flameSurface = new THREE.InstancedMesh(flameGeometry, flameMaterial, count);
    const flameOutline = new THREE.InstancedMesh(flameGeometry, inkMaterial, count);
    brazierSurface.name = 'room-torch-braziers';
    brazierOutline.name = 'room-torch-brazier-outlines';
    flameSurface.name = 'room-torch-flames';
    flameOutline.name = 'room-torch-flame-outlines';

    const transform = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const position = this.roomTorches[index].position;

      transform.position.set(position.x, floorTop + 0.19, position.z);
      transform.rotation.set(0, index * 1.17, 0);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      brazierSurface.setMatrixAt(index, transform.matrix);
      transform.scale.set(1.09, 1.08, 1.09);
      transform.updateMatrix();
      brazierOutline.setMatrixAt(index, transform.matrix);

      transform.position.y = floorTop + 0.60;
      transform.rotation.set(0, index * 0.73, 0.12);
      transform.scale.set(0.74, 1.52, 0.74);
      transform.updateMatrix();
      flameSurface.setMatrixAt(index, transform.matrix);
      transform.scale.multiplyScalar(1.12);
      transform.updateMatrix();
      flameOutline.setMatrixAt(index, transform.matrix);
    }

    for (const mesh of [brazierSurface, brazierOutline, flameSurface, flameOutline]) {
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }

    brazierOutline.renderOrder = 0;
    brazierSurface.renderOrder = 1;
    flameOutline.renderOrder = 2;
    flameSurface.renderOrder = 3;

    const group = new THREE.Group();
    group.name = 'room-center-torch-visuals';
    group.add(brazierOutline, brazierSurface, flameOutline, flameSurface);
    return group;
  }

  #createEnvironmentDecorVisuals() {
    const group = new THREE.Group();
    group.name = 'instanced-procedural-environment-decor';
    this.environmentDecorMeshes.length = 0;

    const pillarGroup = this.#createInstancedDecorArchetype(this.pillars, {
      name: 'stone-pillars',
      geometry: () => new THREE.CylinderGeometry(1, 0.84, 1, 6, 1, false),
      color: this.biome.palette.pillar,
      roughness: 0.97,
      metalness: 0.01,
      outlineScale: new THREE.Vector3(1.08, 1.015, 1.08),
      writeTransform: (transform, descriptor) => {
        transform.position.set(
          descriptor.position.x,
          descriptor.position.y + descriptor.height * 0.5,
          descriptor.position.z
        );
        transform.rotation.set(0, descriptor.yaw, 0);
        transform.scale.set(
          descriptor.radius * descriptor.scale,
          descriptor.height,
          descriptor.radius * descriptor.scale
        );
      }
    });

    const rubbleGroup = this.#createInstancedDecorArchetype(this.rubbleDecor, {
      name: 'floor-rubble',
      geometry: () => new THREE.DodecahedronGeometry(0.18, 0),
      color: this.biome.palette.rubble,
      roughness: 0.99,
      metalness: 0,
      outlineScale: new THREE.Vector3(1.12, 1.12, 1.12),
      writeTransform: (transform, descriptor) => {
        transform.position.copy(descriptor.position);
        transform.rotation.set(0.18, descriptor.yaw, -0.12);
        transform.scale.set(descriptor.scaleX, descriptor.scaleY, descriptor.scaleZ);
      }
    });

    const boneGroup = this.#createInstancedDecorArchetype(this.boneDecor, {
      name: 'bone-piles',
      geometry: () => new THREE.BoxGeometry(0.12, 0.10, 0.46, 1, 1, 1),
      color: this.biome.palette.bone,
      roughness: 0.98,
      metalness: 0,
      outlineScale: new THREE.Vector3(1.16, 1.16, 1.08),
      writeTransform: (transform, descriptor) => {
        transform.position.copy(descriptor.position);
        transform.rotation.set(descriptor.roll, descriptor.yaw, descriptor.roll * 0.45);
        transform.scale.setScalar(descriptor.scale);
      }
    });

    group.add(pillarGroup, rubbleGroup, boneGroup);
    return group;
  }

  #createInstancedDecorArchetype(descriptors, specification) {
    const group = new THREE.Group();
    group.name = `instanced-${specification.name}`;
    if (descriptors.length === 0) return group;

    const geometry = specification.geometry();
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: specification.roughness,
      metalness: specification.metalness,
      flatShading: true,
      vertexColors: true
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const surface = new THREE.InstancedMesh(geometry, surfaceMaterial, descriptors.length);
    const outline = new THREE.InstancedMesh(geometry, outlineMaterial, descriptors.length);
    surface.name = `${specification.name}-surface`;
    outline.name = `${specification.name}-ink-outline`;
    surface.renderOrder = 1;
    outline.renderOrder = 0;
    surface.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    outline.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    const transform = this.decorTransform;
    const baseScale = new THREE.Vector3();
    const instanceColor = new THREE.Color(specification.color);
    for (let index = 0; index < descriptors.length; index += 1) {
      const descriptor = descriptors[index];
      specification.writeTransform(transform, descriptor);
      transform.updateMatrix();
      surface.setMatrixAt(index, transform.matrix);
      baseScale.copy(transform.scale);
      transform.scale.multiply(specification.outlineScale);
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);
      transform.scale.copy(baseScale);

      const colorBits = mixUint32(this.seed ^ Math.imul(index + 1, 0x7f4a7c15));
      instanceColor.setHex(specification.color);
      instanceColor.offsetHSL(
        ((((colorBits >>> 8) & 0xff) / 255) - 0.5) * 0.014,
        0,
        ((((colorBits >>> 16) & 0xff) / 255) - 0.5) * 0.055
      );
      surface.setColorAt(index, instanceColor);
    }

    for (const mesh of [surface, outline]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.frustumCulled = true;
      this.environmentDecorMeshes.push(mesh);
    }
    if (surface.instanceColor) surface.instanceColor.needsUpdate = true;
    group.add(outline, surface);
    return group;
  }

  #createExitPortalVisual() {
    const group = new THREE.Group();
    group.name = 'safe-extraction-exit-portal';
    if (!this.exitPortal) return group;
    group.position.copy(this.exitPortal.position);

    const discGeometry = new THREE.CylinderGeometry(0.74, 0.80, 0.08, 16, 1, false);
    const discMaterial = new THREE.MeshStandardMaterial({
      color: 0x8da7c8,
      emissive: 0x5879aa,
      emissiveIntensity: 1.28,
      roughness: 0.58,
      metalness: 0.16,
      flatShading: true,
      transparent: true,
      opacity: 0.76,
      depthWrite: false
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: 0x080b12,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.84,
      toneMapped: false
    });
    const surface = new THREE.Mesh(discGeometry, discMaterial);
    const outline = new THREE.Mesh(discGeometry, outlineMaterial);
    surface.name = 'exit-portal-emissive-disc';
    outline.name = 'exit-portal-ink-outline';
    surface.renderOrder = 4;
    outline.renderOrder = 3;
    outline.scale.set(1.075, 1.18, 1.075);

    const spinnerPivot = new THREE.Group();
    spinnerPivot.name = 'exit-portal-rotating-vortex';
    spinnerPivot.position.y = 0.065;
    const spinnerGeometry = new THREE.RingGeometry(
      0.27,
      0.58,
      16,
      1,
      0,
      Math.PI * 1.58
    );
    const spinnerMaterial = new THREE.MeshBasicMaterial({
      color: 0xc9ddf4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      toneMapped: false
    });
    const spinner = new THREE.Mesh(spinnerGeometry, spinnerMaterial);
    spinner.name = 'exit-portal-broken-light-ring';
    spinner.rotation.x = -HALF_PI;
    spinner.renderOrder = 5;
    spinnerPivot.add(spinner);

    const light = new THREE.PointLight(0xa9caff, 18.0, 4.6, 2.0);
    light.name = 'exit-portal-pale-point-light';
    light.position.y = 0.46;
    light.castShadow = false;
    light.userData.baseIntensity = 18.0;

    group.add(outline, surface, spinnerPivot, light);
    this.exitPortalObject3d = group;
    this.exitPortalSpinner = spinnerPivot;
    this.exitPortalSurface = surface;
    this.exitPortalOutline = outline;
    this.exitPortalSpinnerSurface = spinner;
    this.exitPortalLight = light;
    this.setExitPortalActive(this.exitPortalActive);
    return group;
  }

  #createBossGateVisuals() {
    const group = new THREE.Group();
    group.name = 'boss-room-red-lock-barriers';
    this.bossGateObject3d = group;
    this.bossGateLights.length = 0;
    if (this.bossGates.length === 0) {
      group.visible = false;
      return group;
    }

    const barsPerGate = 7;
    const count = this.bossGates.length * barsPerGate;
    const geometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      color: 0x7d1118,
      emissive: 0xff1724,
      emissiveIntensity: 2.15,
      roughness: 0.42,
      metalness: 0.58,
      flatShading: true
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xff2638,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const surface = new THREE.InstancedMesh(geometry, surfaceMaterial, count);
    const glow = new THREE.InstancedMesh(geometry.clone(), glowMaterial, count);
    surface.name = 'boss-gate-emissive-bars';
    glow.name = 'boss-gate-additive-glow';
    surface.renderOrder = 5;
    glow.renderOrder = 6;
    surface.frustumCulled = false;
    glow.frustumCulled = false;
    const transform = new THREE.Object3D();
    let instanceIndex = 0;

    for (const gate of this.bossGates) {
      const tangentX = Math.cos(gate.closedYaw);
      const tangentZ = -Math.sin(gate.closedYaw);
      for (let barIndex = 0; barIndex < 5; barIndex += 1) {
        const offset = THREE.MathUtils.lerp(-0.43, 0.43, barIndex / 4) * gate.width;
        transform.position.set(
          gate.centerX + tangentX * offset,
          this.doorFloorTop + this.doorHeight * 0.5,
          gate.centerZ + tangentZ * offset
        );
        transform.rotation.set(0, gate.closedYaw, 0);
        transform.scale.set(0.075, this.doorHeight, this.doorThickness * 0.72);
        transform.updateMatrix();
        surface.setMatrixAt(instanceIndex, transform.matrix);
        transform.scale.multiplyScalar(1.30);
        transform.updateMatrix();
        glow.setMatrixAt(instanceIndex, transform.matrix);
        instanceIndex += 1;
      }
      for (let railIndex = 0; railIndex < 2; railIndex += 1) {
        transform.position.set(
          gate.centerX,
          this.doorFloorTop + this.doorHeight * (railIndex === 0 ? 0.32 : 0.70),
          gate.centerZ
        );
        transform.rotation.set(0, gate.closedYaw, 0);
        transform.scale.set(gate.width, 0.09, this.doorThickness * 0.78);
        transform.updateMatrix();
        surface.setMatrixAt(instanceIndex, transform.matrix);
        transform.scale.multiplyScalar(1.24);
        transform.updateMatrix();
        glow.setMatrixAt(instanceIndex, transform.matrix);
        instanceIndex += 1;
      }

      const light = new THREE.PointLight(0xff1625, 7.0, 3.4, 2.0);
      light.name = `boss-gate-red-light-${gate.id}`;
      light.position.set(gate.centerX, this.doorFloorTop + 1.2, gate.centerZ);
      light.castShadow = false;
      group.add(light);
      this.bossGateLights.push(light);
    }
    surface.instanceMatrix.needsUpdate = true;
    glow.instanceMatrix.needsUpdate = true;
    group.add(surface, glow);
    group.visible = false;
    return group;
  }

  #createChestVisuals() {
    const group = new THREE.Group();
    group.name = 'instanced-procedural-loot-chests';
    const count = this.chests.length;
    if (count === 0) return group;

    const boxGeometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
    const woodMaterial = new THREE.MeshStandardMaterial({
      color: 0x493024,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true
    });
    const ironMaterial = new THREE.MeshStandardMaterial({
      color: 0x4c4a4b,
      roughness: 0.55,
      metalness: 0.72,
      flatShading: true
    });
    const inkMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });

    const baseSurface = new THREE.InstancedMesh(boxGeometry, woodMaterial, count);
    const baseOutline = new THREE.InstancedMesh(boxGeometry, inkMaterial, count);
    const lidSurface = new THREE.InstancedMesh(boxGeometry, woodMaterial, count);
    const lidOutline = new THREE.InstancedMesh(boxGeometry, inkMaterial, count);
    const locks = new THREE.InstancedMesh(boxGeometry, ironMaterial, count);
    baseSurface.name = 'chest-dark-wood-bases';
    baseOutline.name = 'chest-base-ink-outlines';
    lidSurface.name = 'chest-hinged-dark-wood-lids';
    lidOutline.name = 'chest-lid-ink-outlines';
    locks.name = 'chest-iron-locks';

    for (const mesh of [baseSurface, baseOutline, lidSurface, lidOutline, locks]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
    }
    baseOutline.renderOrder = 0;
    lidOutline.renderOrder = 0;
    baseSurface.renderOrder = 1;
    lidSurface.renderOrder = 1;
    locks.renderOrder = 2;

    this.chestMeshes = { baseSurface, baseOutline, lidSurface, lidOutline, locks };
    this.#writeChestInstanceMatrices();
    group.add(baseOutline, baseSurface, lidOutline, lidSurface, locks);
    return group;
  }

  #createBossChestVisual() {
    const group = new THREE.Group();
    group.name = 'boss-chest-ash-heart-reward';
    if (!this.bossChest) return group;
    group.position.copy(this.bossChest.position);
    group.rotation.y = this.bossChest.yaw;

    const crimsonMaterial = new THREE.MeshStandardMaterial({
      color: 0x651d21,
      emissive: 0x2c0508,
      emissiveIntensity: 0.58,
      roughness: 0.67,
      metalness: 0.36,
      flatShading: true
    });
    const goldMaterial = new THREE.MeshStandardMaterial({
      color: 0xb78035,
      emissive: 0x5b2208,
      emissiveIntensity: 0.82,
      roughness: 0.38,
      metalness: 0.78,
      flatShading: true
    });
    const inkMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const addBox = (name, size, position, material, parent = group, outlineScale = 1.055) => {
      const geometry = new THREE.BoxGeometry(size.x, size.y, size.z, 1, 1, 1);
      const outline = new THREE.Mesh(geometry, inkMaterial);
      const surface = new THREE.Mesh(geometry, material);
      outline.name = `${name}-ink-outline`;
      surface.name = `${name}-surface`;
      outline.position.copy(position);
      surface.position.copy(position);
      outline.scale.setScalar(outlineScale);
      outline.renderOrder = 0;
      surface.renderOrder = 1;
      parent.add(outline, surface);
      return surface;
    };

    addBox(
      'boss-chest-crimson-base',
      new THREE.Vector3(1.58, 0.68, 1.05),
      new THREE.Vector3(0, 0.34, 0),
      crimsonMaterial
    );
    for (const x of [-0.54, 0.54]) {
      addBox(
        'boss-chest-gold-base-band',
        new THREE.Vector3(0.14, 0.74, 1.10),
        new THREE.Vector3(x, 0.37, 0),
        goldMaterial,
        group,
        1.07
      );
    }

    const lidPivot = new THREE.Group();
    lidPivot.name = 'boss-chest-hinged-lid-pivot';
    lidPivot.position.set(0, 0.68, -0.525);
    addBox(
      'boss-chest-crimson-lid',
      new THREE.Vector3(1.64, 0.24, 1.10),
      new THREE.Vector3(0, 0.12, 0.55),
      crimsonMaterial,
      lidPivot
    );
    for (const x of [-0.56, 0.56]) {
      addBox(
        'boss-chest-gold-lid-band',
        new THREE.Vector3(0.14, 0.30, 1.14),
        new THREE.Vector3(x, 0.12, 0.55),
        goldMaterial,
        lidPivot,
        1.07
      );
    }
    addBox(
      'boss-chest-ash-heart-lock',
      new THREE.Vector3(0.34, 0.38, 0.15),
      new THREE.Vector3(0, 0.01, 1.12),
      goldMaterial,
      lidPivot,
      1.08
    );
    group.add(lidPivot);

    const auraMaterial = new THREE.MeshBasicMaterial({
      color: 0xff5a24,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1.08, 28, 1),
      auraMaterial
    );
    aura.name = 'boss-chest-gold-crimson-aura';
    aura.rotation.x = -HALF_PI;
    aura.position.y = 0.035;
    aura.renderOrder = 6;
    const light = new THREE.PointLight(0xff6a2d, 10.5, 4.4, 2.0);
    light.name = 'boss-chest-relic-point-light';
    light.position.set(0, 0.82, 0);
    light.castShadow = false;
    group.add(aura, light);

    group.scale.setScalar(0.12);
    group.visible = false;
    this.bossChestObject3d = group;
    this.bossChestLidPivot = lidPivot;
    this.bossChestAura = aura;
    this.bossChestLight = light;
    return group;
  }

  #writeChestInstanceMatrices() {
    if (!this.chestMeshes) return;
    const { baseSurface, baseOutline, lidSurface, lidOutline, locks } = this.chestMeshes;
    const transform = this.chestTransform;
    const baseWidth = 1.05;
    const baseHeight = 0.50;
    const depth = 0.76;
    const lidHeight = 0.18;
    const lockWidth = 0.20;
    const lockHeight = 0.26;
    const lockDepth = 0.09;

    for (let index = 0; index < this.chests.length; index += 1) {
      const chest = this.chests[index];
      const floorTop = chest.position.y;

      transform.position.set(chest.position.x, floorTop + baseHeight * 0.5, chest.position.z);
      transform.rotation.order = 'YXZ';
      transform.rotation.set(0, chest.yaw, 0);
      transform.scale.set(baseWidth, baseHeight, depth);
      transform.updateMatrix();
      baseSurface.setMatrixAt(index, transform.matrix);
      transform.scale.set(baseWidth + 0.07, baseHeight + 0.07, depth + 0.07);
      transform.updateMatrix();
      baseOutline.setMatrixAt(index, transform.matrix);

      const easedProgress = chest.progress * chest.progress * (3 - 2 * chest.progress);
      const lidAngle = easedProgress * Math.PI * 0.62;
      const localLidZ = -depth * 0.5 + Math.cos(lidAngle) * depth * 0.5;
      const lidOffsetX = Math.sin(chest.yaw) * localLidZ;
      const lidOffsetZ = Math.cos(chest.yaw) * localLidZ;
      transform.position.set(
        chest.position.x + lidOffsetX,
        floorTop + baseHeight + lidHeight * 0.5 + Math.sin(lidAngle) * depth * 0.5,
        chest.position.z + lidOffsetZ
      );
      transform.rotation.set(-lidAngle, chest.yaw, 0, 'YXZ');
      transform.scale.set(baseWidth, lidHeight, depth);
      transform.updateMatrix();
      lidSurface.setMatrixAt(index, transform.matrix);
      transform.scale.set(baseWidth + 0.07, lidHeight + 0.07, depth + 0.07);
      transform.updateMatrix();
      lidOutline.setMatrixAt(index, transform.matrix);

      const localLockZ = depth * 0.5 + lockDepth * 0.5;
      transform.position.set(
        chest.position.x + Math.sin(chest.yaw) * localLockZ,
        floorTop + baseHeight * 0.72,
        chest.position.z + Math.cos(chest.yaw) * localLockZ
      );
      transform.rotation.set(0, chest.yaw, 0, 'YXZ');
      transform.scale.set(lockWidth, lockHeight, lockDepth);
      transform.updateMatrix();
      locks.setMatrixAt(index, transform.matrix);
    }

    for (const mesh of [baseSurface, baseOutline, lidSurface, lidOutline, locks]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  #createDoorVisuals() {
    const group = new THREE.Group();
    group.name = 'instanced-procedural-doors';
    if (this.doors.length === 0) return group;

    const panelGeometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
    const bandGeometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
    const woodMaterial = new THREE.MeshStandardMaterial({
      color: 0x553025,
      roughness: 0.88,
      metalness: 0.10,
      flatShading: true
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      toneMapped: false
    });
    const ironMaterial = new THREE.MeshStandardMaterial({
      color: 0x403437,
      roughness: 0.64,
      metalness: 0.58,
      flatShading: true
    });

    const surface = new THREE.InstancedMesh(panelGeometry, woodMaterial, this.doors.length);
    const outline = new THREE.InstancedMesh(panelGeometry, outlineMaterial, this.doors.length);
    const bands = new THREE.InstancedMesh(bandGeometry, ironMaterial, this.doors.length * 2);
    surface.name = 'door-panels-surface';
    outline.name = 'door-panels-outline';
    bands.name = 'door-iron-bands';
    surface.renderOrder = 1;
    outline.renderOrder = 0;
    bands.renderOrder = 2;

    for (const mesh of [surface, outline, bands]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
    }

    this.doorMeshes = { surface, outline, bands };
    this.#writeDoorInstanceMatrices();
    group.add(outline, surface, bands);
    return group;
  }

  #writeDoorInstanceMatrices() {
    if (!this.doorMeshes) return;
    const { surface, outline, bands } = this.doorMeshes;
    const transform = this.doorTransform;
    const tangent = this.doorTangent;
    const centerY = this.doorFloorTop + this.doorHeight * 0.5;

    for (let index = 0; index < this.doors.length; index += 1) {
      const door = this.doors[index];
      const easedProgress = door.progress * door.progress * (3 - 2 * door.progress);
      const yaw = door.closedYaw + door.hingeDirection * HALF_PI * easedProgress;
      tangent.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const centerX = door.hingeX + tangent.x * door.width * 0.5 * door.hingeDirection;
      const centerZ = door.hingeZ + tangent.z * door.width * 0.5 * door.hingeDirection;

      transform.position.set(centerX, centerY, centerZ);
      transform.rotation.set(0, yaw, 0);
      transform.scale.set(door.width, this.doorHeight, this.doorThickness);
      transform.updateMatrix();
      surface.setMatrixAt(index, transform.matrix);

      transform.scale.set(
        door.width + 0.08,
        this.doorHeight + 0.08,
        this.doorThickness + 0.08
      );
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);

      for (let bandIndex = 0; bandIndex < 2; bandIndex += 1) {
        transform.position.y = centerY + (bandIndex === 0 ? -1 : 1) * this.doorHeight * 0.25;
        transform.scale.set(door.width + 0.04, 0.12, this.doorThickness + 0.07);
        transform.updateMatrix();
        bands.setMatrixAt(index * 2 + bandIndex, transform.matrix);
      }
    }

    surface.instanceMatrix.needsUpdate = true;
    outline.instanceMatrix.needsUpdate = true;
    bands.instanceMatrix.needsUpdate = true;
  }

  #createInstancedInkBoxes(cells, specification) {
    const geometry = new THREE.BoxGeometry(
      specification.size.x,
      specification.size.y,
      specification.size.z,
      1,
      1,
      1
    );
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: specification.roughness,
      metalness: specification.metalness,
      flatShading: true,
      vertexColors: true
    });
    const outlineMaterial = new THREE.MeshBasicMaterial({
      color: PALETTE.ink,
      side: THREE.BackSide,
      depthWrite: true,
      toneMapped: false
    });
    const dynamicOpacity = specification.dynamicOpacity === true;
    const edgeMaterial = dynamicOpacity
      ? new THREE.ShaderMaterial({
          uniforms: THREE.UniformsUtils.merge([
            THREE.UniformsLib.fog,
            { inkColor: { value: new THREE.Color(PALETTE.ink) } }
          ]),
          vertexShader: OCCLUSION_EDGE_VERTEX_SHADER,
          fragmentShader: OCCLUSION_EDGE_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          depthTest: true,
          toneMapped: false,
          fog: true
        })
      : new THREE.LineBasicMaterial({
          color: PALETTE.ink,
          toneMapped: false
        });

    let instanceOpacity = null;
    if (dynamicOpacity) {
      instanceOpacity = new THREE.InstancedBufferAttribute(
        new Float32Array(cells.length).fill(1),
        1
      );
      instanceOpacity.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('instanceOpacity', instanceOpacity);
      enableInstancedOpacity(surfaceMaterial, 'surface');
      enableInstancedOpacity(outlineMaterial, 'outline');
      this.wallOpacityAttribute = instanceOpacity;
    }

    const surface = new THREE.InstancedMesh(geometry, surfaceMaterial, cells.length);
    const outline = new THREE.InstancedMesh(geometry, outlineMaterial, cells.length);
    surface.name = `${specification.name}-surface`;
    outline.name = `${specification.name}-outline`;
    surface.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    outline.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    surface.renderOrder = 1;
    outline.renderOrder = 0;

    const transform = new THREE.Object3D();
    const instanceColor = new THREE.Color();
    for (let index = 0; index < cells.length; index += 1) {
      const world = this.cellToWorld(cells[index].column, cells[index].row);
      transform.position.set(world.x, specification.y, world.z);
      transform.rotation.set(0, 0, 0);
      transform.scale.set(1, 1, 1);
      transform.updateMatrix();
      surface.setMatrixAt(index, transform.matrix);

      transform.scale.copy(specification.outlineScale);
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);

      instanceColor.copy(specification.baseColor);
      instanceColor.offsetHSL(
        (this.random() - 0.5) * specification.hueVariation,
        0,
        (this.random() - 0.5) * specification.lightnessVariation
      );
      surface.setColorAt(index, instanceColor);
    }

    surface.instanceMatrix.needsUpdate = true;
    outline.instanceMatrix.needsUpdate = true;
    if (surface.instanceColor) surface.instanceColor.needsUpdate = true;
    surface.computeBoundingBox();
    surface.computeBoundingSphere();
    outline.computeBoundingBox();
    outline.computeBoundingSphere();

    const edges = this.#createMergedEdges(
      geometry,
      cells,
      specification.y,
      specification.edgeScale,
      edgeMaterial,
      dynamicOpacity
    );
    edges.name = `${specification.name}-edges`;
    edges.renderOrder = 2;

    const group = new THREE.Group();
    group.name = specification.name;
    group.add(outline, surface, edges);
    return group;
  }

  #createMergedEdges(boxGeometry, cells, y, edgeScale, material, dynamicOpacity = false) {
    const sourceEdges = new THREE.EdgesGeometry(boxGeometry, 15);
    const sourcePositions = sourceEdges.getAttribute('position');
    const mergedPositions = new Float32Array(cells.length * sourcePositions.count * 3);
    const mergedOpacities = dynamicOpacity
      ? new Float32Array(cells.length * sourcePositions.count).fill(1)
      : null;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const sourceVertex = new THREE.Vector3();
    let destinationOffset = 0;

    for (const cell of cells) {
      const world = this.cellToWorld(cell.column, cell.row);
      position.set(world.x, y, world.z);
      matrix.compose(position, STATIC_QUATERNION, edgeScale);

      for (let vertexIndex = 0; vertexIndex < sourcePositions.count; vertexIndex += 1) {
        sourceVertex.fromBufferAttribute(sourcePositions, vertexIndex).applyMatrix4(matrix);
        mergedPositions[destinationOffset] = sourceVertex.x;
        mergedPositions[destinationOffset + 1] = sourceVertex.y;
        mergedPositions[destinationOffset + 2] = sourceVertex.z;
        destinationOffset += 3;
      }
    }

    sourceEdges.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(mergedPositions, 3));
    if (mergedOpacities) {
      const edgeOpacity = new THREE.BufferAttribute(mergedOpacities, 1);
      edgeOpacity.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('edgeOpacity', edgeOpacity);
      this.wallEdgeOpacityAttribute = edgeOpacity;
      this.wallEdgeVerticesPerCell = sourcePositions.count;
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return new THREE.LineSegments(geometry, material);
  }

  cellToWorld(column, row) {
    return {
      x: (column - this.width * 0.5 + 0.5) * this.cellSize,
      z: (row - this.height * 0.5 + 0.5) * this.cellSize
    };
  }

  worldToCell(x, z) {
    return {
      column: Math.floor(x / this.cellSize + this.width * 0.5),
      row: Math.floor(z / this.cellSize + this.height * 0.5)
    };
  }

  isFloorCell(column, row) {
    return (
      column >= 0 && row >= 0 &&
      column < this.width && row < this.height &&
      this.grid[row][column] === CELL_FLOOR
    );
  }

  isNavigationCell(column, row) {
    return this.isFloorCell(column, row) &&
      !this.pillarCellKeys.has(this.#cellIndex(column, row));
  }

  getSpawnPosition(y = 0) {
    const world = this.cellToWorld(this.spawnCell.column, this.spawnCell.row);
    return new THREE.Vector3(world.x, y, world.z);
  }

  get floorTop() {
    return this.doorFloorTop;
  }

  getBiomeDescriptor() {
    return this.biome;
  }

  getPillarDescriptors() {
    return this.pillars.map((pillar) => Object.freeze({
      ...pillar,
      position: pillar.position.clone()
    }));
  }

  getGroundDecorDescriptors() {
    return Object.freeze({
      rubble: this.rubbleDecor.map((decor) => Object.freeze({
        ...decor,
        position: decor.position.clone()
      })),
      bones: this.boneDecor.map((decor) => Object.freeze({
        ...decor,
        position: decor.position.clone()
      }))
    });
  }

  getTorchDescriptors() {
    return this.roomTorches.map((torch) => ({
      ...torch,
      position: torch.position.clone()
    }));
  }

  getDummyDescriptors() {
    return this.dummySpawns.map((dummy) => ({
      ...dummy,
      position: dummy.position.clone()
    }));
  }

  getChestDescriptors() {
    return this.chests.map((chest) => Object.freeze({
      id: chest.id,
      roomIndex: chest.roomIndex,
      column: chest.column,
      row: chest.row,
      position: chest.position.clone(),
      yaw: chest.yaw,
      itemId: chest.itemId,
      claimed: chest.claimed,
      opening: chest.opening,
      opened: chest.opened,
      progress: chest.progress
    }));
  }

  getBossChestDescriptor() {
    if (!this.bossChest) return null;
    return Object.freeze({
      id: this.bossChest.id,
      roomIndex: this.bossChest.roomIndex,
      position: this.bossChest.position.clone(),
      yaw: this.bossChest.yaw,
      itemId: this.bossChest.itemId,
      isBossChest: true,
      revealed: this.bossChest.revealed,
      revealProgress: this.bossChest.revealProgress,
      claimed: this.bossChest.claimed,
      opening: this.bossChest.opening,
      opened: this.bossChest.opened,
      progress: this.bossChest.progress
    });
  }

  revealBossChest() {
    if (!this.bossChest) return false;
    if (this.bossChest.revealed) return false;
    this.bossChest.revealed = true;
    this.bossChest.revealProgress = 0;
    if (this.bossChestObject3d) {
      this.bossChestObject3d.visible = true;
      this.bossChestObject3d.scale.setScalar(0.12);
    }
    return true;
  }

  getNearbyClosedChest(position, distance = this.chestInteractionDistance) {
    if (!position) return null;
    const safeDistance = Math.max(0, Number(distance) || 0);
    const maximumDistanceSquared = safeDistance * safeDistance;
    let closestChest = null;
    let closestDistanceSquared = maximumDistanceSquared;

    for (const chest of this.chests) {
      if (chest.claimed) continue;
      const deltaX = position.x - chest.position.x;
      const deltaZ = position.z - chest.position.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      if (distanceSquared > closestDistanceSquared) continue;
      closestChest = chest;
      closestDistanceSquared = distanceSquared;
    }

    const bossChest = this.bossChest;
    if (bossChest?.revealed && !bossChest.claimed) {
      const deltaX = position.x - bossChest.position.x;
      const deltaZ = position.z - bossChest.position.z;
      const distanceSquared = deltaX * deltaX + deltaZ * deltaZ;
      if (distanceSquared <= closestDistanceSquared) {
        closestChest = bossChest;
        closestDistanceSquared = distanceSquared;
      }
    }

    if (!closestChest) return null;
    return Object.freeze({
      id: closestChest.id,
      roomIndex: closestChest.roomIndex,
      itemId: closestChest.itemId,
      isBossChest: closestChest.isBossChest === true,
      distance: Math.sqrt(closestDistanceSquared),
      position: closestChest.position.clone()
    });
  }

  openChest(chestId) {
    const isBossChest = this.bossChest?.id === chestId;
    const chest = isBossChest
      ? this.bossChest
      : this.chests.find((candidate) => candidate.id === chestId);
    if (!chest) {
      return Object.freeze({ success: false, reason: 'CHEST_NOT_FOUND' });
    }
    if (isBossChest && !chest.revealed) {
      return Object.freeze({ success: false, reason: 'BOSS_CHEST_HIDDEN' });
    }
    if (chest.claimed) {
      return Object.freeze({
        success: false,
        reason: 'CHEST_ALREADY_OPENED',
        chestId: chest.id,
        itemId: chest.itemId,
        isBossChest,
        position: chest.position.clone()
      });
    }

    chest.claimed = true;
    chest.opening = true;
    if (!isBossChest) this.openedChestCount += 1;
    return Object.freeze({
      success: true,
      reason: 'CHEST_OPENING',
      chestId: chest.id,
      itemId: chest.itemId,
      isBossChest,
      position: new THREE.Vector3(
        chest.position.x,
        chest.position.y + 0.48,
        chest.position.z
      )
    });
  }

  updateChests(delta) {
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 1 / 15));
    let matricesChanged = false;
    for (const chest of this.chests) {
      if (!chest.opening || chest.opened) continue;
      chest.progress = Math.min(1, chest.progress + safeDelta * this.chestOpenSpeed);
      if (chest.progress >= 1) {
        chest.opened = true;
        chest.opening = false;
      }
      matricesChanged = true;
    }
    if (matricesChanged) this.#writeChestInstanceMatrices();

    const bossChest = this.bossChest;
    if (bossChest?.revealed && this.bossChestObject3d) {
      bossChest.revealProgress = Math.min(
        1,
        bossChest.revealProgress + safeDelta * this.bossChestRevealSpeed
      );
      const revealEase = bossChest.revealProgress * bossChest.revealProgress *
        (3 - 2 * bossChest.revealProgress);
      this.bossChestObject3d.visible = true;
      this.bossChestObject3d.scale.setScalar(THREE.MathUtils.lerp(0.12, 1, revealEase));
      if (this.bossChestAura) {
        this.bossChestAura.rotation.z += safeDelta * 0.82;
        this.bossChestAura.material.opacity = bossChest.opened ? 0.16 : 0.28 + revealEase * 0.18;
      }
      if (this.bossChestLight) {
        this.bossChestLight.intensity = (bossChest.opened ? 5.2 : 10.5) * revealEase;
      }
      if (bossChest.opening && !bossChest.opened) {
        bossChest.progress = Math.min(
          1,
          bossChest.progress + safeDelta * this.chestOpenSpeed * 0.78
        );
        if (bossChest.progress >= 1) {
          bossChest.opened = true;
          bossChest.opening = false;
        }
      }
      const lidEase = bossChest.progress * bossChest.progress *
        (3 - 2 * bossChest.progress);
      if (this.bossChestLidPivot) {
        this.bossChestLidPivot.rotation.x = -lidEase * Math.PI * 0.64;
      }
    }
    return this.openedChestCount;
  }

  getExitPortalDescriptor() {
    if (!this.exitPortal) return null;
    return Object.freeze({
      ...this.exitPortal,
      position: this.exitPortal.position.clone()
    });
  }

  getBossEncounterDescriptor() {
    if (!this.bossRoom) return null;
    return Object.freeze({
      ...this.bossRoom,
      position: this.bossRoom.position.clone(),
      portalPosition: this.exitPortal?.position.clone() ?? null,
      bossChestPosition: this.bossChest?.position.clone() ?? null,
      gateCount: this.bossGates.length
    });
  }

  isPositionInsideBossRoom(position, inset = 0.34) {
    if (!this.bossRoom || !position) return false;
    const x = Number(position.x);
    const z = Number(position.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    const safeInset = Math.max(0, Math.min(this.cellSize * 0.45, Number(inset) || 0));
    return x >= this.bossRoom.minimumX + safeInset &&
      x <= this.bossRoom.maximumX - safeInset &&
      z >= this.bossRoom.minimumZ + safeInset &&
      z <= this.bossRoom.maximumZ - safeInset;
  }

  setBossGatesLocked(locked) {
    const nextLocked = Boolean(locked);
    this.bossGatesLocked = nextLocked;
    if (nextLocked) {
      for (const gate of this.bossGates) {
        gate.triggered = true;
        gate.progress = 1;
        gate.isOpen = true;
      }
      this.#writeDoorInstanceMatrices();
    }
    if (this.bossGateObject3d) this.bossGateObject3d.visible = nextLocked;
    for (const light of this.bossGateLights) light.visible = nextLocked;
    return this.bossGatesLocked;
  }

  setExitPortalActive(active) {
    this.exitPortalActive = Boolean(active);
    const surfaceMaterial = this.exitPortalSurface?.material;
    const spinnerMaterial = this.exitPortalSpinnerSurface?.material;
    if (surfaceMaterial?.color && surfaceMaterial?.emissive) {
      surfaceMaterial.color.setHex(this.exitPortalActive ? 0x8da7c8 : 0x302a32);
      surfaceMaterial.emissive.setHex(this.exitPortalActive ? 0x5879aa : 0x3b0b12);
      surfaceMaterial.emissiveIntensity = this.exitPortalActive ? 1.28 : 0.28;
      surfaceMaterial.opacity = this.exitPortalActive ? 0.76 : 0.40;
    }
    if (spinnerMaterial?.color) {
      spinnerMaterial.color.setHex(this.exitPortalActive ? 0xc9ddf4 : 0x6e2835);
      spinnerMaterial.opacity = this.exitPortalActive ? 0.86 : 0.20;
    }
    if (this.exitPortalLight) {
      this.exitPortalLight.color.setHex(this.exitPortalActive ? 0xa9caff : 0x7a1623);
      this.exitPortalLight.userData.baseIntensity = this.exitPortalActive ? 18.0 : 2.2;
      this.exitPortalLight.intensity = this.exitPortalLight.userData.baseIntensity;
    }
    return this.exitPortalActive;
  }

  isPawnNearExitPortal(position, distance = this.exitPortalInteractionDistance) {
    if (!this.exitPortalActive || !this.exitPortal || !position) return false;
    const safeDistance = Math.max(0, Number(distance) || 0);
    const deltaX = position.x - this.exitPortal.position.x;
    const deltaZ = position.z - this.exitPortal.position.z;
    return deltaX * deltaX + deltaZ * deltaZ <= safeDistance * safeDistance;
  }

  updateExitPortal(delta, elapsed = null) {
    if (!this.exitPortalSpinner || !this.exitPortalLight) return false;
    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 1 / 15));
    this.exitPortalElapsed = Number.isFinite(elapsed)
      ? elapsed
      : this.exitPortalElapsed + safeDelta;
    const speedMultiplier = this.exitPortalActive ? 1 : 0.18;
    this.exitPortalSpinner.rotation.y = (
      this.exitPortalSpinner.rotation.y + safeDelta * this.exitPortalRotationSpeed * speedMultiplier
    ) % (Math.PI * 2);

    const pulseRate = this.exitPortalActive ? 2.8 : 1.15;
    const pulse = Math.sin(this.exitPortalElapsed * pulseRate) * 0.5 + 0.5;
    const surfaceScale = 0.985 + pulse * (this.exitPortalActive ? 0.035 : 0.012);
    this.exitPortalSurface?.scale.set(surfaceScale, 1, surfaceScale);
    this.exitPortalOutline?.scale.set(
      1.075 + pulse * 0.025,
      1.18,
      1.075 + pulse * 0.025
    );
    this.exitPortalLight.intensity = this.exitPortalLight.userData.baseIntensity *
      (0.90 + pulse * 0.16);
    return true;
  }

  updateDoors(pawnPosition, delta) {
    if (this.doors.length === 0) return 0;
    const safeDelta = Math.max(0, Math.min(delta, 1 / 15));
    const openDistanceSquared = this.doorOpenDistance * this.doorOpenDistance;
    let matricesChanged = false;

    for (const door of this.doors) {
      if (!door.triggered) {
        const deltaX = pawnPosition.x - door.triggerX;
        const deltaZ = pawnPosition.z - door.triggerZ;
        if (deltaX * deltaX + deltaZ * deltaZ <= openDistanceSquared) {
          door.triggered = true;
          this.openedDoorCount += 1;
        }
      }

      if (!door.triggered || door.progress >= 1) continue;
      door.progress = Math.min(1, door.progress + safeDelta * this.doorOpenSpeed);
      door.isOpen = door.progress >= 1;
      matricesChanged = true;
    }

    if (matricesChanged) this.#writeDoorInstanceMatrices();
    return this.openedDoorCount;
  }

  getDoorStates() {
    return this.doors.map((door) => Object.freeze({
      id: door.id,
      portalId: door.portalId,
      axis: door.axis,
      centerX: door.centerX,
      centerZ: door.centerZ,
      progress: door.progress,
      triggered: door.triggered,
      isOpen: door.isOpen,
      isBossGate: door.isBossGate
    }));
  }

  updateOcclusion(cameraPosition, pawnPosition, delta) {
    if (!this.wallOpacityAttribute || !this.wallEdgeOpacityAttribute) return 0;

    this.occlusionCheckAccumulator += delta;
    if (this.occlusionCheckAccumulator >= this.occlusionCheckInterval) {
      this.occlusionCheckAccumulator %= this.occlusionCheckInterval;
      this.wallTargetOpacities.fill(1);
      this.occludedWallCount = 0;

      for (let index = 0; index < this.wallCells.length; index += 1) {
        const cell = this.wallCells[index];
        if (this.#segmentIntersectsWall(cameraPosition, pawnPosition, cell.column, cell.row)) {
          this.wallTargetOpacities[index] = this.occlusionTargetOpacity;
          this.occludedWallCount += 1;
        }
      }
    }

    let attributesChanged = false;
    for (let index = 0; index < this.wallCurrentOpacities.length; index += 1) {
      const current = this.wallCurrentOpacities[index];
      const target = this.wallTargetOpacities[index];
      if (Math.abs(target - current) < 0.001) continue;

      const response = target < current ? 14 : 8;
      const blend = 1 - Math.exp(-response * delta);
      let next = current + (target - current) * blend;
      if (Math.abs(target - next) < 0.003) next = target;

      this.wallCurrentOpacities[index] = next;
      this.wallOpacityAttribute.setX(index, next);

      const firstEdgeVertex = index * this.wallEdgeVerticesPerCell;
      const finalEdgeVertex = firstEdgeVertex + this.wallEdgeVerticesPerCell;
      for (let vertex = firstEdgeVertex; vertex < finalEdgeVertex; vertex += 1) {
        this.wallEdgeOpacityAttribute.setX(vertex, next);
      }
      attributesChanged = true;
    }

    if (attributesChanged) {
      this.wallOpacityAttribute.needsUpdate = true;
      this.wallEdgeOpacityAttribute.needsUpdate = true;
    }

    return this.occludedWallCount;
  }

  #segmentIntersectsWall(cameraPosition, pawnPosition, column, row) {
    const startX = pawnPosition.x;
    const startY = pawnPosition.y + 1.05;
    const startZ = pawnPosition.z;
    const directionX = cameraPosition.x - startX;
    const directionY = cameraPosition.y - startY;
    const directionZ = cameraPosition.z - startZ;
    const wallCenterX = (column - this.width * 0.5 + 0.5) * this.cellSize;
    const wallCenterZ = (row - this.height * 0.5 + 0.5) * this.cellSize;
    const horizontalHalfSize = this.cellSize * 0.5 + 0.10;
    const minimumX = wallCenterX - horizontalHalfSize;
    const maximumX = wallCenterX + horizontalHalfSize;
    const minimumY = -0.04;
    const maximumY = minimumY + this.wallHeight;
    const minimumZ = wallCenterZ - horizontalHalfSize;
    const maximumZ = wallCenterZ + horizontalHalfSize;
    let minimumTime = 0;
    let maximumTime = 1;
    let entry;
    let exit;
    let swap;

    if (Math.abs(directionX) < 1e-6) {
      if (startX < minimumX || startX > maximumX) return false;
    } else {
      entry = (minimumX - startX) / directionX;
      exit = (maximumX - startX) / directionX;
      if (entry > exit) {
        swap = entry;
        entry = exit;
        exit = swap;
      }
      minimumTime = Math.max(minimumTime, entry);
      maximumTime = Math.min(maximumTime, exit);
      if (minimumTime > maximumTime) return false;
    }

    if (Math.abs(directionY) < 1e-6) {
      if (startY < minimumY || startY > maximumY) return false;
    } else {
      entry = (minimumY - startY) / directionY;
      exit = (maximumY - startY) / directionY;
      if (entry > exit) {
        swap = entry;
        entry = exit;
        exit = swap;
      }
      minimumTime = Math.max(minimumTime, entry);
      maximumTime = Math.min(maximumTime, exit);
      if (minimumTime > maximumTime) return false;
    }

    if (Math.abs(directionZ) < 1e-6) {
      if (startZ < minimumZ || startZ > maximumZ) return false;
    } else {
      entry = (minimumZ - startZ) / directionZ;
      exit = (maximumZ - startZ) / directionZ;
      if (entry > exit) {
        swap = entry;
        entry = exit;
        exit = swap;
      }
      minimumTime = Math.max(minimumTime, entry);
      maximumTime = Math.min(maximumTime, exit);
      if (minimumTime > maximumTime) return false;
    }

    return maximumTime > 0.01 && minimumTime < 0.995;
  }

  isCircleBlocked(x, z, radius = 0.40) {
    return (
      this.#circleTouchesWall(x, z, radius) ||
      this.#circleTouchesClosedDoor(x, z, radius) ||
      this.#circleTouchesBossGate(x, z, radius) ||
      this.#circleTouchesChest(x, z, radius) ||
      this.#circleTouchesPillar(x, z, radius)
    );
  }

  resolvePawnMovement(previousPosition, currentPosition, radius = 0.28, velocity = null) {
    const proposedX = currentPosition.x;
    const proposedZ = currentPosition.z;
    let collisionMask = 0;

    if (this.isCircleBlocked(proposedX, previousPosition.z, radius)) {
      currentPosition.x = previousPosition.x;
      if (velocity) velocity.x = 0;
      collisionMask |= 1;
    }

    if (this.isCircleBlocked(currentPosition.x, proposedZ, radius)) {
      currentPosition.z = previousPosition.z;
      if (velocity) velocity.z = 0;
      collisionMask |= 2;
    }

    return collisionMask;
  }

  #circleTouchesWall(x, z, radius) {
    const minimumColumn = Math.floor((x - radius) / this.cellSize + this.width * 0.5);
    const maximumColumn = Math.floor((x + radius) / this.cellSize + this.width * 0.5);
    const minimumRow = Math.floor((z - radius) / this.cellSize + this.height * 0.5);
    const maximumRow = Math.floor((z + radius) / this.cellSize + this.height * 0.5);
    const halfCell = this.cellSize * 0.5;

    for (let row = minimumRow; row <= maximumRow; row += 1) {
      for (let column = minimumColumn; column <= maximumColumn; column += 1) {
        if (this.isFloorCell(column, row)) continue;
        if (column < 0 || row < 0 || column >= this.width || row >= this.height) return true;

        const wallCenterX = (column - this.width * 0.5 + 0.5) * this.cellSize;
        const wallCenterZ = (row - this.height * 0.5 + 0.5) * this.cellSize;
        const closestX = THREE.MathUtils.clamp(x, wallCenterX - halfCell, wallCenterX + halfCell);
        const closestZ = THREE.MathUtils.clamp(z, wallCenterZ - halfCell, wallCenterZ + halfCell);
        const deltaX = x - closestX;
        const deltaZ = z - closestZ;
        if (deltaX * deltaX + deltaZ * deltaZ <= radius * radius) return true;
      }
    }

    return false;
  }

  #circleTouchesClosedDoor(x, z, radius) {
    const paddedHalfThickness = this.doorThickness * 0.5 + 0.035;
    for (const door of this.doors) {
      if (door.progress >= this.doorCollisionReleaseProgress) continue;

      const halfX = door.axis === 'x' ? door.width * 0.5 : paddedHalfThickness;
      const halfZ = door.axis === 'z' ? door.width * 0.5 : paddedHalfThickness;
      const closestX = THREE.MathUtils.clamp(x, door.centerX - halfX, door.centerX + halfX);
      const closestZ = THREE.MathUtils.clamp(z, door.centerZ - halfZ, door.centerZ + halfZ);
      const deltaX = x - closestX;
      const deltaZ = z - closestZ;
      if (deltaX * deltaX + deltaZ * deltaZ <= radius * radius) return true;
    }
    return false;
  }

  #circleTouchesBossGate(x, z, radius) {
    if (!this.bossGatesLocked) return false;
    const paddedHalfThickness = this.doorThickness * 0.5 + 0.08;
    for (const gate of this.bossGates) {
      const halfX = gate.axis === 'x' ? gate.width * 0.5 : paddedHalfThickness;
      const halfZ = gate.axis === 'z' ? gate.width * 0.5 : paddedHalfThickness;
      const closestX = THREE.MathUtils.clamp(x, gate.centerX - halfX, gate.centerX + halfX);
      const closestZ = THREE.MathUtils.clamp(z, gate.centerZ - halfZ, gate.centerZ + halfZ);
      const deltaX = x - closestX;
      const deltaZ = z - closestZ;
      if (deltaX * deltaX + deltaZ * deltaZ <= radius * radius) return true;
    }
    return false;
  }

  #circleTouchesChest(x, z, radius) {
    const halfWidth = 1.05 * 0.5;
    const halfDepth = 0.76 * 0.5;
    for (const chest of this.chests) {
      const isQuarterTurn = Math.abs(Math.sin(chest.yaw)) > 0.5;
      const halfX = isQuarterTurn ? halfDepth : halfWidth;
      const halfZ = isQuarterTurn ? halfWidth : halfDepth;
      const closestX = THREE.MathUtils.clamp(
        x,
        chest.position.x - halfX,
        chest.position.x + halfX
      );
      const closestZ = THREE.MathUtils.clamp(
        z,
        chest.position.z - halfZ,
        chest.position.z + halfZ
      );
      const deltaX = x - closestX;
      const deltaZ = z - closestZ;
      if (deltaX * deltaX + deltaZ * deltaZ <= radius * radius) return true;
    }
    const bossChest = this.bossChest;
    if (bossChest?.revealed) {
      const cosine = Math.abs(Math.cos(bossChest.yaw));
      const sine = Math.abs(Math.sin(bossChest.yaw));
      const bossHalfWidth = 1.58 * 0.5;
      const bossHalfDepth = 1.05 * 0.5;
      const halfX = cosine * bossHalfWidth + sine * bossHalfDepth;
      const halfZ = sine * bossHalfWidth + cosine * bossHalfDepth;
      const closestX = THREE.MathUtils.clamp(
        x,
        bossChest.position.x - halfX,
        bossChest.position.x + halfX
      );
      const closestZ = THREE.MathUtils.clamp(
        z,
        bossChest.position.z - halfZ,
        bossChest.position.z + halfZ
      );
      const deltaX = x - closestX;
      const deltaZ = z - closestZ;
      if (deltaX * deltaX + deltaZ * deltaZ <= radius * radius) return true;
    }
    return false;
  }

  #circleTouchesPillar(x, z, radius) {
    for (const pillar of this.pillars) {
      const minimumDistance = radius + pillar.radius * pillar.scale;
      const deltaX = x - pillar.position.x;
      const deltaZ = z - pillar.position.z;
      if (deltaX * deltaX + deltaZ * deltaZ <= minimumDistance * minimumDistance) {
        return true;
      }
    }
    return false;
  }

  get stats() {
    return Object.freeze({
      seed: this.seed,
      encounterType: this.encounterType,
      enemyHpMultiplier: this.enemyHpMultiplier,
      biomeId: this.biome.id,
      biomeName: this.biome.displayName,
      rooms: this.rooms.length,
      floors: this.floorCells.length,
      walls: this.wallCells.length,
      roomTorches: this.roomTorches.length,
      pillars: this.pillars.length,
      rubblePieces: this.rubbleDecor.length,
      bonePieces: this.boneDecor.length,
      chests: this.chests.length,
      openedChests: this.openedChestCount,
      bossChestRevealed: this.bossChest?.revealed === true,
      bossChestOpened: this.bossChest?.opened === true,
      bossChestDrawCalls: this.bossChest ? 15 : 0,
      enemyDummies: this.dummySpawns.length,
      eliteEnemies: this.dummySpawns.filter((enemy) => enemy.elite).length,
      skeletons: this.dummySpawns.filter((enemy) => enemy.type === 'skeleton').length,
      crawlers: this.dummySpawns.filter((enemy) => enemy.type === 'crawler').length,
      doorPortals: this.doorPortalCount,
      doorLeaves: this.doors.length,
      openedDoors: this.openedDoorCount,
      exitPortalRoom: this.exitPortal?.roomIndex ?? -1,
      exitPortalDistanceCells: this.exitPortal?.distanceFromSpawnCells ?? 0,
      exitPortalActive: this.exitPortalActive,
      bossRoomWidth: this.bossRoom?.width ?? 0,
      bossRoomHeight: this.bossRoom?.height ?? 0,
      bossGateLeaves: this.bossGates.length,
      bossGatesLocked: this.bossGatesLocked,
      environmentDecorDrawCalls: this.environmentDecorMeshes.length,
      environmentDrawCalls: (this.doors.length > 0 ? 13 : 10) + 3 +
        (this.chests.length > 0 ? 5 : 0) + (this.bossChest ? 15 : 0) +
        this.environmentDecorMeshes.length,
      occlusionOpacity: this.occlusionTargetOpacity
    });
  }
}
