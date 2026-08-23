import * as THREE from 'three';
import { createInkMesh, PALETTE } from './renderEngine.js';
import { getItemDefinition, ITEM_TYPES } from './items.js';
import { DEFAULT_CLASS_ID, resolveClassDefinition } from './classes.js';

const makeMaterial = (color, roughness = 0.92) => new THREE.MeshStandardMaterial({
  color,
  roughness,
  metalness: 0.02,
  flatShading: true
});

function createAttackSweepGeometry() {
  const innerRadius = 0.48;
  const outerRadius = 1.70;
  const halfAngle = Math.PI / 6;
  const segments = 7;
  const positions = [];

  for (let index = 0; index < segments; index += 1) {
    const firstAngle = -halfAngle + (index / segments) * halfAngle * 2;
    const secondAngle = -halfAngle + ((index + 1) / segments) * halfAngle * 2;
    const firstInner = [Math.sin(firstAngle) * innerRadius, 0, -Math.cos(firstAngle) * innerRadius];
    const firstOuter = [Math.sin(firstAngle) * outerRadius, 0, -Math.cos(firstAngle) * outerRadius];
    const secondInner = [Math.sin(secondAngle) * innerRadius, 0, -Math.cos(secondAngle) * innerRadius];
    const secondOuter = [Math.sin(secondAngle) * outerRadius, 0, -Math.cos(secondAngle) * outerRadius];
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

function createHeavyCleaveArcGeometry(outerRadius = 2.20) {
  const innerRadius = 0.40;
  const halfAngle = Math.PI / 2;
  const segments = 18;
  const positions = [];

  for (let index = 0; index < segments; index += 1) {
    const firstAngle = -halfAngle + (index / segments) * halfAngle * 2;
    const secondAngle = -halfAngle + ((index + 1) / segments) * halfAngle * 2;
    const firstInner = [Math.sin(firstAngle) * innerRadius, 0, -Math.cos(firstAngle) * innerRadius];
    const firstOuter = [Math.sin(firstAngle) * outerRadius, 0, -Math.cos(firstAngle) * outerRadius];
    const secondInner = [Math.sin(secondAngle) * innerRadius, 0, -Math.cos(secondAngle) * innerRadius];
    const secondOuter = [Math.sin(secondAngle) * outerRadius, 0, -Math.cos(secondAngle) * outerRadius];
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

function createWhipLineGeometry(segmentCount = 14) {
  const positions = new Float32Array(Math.max(2, segmentCount) * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export class Pawn {
  constructor(options = {}) {
    this.object3d = new THREE.Group();
    this.object3d.name = 'organic-player-pawn';
    this.object3d.position.set(0, 0, 0);
    this.stats = null;
    this.classId = DEFAULT_CLASS_ID;
    this.equipment = Object.freeze({ weapon: null, armor: null, accessory: null });

    this.visual = new THREE.Group();
    this.visual.name = 'pawn-visual';
    this.object3d.add(this.visual);

    this.parts = {};
    const initialVisual = resolveClassDefinition(this.classId).visual;
    this.materials = {
      cloak: makeMaterial(initialVisual.cloak ?? PALETTE.playerCloth),
      leather: makeMaterial(initialVisual.leather ?? 0x4d3027),
      sash: makeMaterial(initialVisual.sash ?? PALETTE.blood, 0.88),
      faceShadow: makeMaterial(0x08080b, 0.98),
      darkMetal: makeMaterial(initialVisual.darkMetal ?? PALETTE.playerArmor, 0.62)
    };

    this.#buildBody();
    this.classAccentVisual = new THREE.Group();
    this.classAccentVisual.name = 'origin-class-accent-visual';
    this.visual.add(this.classAccentVisual);
    this.parryShieldPivot = null;
    this.armorPivot = new THREE.Group();
    this.armorPivot.name = 'torso-visual-gear-pivot';
    this.visual.add(this.armorPivot);
    this.armorVisual = null;
    this.armorItemId = null;

    this.weaponPivot = new THREE.Group();
    this.weaponPivot.name = 'weapon-body-carry-and-hand-pivot';
    this.weaponPivot.position.set(0.50, 0.88, -0.07);
    this.visual.add(this.weaponPivot);
    this.weaponVisual = null;
    this.daggerSheathVisual = null;
    this.weaponItemId = null;
    this.weaponRestPosition = Object.freeze({ x: 0.50, y: 0.88, z: -0.07 });
    this.weaponSwingYaw = 0;
    this.weaponRestRotation = Object.freeze({
      x: -0.55,
      y: 0.40,
      z: -0.31
    });
    // Ön yön -Z olduğundan pozitif Z değerleri gövdenin arkasında kalır.
    // Kılıf pozları, eldeki saldırı pivotundan açıkça ayrılmış sabit gövde
    // koordinatlarıdır; böylece idle/walk sırasında silah kola bağlı görünmez.
    this.daggerBeltPosition = Object.freeze({ x: 0.43, y: 0.66, z: 0.20 });
    this.daggerBeltRotation = Object.freeze({
      x: -0.12,
      y: 0.16,
      z: -Math.PI * 0.5
    });
    this.longWeaponBackPosition = Object.freeze({ x: -0.44, y: 0.76, z: 0.28 });
    this.longWeaponBackRotation = Object.freeze({ x: 0.18, y: -0.12, z: -0.84 });
    this.weaponBackPosition = Object.freeze({ x: -0.40, y: 0.82, z: 0.26 });
    this.weaponBackRotation = Object.freeze({ x: 0.16, y: -0.10, z: -0.76 });
    this.weaponDrawBlend = 0;
    this.weaponSheatheDelay = 0;
    this.lastAttackFinishedAt = Number.NEGATIVE_INFINITY;
    this.lastUpdateElapsed = 0;
    this.#resetWeaponPose();
    this.attackStyle = 'swing';
    this.activeAttackStyle = this.attackStyle;
    this.activeComboStyle = 'blade';
    this.attackComboStage = 1;
    this.attackComboLength = 3;
    this.attackIsFinisher = false;
    this.attackDuration = 0.78;
    this.attackElapsed = this.attackDuration;
    this.isAttacking = false;
    this.attackForward = new THREE.Vector3();
    this.attackSweepMaterial = new THREE.MeshBasicMaterial({
      color: 0xffe2bf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false
    });
    this.attackSweep = new THREE.Mesh(createAttackSweepGeometry(), this.attackSweepMaterial);
    this.attackSweep.name = 'procedural-standard-attack-sweep';
    this.attackSweep.position.y = 0.48;
    this.attackSweep.visible = false;
    this.attackSweep.renderOrder = 4;
    this.object3d.add(this.attackSweep);
    this.heavyCleaveMaterial = new THREE.MeshBasicMaterial({
      color: 0xff9d2e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.heavyCleaveArc = new THREE.Mesh(
      createHeavyCleaveArcGeometry(2.20),
      this.heavyCleaveMaterial
    );
    this.heavyCleaveArc.name = 'procedural-amber-heavy-cleave-arc';
    this.heavyCleaveArc.position.y = 0.50;
    this.heavyCleaveArc.visible = false;
    this.heavyCleaveArc.renderOrder = 5;
    this.object3d.add(this.heavyCleaveArc);
    this.whipLineMaterial = new THREE.LineBasicMaterial({
      color: 0xa78562,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.whipLine = new THREE.Line(createWhipLineGeometry(14), this.whipLineMaterial);
    this.whipLine.name = 'procedural-dynamic-whip-arc';
    this.whipLine.visible = false;
    this.whipLine.frustumCulled = false;
    this.whipLine.renderOrder = 7;
    this.object3d.add(this.whipLine);

    this.heavyAuraMaterial = new THREE.MeshBasicMaterial({
      color: 0xffa02b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    this.heavyAura = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      this.heavyAuraMaterial
    );
    this.heavyAura.name = 'procedural-heavy-windup-aura';
    this.heavyAura.position.set(0, 1.05, 0);
    this.heavyAura.scale.set(1.0, 1.48, 1.0);
    this.heavyAura.visible = false;
    this.heavyAura.renderOrder = 3;
    this.visual.add(this.heavyAura);

    this.isHeavyAttacking = false;
    this.heavyActionMode = 'cleave';
    this.heavyCleaveElapsed = 0;
    this.heavyWindupDuration = 0.58;
    this.heavyStrikeDuration = 0.24;
    this.heavyRecoveryDuration = 0.48;
    this.heavyCleaveDuration = 1.30;
    this.heavyGlowStrength = -1;
    this.facingAngle = -Math.PI * 0.75;
    this.visual.rotation.y = this.facingAngle;
    this.attackSweep.rotation.y = this.facingAngle;
    this.heavyCleaveArc.rotation.y = this.facingAngle;
    this.isDashing = false;
    this.dashDuration = 0.20;
    this.dashElapsed = 0;
    this.dashDirection = new THREE.Vector3(0, 0, -1);
    this.isParrying = false;
    this.parryDuration = 0.40;
    this.parryElapsed = 0;
    this.isRecovering = false;
    this.recoveryLockDuration = 0.35;
    this.recoveryLockElapsed = 0;
    this.recoveryComboStyle = 'blade';
    this.dashGhosts = this.#createDashAfterimages();
    this.setPersistentStats(options.stats);
    this.setEquipment(options.equipment ?? options.stats?.equipment);
  }

  #addPart(name, geometry, material, position, options = {}) {
    const part = createInkMesh(geometry, material, {
      outlineScale: options.outlineScale ?? 1.07,
      edgeThreshold: options.edgeThreshold ?? 20
    });
    part.name = name;
    part.position.copy(position);
    if (options.rotation) part.rotation.set(...options.rotation);
    if (options.scale) part.scale.set(...options.scale);
    this.visual.add(part);
    this.parts[name] = part;
    return part;
  }

  #buildBody() {
    this.#addPart(
      'left-leg',
      new THREE.BoxGeometry(0.21, 0.64, 0.24, 1, 1, 1),
      this.materials.leather,
      new THREE.Vector3(-0.16, 0.34, 0),
      { rotation: [0.02, 0, -0.025], outlineScale: 1.075, edgeThreshold: 10 }
    );

    this.#addPart(
      'right-leg',
      new THREE.BoxGeometry(0.21, 0.64, 0.24, 1, 1, 1),
      this.materials.leather,
      new THREE.Vector3(0.16, 0.34, 0),
      { rotation: [-0.02, 0, 0.025], outlineScale: 1.075, edgeThreshold: 10 }
    );

    this.#addPart(
      'torso',
      new THREE.BoxGeometry(0.70, 0.82, 0.38, 1, 1, 1),
      this.materials.darkMetal,
      new THREE.Vector3(0, 1.08, 0),
      { outlineScale: 1.055, edgeThreshold: 10 }
    );

    this.#addPart(
      'waistcoat',
      new THREE.BoxGeometry(0.61, 0.26, 0.34, 1, 1, 1),
      this.materials.cloak,
      new THREE.Vector3(0, 0.70, 0.01),
      { outlineScale: 1.065, edgeThreshold: 10 }
    );

    this.#addPart(
      'blood-sash',
      new THREE.BoxGeometry(0.69, 0.12, 0.41, 1, 1, 1),
      this.materials.sash,
      new THREE.Vector3(0, 0.79, -0.01),
      { rotation: [0.02, 0, -0.045], outlineScale: 1.06, edgeThreshold: 10 }
    );

    this.#addPart(
      'left-arm',
      new THREE.BoxGeometry(0.18, 0.66, 0.21, 1, 1, 1),
      this.materials.cloak,
      new THREE.Vector3(-0.45, 1.01, 0.015),
      { rotation: [0.08, 0, -0.08], outlineScale: 1.075, edgeThreshold: 10 }
    );

    this.#addPart(
      'right-arm',
      new THREE.BoxGeometry(0.18, 0.66, 0.21, 1, 1, 1),
      this.materials.cloak,
      new THREE.Vector3(0.45, 1.01, 0.015),
      { rotation: [-0.08, 0, 0.08], outlineScale: 1.075, edgeThreshold: 10 }
    );

    this.#addPart(
      'hood',
      new THREE.DodecahedronGeometry(0.34, 0),
      this.materials.cloak,
      new THREE.Vector3(0, 1.66, 0.01),
      { scale: [0.96, 1.04, 0.91], outlineScale: 1.065, edgeThreshold: 14 }
    );

    this.#addPart(
      'face-shadow',
      new THREE.BoxGeometry(0.37, 0.27, 0.075, 1, 1, 1),
      this.materials.faceShadow,
      new THREE.Vector3(0, 1.62, -0.30),
      { rotation: [0.04, 0, 0], outlineScale: 1.045, edgeThreshold: 10 }
    );

    this.#addPart(
      'helmet-brow',
      new THREE.BoxGeometry(0.47, 0.11, 0.27, 1, 1, 1),
      this.materials.darkMetal,
      new THREE.Vector3(0, 1.79, -0.11),
      { rotation: [-0.06, 0, 0], outlineScale: 1.06, edgeThreshold: 10 }
    );

  }

  #clearClassAccentVisual() {
    if (!this.classAccentVisual) return;
    for (const child of [...this.classAccentVisual.children]) {
      child.removeFromParent();
      child.traverse((object) => {
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material)
          ? object.material
          : object.material
            ? [object.material]
            : [];
        for (const material of materials) material.dispose?.();
      });
    }
    this.parryShieldPivot = null;
  }

  #rebuildClassAccentVisual(definition) {
    this.#clearClassAccentVisual();
    if (!definition || !this.classAccentVisual) return;
    const addAccentPart = (root, name, geometry, material, position, options = {}) => {
      const part = createInkMesh(geometry, material, {
        outlineScale: options.outlineScale ?? 1.075,
        edgeThreshold: options.edgeThreshold ?? 14
      });
      part.name = name;
      part.position.copy(position);
      if (options.rotation) part.rotation.set(...options.rotation);
      if (options.scale) part.scale.set(...options.scale);
      (options.parent ?? root).add(part);
      return part;
    };

    if (definition.id === 'farmer') {
      const strawMaterial = new THREE.MeshStandardMaterial({
        color: 0xb49245,
        roughness: 0.99,
        metalness: 0,
        flatShading: true
      });
      addAccentPart(
        this.classAccentVisual,
        'farmer-straw-hat-crown',
        new THREE.ConeGeometry(0.35, 0.27, 9, 1, false),
        strawMaterial,
        new THREE.Vector3(0, 2.04, 0.01),
        { rotation: [0, 0.08, -0.025], outlineScale: 1.055 }
      );
      addAccentPart(
        this.classAccentVisual,
        'farmer-straw-hat-brim',
        new THREE.CylinderGeometry(0.47, 0.47, 0.055, 10, 1, false),
        strawMaterial,
        new THREE.Vector3(0, 1.92, 0.01),
        { rotation: [0.02, 0, -0.025], outlineScale: 1.045 }
      );
      return;
    }

    if (definition.id === 'vagrant') {
      const beltMaterial = new THREE.MeshStandardMaterial({
        color: 0x17161a,
        roughness: 0.98,
        metalness: 0.02,
        flatShading: true
      });
      const hoodMaterial = new THREE.MeshStandardMaterial({
        color: 0x17181d,
        roughness: 0.99,
        metalness: 0,
        side: THREE.DoubleSide,
        flatShading: true
      });
      addAccentPart(
        this.classAccentVisual,
        'vagrant-dark-waist-belt',
        new THREE.BoxGeometry(0.76, 0.11, 0.44, 1, 1, 1),
        beltMaterial,
        new THREE.Vector3(0, 0.77, 0.01),
        { rotation: [0.015, 0, -0.025], outlineScale: 1.045 }
      );
      addAccentPart(
        this.classAccentVisual,
        'vagrant-shadow-hood-cowl',
        new THREE.CylinderGeometry(0.25, 0.39, 0.34, 8, 1, true),
        hoodMaterial,
        new THREE.Vector3(0, 1.66, 0.055),
        { rotation: [0.03, 0, 0], outlineScale: 1.045 }
      );
      return;
    }

    if (definition.id === 'novice_student') {
      const coverMaterial = new THREE.MeshStandardMaterial({
        color: 0x272446,
        roughness: 0.91,
        metalness: 0.02,
        flatShading: true
      });
      const pageMaterial = new THREE.MeshStandardMaterial({
        color: 0xb9aa8c,
        roughness: 0.99,
        metalness: 0,
        flatShading: true
      });
      addAccentPart(
        this.classAccentVisual,
        'student-belt-spellbook-cover',
        new THREE.BoxGeometry(0.29, 0.36, 0.10, 1, 1, 1),
        coverMaterial,
        new THREE.Vector3(-0.39, 0.69, 0.13),
        { rotation: [0.08, -0.18, 0.11], outlineScale: 1.075 }
      );
      addAccentPart(
        this.classAccentVisual,
        'student-belt-spellbook-pages',
        new THREE.BoxGeometry(0.23, 0.30, 0.115, 1, 1, 1),
        pageMaterial,
        new THREE.Vector3(-0.39, 0.69, 0.13),
        { rotation: [0.08, -0.18, 0.11], outlineScale: 1.025 }
      );
      return;
    }

    if (definition.id === 'deserter') {
      const shieldMaterial = new THREE.MeshStandardMaterial({
        color: definition.visual.shield ?? 0x353b42,
        roughness: 0.54,
        metalness: 0.66,
        flatShading: true
      });
      const bossMaterial = new THREE.MeshStandardMaterial({
        color: 0x786058,
        roughness: 0.62,
        metalness: 0.48,
        flatShading: true
      });
      const pivot = new THREE.Group();
      pivot.name = 'deserter-left-arm-shield-pivot';
      pivot.position.set(-0.54, 1.05, -0.04);
      addAccentPart(
        pivot,
        'deserter-small-shield',
        new THREE.CylinderGeometry(0.29, 0.31, 0.085, 9, 1, false),
        shieldMaterial,
        new THREE.Vector3(0, 0, 0),
        { rotation: [Math.PI * 0.5, 0, 0], outlineScale: 1.055 }
      );
      addAccentPart(
        pivot,
        'deserter-shield-boss',
        new THREE.OctahedronGeometry(0.09, 0),
        bossMaterial,
        new THREE.Vector3(0, 0, -0.075),
        { rotation: [0, 0, Math.PI * 0.25], outlineScale: 1.07 }
      );
      this.classAccentVisual.add(pivot);
      this.parryShieldPivot = pivot;
      return;
    }

    if (definition.id === 'grave_robber') {
      const hoodMaterial = new THREE.MeshStandardMaterial({
        color: definition.visual.hoodAccent ?? 0x2a211a,
        roughness: 0.98,
        metalness: 0,
        side: THREE.DoubleSide,
        flatShading: true
      });
      addAccentPart(
        this.classAccentVisual,
        'grave-robber-earth-hood',
        new THREE.CylinderGeometry(0.24, 0.40, 0.38, 8, 1, true),
        hoodMaterial,
        new THREE.Vector3(0, 1.65, 0.035),
        { rotation: [0.04, 0, 0], outlineScale: 1.045 }
      );
      return;
    }

    if (definition.id === 'cultist') {
      const robeMaterial = new THREE.MeshStandardMaterial({
        color: definition.visual.cloak ?? 0x521c25,
        roughness: 0.96,
        metalness: 0.01,
        flatShading: true
      });
      const glowMaterial = new THREE.MeshStandardMaterial({
        color: 0x68101c,
        emissive: definition.visual.ritualGlow ?? 0xc6192e,
        emissiveIntensity: 0.65,
        roughness: 0.78,
        metalness: 0.03,
        flatShading: true
      });
      addAccentPart(
        this.classAccentVisual,
        'cultist-split-robe-left',
        new THREE.BoxGeometry(0.27, 0.58, 0.08),
        robeMaterial,
        new THREE.Vector3(-0.16, 0.55, 0.16),
        { rotation: [0.08, 0.03, 0.10], outlineScale: 1.06 }
      );
      addAccentPart(
        this.classAccentVisual,
        'cultist-split-robe-right',
        new THREE.BoxGeometry(0.27, 0.58, 0.08),
        robeMaterial,
        new THREE.Vector3(0.16, 0.55, 0.16),
        { rotation: [0.08, -0.03, -0.10], outlineScale: 1.06 }
      );
      addAccentPart(
        this.classAccentVisual,
        'cultist-blood-sigil',
        new THREE.OctahedronGeometry(0.085, 0),
        glowMaterial,
        new THREE.Vector3(0, 1.18, -0.24),
        { rotation: [0, 0, Math.PI * 0.25], outlineScale: 1.08 }
      );
    }
  }

  #createRustySwordVisual() {
    const root = new THREE.Group();
    root.name = 'visual-gear-rusty-sword';
    const bladeMaterial = new THREE.MeshStandardMaterial({
      color: 0x85878a,
      roughness: 0.48,
      metalness: 0.72,
      flatShading: true
    });
    const guardMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a3430,
      roughness: 0.68,
      metalness: 0.46,
      flatShading: true
    });
    const gripMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a211b,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true
    });

    const addGearPart = (name, geometry, material, position, options = {}) => {
      const part = createInkMesh(geometry, material, {
        outlineScale: options.outlineScale ?? 1.10,
        edgeThreshold: options.edgeThreshold ?? 18
      });
      part.name = name;
      part.position.copy(position);
      if (options.rotation) part.rotation.set(...options.rotation);
      root.add(part);
      return part;
    };

    addGearPart(
      'rusty-sword-blade',
      new THREE.BoxGeometry(0.105, 0.82, 0.058, 1, 1, 1),
      bladeMaterial,
      new THREE.Vector3(0, 0.53, 0),
      { outlineScale: 1.095, edgeThreshold: 12 }
    );
    addGearPart(
      'rusty-sword-crossguard',
      new THREE.BoxGeometry(0.34, 0.075, 0.105, 1, 1, 1),
      guardMaterial,
      new THREE.Vector3(0, 0.085, 0),
      { outlineScale: 1.12, edgeThreshold: 12 }
    );
    addGearPart(
      'rusty-sword-grip',
      new THREE.CylinderGeometry(0.055, 0.064, 0.25, 5, 1, false),
      gripMaterial,
      new THREE.Vector3(0, -0.08, 0),
      { outlineScale: 1.13 }
    );
    addGearPart(
      'rusty-sword-pommel',
      new THREE.OctahedronGeometry(0.085, 0),
      guardMaterial,
      new THREE.Vector3(0, -0.235, 0),
      { outlineScale: 1.14 }
    );
    return root;
  }

  #createOriginWeaponVisual(itemId) {
    const root = new THREE.Group();
    root.name = `visual-gear-${itemId}`;
    const woodMaterial = new THREE.MeshStandardMaterial({
      color: itemId === 'oak_stick' ? 0x6b4a2d : itemId === 'whip' ? 0x3b251b : 0x50331f,
      roughness: 0.96,
      metalness: 0.01,
      flatShading: true
    });
    const metalMaterial = new THREE.MeshStandardMaterial({
      color: itemId === 'ritual_dagger'
        ? 0x9a3442
        : itemId === 'dagger'
          ? 0x77777b
          : 0x69645d,
      roughness: 0.64,
      metalness: 0.48,
      flatShading: true
    });
    const gripMaterial = new THREE.MeshStandardMaterial({
      color: 0x2f211b,
      roughness: 0.98,
      metalness: 0,
      flatShading: true
    });
    const addGearPart = (name, geometry, material, position, options = {}) => {
      const part = createInkMesh(geometry, material, {
        outlineScale: options.outlineScale ?? 1.11,
        edgeThreshold: options.edgeThreshold ?? 14
      });
      part.name = name;
      part.position.copy(position);
      if (options.rotation) part.rotation.set(...options.rotation);
      if (options.scale) part.scale.set(...options.scale);
      (options.parent ?? root).add(part);
      return part;
    };

    if (itemId === 'pitchfork') {
      addGearPart(
        'pitchfork-shaft',
        new THREE.CylinderGeometry(0.042, 0.056, 1.38, 6, 1, false),
        woodMaterial,
        new THREE.Vector3(0, 0.42, 0),
        { outlineScale: 1.14 }
      );
      addGearPart(
        'pitchfork-head',
        new THREE.BoxGeometry(0.43, 0.065, 0.075),
        metalMaterial,
        new THREE.Vector3(0, 1.11, 0),
        { outlineScale: 1.12, edgeThreshold: 10 }
      );
      for (let index = -1; index <= 1; index += 1) {
        addGearPart(
          `pitchfork-tine-${index + 2}`,
          new THREE.BoxGeometry(0.045, index === 0 ? 0.48 : 0.42, 0.045),
          metalMaterial,
          new THREE.Vector3(index * 0.17, index === 0 ? 1.36 : 1.33, 0),
          { outlineScale: 1.15, edgeThreshold: 9 }
        );
      }
      gripMaterial.dispose();
      return root;
    }

    if (itemId === 'broken_sword') {
      addGearPart(
        'broken-sword-blade',
        new THREE.BoxGeometry(0.12, 0.52, 0.065),
        metalMaterial,
        new THREE.Vector3(0, 0.36, 0),
        { rotation: [0.02, 0, -0.03], outlineScale: 1.11, edgeThreshold: 10 }
      );
      addGearPart(
        'broken-sword-jagged-tip',
        new THREE.ConeGeometry(0.10, 0.19, 4, 1, false),
        metalMaterial,
        new THREE.Vector3(0.035, 0.68, 0),
        { rotation: [0, Math.PI * 0.25, 0.20], outlineScale: 1.12 }
      );
      addGearPart(
        'broken-sword-guard',
        new THREE.BoxGeometry(0.34, 0.075, 0.105),
        gripMaterial,
        new THREE.Vector3(0, 0.055, 0),
        { outlineScale: 1.12, edgeThreshold: 10 }
      );
      addGearPart(
        'broken-sword-grip',
        new THREE.CylinderGeometry(0.052, 0.062, 0.27, 5, 1, false),
        gripMaterial,
        new THREE.Vector3(0, -0.12, 0),
        { outlineScale: 1.13 }
      );
      woodMaterial.dispose();
      return root;
    }

    if (itemId === 'whip') {
      addGearPart(
        'whip-handle',
        new THREE.CylinderGeometry(0.055, 0.07, 0.46, 6, 1, false),
        woodMaterial,
        new THREE.Vector3(0, 0.13, 0),
        { outlineScale: 1.13 }
      );
      addGearPart(
        'whip-pommel',
        new THREE.DodecahedronGeometry(0.078, 0),
        metalMaterial,
        new THREE.Vector3(0, -0.14, 0),
        { outlineScale: 1.12 }
      );
      const lashMaterial = new THREE.MeshStandardMaterial({
        color: 0x2a1714,
        roughness: 0.99,
        metalness: 0,
        flatShading: true
      });
      for (let index = 0; index < 4; index += 1) {
        addGearPart(
          `whip-coil-${index}`,
          new THREE.TorusGeometry(0.11 + index * 0.018, 0.018, 4, 8, Math.PI * 1.45),
          lashMaterial,
          new THREE.Vector3(0.04, 0.37 + index * 0.035, 0.01),
          { rotation: [Math.PI * 0.5, 0, index * 0.34], outlineScale: 1.08 }
        );
      }
      gripMaterial.dispose();
      return root;
    }

    if (itemId === 'dual_daggers') {
      const makeBlade = (side, x, roll) => {
        const pivot = new THREE.Group();
        pivot.name = `dual-daggers-${side}-hand-pivot`;
        pivot.position.set(x, 0, 0);
        pivot.rotation.z = roll;
        root.add(pivot);
        addGearPart(
          `dual-daggers-${side}-blade`,
          new THREE.BoxGeometry(0.082, 0.39, 0.042),
          metalMaterial,
          new THREE.Vector3(0, 0.28, 0),
          { parent: pivot, outlineScale: 1.12, edgeThreshold: 10 }
        );
        addGearPart(
          `dual-daggers-${side}-tip`,
          new THREE.ConeGeometry(0.058, 0.16, 4, 1, false),
          metalMaterial,
          new THREE.Vector3(0, 0.555, 0),
          { parent: pivot, rotation: [0, Math.PI * 0.25, 0], outlineScale: 1.13 }
        );
        addGearPart(
          `dual-daggers-${side}-guard`,
          new THREE.BoxGeometry(0.24, 0.058, 0.09),
          metalMaterial,
          new THREE.Vector3(0, 0.045, 0),
          { parent: pivot, outlineScale: 1.13, edgeThreshold: 10 }
        );
        addGearPart(
          `dual-daggers-${side}-grip`,
          new THREE.CylinderGeometry(0.045, 0.054, 0.23, 5, 1, false),
          gripMaterial,
          new THREE.Vector3(0, -0.105, 0),
          { parent: pivot, outlineScale: 1.14 }
        );
        return pivot;
      };
      makeBlade('right', 0.13, -0.08);
      makeBlade('left', -0.34, 0.10);
      woodMaterial.dispose();
      return root;
    }

    if (itemId === 'spear') {
      addGearPart(
        'spear-long-ash-shaft',
        new THREE.CylinderGeometry(0.038, 0.052, 1.92, 7, 1, false),
        woodMaterial,
        new THREE.Vector3(0, 0.68, 0),
        { outlineScale: 1.13 }
      );
      addGearPart(
        'spear-leaf-tip',
        new THREE.ConeGeometry(0.13, 0.48, 4, 1, false),
        metalMaterial,
        new THREE.Vector3(0, 1.88, 0),
        { rotation: [0, Math.PI * 0.25, 0], outlineScale: 1.12 }
      );
      addGearPart(
        'spear-hand-wrap',
        new THREE.CylinderGeometry(0.058, 0.058, 0.42, 6, 1, false),
        gripMaterial,
        new THREE.Vector3(0, 0.06, 0),
        { outlineScale: 1.11 }
      );
      return root;
    }

    if (itemId === 'war_mace') {
      addGearPart(
        'war-mace-two-hand-shaft',
        new THREE.CylinderGeometry(0.065, 0.082, 1.36, 7, 1, false),
        gripMaterial,
        new THREE.Vector3(0, 0.38, 0),
        { outlineScale: 1.13 }
      );
      addGearPart(
        'war-mace-heavy-head',
        new THREE.BoxGeometry(0.48, 0.46, 0.43),
        metalMaterial,
        new THREE.Vector3(0, 1.18, 0),
        { rotation: [0.08, 0.18, 0.04], outlineScale: 1.09, edgeThreshold: 8 }
      );
      for (const [index, x, z] of [
        [0, 0.27, 0],
        [1, -0.27, 0],
        [2, 0, 0.24],
        [3, 0, -0.24]
      ]) {
        addGearPart(
          `war-mace-head-spike-${index}`,
          new THREE.ConeGeometry(0.075, 0.22, 4),
          metalMaterial,
          new THREE.Vector3(x, 1.18, z),
          {
            rotation: z !== 0
              ? [z > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, 0]
              : [0, 0, x > 0 ? -Math.PI * 0.5 : Math.PI * 0.5],
            outlineScale: 1.12
          }
        );
      }
      woodMaterial.dispose();
      return root;
    }

    if (itemId === 'dagger' || itemId === 'ritual_dagger') {
      const prefix = itemId === 'ritual_dagger' ? 'ritual-dagger' : 'dagger';
      addGearPart(
        `${prefix}-blade`,
        new THREE.BoxGeometry(0.095, 0.43, 0.045),
        metalMaterial,
        new THREE.Vector3(0, 0.30, 0),
        { outlineScale: 1.12, edgeThreshold: 10 }
      );
      addGearPart(
        `${prefix}-tip`,
        new THREE.ConeGeometry(0.068, 0.18, 4, 1, false),
        metalMaterial,
        new THREE.Vector3(0, 0.605, 0),
        { rotation: [0, Math.PI * 0.25, 0], outlineScale: 1.13 }
      );
      addGearPart(
        `${prefix}-guard`,
        new THREE.BoxGeometry(0.29, 0.065, 0.10),
        metalMaterial,
        new THREE.Vector3(0, 0.055, 0),
        { outlineScale: 1.13, edgeThreshold: 10 }
      );
      addGearPart(
        `${prefix}-grip`,
        new THREE.CylinderGeometry(0.052, 0.06, 0.25, 5, 1, false),
        gripMaterial,
        new THREE.Vector3(0, -0.11, 0),
        { outlineScale: 1.14 }
      );
      if (itemId === 'ritual_dagger') {
        const bloodGemMaterial = new THREE.MeshStandardMaterial({
          color: 0x6e101b,
          emissive: 0xb8172b,
          emissiveIntensity: 0.72,
          roughness: 0.58,
          metalness: 0.12,
          flatShading: true
        });
        addGearPart(
          'ritual-dagger-blood-gem',
          new THREE.OctahedronGeometry(0.065, 0),
          bloodGemMaterial,
          new THREE.Vector3(0, -0.255, 0),
          { rotation: [0, 0, Math.PI * 0.25], outlineScale: 1.12 }
        );
      }
      woodMaterial.dispose();
      return root;
    }

    if (itemId === 'oak_stick') {
      addGearPart(
        'oak-stick-shaft',
        new THREE.CylinderGeometry(0.055, 0.074, 1.08, 6, 2, false),
        woodMaterial,
        new THREE.Vector3(0, 0.34, 0),
        { rotation: [0.035, 0, -0.025], outlineScale: 1.13 }
      );
      addGearPart(
        'oak-stick-knot',
        new THREE.DodecahedronGeometry(0.10, 0),
        woodMaterial,
        new THREE.Vector3(0.035, 0.88, 0),
        { scale: [0.88, 1.20, 0.82], outlineScale: 1.14 }
      );
      addGearPart(
        'oak-stick-branch',
        new THREE.CylinderGeometry(0.026, 0.038, 0.29, 5, 1, false),
        woodMaterial,
        new THREE.Vector3(0.11, 0.77, 0),
        { rotation: [0, 0, -0.72], outlineScale: 1.16 }
      );
      metalMaterial.dispose();
      gripMaterial.dispose();
      return root;
    }

    woodMaterial.dispose();
    metalMaterial.dispose();
    gripMaterial.dispose();
    return null;
  }

  #createDaggerSheathVisual() {
    const root = new THREE.Group();
    const ritual = this.weaponItemId === 'ritual_dagger';
    const dual = this.weaponItemId === 'dual_daggers';
    root.name = dual
      ? 'dual-daggers-twin-belt-sheaths'
      : ritual
        ? 'cultist-ritual-dagger-belt-sheath'
        : 'vagrant-dagger-belt-sheath';
    root.position.set(
      this.daggerBeltPosition.x,
      this.daggerBeltPosition.y,
      this.daggerBeltPosition.z + 0.018
    );
    root.rotation.set(
      this.daggerBeltRotation.x,
      this.daggerBeltRotation.y,
      this.daggerBeltRotation.z,
      'YXZ'
    );
    const sheathMaterial = new THREE.MeshStandardMaterial({
      color: ritual ? 0x350e17 : 0x21191a,
      roughness: 0.98,
      metalness: 0.02,
      flatShading: true
    });
    const bindingMaterial = new THREE.MeshStandardMaterial({
      color: ritual ? 0x7c2630 : 0x4a3430,
      roughness: 0.82,
      metalness: 0.18,
      flatShading: true
    });
    const offsets = dual ? [-0.15, 0.15] : [0];
    for (let index = 0; index < offsets.length; index += 1) {
      const sheath = createInkMesh(
        new THREE.BoxGeometry(0.13, 0.54, 0.075, 1, 1, 1),
        sheathMaterial,
        { outlineScale: 1.10, edgeThreshold: 10 }
      );
      sheath.name = dual ? `dual-dagger-empty-sheath-${index + 1}` : 'dagger-empty-sheath';
      sheath.position.set(offsets[index], 0.30, index === 0 ? -0.02 : 0.02);
      sheath.rotation.z = dual ? (index === 0 ? -0.12 : 0.12) : 0;
      const binding = createInkMesh(
        new THREE.BoxGeometry(0.19, 0.075, 0.10, 1, 1, 1),
        bindingMaterial,
        { outlineScale: 1.10, edgeThreshold: 10 }
      );
      binding.name = dual ? `dual-dagger-sheath-binding-${index + 1}` : 'dagger-sheath-binding';
      binding.position.set(offsets[index], 0.055, index === 0 ? -0.02 : 0.02);
      root.add(sheath, binding);
    }
    return root;
  }

  #createRustyCuirassVisual() {
    const root = new THREE.Group();
    root.name = 'visual-gear-rusty-cuirass';
    const plateMaterial = new THREE.MeshStandardMaterial({
      color: 0x464348,
      roughness: 0.58,
      metalness: 0.54,
      flatShading: true
    });
    const rustMaterial = new THREE.MeshStandardMaterial({
      color: 0x5c4036,
      roughness: 0.76,
      metalness: 0.34,
      flatShading: true
    });

    const addGearPart = (name, geometry, material, position, options = {}) => {
      const part = createInkMesh(geometry, material, {
        outlineScale: options.outlineScale ?? 1.075,
        edgeThreshold: options.edgeThreshold ?? 15
      });
      part.name = name;
      part.position.copy(position);
      if (options.rotation) part.rotation.set(...options.rotation);
      root.add(part);
      return part;
    };

    addGearPart(
      'rusty-cuirass-breastplate',
      new THREE.BoxGeometry(0.64, 0.48, 0.095, 1, 1, 1),
      plateMaterial,
      new THREE.Vector3(0, 1.10, -0.235),
      { rotation: [-0.06, 0, 0], outlineScale: 1.065, edgeThreshold: 10 }
    );
    addGearPart(
      'rusty-cuirass-collar',
      new THREE.BoxGeometry(0.43, 0.10, 0.13, 1, 1, 1),
      rustMaterial,
      new THREE.Vector3(0, 1.39, -0.19),
      { rotation: [-0.12, 0, 0], outlineScale: 1.085, edgeThreshold: 10 }
    );
    addGearPart(
      'rusty-cuirass-left-pauldron',
      new THREE.BoxGeometry(0.29, 0.16, 0.34, 1, 1, 1),
      plateMaterial,
      new THREE.Vector3(-0.43, 1.30, -0.005),
      { rotation: [0.04, -0.08, 0.18], outlineScale: 1.08, edgeThreshold: 10 }
    );
    addGearPart(
      'rusty-cuirass-right-pauldron',
      new THREE.BoxGeometry(0.29, 0.16, 0.34, 1, 1, 1),
      plateMaterial,
      new THREE.Vector3(0.43, 1.30, -0.005),
      { rotation: [0.04, 0.08, -0.18], outlineScale: 1.08, edgeThreshold: 10 }
    );
    return root;
  }

  #disposeGearVisual(visual) {
    if (!visual) return;
    visual.removeFromParent();
    const geometries = new Set();
    const materials = new Set();
    visual.traverse((object) => {
      if (object.geometry && !object.geometry.userData?.preserveAcrossStates) {
        geometries.add(object.geometry);
      }
      if (object.material) {
        const objectMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of objectMaterials) {
          if (!material.userData?.preserveAcrossStates) materials.add(material);
        }
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    visual.clear();
  }

  #disposeWeaponVisual() {
    if (!this.weaponVisual) return;
    this.#disposeGearVisual(this.weaponVisual);
    this.weaponVisual = null;
  }

  #disposeDaggerSheathVisual() {
    if (!this.daggerSheathVisual) return;
    this.#disposeGearVisual(this.daggerSheathVisual);
    this.daggerSheathVisual = null;
  }

  #disposeArmorVisual() {
    if (!this.armorVisual) return;
    this.#disposeGearVisual(this.armorVisual);
    this.armorVisual = null;
  }

  #resetWeaponPose() {
    if (!this.weaponPivot) return;
    this.weaponSwingYaw = 0;
    this.#applyWeaponCarryPose(this.weaponDrawBlend);
  }

  #getWeaponSheathPose() {
    if (getItemDefinition(this.weaponItemId)?.sheathed === true) {
      return {
        position: this.daggerBeltPosition,
        rotation: this.daggerBeltRotation
      };
    }
    if ([
      'pitchfork',
      'oak_stick',
      'spear',
      'war_mace'
    ].includes(this.weaponItemId)) {
      return { position: this.longWeaponBackPosition, rotation: this.longWeaponBackRotation };
    }
    return { position: this.weaponBackPosition, rotation: this.weaponBackRotation };
  }

  #applyWeaponCarryPose(drawBlend = this.weaponDrawBlend) {
    const blend = THREE.MathUtils.clamp(Number(drawBlend) || 0, 0, 1);
    const sheath = this.#getWeaponSheathPose();
    this.weaponPivot.position.set(
      THREE.MathUtils.lerp(sheath.position.x, this.weaponRestPosition.x, blend),
      THREE.MathUtils.lerp(sheath.position.y, this.weaponRestPosition.y, blend),
      THREE.MathUtils.lerp(sheath.position.z, this.weaponRestPosition.z, blend)
    );
    this.weaponPivot.rotation.set(
      THREE.MathUtils.lerp(sheath.rotation.x, this.weaponRestRotation.x, blend),
      THREE.MathUtils.lerp(sheath.rotation.y, this.weaponRestRotation.y, blend),
      THREE.MathUtils.lerp(sheath.rotation.z, this.weaponRestRotation.z, blend),
      'YXZ'
    );
    this.weaponPivot.userData.carrySlot = blend > 0.05
      ? 'HAND'
      : getItemDefinition(this.weaponItemId)?.sheathed === true
        ? 'BELT'
        : 'BACK';
  }

  #blendCurrentWeaponPoseFromSheath(drawBlend) {
    const blend = THREE.MathUtils.clamp(Number(drawBlend) || 0, 0, 1);
    const sheath = this.#getWeaponSheathPose();
    this.weaponPivot.position.set(
      THREE.MathUtils.lerp(sheath.position.x, this.weaponPivot.position.x, blend),
      THREE.MathUtils.lerp(sheath.position.y, this.weaponPivot.position.y, blend),
      THREE.MathUtils.lerp(sheath.position.z, this.weaponPivot.position.z, blend)
    );
    this.weaponPivot.rotation.set(
      THREE.MathUtils.lerp(sheath.rotation.x, this.weaponPivot.rotation.x, blend),
      THREE.MathUtils.lerp(sheath.rotation.y, this.weaponPivot.rotation.y, blend),
      THREE.MathUtils.lerp(sheath.rotation.z, this.weaponPivot.rotation.z, blend),
      'YXZ'
    );
  }

  #updateIdleWeaponPose(delta, elapsed) {
    const keepDrawn = elapsed - this.lastAttackFinishedAt < this.weaponSheatheDelay;
    const targetBlend = keepDrawn ? 1 : 0;
    const response = targetBlend > this.weaponDrawBlend ? 20 : 8;
    const blend = 1 - Math.exp(-Math.max(0, delta) * response);
    this.weaponDrawBlend = THREE.MathUtils.lerp(this.weaponDrawBlend, targetBlend, blend);
    if (Math.abs(this.weaponDrawBlend - targetBlend) < 0.002) {
      this.weaponDrawBlend = targetBlend;
    }
    this.#applyWeaponCarryPose(this.weaponDrawBlend);
  }

  #updateWeaponSwing(progress) {
    if (!this.weaponVisual) return;
    if (this.activeComboStyle === 'dual_daggers') {
      this.#updateDualDaggersCombo(progress);
      return;
    }
    if (this.activeComboStyle === 'spear') {
      this.#updateSpearCombo(progress);
      return;
    }
    if (this.activeComboStyle === 'heavy_two_hand') {
      this.#updateHeavyTwoHandCombo(progress);
      return;
    }
    if (this.activeAttackStyle === 'dagger_slash') {
      this.#updateDaggerSlash(progress);
      return;
    }
    const drawProgress = THREE.MathUtils.clamp(progress / 0.18, 0, 1);
    const drawBlend = 1 - Math.pow(1 - drawProgress, 3);
    this.weaponDrawBlend = drawBlend;
    if (this.activeAttackStyle === 'thrust') {
      const windupEnd = 0.34;
      const strikeEnd = 0.62;
      let extension = 0;
      let pitch = this.weaponRestRotation.x;
      let roll = this.weaponRestRotation.z;
      if (progress < windupEnd) {
        const phase = THREE.MathUtils.clamp(progress / windupEnd, 0, 1);
        const eased = phase * phase * (3 - 2 * phase);
        extension = THREE.MathUtils.lerp(0, -0.16, eased);
        pitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, 0.18, eased);
        roll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -1.26, eased);
      } else if (progress < strikeEnd) {
        const phase = THREE.MathUtils.clamp(
          (progress - windupEnd) / (strikeEnd - windupEnd),
          0,
          1
        );
        const eased = 1 - Math.pow(1 - phase, 3);
        extension = THREE.MathUtils.lerp(-0.16, 0.48, eased);
        pitch = THREE.MathUtils.lerp(0.18, -0.18, eased);
        roll = THREE.MathUtils.lerp(-1.26, -1.66, eased);
      } else {
        const phase = THREE.MathUtils.clamp((progress - strikeEnd) / (1 - strikeEnd), 0, 1);
        const eased = phase * phase * (3 - 2 * phase);
        extension = THREE.MathUtils.lerp(0.48, 0, eased);
        pitch = THREE.MathUtils.lerp(-0.18, this.weaponRestRotation.x, eased);
        roll = THREE.MathUtils.lerp(-1.66, this.weaponRestRotation.z, eased);
      }
      this.weaponSwingYaw = 0;
      this.weaponPivot.position.set(
        this.weaponRestPosition.x,
        this.weaponRestPosition.y,
        this.weaponRestPosition.z - extension
      );
      this.weaponPivot.rotation.set(pitch, 0, roll, 'YXZ');
      this.#blendCurrentWeaponPoseFromSheath(drawBlend);
      return;
    }
    this.weaponPivot.position.set(
      this.weaponRestPosition.x,
      this.weaponRestPosition.y,
      this.weaponRestPosition.z
    );
    let yaw;
    let roll;
    let pitch;
    if (progress < 0.28) {
      const phase = THREE.MathUtils.clamp(progress / 0.28, 0, 1);
      const eased = phase * phase * (3 - 2 * phase);
      yaw = THREE.MathUtils.lerp(0, -1.02, eased);
      roll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -1.42, eased);
      pitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, 0.22, eased);
    } else if (progress < 0.56) {
      const phase = THREE.MathUtils.clamp((progress - 0.28) / 0.28, 0, 1);
      const eased = 1 - Math.pow(1 - phase, 3);
      yaw = THREE.MathUtils.lerp(-1.02, 1.18, eased);
      roll = THREE.MathUtils.lerp(-1.42, -1.08, eased);
      pitch = THREE.MathUtils.lerp(0.22, -0.28, eased);
    } else {
      const phase = THREE.MathUtils.clamp((progress - 0.56) / 0.44, 0, 1);
      const eased = phase * phase * (3 - 2 * phase);
      yaw = THREE.MathUtils.lerp(1.18, 0, eased);
      roll = THREE.MathUtils.lerp(-1.08, this.weaponRestRotation.z, eased);
      pitch = THREE.MathUtils.lerp(-0.28, this.weaponRestRotation.x, eased);
    }
    this.weaponSwingYaw = yaw;
    this.weaponPivot.rotation.set(pitch, yaw, roll, 'YXZ');
    this.#blendCurrentWeaponPoseFromSheath(drawBlend);
  }

  #updateDaggerSlash(progress) {
    const drawEnd = 0.22;
    const strikeEnd = 0.56;
    let phase;
    let eased;
    let x;
    let y;
    let z;
    let pitch;
    let yaw;
    let roll;

    if (progress < drawEnd) {
      phase = THREE.MathUtils.clamp(progress / drawEnd, 0, 1);
      eased = 1 - Math.pow(1 - phase, 3);
      this.weaponDrawBlend = eased;
      x = THREE.MathUtils.lerp(this.daggerBeltPosition.x, this.weaponRestPosition.x, eased);
      y = THREE.MathUtils.lerp(this.daggerBeltPosition.y, this.weaponRestPosition.y, eased);
      z = THREE.MathUtils.lerp(this.daggerBeltPosition.z, this.weaponRestPosition.z, eased);
      pitch = THREE.MathUtils.lerp(this.daggerBeltRotation.x, 0.28, eased);
      yaw = THREE.MathUtils.lerp(this.daggerBeltRotation.y, -1.14, eased);
      roll = THREE.MathUtils.lerp(this.daggerBeltRotation.z, -1.12, eased);
    } else if (progress < strikeEnd) {
      phase = THREE.MathUtils.clamp((progress - drawEnd) / (strikeEnd - drawEnd), 0, 1);
      eased = 1 - Math.pow(1 - phase, 3);
      this.weaponDrawBlend = 1;
      x = THREE.MathUtils.lerp(this.weaponRestPosition.x, 0.61, eased);
      y = THREE.MathUtils.lerp(this.weaponRestPosition.y, 0.78, eased);
      z = THREE.MathUtils.lerp(this.weaponRestPosition.z, -0.31, eased);
      pitch = THREE.MathUtils.lerp(0.28, -0.34, eased);
      yaw = THREE.MathUtils.lerp(-1.14, 1.42, eased);
      roll = THREE.MathUtils.lerp(-1.12, -0.92, eased);
    } else {
      phase = THREE.MathUtils.clamp((progress - strikeEnd) / (1 - strikeEnd), 0, 1);
      eased = phase * phase * (3 - 2 * phase);
      this.weaponDrawBlend = 1;
      x = THREE.MathUtils.lerp(0.61, this.weaponRestPosition.x, eased);
      y = THREE.MathUtils.lerp(0.78, this.weaponRestPosition.y, eased);
      z = THREE.MathUtils.lerp(-0.31, this.weaponRestPosition.z, eased);
      pitch = THREE.MathUtils.lerp(-0.34, this.weaponRestRotation.x, eased);
      yaw = THREE.MathUtils.lerp(1.42, this.weaponRestRotation.y, eased);
      roll = THREE.MathUtils.lerp(-0.92, this.weaponRestRotation.z, eased);
    }

    this.weaponSwingYaw = yaw;
    this.weaponPivot.position.set(x, y, z);
    this.weaponPivot.rotation.set(pitch, yaw, roll, 'YXZ');
  }

  #updateDualDaggersCombo(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const drawProgress = THREE.MathUtils.clamp(safeProgress / 0.13, 0, 1);
    const drawBlend = 1 - Math.pow(1 - drawProgress, 3);
    this.weaponDrawBlend = drawBlend;
    this.weaponPivot.position.set(
      this.weaponRestPosition.x,
      this.weaponRestPosition.y,
      this.weaponRestPosition.z
    );
    this.weaponPivot.rotation.set(
      this.weaponRestRotation.x,
      this.weaponRestRotation.y,
      this.weaponRestRotation.z,
      'YXZ'
    );
    const right = this.weaponVisual.getObjectByName('dual-daggers-right-hand-pivot');
    const left = this.weaponVisual.getObjectByName('dual-daggers-left-hand-pivot');
    if (!right || !left) return;
    right.position.set(0.13, 0, 0);
    left.position.set(-0.34, 0, 0);
    right.rotation.set(0, 0, -0.08);
    left.rotation.set(0, 0, 0.10);

    const strike = THREE.MathUtils.clamp((safeProgress - 0.20) / 0.40, 0, 1);
    const recovery = THREE.MathUtils.clamp((safeProgress - 0.60) / 0.40, 0, 1);
    const arc = Math.sin(strike * Math.PI) * (1 - recovery * 0.32);
    const sweep = THREE.MathUtils.smoothstep(strike, 0, 1);
    if (this.attackComboStage === 1) {
      right.rotation.y = THREE.MathUtils.lerp(-1.05, 1.34, sweep);
      right.rotation.z -= arc * 0.62;
      right.position.z = -arc * 0.22;
      left.rotation.y = -0.34;
      this.parts['right-arm'].rotation.x -= arc * 0.72;
    } else if (this.attackComboStage === 2) {
      left.rotation.y = THREE.MathUtils.lerp(1.05, -1.34, sweep);
      left.rotation.z += arc * 0.62;
      left.position.z = -arc * 0.22;
      right.rotation.y = 0.34;
      this.parts['left-arm'].rotation.x -= arc * 0.72;
    } else {
      const cross = THREE.MathUtils.lerp(0.18, -0.68, sweep);
      right.rotation.set(-arc * 0.24, THREE.MathUtils.lerp(-1.22, 0.58, sweep), cross - 0.70);
      left.rotation.set(-arc * 0.24, THREE.MathUtils.lerp(1.22, -0.58, sweep), -cross + 0.70);
      right.position.set(0.17 - sweep * 0.13, arc * 0.08, -arc * 0.30);
      left.position.set(-0.38 + sweep * 0.13, arc * 0.08, -arc * 0.30);
      this.parts['left-arm'].rotation.x -= arc * 0.88;
      this.parts['right-arm'].rotation.x -= arc * 0.88;
      this.visual.rotation.z += Math.sin(safeProgress * Math.PI) * 0.085;
    }
    this.weaponSwingYaw = this.attackComboStage === 2 ? -sweep : sweep;
    this.#blendCurrentWeaponPoseFromSheath(drawBlend);
  }

  #updateSpearCombo(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const drawProgress = THREE.MathUtils.clamp(safeProgress / 0.16, 0, 1);
    const drawBlend = 1 - Math.pow(1 - drawProgress, 3);
    this.weaponDrawBlend = drawBlend;
    let x = this.weaponRestPosition.x;
    let y = this.weaponRestPosition.y;
    let z = this.weaponRestPosition.z;
    let pitch = this.weaponRestRotation.x;
    let yaw = 0;
    let roll = this.weaponRestRotation.z;

    if (this.attackComboStage < 3) {
      const side = this.attackComboStage === 1 ? -1 : 1;
      const windup = THREE.MathUtils.clamp(safeProgress / 0.32, 0, 1);
      const strike = THREE.MathUtils.clamp((safeProgress - 0.32) / 0.30, 0, 1);
      const recovery = THREE.MathUtils.clamp((safeProgress - 0.62) / 0.38, 0, 1);
      const extension = safeProgress < 0.32
        ? THREE.MathUtils.lerp(0, -0.18, THREE.MathUtils.smoothstep(windup, 0, 1))
        : safeProgress < 0.62
          ? THREE.MathUtils.lerp(-0.18, 0.68, 1 - Math.pow(1 - strike, 3))
          : THREE.MathUtils.lerp(0.68, 0, THREE.MathUtils.smoothstep(recovery, 0, 1));
      x += side * Math.sin(safeProgress * Math.PI) * 0.08;
      z -= extension;
      pitch = THREE.MathUtils.lerp(0.12, -0.22, strike);
      yaw = side * THREE.MathUtils.lerp(0.24, -0.10, strike);
      roll = THREE.MathUtils.lerp(-1.28, -1.62, strike);
      this.parts['left-arm'].rotation.x -= Math.sin(safeProgress * Math.PI) * 0.56;
      this.parts['right-arm'].rotation.x -= Math.sin(safeProgress * Math.PI) * 0.70;
    } else {
      const windup = THREE.MathUtils.clamp(safeProgress / 0.42, 0, 1);
      const strike = THREE.MathUtils.clamp((safeProgress - 0.42) / 0.27, 0, 1);
      const recovery = THREE.MathUtils.clamp((safeProgress - 0.69) / 0.31, 0, 1);
      if (safeProgress < 0.42) {
        const eased = THREE.MathUtils.smoothstep(windup, 0, 1);
        y += eased * 0.30;
        z += eased * 0.15;
        pitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, -1.12, eased);
        roll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -2.12, eased);
      } else if (safeProgress < 0.69) {
        const eased = 1 - Math.pow(1 - strike, 3);
        y += THREE.MathUtils.lerp(0.30, -0.18, eased);
        z -= THREE.MathUtils.lerp(-0.15, 0.40, eased);
        pitch = THREE.MathUtils.lerp(-1.12, 0.42, eased);
        roll = THREE.MathUtils.lerp(-2.12, -0.76, eased);
      } else {
        const eased = THREE.MathUtils.smoothstep(recovery, 0, 1);
        y = THREE.MathUtils.lerp(this.weaponRestPosition.y - 0.18, this.weaponRestPosition.y, eased);
        z = THREE.MathUtils.lerp(this.weaponRestPosition.z - 0.40, this.weaponRestPosition.z, eased);
        pitch = THREE.MathUtils.lerp(0.42, this.weaponRestRotation.x, eased);
        roll = THREE.MathUtils.lerp(-0.76, this.weaponRestRotation.z, eased);
      }
      const strength = Math.sin(safeProgress * Math.PI);
      this.parts['left-arm'].rotation.x -= strength * 0.88;
      this.parts['right-arm'].rotation.x -= strength * 0.92;
      this.visual.rotation.z += strength * 0.055;
    }
    this.weaponSwingYaw = yaw;
    this.weaponPivot.position.set(x, y, z);
    this.weaponPivot.rotation.set(pitch, yaw, roll, 'YXZ');
    this.#blendCurrentWeaponPoseFromSheath(drawBlend);
  }

  #updateHeavyTwoHandCombo(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const drawProgress = THREE.MathUtils.clamp(safeProgress / 0.20, 0, 1);
    const drawBlend = 1 - Math.pow(1 - drawProgress, 3);
    this.weaponDrawBlend = drawBlend;
    let x = this.weaponRestPosition.x;
    let y = this.weaponRestPosition.y;
    let z = this.weaponRestPosition.z;
    let pitch = this.weaponRestRotation.x;
    let yaw = 0;
    let roll = this.weaponRestRotation.z;
    const strength = Math.sin(safeProgress * Math.PI);
    if (this.attackComboStage === 1) {
      const sweep = THREE.MathUtils.clamp((safeProgress - 0.27) / 0.34, 0, 1);
      yaw = THREE.MathUtils.lerp(-1.42, 1.52, 1 - Math.pow(1 - sweep, 3));
      roll = THREE.MathUtils.lerp(-1.54, -0.88, sweep);
      pitch = THREE.MathUtils.lerp(0.24, -0.34, sweep);
      x += strength * 0.05;
      z -= strength * 0.13;
      this.visual.rotation.z += strength * 0.13;
    } else {
      const windup = THREE.MathUtils.clamp(safeProgress / 0.46, 0, 1);
      const slam = THREE.MathUtils.clamp((safeProgress - 0.46) / 0.22, 0, 1);
      const recovery = THREE.MathUtils.clamp((safeProgress - 0.68) / 0.32, 0, 1);
      if (safeProgress < 0.46) {
        const eased = THREE.MathUtils.smoothstep(windup, 0, 1);
        y += eased * 0.40;
        z += eased * 0.16;
        pitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, -1.24, eased);
        roll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -2.18, eased);
      } else if (safeProgress < 0.68) {
        const eased = 1 - Math.pow(1 - slam, 4);
        y += THREE.MathUtils.lerp(0.40, -0.27, eased);
        z -= THREE.MathUtils.lerp(-0.16, 0.48, eased);
        pitch = THREE.MathUtils.lerp(-1.24, 0.52, eased);
        roll = THREE.MathUtils.lerp(-2.18, -0.62, eased);
      } else {
        const eased = THREE.MathUtils.smoothstep(recovery, 0, 1);
        y = THREE.MathUtils.lerp(this.weaponRestPosition.y - 0.27, this.weaponRestPosition.y, eased);
        z = THREE.MathUtils.lerp(this.weaponRestPosition.z - 0.48, this.weaponRestPosition.z, eased);
        pitch = THREE.MathUtils.lerp(0.52, this.weaponRestRotation.x, eased);
        roll = THREE.MathUtils.lerp(-0.62, this.weaponRestRotation.z, eased);
      }
      this.visual.rotation.z -= strength * 0.07;
    }
    this.parts['left-arm'].rotation.x -= strength * 0.84;
    this.parts['right-arm'].rotation.x -= strength * 0.92;
    this.parts.torso.rotation.x += this.attackComboStage === 2 ? strength * 0.30 : strength * 0.14;
    this.weaponSwingYaw = yaw;
    this.weaponPivot.position.set(x, y, z);
    this.weaponPivot.rotation.set(pitch, yaw, roll, 'YXZ');
    this.#blendCurrentWeaponPoseFromSheath(drawBlend);
  }

  #setHeavyAuraStrength(strength) {
    const safeStrength = THREE.MathUtils.clamp(Number(strength) || 0, 0, 1);
    if (Math.abs(safeStrength - this.heavyGlowStrength) < 0.004) return;
    this.heavyGlowStrength = safeStrength;
    this.heavyAura.visible = safeStrength > 0.01;
    this.heavyAuraMaterial.opacity = safeStrength * 0.16;
    const isSpark = this.heavyActionMode === 'spark_projectile';
    const isBlood = this.heavyActionMode === 'blood_spear';
    const glowColor = isSpark ? 0x766cff : isBlood ? 0xd4142e : 0xff6d16;
    this.heavyAuraMaterial.color.setHex(isSpark ? 0x9b91ff : isBlood ? 0xff2544 : 0xffa02b);

    const applyGlow = (material) => {
      if (!material?.isMeshStandardMaterial || !material.emissive) return;
      material.emissive.setHex(safeStrength > 0 ? glowColor : 0x000000);
      material.emissiveIntensity = safeStrength * 1.35;
    };
    for (const material of [
      this.materials.cloak,
      this.materials.leather,
      this.materials.darkMetal
    ]) applyGlow(material);
    for (const visual of [this.weaponVisual, this.armorVisual]) {
      visual?.traverse((object) => {
        const materials = Array.isArray(object.material)
          ? object.material
          : object.material
            ? [object.material]
            : [];
        for (const material of materials) applyGlow(material);
      });
    }
  }

  #updateHeavySpellVisual(elapsed) {
    this.whipLine.visible = false;
    this.whipLineMaterial.opacity = 0;
    const windupEnd = this.heavyWindupDuration;
    const strikeEnd = windupEnd + this.heavyStrikeDuration;
    const actionEnd = strikeEnd + this.heavyRecoveryDuration;
    let lift = 0;
    let auraStrength = 0;
    let weaponPitch = this.weaponRestRotation.x;
    let weaponRoll = this.weaponRestRotation.z;

    if (elapsed < windupEnd) {
      const progress = THREE.MathUtils.clamp(elapsed / windupEnd, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      lift = eased;
      auraStrength = (0.18 + eased * 0.82) * (0.88 + Math.sin(elapsed * 29) * 0.12);
      weaponPitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, -0.72, eased);
      weaponRoll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -1.58, eased);
    } else if (elapsed < strikeEnd) {
      const progress = THREE.MathUtils.clamp(
        (elapsed - windupEnd) / this.heavyStrikeDuration,
        0,
        1
      );
      lift = THREE.MathUtils.lerp(1, 0.62, progress);
      auraStrength = THREE.MathUtils.lerp(1, 0.42, progress);
      weaponPitch = THREE.MathUtils.lerp(-0.72, -0.20, progress);
      weaponRoll = THREE.MathUtils.lerp(-1.58, -2.08, progress);
    } else {
      const progress = this.heavyRecoveryDuration > 0
        ? THREE.MathUtils.clamp((elapsed - strikeEnd) / this.heavyRecoveryDuration, 0, 1)
        : 1;
      const eased = progress * progress * (3 - 2 * progress);
      lift = THREE.MathUtils.lerp(0.62, 0, eased);
      auraStrength = THREE.MathUtils.lerp(0.42, 0, eased);
      weaponPitch = THREE.MathUtils.lerp(-0.20, this.weaponRestRotation.x, eased);
      weaponRoll = THREE.MathUtils.lerp(-2.08, this.weaponRestRotation.z, eased);
    }

    this.heavyCleaveArc.visible = false;
    this.heavyCleaveMaterial.opacity = 0;
    this.visual.position.y += Math.sin(
      THREE.MathUtils.clamp(elapsed / Math.max(0.01, actionEnd), 0, 1) * Math.PI
    ) * 0.045;
    this.visual.rotation.z += Math.sin(elapsed * 8.5) * 0.025 * auraStrength;
    this.parts.torso.rotation.x = -0.12 * lift;
    this.parts.hood.rotation.x = -0.18 * lift;
    this.parts['left-arm'].rotation.x -= 0.62 * lift;
    this.parts['right-arm'].rotation.x -= 0.84 * lift;
    this.weaponPivot.position.set(
      this.weaponRestPosition.x,
      this.weaponRestPosition.y + 0.10 * lift,
      this.weaponRestPosition.z - 0.06 * lift
    );
    this.weaponPivot.rotation.set(weaponPitch, 0, weaponRoll, 'YXZ');
    this.#setHeavyAuraStrength(auraStrength);
  }

  #updateWhipHeavyVisual(elapsed) {
    const windupEnd = this.heavyWindupDuration;
    const strikeEnd = windupEnd + this.heavyStrikeDuration;
    const totalDuration = strikeEnd + this.heavyRecoveryDuration;
    let reach = 0.55;
    let lateralWave = 0.10;
    let opacity = 0;
    let poseStrength = 0;

    if (elapsed < windupEnd) {
      const progress = THREE.MathUtils.clamp(elapsed / windupEnd, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      reach = THREE.MathUtils.lerp(0.55, 1.15, eased);
      lateralWave = THREE.MathUtils.lerp(0.10, 0.38, eased);
      opacity = 0.18 + eased * 0.28;
      poseStrength = eased;
    } else if (elapsed < strikeEnd) {
      const progress = THREE.MathUtils.clamp(
        (elapsed - windupEnd) / this.heavyStrikeDuration,
        0,
        1
      );
      const eased = 1 - Math.pow(1 - progress, 3);
      reach = THREE.MathUtils.lerp(1.15, 3.0, eased);
      lateralWave = THREE.MathUtils.lerp(0.78, 0.10, eased);
      opacity = 0.94 - progress * 0.14;
      poseStrength = 1;
    } else {
      const progress = this.heavyRecoveryDuration > 0
        ? THREE.MathUtils.clamp((elapsed - strikeEnd) / this.heavyRecoveryDuration, 0, 1)
        : 1;
      const eased = progress * progress * (3 - 2 * progress);
      reach = THREE.MathUtils.lerp(3.0, 0.55, eased);
      lateralWave = THREE.MathUtils.lerp(0.10, 0.26, eased);
      opacity = THREE.MathUtils.lerp(0.54, 0, eased);
      poseStrength = 1 - eased;
    }

    this.getForwardVector(this.attackForward);
    const rightX = -this.attackForward.z;
    const rightZ = this.attackForward.x;
    const positionAttribute = this.whipLine.geometry.getAttribute('position');
    const count = positionAttribute.count;
    for (let index = 0; index < count; index += 1) {
      const t = count <= 1 ? 0 : index / (count - 1);
      const taper = Math.sin(t * Math.PI);
      const wave = Math.sin(t * Math.PI * 2.1 + elapsed * 14) * lateralWave * taper;
      const forwardDistance = 0.30 + reach * t;
      const handOffset = THREE.MathUtils.lerp(0.46, 0, t);
      positionAttribute.setXYZ(
        index,
        this.attackForward.x * forwardDistance + rightX * (handOffset + wave),
        0.82 + Math.sin(t * Math.PI) * 0.18 - t * 0.20,
        this.attackForward.z * forwardDistance + rightZ * (handOffset + wave)
      );
    }
    positionAttribute.needsUpdate = true;
    this.whipLine.geometry.computeBoundingSphere();
    this.whipLine.visible = opacity > 0.01;
    this.whipLineMaterial.opacity = opacity;
    this.heavyCleaveArc.visible = false;
    this.heavyCleaveMaterial.opacity = 0;
    this.visual.position.x = this.attackForward.x * 0.15 * poseStrength;
    this.visual.position.z = this.attackForward.z * 0.15 * poseStrength;
    this.parts.torso.rotation.x = 0.21 * poseStrength;
    this.parts.hood.rotation.x = 0.10 * poseStrength;
    this.parts['left-arm'].rotation.x -= 0.26 * poseStrength;
    this.parts['right-arm'].rotation.x -= 0.58 * poseStrength;
    this.weaponPivot.rotation.set(
      THREE.MathUtils.lerp(this.weaponRestRotation.x, -0.30, poseStrength),
      THREE.MathUtils.lerp(0, 0.82, poseStrength),
      THREE.MathUtils.lerp(this.weaponRestRotation.z, -1.20, poseStrength),
      'YXZ'
    );
    this.#setHeavyAuraStrength(Math.sin(
      THREE.MathUtils.clamp(elapsed / Math.max(0.01, totalDuration), 0, 1) * Math.PI
    ) * 0.42);
  }

  #updateWhipAttackVisual(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    let reach;
    let waveStrength;
    let opacity;
    if (safeProgress < 0.24) {
      const windup = safeProgress / 0.24;
      reach = THREE.MathUtils.lerp(0.55, 1.05, windup);
      waveStrength = THREE.MathUtils.lerp(0.12, 0.42, windup);
      opacity = THREE.MathUtils.lerp(0.10, 0.44, windup);
    } else if (safeProgress < 0.58) {
      const strike = (safeProgress - 0.24) / 0.34;
      const eased = 1 - Math.pow(1 - strike, 3);
      reach = THREE.MathUtils.lerp(1.05, 3.0, eased);
      waveStrength = THREE.MathUtils.lerp(0.62, 0.08, eased);
      opacity = THREE.MathUtils.lerp(0.58, 0.94, Math.sin(strike * Math.PI));
    } else {
      const recovery = (safeProgress - 0.58) / 0.42;
      reach = THREE.MathUtils.lerp(3.0, 0.55, recovery);
      waveStrength = THREE.MathUtils.lerp(0.08, 0.24, recovery);
      opacity = THREE.MathUtils.lerp(0.62, 0, recovery);
    }

    this.getForwardVector(this.attackForward);
    const rightX = -this.attackForward.z;
    const rightZ = this.attackForward.x;
    const positionAttribute = this.whipLine.geometry.getAttribute('position');
    const count = positionAttribute.count;
    for (let index = 0; index < count; index += 1) {
      const t = count <= 1 ? 0 : index / (count - 1);
      const taper = Math.sin(t * Math.PI);
      const wave = Math.sin(t * Math.PI * 2.25 + safeProgress * 13) *
        waveStrength * taper;
      const forwardDistance = 0.28 + reach * t;
      const handOffset = THREE.MathUtils.lerp(0.45, 0, t);
      positionAttribute.setXYZ(
        index,
        this.attackForward.x * forwardDistance + rightX * (handOffset + wave),
        0.82 + Math.sin(t * Math.PI) * 0.16 - t * 0.18,
        this.attackForward.z * forwardDistance + rightZ * (handOffset + wave)
      );
    }
    positionAttribute.needsUpdate = true;
    this.whipLine.geometry.computeBoundingSphere();
    this.whipLine.visible = opacity > 0.01;
    this.whipLineMaterial.opacity = opacity;
  }

  #updateHeavyCleaveVisual(elapsed) {
    if (this.heavyActionMode === 'spark_projectile' || this.heavyActionMode === 'blood_spear') {
      this.#updateHeavySpellVisual(elapsed);
      return;
    }
    if (this.heavyActionMode === 'whip_pull') {
      this.#updateWhipHeavyVisual(elapsed);
      return;
    }
    this.whipLine.visible = false;
    this.whipLineMaterial.opacity = 0;
    const windupEnd = this.heavyWindupDuration;
    const strikeEnd = windupEnd + this.heavyStrikeDuration;
    const totalDuration = strikeEnd + this.heavyRecoveryDuration;
    let lunge = 0;
    let lean = 0;
    let yaw = 0;
    let roll = this.weaponRestRotation.z;
    let pitch = this.weaponRestRotation.x;
    let auraStrength = 0;

    if (elapsed < windupEnd) {
      const progress = THREE.MathUtils.clamp(elapsed / windupEnd, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      lunge = THREE.MathUtils.lerp(0, -0.13, eased);
      lean = THREE.MathUtils.lerp(0, -0.24, eased);
      yaw = THREE.MathUtils.lerp(0, -1.48, eased);
      roll = THREE.MathUtils.lerp(this.weaponRestRotation.z, -1.22, eased);
      pitch = THREE.MathUtils.lerp(this.weaponRestRotation.x, 0.36, eased);
      auraStrength = THREE.MathUtils.lerp(0.12, 1, eased) *
        (0.88 + Math.sin(elapsed * 25) * 0.12);
      this.heavyCleaveArc.visible = false;
      this.heavyCleaveMaterial.opacity = 0;
    } else if (elapsed < strikeEnd) {
      const progress = THREE.MathUtils.clamp(
        (elapsed - windupEnd) / this.heavyStrikeDuration,
        0,
        1
      );
      const eased = 1 - Math.pow(1 - progress, 3);
      lunge = THREE.MathUtils.lerp(-0.13, 0.31, eased);
      lean = THREE.MathUtils.lerp(-0.24, 0.38, eased);
      yaw = THREE.MathUtils.lerp(-1.48, 1.62, eased);
      roll = THREE.MathUtils.lerp(-1.22, -0.92, eased);
      pitch = THREE.MathUtils.lerp(0.36, -0.34, eased);
      auraStrength = THREE.MathUtils.lerp(1, 0.38, progress);
      this.heavyCleaveArc.visible = true;
      this.heavyCleaveArc.rotation.y = this.facingAngle;
      this.heavyCleaveArc.scale.setScalar(0.92 + eased * 0.10);
      this.heavyCleaveMaterial.opacity =
        Math.sin(progress * Math.PI) * 0.72 + (1 - progress) * 0.18;
    } else {
      const progress = this.heavyRecoveryDuration > 0
        ? THREE.MathUtils.clamp(
            (elapsed - strikeEnd) / this.heavyRecoveryDuration,
            0,
            1
          )
        : 1;
      const eased = progress * progress * (3 - 2 * progress);
      lunge = THREE.MathUtils.lerp(0.31, 0, eased);
      lean = THREE.MathUtils.lerp(0.38, 0, eased);
      yaw = THREE.MathUtils.lerp(1.62, 0, eased);
      roll = THREE.MathUtils.lerp(-0.92, this.weaponRestRotation.z, eased);
      pitch = THREE.MathUtils.lerp(-0.34, this.weaponRestRotation.x, eased);
      auraStrength = THREE.MathUtils.lerp(0.34, 0, eased);
      this.heavyCleaveArc.visible = progress < 0.16;
      this.heavyCleaveMaterial.opacity = Math.max(0, 0.24 * (1 - progress / 0.16));
    }

    this.getForwardVector(this.attackForward);
    this.visual.position.x = this.attackForward.x * lunge;
    this.visual.position.z = this.attackForward.z * lunge;
    this.visual.rotation.z += Math.sin(
      THREE.MathUtils.clamp(elapsed / totalDuration, 0, 1) * Math.PI
    ) * 0.11;
    this.parts.torso.rotation.x = lean;
    this.parts.hood.rotation.x = lean * 0.46;
    this.parts['left-arm'].rotation.x += lean * 1.45 - 0.32;
    this.parts['right-arm'].rotation.x += lean * 1.70 - 0.36;
    this.weaponSwingYaw = yaw;
    this.weaponPivot.rotation.set(pitch, yaw, roll, 'YXZ');
    this.#setHeavyAuraStrength(auraStrength);
  }

  #createDashAfterimages() {
    const torsoGeometry = new THREE.BoxGeometry(0.66, 0.78, 0.34, 1, 1, 1);
    const hoodGeometry = new THREE.DodecahedronGeometry(0.31, 0);
    const legGeometry = new THREE.BoxGeometry(0.19, 0.58, 0.21, 1, 1, 1);
    const ghosts = [];

    for (let index = 0; index < 2; index += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: index === 0 ? 0xa28b80 : 0x6e5d62,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false
      });
      const ghost = new THREE.Group();
      ghost.name = `dash-afterimage-${index + 1}`;
      ghost.visible = false;
      ghost.renderOrder = 3;
      ghost.userData.dashMaterial = material;

      const torso = new THREE.Mesh(torsoGeometry, material);
      torso.position.set(0, 1.08, 0);
      const hood = new THREE.Mesh(hoodGeometry, material);
      hood.position.set(0, 1.66, 0.01);
      const leftLeg = new THREE.Mesh(legGeometry, material);
      leftLeg.position.set(-0.17, 0.33, 0);
      const rightLeg = new THREE.Mesh(legGeometry, material);
      rightLeg.position.set(0.17, 0.33, 0);
      ghost.add(torso, hood, leftLeg, rightLeg);
      this.object3d.add(ghost);
      ghosts.push(ghost);
    }
    return ghosts;
  }

  #updateDashAfterimages(progress) {
    const fade = Math.max(0, 1 - progress);
    for (let index = 0; index < this.dashGhosts.length; index += 1) {
      const ghost = this.dashGhosts[index];
      const distance = 0.26 + index * 0.30 + progress * 0.10;
      ghost.position.set(
        -this.dashDirection.x * distance,
        0.01,
        -this.dashDirection.z * distance
      );
      ghost.rotation.y = this.facingAngle;
      ghost.scale.setScalar(1 - index * 0.08);
      ghost.userData.dashMaterial.opacity = fade * (0.28 - index * 0.08);
      ghost.visible = ghost.userData.dashMaterial.opacity > 0.01;
    }
  }

  #hideDashAfterimages() {
    for (const ghost of this.dashGhosts ?? []) {
      ghost.visible = false;
      if (ghost.userData.dashMaterial) ghost.userData.dashMaterial.opacity = 0;
    }
  }

  #updateParryVisual(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const raise = THREE.MathUtils.smoothstep(safeProgress, 0, 0.22);
    const lower = 1 - THREE.MathUtils.smoothstep(safeProgress, 0.78, 1);
    const strength = Math.min(raise, lower);
    this.visual.rotation.z -= strength * 0.08;
    this.parts.torso.rotation.x = -strength * 0.13;
    this.parts['left-arm'].rotation.x = THREE.MathUtils.lerp(0.08, -1.12, strength);
    this.parts['left-arm'].rotation.z = THREE.MathUtils.lerp(-0.08, 0.42, strength);
    this.parts['right-arm'].rotation.x -= strength * 0.18;
    if (this.parryShieldPivot) {
      this.parryShieldPivot.position.set(
        THREE.MathUtils.lerp(-0.54, -0.39, strength),
        THREE.MathUtils.lerp(1.05, 1.24, strength),
        THREE.MathUtils.lerp(-0.04, -0.34, strength)
      );
      this.parryShieldPivot.rotation.set(
        THREE.MathUtils.lerp(0, -0.18, strength),
        THREE.MathUtils.lerp(0, -0.20, strength),
        THREE.MathUtils.lerp(0, 0.18, strength),
        'YXZ'
      );
    }
  }

  #updateRecoveryLockVisual(progress) {
    const safeProgress = THREE.MathUtils.clamp(Number(progress) || 0, 0, 1);
    const settle = 1 - THREE.MathUtils.smoothstep(safeProgress, 0.18, 1);
    const heavy = this.recoveryComboStyle === 'heavy_two_hand';
    const fatigue = settle * (heavy ? 1 : 0.72);
    this.visual.position.y -= fatigue * 0.045;
    this.visual.rotation.x = THREE.MathUtils.lerp(0, 0.12, fatigue);
    this.visual.rotation.z += Math.sin(safeProgress * Math.PI) * 0.035;
    this.parts.torso.rotation.x = THREE.MathUtils.lerp(0, 0.24, fatigue);
    this.parts.hood.rotation.x = THREE.MathUtils.lerp(0, 0.12, fatigue);
    this.parts['left-arm'].rotation.x = THREE.MathUtils.lerp(0.08, -0.34, fatigue);
    this.parts['right-arm'].rotation.x = THREE.MathUtils.lerp(-0.08, -0.48, fatigue);
    this.parts['left-leg'].rotation.x = THREE.MathUtils.lerp(0, 0.12, fatigue);
    this.parts['right-leg'].rotation.x = THREE.MathUtils.lerp(0, -0.10, fatigue);
    this.weaponDrawBlend = 1;
    this.#applyWeaponCarryPose(1);
  }

  update(delta, elapsed, velocity) {
    this.lastUpdateElapsed = Number.isFinite(Number(elapsed)) ? Number(elapsed) : this.lastUpdateElapsed;
    const speed = velocity.length();
    const movement = THREE.MathUtils.clamp(
      speed / Math.max(0.1, this.stats?.moveSpeed ?? 2.15),
      0,
      1
    );

    if (
      speed > 0.05 &&
      !this.isAttacking &&
      !this.isHeavyAttacking &&
      !this.isParrying &&
      !this.isRecovering
    ) {
      const targetAngle = Math.atan2(-velocity.x, -velocity.z);
      const angleDelta = Math.atan2(
        Math.sin(targetAngle - this.facingAngle),
        Math.cos(targetAngle - this.facingAngle)
      );
      this.facingAngle += angleDelta * (1 - Math.exp(-delta * 13));
      this.visual.rotation.y = this.facingAngle;
    }

    const strideTime = elapsed * (7.2 + movement * 2.6);
    const stride = Math.sin(strideTime) * 0.30 * movement;
    const counterStride = Math.sin(strideTime + Math.PI) * 0.30 * movement;
    const idleBreath = Math.sin(elapsed * 2.1) * 0.012;

    this.visual.position.set(
      0,
      Math.abs(Math.sin(strideTime)) * 0.035 * movement + idleBreath,
      0
    );
    this.visual.rotation.x = 0;
    this.visual.rotation.z = Math.sin(strideTime * 0.5) * 0.018 * movement;

    this.parts['left-leg'].rotation.x = stride;
    this.parts['right-leg'].rotation.x = counterStride;
    this.parts['left-arm'].rotation.x = counterStride * 0.78 + 0.08;
    this.parts['right-arm'].rotation.x = stride * 0.78 - 0.08;
    this.parts.torso.rotation.x = 0;
    this.parts.torso.rotation.z = Math.sin(strideTime) * 0.025 * movement;
    this.parts.hood.rotation.x = 0;
    this.parts.hood.rotation.z = Math.sin(elapsed * 1.7) * 0.018;

    if (this.isHeavyAttacking) {
      this.heavyCleaveElapsed = Math.min(
        this.heavyCleaveDuration,
        this.heavyCleaveElapsed + delta
      );
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.attackSweep.scale.setScalar(1);
      this.#hideDashAfterimages();
      this.#updateHeavyCleaveVisual(this.heavyCleaveElapsed);
      return;
    }

    if (this.isDashing) {
      this.dashElapsed = Math.min(this.dashDuration, this.dashElapsed + delta);
      const progress = THREE.MathUtils.clamp(this.dashElapsed / this.dashDuration, 0, 1);
      const lean = Math.sin(progress * Math.PI);
      this.visual.position.x = this.dashDirection.x * 0.08 * lean;
      this.visual.position.z = this.dashDirection.z * 0.08 * lean;
      this.visual.rotation.x = -0.24 * lean;
      this.visual.rotation.z = Math.sin(progress * Math.PI * 2) * 0.035;
      this.parts.torso.rotation.x = -0.20 * lean;
      this.parts.hood.rotation.x = -0.11 * lean;
      this.parts['left-arm'].rotation.x = -0.52 * lean;
      this.parts['right-arm'].rotation.x = -0.52 * lean;
      this.parts['left-leg'].rotation.x = 0.30 * lean;
      this.parts['right-leg'].rotation.x = -0.30 * lean;
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.attackSweep.scale.setScalar(1);
      this.heavyCleaveArc.visible = false;
      this.heavyCleaveMaterial.opacity = 0;
      this.whipLine.visible = false;
      this.whipLineMaterial.opacity = 0;
      this.#setHeavyAuraStrength(0);
      this.#updateIdleWeaponPose(delta, this.lastUpdateElapsed);
      this.#updateDashAfterimages(progress);
      return;
    }

    if (this.isParrying) {
      this.parryElapsed = Math.min(this.parryDuration, this.parryElapsed + delta);
      this.#hideDashAfterimages();
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.heavyCleaveArc.visible = false;
      this.heavyCleaveMaterial.opacity = 0;
      this.whipLine.visible = false;
      this.whipLineMaterial.opacity = 0;
      this.#setHeavyAuraStrength(0);
      this.#resetWeaponPose();
      this.#updateParryVisual(this.parryElapsed / this.parryDuration);
      return;
    }

    if (this.isRecovering) {
      this.recoveryLockElapsed = Math.min(
        this.recoveryLockDuration,
        this.recoveryLockElapsed + delta
      );
      this.#hideDashAfterimages();
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.heavyCleaveArc.visible = false;
      this.heavyCleaveMaterial.opacity = 0;
      this.whipLine.visible = false;
      this.whipLineMaterial.opacity = 0;
      this.#setHeavyAuraStrength(0);
      this.#updateRecoveryLockVisual(
        this.recoveryLockDuration > 0
          ? this.recoveryLockElapsed / this.recoveryLockDuration
          : 1
      );
      if (this.recoveryLockElapsed >= this.recoveryLockDuration) {
        this.cancelRecoveryLock();
      }
      return;
    }

    if (!this.isAttacking) {
      this.#hideDashAfterimages();
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.heavyCleaveArc.visible = false;
      this.heavyCleaveMaterial.opacity = 0;
      this.whipLine.visible = false;
      this.whipLineMaterial.opacity = 0;
      this.#setHeavyAuraStrength(0);
      this.#updateIdleWeaponPose(delta, this.lastUpdateElapsed);
      return;
    }

    this.attackElapsed = Math.min(this.attackDuration, this.attackElapsed + delta);
    const progress = this.attackElapsed / this.attackDuration;
    let lunge;
    let lean;
    if (progress < 0.28) {
      const windup = progress / 0.28;
      lunge = THREE.MathUtils.lerp(0, -0.075, windup);
      lean = THREE.MathUtils.lerp(0, -0.13, windup);
    } else if (progress < 0.52) {
      const strike = (progress - 0.28) / 0.24;
      const easedStrike = 1 - Math.pow(1 - strike, 3);
      lunge = THREE.MathUtils.lerp(-0.075, 0.27, easedStrike);
      lean = THREE.MathUtils.lerp(-0.13, 0.34, easedStrike);
    } else {
      const recovery = (progress - 0.52) / 0.48;
      lunge = THREE.MathUtils.lerp(0.27, 0, recovery);
      lean = THREE.MathUtils.lerp(0.34, 0, recovery);
    }

    this.getForwardVector(this.attackForward);
    this.visual.position.x = this.attackForward.x * lunge;
    this.visual.position.z = this.attackForward.z * lunge;
    this.visual.rotation.z += Math.sin(Math.min(1, progress) * Math.PI) * 0.07;
    this.parts.torso.rotation.x = lean;
    this.parts.hood.rotation.x = lean * 0.42;
    this.parts['left-arm'].rotation.x += lean * 1.55 - 0.24;
    this.parts['right-arm'].rotation.x += lean * 1.55 - 0.24;
    this.#updateWeaponSwing(progress);

    const sweepStart = 0.23;
    const sweepEnd = 0.56;
    if (this.activeAttackStyle === 'whip') {
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.attackSweep.scale.setScalar(1);
      this.#updateWhipAttackVisual(progress);
    } else if (progress >= sweepStart && progress <= sweepEnd) {
      const sweepProgress = (progress - sweepStart) / (sweepEnd - sweepStart);
      this.attackSweep.visible = true;
      this.attackSweep.rotation.y = this.facingAngle;
      if (
        this.activeAttackStyle === 'thrust' ||
        (this.activeComboStyle === 'spear' && this.attackComboStage < 3)
      ) {
        this.attackSweep.scale.set(0.34, 1, 1.18);
      } else if (this.activeComboStyle === 'heavy_two_hand') {
        const slamScale = this.attackComboStage === 2 ? 1.18 : 1.08;
        this.attackSweep.scale.setScalar(slamScale);
      } else {
        this.attackSweep.scale.setScalar(1);
      }
      this.attackSweepMaterial.opacity = Math.sin(sweepProgress * Math.PI) * 0.82;
    } else {
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.attackSweep.scale.setScalar(1);
    }

    if (this.attackElapsed >= this.attackDuration) {
      this.isAttacking = false;
      this.attackSweep.visible = false;
      this.attackSweepMaterial.opacity = 0;
      this.whipLine.visible = false;
      this.whipLineMaterial.opacity = 0;
      // CombatSystem aynı güncellemede sonraki kombo aşamasını başlatabilir.
      // Silahı burada aniden kına ışınlamak yerine bir kare daha elde tutmak,
      // zincirler arasındaki görünür pivot sıçramasını engeller.
      this.weaponDrawBlend = 1;
      this.lastAttackFinishedAt = this.lastUpdateElapsed;
      this.#applyWeaponCarryPose(1);
    }
  }

  startAttack(duration = 0.78, attackStyle = this.attackStyle, options = {}) {
    const chained = options.chained === true;
    if (
      (this.isAttacking && !chained) ||
      this.isDashing ||
      this.isHeavyAttacking ||
      this.isParrying ||
      this.isRecovering
    ) return false;
    this.attackDuration = Math.max(0.20, duration);
    this.attackElapsed = 0;
    this.isAttacking = true;
    this.activeAttackStyle = [
      'thrust',
      'dagger_slash',
      'whip',
      'dual_daggers',
      'spear',
      'heavy_two_hand'
    ].includes(attackStyle)
      ? attackStyle
      : 'swing';
    this.activeComboStyle = typeof options.comboStyle === 'string'
      ? options.comboStyle
      : this.activeAttackStyle;
    this.attackComboLength = Math.max(
      1,
      Math.min(3, Math.floor(Number(options.comboLength) || 3))
    );
    this.attackComboStage = Math.max(
      1,
      Math.min(this.attackComboLength, Math.floor(Number(options.comboStage) || 1))
    );
    this.attackIsFinisher = options.finisher === true ||
      this.attackComboStage === this.attackComboLength;
    this.weaponDrawBlend = 1;
    this.#applyWeaponCarryPose(1);
    this.attackSweep.rotation.y = this.facingAngle;
    return true;
  }

  startDash(direction, duration = 0.20) {
    if (
      this.isDashing ||
      this.isAttacking ||
      this.isHeavyAttacking ||
      this.isParrying ||
      this.isRecovering ||
      !direction
    ) return false;
    this.dashDirection.copy(direction);
    this.dashDirection.y = 0;
    if (this.dashDirection.lengthSq() <= 1e-6) this.getForwardVector(this.dashDirection);
    this.dashDirection.normalize();
    this.dashDuration = Math.max(0.05, Number(duration) || 0.20);
    this.dashElapsed = 0;
    this.isDashing = true;
    this.facingAngle = Math.atan2(-this.dashDirection.x, -this.dashDirection.z);
    this.visual.rotation.y = this.facingAngle;
    this.#updateDashAfterimages(0);
    return true;
  }

  startHeavyCleave(options = {}) {
    if (
      this.isAttacking ||
      this.isDashing ||
      this.isHeavyAttacking ||
      this.isParrying ||
      this.isRecovering
    ) return false;
    this.heavyWindupDuration = Math.max(
      0.10,
      Number(options.windupDuration) || 0.58
    );
    this.heavyStrikeDuration = Math.max(
      0.08,
      Number(options.strikeDuration) || 0.24
    );
    this.heavyRecoveryDuration = Math.max(
      0,
      Number(options.recoveryDuration) || 0
    );
    this.heavyCleaveDuration = this.heavyWindupDuration +
      this.heavyStrikeDuration +
      this.heavyRecoveryDuration;
    this.heavyCleaveElapsed = 0;
    this.isHeavyAttacking = true;
    this.weaponDrawBlend = 1;
    this.#applyWeaponCarryPose(1);
    this.heavyActionMode = [
      'spark_projectile',
      'whip_pull',
      'blood_spear'
    ].includes(options.actionMode) ? options.actionMode : 'cleave';
    this.heavyCleaveArc.rotation.y = this.facingAngle;
    this.heavyCleaveArc.visible = false;
    this.heavyCleaveMaterial.opacity = 0;
    this.whipLine.visible = false;
    this.whipLineMaterial.opacity = 0;
    this.heavyGlowStrength = -1;
    this.#setHeavyAuraStrength(0.12);
    return true;
  }

  cancelHeavyCleave() {
    this.isHeavyAttacking = false;
    this.heavyCleaveElapsed = this.heavyCleaveDuration;
    this.heavyCleaveArc.visible = false;
    this.heavyCleaveMaterial.opacity = 0;
    this.heavyCleaveArc.scale.setScalar(1);
    this.weaponDrawBlend = 0;
    this.lastAttackFinishedAt = this.lastUpdateElapsed;
    this.whipLine.visible = false;
    this.whipLineMaterial.opacity = 0;
    this.#setHeavyAuraStrength(0);
    this.visual.position.set(0, 0, 0);
    this.visual.rotation.x = 0;
    this.visual.rotation.z = 0;
    this.parts.torso.rotation.x = 0;
    this.parts.hood.rotation.x = 0;
    this.parts['left-leg'].rotation.x = 0;
    this.parts['right-leg'].rotation.x = 0;
    this.parts['left-arm'].rotation.x = 0.08;
    this.parts['right-arm'].rotation.x = -0.08;
    this.#resetWeaponPose();
  }

  cancelDash() {
    this.isDashing = false;
    this.dashElapsed = this.dashDuration;
    this.visual.position.set(0, 0, 0);
    this.visual.rotation.x = 0;
    this.visual.rotation.z = 0;
    this.parts.torso.rotation.x = 0;
    this.parts.hood.rotation.x = 0;
    this.parts['left-leg'].rotation.x = 0;
    this.parts['right-leg'].rotation.x = 0;
    this.parts['left-arm'].rotation.x = 0.08;
    this.parts['right-arm'].rotation.x = -0.08;
    this.#hideDashAfterimages();
  }

  startParry(duration = 0.40) {
    if (
      this.isDashing ||
      this.isAttacking ||
      this.isHeavyAttacking ||
      this.isParrying ||
      this.isRecovering
    ) {
      return false;
    }
    this.parryDuration = Math.max(0.08, Number(duration) || 0.40);
    this.parryElapsed = 0;
    this.isParrying = true;
    return true;
  }

  cancelParry() {
    if (!this.isParrying && !this.parryShieldPivot) return false;
    this.isParrying = false;
    this.parryElapsed = this.parryDuration;
    if (this.parryShieldPivot) {
      this.parryShieldPivot.position.set(-0.54, 1.05, -0.04);
      this.parryShieldPivot.rotation.set(0, 0, 0);
    }
    this.parts['left-arm'].rotation.x = 0.08;
    this.parts['left-arm'].rotation.z = -0.08;
    this.parts['right-arm'].rotation.x = -0.08;
    return true;
  }

  startRecoveryLock(duration = 0.35, options = {}) {
    if (this.isDashing || this.isHeavyAttacking || this.isParrying) return false;
    this.isAttacking = false;
    this.recoveryLockDuration = Math.max(0.05, Number(duration) || 0.35);
    this.recoveryLockElapsed = 0;
    this.recoveryComboStyle = typeof options.comboStyle === 'string'
      ? options.comboStyle
      : this.activeComboStyle;
    this.isRecovering = true;
    this.weaponDrawBlend = 1;
    this.#applyWeaponCarryPose(1);
    return true;
  }

  cancelRecoveryLock() {
    const wasRecovering = this.isRecovering;
    this.isRecovering = false;
    this.recoveryLockElapsed = this.recoveryLockDuration;
    this.lastAttackFinishedAt = this.lastUpdateElapsed;
    this.weaponDrawBlend = 1;
    return wasRecovering;
  }

  cancelAttack() {
    this.isAttacking = false;
    this.attackElapsed = this.attackDuration;
    this.attackSweep.visible = false;
    this.attackSweepMaterial.opacity = 0;
    this.attackSweep.scale.setScalar(1);
    this.visual.position.set(0, 0, 0);
    this.visual.rotation.x = 0;
    this.visual.rotation.z = 0;
    this.parts.torso.rotation.x = 0;
    this.parts.hood.rotation.x = 0;
    this.parts['left-leg'].rotation.x = 0;
    this.parts['right-leg'].rotation.x = 0;
    this.parts['left-arm'].rotation.x = 0.08;
    this.parts['right-arm'].rotation.x = -0.08;
    this.weaponDrawBlend = 0;
    this.attackComboStage = 1;
    this.attackComboLength = 3;
    this.attackIsFinisher = false;
    this.lastAttackFinishedAt = this.lastUpdateElapsed;
    this.#applyWeaponCarryPose(0);
  }

  setOriginClass(classId = DEFAULT_CLASS_ID) {
    const definition = resolveClassDefinition(classId);
    this.classId = definition.id;
    const palette = definition.visual;
    for (const [materialName, color] of Object.entries(palette)) {
      const material = this.materials[materialName];
      if (material?.color && Number.isFinite(Number(color))) {
        material.color.setHex(Number(color));
      }
    }
    this.#rebuildClassAccentVisual(definition);
    this.object3d.userData.selectedClass = this.classId;
    return definition;
  }

  setPersistentStats(stats = {}) {
    const parsedMaxHp = Math.floor(Number(stats?.maxHp));
    const parsedMaxStamina = Math.floor(Number(stats?.maxStamina));
    const parsedDamageReduction = Number(
      stats?.damageReduction ?? stats?.equipmentBonuses?.damageReduction
    );
    const classDefinition = this.setOriginClass(stats?.selectedClass ?? this.classId);
    const parsedMoveSpeed = Number(stats?.moveSpeed ?? classDefinition.stats.moveSpeed);
    this.stats = Object.freeze({
      selectedClass: classDefinition.id,
      maxHp: Number.isFinite(parsedMaxHp) && parsedMaxHp > 0
        ? parsedMaxHp
        : classDefinition.stats.maxHp,
      maxStamina: Number.isFinite(parsedMaxStamina) && parsedMaxStamina > 0
        ? parsedMaxStamina
        : classDefinition.stats.maxStamina,
      moveSpeed: Number.isFinite(parsedMoveSpeed) && parsedMoveSpeed > 0
        ? parsedMoveSpeed
        : classDefinition.stats.moveSpeed,
      damageReduction: Number.isFinite(parsedDamageReduction)
        ? Math.max(0, parsedDamageReduction)
        : 0
    });
    this.object3d.userData.persistentStats = this.stats;
    if (stats?.equipment) this.setEquipment(stats.equipment);
    return this.stats;
  }

  setEquipment(equipment = {}) {
    const resolveSlot = (slot) => {
      const itemId = equipment?.[slot];
      const item = getItemDefinition(itemId);
      return item?.type === slot ? item.id : null;
    };
    const nextEquipment = Object.freeze({
      weapon: resolveSlot(ITEM_TYPES.WEAPON),
      armor: resolveSlot(ITEM_TYPES.ARMOR),
      accessory: resolveSlot(ITEM_TYPES.ACCESSORY)
    });
    const weaponChanged = nextEquipment.weapon !== this.weaponItemId;
    const armorChanged = nextEquipment.armor !== this.armorItemId;
    this.equipment = nextEquipment;
    this.object3d.userData.equipment = this.equipment;

    if (weaponChanged) {
      this.#disposeWeaponVisual();
      this.#disposeDaggerSheathVisual();
      this.weaponItemId = nextEquipment.weapon;
      this.weaponDrawBlend = 0;
      this.lastAttackFinishedAt = Number.NEGATIVE_INFINITY;
      const weaponDefinition = getItemDefinition(this.weaponItemId);
      this.attackStyle = [
        'thrust',
        'dagger_slash',
        'whip',
        'dual_daggers',
        'spear',
        'heavy_two_hand'
      ].includes(weaponDefinition?.attackStyle)
        ? weaponDefinition.attackStyle
        : 'swing';
      this.activeAttackStyle = this.attackStyle;
      this.activeComboStyle = weaponDefinition?.comboStyle ?? this.attackStyle;
      if (this.weaponItemId === 'rusty_sword') {
        this.weaponVisual = this.#createRustySwordVisual();
        this.weaponPivot.add(this.weaponVisual);
      } else if ([
        'pitchfork',
        'dagger',
        'oak_stick',
        'broken_sword',
        'whip',
        'ritual_dagger',
        'dual_daggers',
        'spear',
        'war_mace'
      ].includes(this.weaponItemId)) {
        this.weaponVisual = this.#createOriginWeaponVisual(this.weaponItemId);
        if (this.weaponVisual) this.weaponPivot.add(this.weaponVisual);
        if (weaponDefinition?.sheathed === true) {
          this.daggerSheathVisual = this.#createDaggerSheathVisual();
          this.visual.add(this.daggerSheathVisual);
        }
      }
      this.#resetWeaponPose();
    }
    if (armorChanged) {
      this.#disposeArmorVisual();
      this.armorItemId = nextEquipment.armor;
      if (this.armorItemId === 'rusty_cuirass') {
        this.armorVisual = this.#createRustyCuirassVisual();
        this.armorPivot.add(this.armorVisual);
      }
    }
    return this.equipment;
  }

  get visualGearState() {
    return Object.freeze({
      weapon: this.weaponItemId,
      selectedClass: this.classId,
      attackStyle: this.attackStyle,
      comboStyle: this.activeComboStyle,
      comboStage: this.attackComboStage,
      comboLength: this.attackComboLength,
      comboFinisher: this.attackIsFinisher,
      hasWeaponVisual: Boolean(this.weaponVisual),
      daggerSheathed: getItemDefinition(this.weaponItemId)?.sheathed === true &&
        this.weaponDrawBlend < 0.05,
      weaponSheathed: this.weaponDrawBlend < 0.05,
      weaponCarrySlot: this.weaponPivot.userData.carrySlot ?? 'BACK',
      weaponDrawBlend: this.weaponDrawBlend,
      weaponPivotY: this.weaponPivot.position.y,
      weaponMeshCount: this.weaponVisual
        ? this.weaponVisual.getObjectsByProperty('isMesh', true).length
        : 0,
      armor: this.armorItemId,
      hasArmorVisual: Boolean(this.armorVisual),
      armorMeshCount: this.armorVisual
        ? this.armorVisual.getObjectsByProperty('isMesh', true).length
        : 0,
      isDashing: this.isDashing,
      visibleDashGhosts: this.dashGhosts.filter((ghost) => ghost.visible).length,
      isHeavyAttacking: this.isHeavyAttacking,
      heavyCleaveProgress: this.heavyCleaveDuration > 0
        ? THREE.MathUtils.clamp(this.heavyCleaveElapsed / this.heavyCleaveDuration, 0, 1)
        : 0,
      heavyArcVisible: this.heavyCleaveArc.visible,
      swingYaw: this.weaponSwingYaw
    });
  }

  getForwardVector(target = new THREE.Vector3()) {
    return target.set(-Math.sin(this.facingAngle), 0, -Math.cos(this.facingAngle)).normalize();
  }
}
