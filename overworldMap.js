const MAP_VERSION = 4;
export const MAP_FINAL_DEPTH = 8;

export const MAP_NODE_TYPES = Object.freeze({
  BATTLE: 'BATTLE',
  ELITE: 'ELITE',
  TREASURE: 'TREASURE',
  REST: 'REST',
  MERCHANT: 'MERCHANT',
  BOSS: 'BOSS'
});

export const ACT_ONE_PRESET = Object.freeze({
  act: 1,
  finalDepth: 4,
  victoryBonusAsh: 500,
  kicker: 'ACT I CLEARED',
  title: 'BÖLÜM 1 TAMAMLANDI'
});

export const ACT_TWO_PRESET = Object.freeze({
  act: 2,
  startDepth: 5,
  finalDepth: MAP_FINAL_DEPTH,
  victoryBonusAsh: 500,
  kicker: 'ACT II CLEARED',
  title: 'BÖLÜM 2 TAMAMLANDI'
});

export const MAP_NODE_DEFINITIONS = Object.freeze({
  [MAP_NODE_TYPES.BATTLE]: Object.freeze({
    label: 'SAVAŞ',
    shortLabel: 'S',
    description: 'Normal prosedürel zindan ve standart Kül ödülleri.',
    color: '#b9aa8b',
    glow: '#d7c49e'
  }),
  [MAP_NODE_TYPES.ELITE]: Object.freeze({
    label: 'ELİT',
    shortLabel: 'E',
    description: '%25 güçlendirilmiş düşmanlar; %50 daha fazla Kül.',
    color: '#b94b3f',
    glow: '#f0715e'
  }),
  [MAP_NODE_TYPES.TREASURE]: Object.freeze({
    label: 'HAZİNE',
    shortLabel: 'H',
    description: 'Düşmansız güvenli oda ve iki ganimet sandığı.',
    color: '#c79b3b',
    glow: '#ffd477'
  }),
  [MAP_NODE_TYPES.REST]: Object.freeze({
    label: 'SUNAK',
    shortLabel: 'U',
    description: 'Yaralarını sar veya +60 Kül için dua et.',
    color: '#4c8e85',
    glow: '#87d2c6'
  }),
  [MAP_NODE_TYPES.MERCHANT]: Object.freeze({
    label: 'TOPLAYICI',
    shortLabel: 'T',
    description: 'Kül karşılığında matara, rastgele teçhizat veya seferlik +10 Maks. HP.',
    color: '#7761a8',
    glow: '#bfa9ff'
  }),
  [MAP_NODE_TYPES.BOSS]: Object.freeze({
    label: 'KÜL ŞÖVALYESİ',
    shortLabel: 'B',
    description: 'Seferin zirvesi. Doğrudan Kül Şövalyesi arenası.',
    color: '#741f28',
    glow: '#ff5360'
  })
});

const FOREST_NODE_DEFINITIONS = Object.freeze({
  [MAP_NODE_TYPES.BATTLE]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.BATTLE],
    label: 'ORMAN SAVAŞI',
    description: 'Ay ışıklı açıklıklarda orman yaratıkları ve eski zindan düşmanları.'
  }),
  [MAP_NODE_TYPES.ELITE]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.ELITE],
    label: 'ORMAN ELİTİ',
    description: 'Karanlık Orman’ın güçlenmiş sürüsü; %50 daha fazla Kül.'
  }),
  [MAP_NODE_TYPES.TREASURE]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.TREASURE],
    label: 'KAYIP KORU',
    description: 'Sık ağaçların arasında düşmansız iki eski sandık.'
  }),
  [MAP_NODE_TYPES.REST]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.REST],
    label: 'AY SUNAĞI',
    description: 'Ormanın sessiz sunağında yaralarını sar veya Küle dua et.'
  }),
  [MAP_NODE_TYPES.MERCHANT]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.MERCHANT],
    label: 'ORMAN TOPLAYICISI',
    description: 'Ay ışığındaki seyyar Toplayıcı, Kül karşılığında üç teklif sunar.'
  }),
  [MAP_NODE_TYPES.BOSS]: Object.freeze({
    ...MAP_NODE_DEFINITIONS[MAP_NODE_TYPES.BOSS],
    label: 'LANETLİ KADİM',
    shortLabel: 'K',
    description: 'Act 2’nin en derin açıklığı; Lanetli Kadim’in kök ve zehir arenası.',
    color: '#244224',
    glow: '#74ef68'
  })
});

export function getMapNodeDefinition(nodeOrType) {
  const node = typeof nodeOrType === 'string' ? null : nodeOrType;
  const type = typeof nodeOrType === 'string' ? nodeOrType : nodeOrType?.type;
  if (node?.depth === ACT_TWO_PRESET.finalDepth) {
    return FOREST_NODE_DEFINITIONS[MAP_NODE_TYPES.BOSS];
  }
  if (node?.depth >= ACT_TWO_PRESET.startDepth) {
    return FOREST_NODE_DEFINITIONS[type] ?? MAP_NODE_DEFINITIONS[type] ?? null;
  }
  return MAP_NODE_DEFINITIONS[type] ?? null;
}

export const MAP_ENCOUNTER_CONFIGS = Object.freeze({
  [MAP_NODE_TYPES.BATTLE]: Object.freeze({
    nodeType: MAP_NODE_TYPES.BATTLE,
    width: 25,
    height: 25,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    ashRewardMultiplier: 1,
    chestCount: null,
    hasBoss: false,
    instant: false
  }),
  [MAP_NODE_TYPES.ELITE]: Object.freeze({
    nodeType: MAP_NODE_TYPES.ELITE,
    width: 25,
    height: 25,
    enemyHpMultiplier: 1.25,
    enemyDamageMultiplier: 1.25,
    ashRewardMultiplier: 1.5,
    chestCount: null,
    hasBoss: false,
    instant: false
  }),
  [MAP_NODE_TYPES.TREASURE]: Object.freeze({
    nodeType: MAP_NODE_TYPES.TREASURE,
    width: 15,
    height: 15,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    ashRewardMultiplier: 1,
    chestCount: 2,
    hasBoss: false,
    instant: false
  }),
  [MAP_NODE_TYPES.REST]: Object.freeze({
    nodeType: MAP_NODE_TYPES.REST,
    width: 15,
    height: 15,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    ashRewardMultiplier: 1,
    chestCount: 0,
    hasBoss: false,
    instant: true
  }),
  [MAP_NODE_TYPES.MERCHANT]: Object.freeze({
    nodeType: MAP_NODE_TYPES.MERCHANT,
    width: 15,
    height: 15,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    ashRewardMultiplier: 1,
    chestCount: 0,
    hasBoss: false,
    instant: true
  }),
  [MAP_NODE_TYPES.BOSS]: Object.freeze({
    nodeType: MAP_NODE_TYPES.BOSS,
    width: 15,
    height: 15,
    enemyHpMultiplier: 1,
    enemyDamageMultiplier: 1,
    ashRewardMultiplier: 1,
    chestCount: 0,
    hasBoss: true,
    instant: false
  })
});

const ACT_TWO_FINALE_ENCOUNTER_CONFIG = Object.freeze({
  nodeType: MAP_NODE_TYPES.BOSS,
  width: 21,
  height: 21,
  enemyHpMultiplier: 1,
  enemyDamageMultiplier: 1,
  ashRewardMultiplier: 1,
  chestCount: 0,
  hasBoss: true,
  instant: false,
  finale: true
});

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function normaliseSeed(seed) {
  if (typeof seed === 'string' && seed.trim() !== '') {
    const trimmed = seed.trim();
    const numeric = Number(trimmed);
    return Number.isFinite(numeric) ? Math.trunc(numeric) >>> 0 : hashString(trimmed);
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

function shuffle(values, random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function connectLayers(sourceNodes, targetNodes, random) {
  const connections = new Map(sourceNodes.map((node) => [node.id, new Set()]));
  const incoming = new Map(targetNodes.map((node) => [node.id, 0]));

  for (const source of sourceNodes) {
    const rankedTargets = [...targetNodes].sort((left, right) => (
      Math.abs(left.routeY - source.routeY) - Math.abs(right.routeY - source.routeY)
    ));
    connections.get(source.id).add(rankedTargets[0].id);
    incoming.set(rankedTargets[0].id, incoming.get(rankedTargets[0].id) + 1);
    if (rankedTargets[1] && random() < 0.58) {
      connections.get(source.id).add(rankedTargets[1].id);
      incoming.set(rankedTargets[1].id, incoming.get(rankedTargets[1].id) + 1);
    }
  }

  for (const target of targetNodes) {
    if (incoming.get(target.id) > 0) continue;
    const nearestSource = [...sourceNodes].sort((left, right) => (
      Math.abs(left.routeY - target.routeY) - Math.abs(right.routeY - target.routeY)
    ))[0];
    connections.get(nearestSource.id).add(target.id);
    incoming.set(target.id, 1);
  }

  for (const source of sourceNodes) {
    source.nextIds = [...connections.get(source.id)];
  }
}

function makeLayer(seed, depth, types) {
  const count = types.length;
  return types.map((type, index) => ({
    id: `run-${seed}-d${depth}-n${index}`,
    depth,
    index,
    type,
    routeY: (index + 1) / (count + 1),
    nextIds: []
  }));
}

function cloneMap(map) {
  const nodes = map.nodes.map((node) => Object.freeze({
    id: node.id,
    depth: node.depth,
    index: node.index,
    type: node.type,
    routeY: node.routeY,
    nextIds: Object.freeze([...node.nextIds])
  }));
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const layers = map.layers.map((layer) => Object.freeze({
    depth: layer.depth,
    nodeIds: Object.freeze(layer.nodeIds.filter((id) => nodeMap.has(id)))
  }));
  return Object.freeze({
    version: MAP_VERSION,
    seed: map.seed >>> 0,
    nodes: Object.freeze(nodes),
    layers: Object.freeze(layers)
  });
}

export function generateOverworldMap(seed) {
  const resolvedSeed = normaliseSeed(seed);
  const random = mulberry32(resolvedSeed ^ 0x8a51eaf3);
  const actOneLayers = [
    makeLayer(
      resolvedSeed,
      1,
      Array.from({ length: random() < 0.5 ? 2 : 3 }, () => MAP_NODE_TYPES.BATTLE)
    ),
    makeLayer(
      resolvedSeed,
      2,
      shuffle(
        [
          MAP_NODE_TYPES.MERCHANT,
          ...shuffle(
            [MAP_NODE_TYPES.BATTLE, MAP_NODE_TYPES.TREASURE, MAP_NODE_TYPES.ELITE],
            random
          ).slice(0, 2)
        ],
        random
      )
    ),
    makeLayer(
      resolvedSeed,
      3,
      shuffle([MAP_NODE_TYPES.REST, MAP_NODE_TYPES.ELITE], random)
    ),
    makeLayer(resolvedSeed, 4, [MAP_NODE_TYPES.BOSS])
  ];

  // İlk üç bağlantı Phase 12'nin dört katmanlı haritalarıyla deterministik kalır.
  for (let index = 0; index < actOneLayers.length - 1; index += 1) {
    connectLayers(actOneLayers[index], actOneLayers[index + 1], random);
  }

  const actTwoLayers = [
    makeLayer(
      resolvedSeed,
      5,
      Array.from({ length: random() < 0.5 ? 2 : 3 }, () => MAP_NODE_TYPES.BATTLE)
    ),
    makeLayer(
      resolvedSeed,
      6,
      shuffle(
        [
          MAP_NODE_TYPES.MERCHANT,
          ...shuffle(
            [MAP_NODE_TYPES.BATTLE, MAP_NODE_TYPES.TREASURE, MAP_NODE_TYPES.ELITE],
            random
          ).slice(0, 2)
        ],
        random
      )
    ),
    makeLayer(
      resolvedSeed,
      7,
      shuffle([MAP_NODE_TYPES.REST, MAP_NODE_TYPES.ELITE], random)
    ),
    makeLayer(resolvedSeed, 8, [MAP_NODE_TYPES.BOSS])
  ];
  const layers = [...actOneLayers, ...actTwoLayers];
  for (let index = actOneLayers.length - 1; index < layers.length - 1; index += 1) {
    connectLayers(layers[index], layers[index + 1], random);
  }

  return cloneMap({
    seed: resolvedSeed,
    nodes: layers.flat(),
    layers: layers.map((nodes, index) => ({
      depth: index + 1,
      nodeIds: nodes.map((node) => node.id)
    }))
  });
}

export function normaliseOverworldMap(value) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.nodes)) return null;
  const seed = normaliseSeed(value.seed);
  const allowedTypes = new Set(Object.values(MAP_NODE_TYPES));
  const seenIds = new Set();
  const nodes = [];

  for (const candidate of value.nodes) {
    const id = typeof candidate?.id === 'string' ? candidate.id.trim() : '';
    const depth = Math.floor(Number(candidate?.depth));
    const index = Math.floor(Number(candidate?.index));
    const type = candidate?.type;
    if (!id || seenIds.has(id) || depth < 1 || depth > MAP_FINAL_DEPTH || index < 0 ||
      !allowedTypes.has(type)) return null;
    seenIds.add(id);
    nodes.push({
      id,
      depth,
      index,
      type,
      routeY: Math.max(0.05, Math.min(0.95, Number(candidate.routeY) || 0.5)),
      nextIds: Array.isArray(candidate.nextIds)
        ? [...new Set(candidate.nextIds.filter((nextId) => typeof nextId === 'string'))]
        : []
    });
  }

  // Geçerli Phase 12 haritasını aynı seed ile, düğüm kimliklerini koruyarak uzat.
  if (nodes.every((node) => node.depth <= ACT_ONE_PRESET.finalDepth)) {
    const legacyGrouped = [1, 2, 3, 4].map((depth) => (
      nodes.filter((node) => node.depth === depth).sort((a, b) => a.index - b.index)
    ));
    const legacyValid = legacyGrouped[0].length >= 2 && legacyGrouped[0].length <= 3 &&
      legacyGrouped[1].length === 3 && legacyGrouped[2].length === 2 &&
      legacyGrouped[3].length === 1 &&
      legacyGrouped[0].every((node) => node.type === MAP_NODE_TYPES.BATTLE) &&
      legacyGrouped[3][0]?.type === MAP_NODE_TYPES.BOSS;
    return legacyValid ? generateOverworldMap(seed) : null;
  }

  const grouped = Array.from({ length: MAP_FINAL_DEPTH }, (_, index) => (
    nodes.filter((node) => node.depth === index + 1).sort((a, b) => a.index - b.index)
  ));
  // Phase 13A önizleme kayıtlarındaki ELITE finalini kimlikleri ve bağlantıları
  // bozmadan gerçek Act 2 BOSS düğümüne yükselt.
  if (grouped[7].length === 1 && grouped[7][0].type === MAP_NODE_TYPES.ELITE) {
    grouped[7][0].type = MAP_NODE_TYPES.BOSS;
  }
  const validCounts = grouped[0].length >= 2 && grouped[0].length <= 3 &&
    grouped[1].length === 3 && grouped[2].length === 2 && grouped[3].length === 1 &&
    grouped[4].length >= 2 && grouped[4].length <= 3 && grouped[5].length === 3 &&
    grouped[6].length === 2 && grouped[7].length === 1;
  if (!validCounts || grouped[0].some((node) => node.type !== MAP_NODE_TYPES.BATTLE) ||
    grouped[3][0]?.type !== MAP_NODE_TYPES.BOSS ||
    grouped[4].some((node) => node.type !== MAP_NODE_TYPES.BATTLE) ||
    grouped[7][0]?.type !== MAP_NODE_TYPES.BOSS) return null;

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  for (const node of nodes) {
    node.nextIds = node.nextIds.filter((nextId) => (
      nodeById.get(nextId)?.depth === node.depth + 1
    ));
    if (node.depth < MAP_FINAL_DEPTH && node.nextIds.length === 0) return null;
    if (node.depth === MAP_FINAL_DEPTH) node.nextIds = [];
  }

  for (let depth = 2; depth <= MAP_FINAL_DEPTH; depth += 1) {
    for (const node of grouped[depth - 1]) {
      const hasIncoming = grouped[depth - 2].some((source) => source.nextIds.includes(node.id));
      if (!hasIncoming) return null;
    }
  }

  return cloneMap({
    seed,
    nodes,
    layers: grouped.map((layerNodes, index) => ({
      depth: index + 1,
      nodeIds: layerNodes.map((node) => node.id)
    }))
  });
}

export function getMapNode(map, nodeId) {
  if (typeof nodeId !== 'string') return null;
  return map?.nodes?.find((node) => node.id === nodeId) ?? null;
}

export function isActOneBossNode(node) {
  return Boolean(
    node &&
    node.type === MAP_NODE_TYPES.BOSS &&
    node.depth === ACT_ONE_PRESET.finalDepth
  );
}

export function isActTwoNode(node) {
  return Boolean(node && node.depth >= ACT_TWO_PRESET.startDepth);
}

export function isActTwoFinalNode(node) {
  return Boolean(
    node &&
    node.type === MAP_NODE_TYPES.BOSS &&
    node.depth === ACT_TWO_PRESET.finalDepth
  );
}

export function getSelectableNodeIds(map, progress = {}) {
  if (!map?.layers?.length) return Object.freeze([]);
  const completed = new Set(
    Array.isArray(progress.completedNodeIds) ? progress.completedNodeIds : []
  );
  const activeNode = getMapNode(map, progress.activeNodeId);
  if (activeNode && !completed.has(activeNode.id)) return Object.freeze([activeNode.id]);

  const currentNode = getMapNode(map, progress.currentNodeId);
  if (!currentNode) return Object.freeze([...map.layers[0].nodeIds]);
  if (!completed.has(currentNode.id)) return Object.freeze([currentNode.id]);
  return Object.freeze(currentNode.nextIds.filter((nodeId) => !completed.has(nodeId)));
}

export function canSelectMapNode(map, progress, nodeId) {
  return getSelectableNodeIds(map, progress).includes(nodeId);
}

export function getNodeEncounterConfig(nodeOrType) {
  if (typeof nodeOrType !== 'string' && isActTwoFinalNode(nodeOrType)) {
    return ACT_TWO_FINALE_ENCOUNTER_CONFIG;
  }
  const type = typeof nodeOrType === 'string' ? nodeOrType : nodeOrType?.type;
  return MAP_ENCOUNTER_CONFIGS[type] ?? null;
}

export const SHRINE_EVENT_CHOICES = Object.freeze({
  HEAL: 'HEAL',
  PRAY_FOR_ASH: 'PRAY_FOR_ASH'
});

export const MERCHANT_OFFER_TYPES = Object.freeze({
  FLASK_REFILL: 'FLASK_REFILL',
  RANDOM_ITEM: 'RANDOM_ITEM',
  MAX_HP: 'MAX_HP'
});

export const MERCHANT_PRESET = Object.freeze({
  flaskRefillCost: 100,
  randomItemCost: 400,
  maxHpCost: 600,
  maxHpIncrease: 10,
  slots: 3
});

export const SHRINE_EVENT_PRESET = Object.freeze({
  healFraction: 0.45,
  ashReward: 60
});

export function calculateShrineOutcome(choice, health = {}) {
  const maxHp = Math.max(1, Number(health.maxHp) || 1);
  const currentHp = Math.max(0, Math.min(maxHp, Number(health.currentHp) || 0));
  if (choice === SHRINE_EVENT_CHOICES.HEAL) {
    const requestedHealing = maxHp * SHRINE_EVENT_PRESET.healFraction;
    const finalHp = Math.min(maxHp, currentHp + requestedHealing);
    return Object.freeze({
      choice,
      currentHp,
      maxHp,
      finalHp,
      healed: Math.round((finalHp - currentHp) * 100) / 100,
      ashReward: 0
    });
  }
  if (choice === SHRINE_EVENT_CHOICES.PRAY_FOR_ASH) {
    return Object.freeze({
      choice,
      currentHp,
      maxHp,
      finalHp: currentHp,
      healed: 0,
      ashReward: SHRINE_EVENT_PRESET.ashReward
    });
  }
  return null;
}

const CLASS_MAP_ICONS = Object.freeze({
  farmer: 'Ç',
  vagrant: 'S',
  novice_student: 'Ö',
  deserter: 'F',
  grave_robber: 'M',
  cultist: 'K'
});

export class OverworldHudUI {
  constructor(options = {}) {
    this.classIcon = options.classIcon ?? null;
    this.className = options.className ?? null;
    this.hpValue = options.hpValue ?? null;
    this.hpFill = options.hpFill ?? null;
    this.hpTrack = options.hpTrack ?? null;
    this.ashesValue = options.ashesValue ?? null;
  }

  update(state = {}) {
    const maxHp = Math.max(1, Number(state.maxHp) || 1);
    const currentHp = Math.max(0, Math.min(maxHp, Number(state.currentHp) || 0));
    const ratio = Math.max(0, Math.min(1, currentHp / maxHp));
    const classId = typeof state.classId === 'string' ? state.classId : 'farmer';
    if (this.classIcon) {
      this.classIcon.textContent = CLASS_MAP_ICONS[classId] ?? '?';
      this.classIcon.dataset.classId = classId;
    }
    if (this.className) this.className.textContent = String(state.className ?? 'BİLİNMEYEN');
    if (this.hpValue) this.hpValue.textContent = `HP: ${Math.ceil(currentHp)} / ${Math.ceil(maxHp)}`;
    if (this.hpFill) this.hpFill.style.transform = `scaleX(${ratio})`;
    if (this.hpTrack) {
      this.hpTrack.setAttribute('aria-valuemax', String(Math.ceil(maxHp)));
      this.hpTrack.setAttribute('aria-valuenow', String(Math.ceil(currentHp)));
    }
    if (this.ashesValue) {
      const shownAshes = state.availableAshes ?? state.runAshesEarned;
      this.ashesValue.textContent = String(Math.max(0, Math.floor(Number(shownAshes) || 0)));
    }
    return Object.freeze({ classId, currentHp, maxHp, ratio });
  }
}

export class ShrineEventUI {
  constructor(options = {}) {
    if (!options.overlay || !options.healButton || !options.ashButton) {
      throw new TypeError('ShrineEventUI overlay ve iki seçim düğmesi bekler.');
    }
    this.overlay = options.overlay;
    this.healButton = options.healButton;
    this.ashButton = options.ashButton;
    this.healthElement = options.healthElement ?? null;
    this.healPreview = options.healPreview ?? null;
    this.ashPreview = options.ashPreview ?? null;
    this.onChoice = typeof options.onChoice === 'function' ? options.onChoice : () => {};
    this.opened = false;
    this.resolving = false;
    this.health = Object.freeze({ currentHp: 0, maxHp: 1 });
    this.boundHeal = () => this.#choose(SHRINE_EVENT_CHOICES.HEAL);
    this.boundAsh = () => this.#choose(SHRINE_EVENT_CHOICES.PRAY_FOR_ASH);
    this.healButton.addEventListener('click', this.boundHeal);
    this.ashButton.addEventListener('click', this.boundAsh);
  }

  open(health = {}) {
    const maxHp = Math.max(1, Number(health.maxHp) || 1);
    const currentHp = Math.max(0, Math.min(maxHp, Number(health.currentHp) || 0));
    this.health = Object.freeze({ currentHp, maxHp });
    const healOutcome = calculateShrineOutcome(SHRINE_EVENT_CHOICES.HEAL, this.health);
    this.opened = true;
    this.resolving = false;
    this.overlay.hidden = false;
    this.overlay.classList.add('is-visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.healButton.disabled = false;
    this.ashButton.disabled = false;
    if (this.healthElement) {
      this.healthElement.textContent = `MEVCUT CAN // ${Math.ceil(currentHp)} / ${Math.ceil(maxHp)}`;
    }
    if (this.healPreview) {
      this.healPreview.textContent = `+${Math.ceil(healOutcome.healed)} HP · SONUÇ ${Math.ceil(healOutcome.finalHp)} / ${Math.ceil(maxHp)}`;
    }
    if (this.ashPreview) this.ashPreview.textContent = `+${SHRINE_EVENT_PRESET.ashReward} KÜL · CAN DEĞİŞMEZ`;
    this.healButton.focus?.({ preventScroll: true });
    return healOutcome;
  }

  close() {
    this.opened = false;
    this.resolving = false;
    this.overlay.hidden = true;
    this.overlay.classList.remove('is-visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    this.healButton.disabled = false;
    this.ashButton.disabled = false;
  }

  #choose(choice) {
    if (!this.opened || this.resolving) return;
    const outcome = calculateShrineOutcome(choice, this.health);
    if (!outcome) return;
    this.resolving = true;
    this.healButton.disabled = true;
    this.ashButton.disabled = true;
    this.onChoice(outcome);
  }

  dispose() {
    this.healButton.removeEventListener('click', this.boundHeal);
    this.ashButton.removeEventListener('click', this.boundAsh);
    this.close();
    this.onChoice = () => {};
  }
}

export class OverworldMapUI {
  constructor(options = {}) {
    if (!options.canvas?.getContext) {
      throw new TypeError('OverworldMapUI geçerli bir canvas bekler.');
    }
    this.canvas = options.canvas;
    this.context = this.canvas.getContext('2d');
    this.titleElement = options.titleElement ?? null;
    this.descriptionElement = options.descriptionElement ?? null;
    this.chooseButton = options.chooseButton ?? null;
    this.statusElement = options.statusElement ?? null;
    this.onChoose = typeof options.onChoose === 'function' ? options.onChoose : () => {};
    this.map = null;
    this.progress = null;
    this.availableIds = new Set();
    this.selectedNodeId = null;
    this.nodeHitAreas = [];
    this.disposed = false;
    this.boundPointer = (event) => this.#handlePointer(event);
    this.boundKeydown = (event) => this.#handleKeydown(event);
    this.boundChoose = () => this.#chooseSelected();
    this.boundResize = () => this.render();
    this.canvas.addEventListener('pointerup', this.boundPointer);
    this.canvas.addEventListener('keydown', this.boundKeydown);
    this.chooseButton?.addEventListener('click', this.boundChoose);
    globalThis.addEventListener?.('resize', this.boundResize);
  }

  setData(map, progress = {}) {
    this.map = map;
    this.progress = progress;
    this.availableIds = new Set(getSelectableNodeIds(map, progress));
    if (!this.availableIds.has(this.selectedNodeId)) {
      this.selectedNodeId = [...this.availableIds][0] ?? null;
    }
    this.render();
    this.#updateDetails();
  }

  render() {
    if (this.disposed || !this.context || !this.map) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssWidth = Math.max(280, Math.floor(rect.width || this.canvas.clientWidth || 960));
    const cssHeight = Math.max(160, Math.floor(rect.height || this.canvas.clientHeight || 560));
    const pixelRatio = Math.min(2, Math.max(1, globalThis.devicePixelRatio || 1));
    const targetWidth = Math.floor(cssWidth * pixelRatio);
    const targetHeight = Math.floor(cssHeight * pixelRatio);
    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }
    const context = this.context;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, cssWidth, cssHeight);

    const background = context.createLinearGradient(0, 0, 0, cssHeight);
    background.addColorStop(0, '#100f13');
    background.addColorStop(1, '#08090c');
    context.fillStyle = background;
    context.fillRect(0, 0, cssWidth, cssHeight);

    context.save();
    context.globalAlpha = 0.12;
    context.strokeStyle = '#d5c5a1';
    for (let line = -cssHeight; line < cssWidth; line += 42) {
      context.beginPath();
      context.moveTo(line, 0);
      context.lineTo(line + cssHeight, cssHeight);
      context.stroke();
    }
    context.restore();

    const mobile = cssWidth < 680;
    const verticalLayout = mobile && cssHeight >= 360;
    const paddingX = mobile ? 42 : 76;
    const paddingY = verticalLayout ? 48 : cssHeight < 260 ? 34 : 52;
    const usableWidth = cssWidth - paddingX * 2;
    const usableHeight = cssHeight - paddingY * 2;
    const completedIds = new Set(this.progress?.completedNodeIds ?? []);
    const actOneBoss = this.map.nodes.find(isActOneBossNode);
    const actTwoRevealed = Boolean(actOneBoss && completedIds.has(actOneBoss.id));
    const visibleFinalDepth = actTwoRevealed
      ? MAP_FINAL_DEPTH
      : ACT_ONE_PRESET.finalDepth;
    const visibleNodes = this.map.nodes.filter((node) => node.depth <= visibleFinalDepth);
    const depthDivisor = Math.max(1, visibleFinalDepth - 1);
    const positions = new Map();
    for (const node of visibleNodes) {
      positions.set(node.id, verticalLayout
        ? {
            x: paddingX + node.routeY * usableWidth,
            y: paddingY + ((node.depth - 1) / depthDivisor) * usableHeight
          }
        : {
            x: paddingX + ((node.depth - 1) / depthDivisor) * usableWidth,
            y: paddingY + node.routeY * usableHeight
          });
    }

    context.lineCap = 'round';
    for (const node of visibleNodes) {
      const start = positions.get(node.id);
      for (const nextId of node.nextIds) {
        const end = positions.get(nextId);
        if (!end) continue;
        const completed = this.progress?.completedNodeIds?.includes(node.id);
        const available = this.availableIds.has(nextId);
        context.strokeStyle = available ? '#b9924f' : completed ? '#76694e' : '#38363b';
        context.lineWidth = available ? (mobile ? 4 : 3) : (mobile ? 2.5 : 2);
        context.setLineDash(available ? [] : [6, 8]);
        context.beginPath();
        context.moveTo(start.x, start.y);
        if (verticalLayout) {
          const middleY = (start.y + end.y) * 0.5;
          context.bezierCurveTo(start.x, middleY, end.x, middleY, end.x, end.y);
        } else {
          const middleX = (start.x + end.x) * 0.5;
          context.bezierCurveTo(middleX, start.y, middleX, end.y, end.x, end.y);
        }
        context.stroke();
      }
    }
    context.setLineDash([]);

    this.nodeHitAreas = [];
    for (const node of visibleNodes) {
      const position = positions.get(node.id);
      const definition = getMapNodeDefinition(node);
      const available = this.availableIds.has(node.id);
      const completed = completedIds.has(node.id);
      const active = this.progress?.activeNodeId === node.id;
      const selected = this.selectedNodeId === node.id;
      const radius = node.type === MAP_NODE_TYPES.BOSS
        ? (mobile ? 32 : 30)
        : (mobile ? 27 : 25);
      this.nodeHitAreas.push({
        nodeId: node.id,
        x: position.x,
        y: position.y,
        radius: Math.max(24, radius + 7)
      });

      if (available || selected || active) {
        context.save();
        context.shadowBlur = selected ? 24 : 15;
        context.shadowColor = definition.glow;
        context.fillStyle = selected ? definition.glow : definition.color;
        context.beginPath();
        context.arc(position.x, position.y, radius + (selected ? 5 : 2), 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      context.fillStyle = completed ? '#6e674f' : available || active ? definition.color : '#29292e';
      context.strokeStyle = completed ? '#c5b477' : available ? '#f1d08a' : '#555159';
      context.lineWidth = selected ? 4 : 2;
      context.beginPath();
      context.arc(position.x, position.y, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();

      context.fillStyle = completed ? '#181719' : '#f5ead3';
      context.font = `700 ${node.type === MAP_NODE_TYPES.BOSS ? 17 : 15}px system-ui, sans-serif`;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(completed ? '✓' : definition.shortLabel, position.x, position.y + 1);

      context.fillStyle = available ? '#ead8b2' : '#817c83';
      context.font = '600 10px system-ui, sans-serif';
      context.fillText(definition.label, position.x, position.y + radius + 15);
    }

    const layerLabels = [
      'GİRİŞ', 'SEÇİM', 'HAZIRLIK', 'KÜL ŞÖVALYESİ',
      'ORMAN GİRİŞİ', 'KAYIP KORU', 'AY SUNAĞI', 'ORMANIN KALBİ'
    ];
    context.fillStyle = '#746f76';
    context.font = '700 10px system-ui, sans-serif';
    for (let index = 0; index < visibleFinalDepth; index += 1) {
      if (verticalLayout) {
        const y = paddingY + (index / depthDivisor) * usableHeight;
        context.textAlign = 'left';
        context.fillText(layerLabels[index], 8, y - 34);
      } else {
        const x = paddingX + (index / depthDivisor) * usableWidth;
        context.textAlign = 'center';
        context.fillText(layerLabels[index], x, 18);
      }
    }
  }

  #handlePointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = this.nodeHitAreas
      .map((area) => ({ ...area, distance: Math.hypot(area.x - x, area.y - y) }))
      .filter((area) => area.distance <= area.radius)
      .sort((left, right) => left.distance - right.distance)[0];
    if (!hit || !this.availableIds.has(hit.nodeId)) return;
    this.selectedNodeId = hit.nodeId;
    this.render();
    this.#updateDetails();
  }

  #handleKeydown(event) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Enter' || event.key === ' ') {
      this.#chooseSelected();
      return;
    }
    const ids = [...this.availableIds];
    if (ids.length === 0) return;
    const currentIndex = Math.max(0, ids.indexOf(this.selectedNodeId));
    const direction = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    this.selectedNodeId = ids[(currentIndex + direction + ids.length) % ids.length];
    this.render();
    this.#updateDetails();
  }

  #updateDetails() {
    const node = getMapNode(this.map, this.selectedNodeId);
    const definition = node ? getMapNodeDefinition(node) : null;
    if (this.titleElement) this.titleElement.textContent = definition?.label ?? 'ROTA TÜKENDİ';
    if (this.descriptionElement) {
      this.descriptionElement.textContent = definition?.description ??
        'Sefer tamamlandı veya geçerli bir sonraki düğüm bulunamadı.';
    }
    if (this.statusElement) {
      this.statusElement.textContent = node
        ? `KATMAN ${node.depth} / ${MAP_FINAL_DEPTH} · ${node.depth >= ACT_TWO_PRESET.startDepth ? 'ACT II · ' : 'ACT I · '}${this.availableIds.has(node.id) ? 'ULAŞILABİLİR' : 'KİLİTLİ'}`
        : 'SEFER DURUMU';
    }
    if (this.chooseButton) {
      this.chooseButton.disabled = !node || !this.availableIds.has(node.id);
      this.chooseButton.textContent = node?.type === MAP_NODE_TYPES.REST
        ? 'SUNAĞA YAKLAŞ'
        : node?.type === MAP_NODE_TYPES.MERCHANT
          ? 'TOPLAYICIYA YAKLAŞ'
        : node?.type === MAP_NODE_TYPES.BOSS
          ? 'ZİRVEYE ÇIK'
          : 'BU ROTAYI SEÇ';
    }
  }

  #chooseSelected() {
    const node = getMapNode(this.map, this.selectedNodeId);
    if (!node || !this.availableIds.has(node.id)) return;
    this.onChoose(node);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('pointerup', this.boundPointer);
    this.canvas.removeEventListener('keydown', this.boundKeydown);
    this.chooseButton?.removeEventListener('click', this.boundChoose);
    globalThis.removeEventListener?.('resize', this.boundResize);
    this.nodeHitAreas.length = 0;
  }
}
