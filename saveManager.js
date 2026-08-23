import {
  RELIC_DUPLICATE_ASH_REWARD,
  STARTING_WEAPON_IDS,
  WEAPON_FORGE_TIERS,
  EQUIPMENT_SLOT_NAMES,
  getEquipmentBonuses,
  getEquipmentSlotForItem,
  getItemDefinition,
  getWeaponForgeBonusDamage,
  isStartingWeapon,
  isKnownItem,
  isRelicItem
} from './items.js';
import {
  DEFAULT_CLASS_ID,
  getClassDefinition,
  isClassUnlocked,
  isKnownClass,
  resolveClassDefinition
} from './classes.js';
import {
  DEFAULT_UNLOCKED_SKILLS,
  deriveActiveClassSkillEffects,
  getSkillTreeDefinition,
  getSkillTreeStorageKey,
  immutableUnlockedSkills,
  normaliseUnlockedSkills
} from './skillTree.js';
import {
  ACT_TWO_PRESET,
  MAP_NODE_TYPES,
  MERCHANT_OFFER_TYPES,
  MERCHANT_PRESET,
  canSelectMapNode,
  generateOverworldMap,
  getMapNode,
  normaliseOverworldMap
} from './overworldMap.js';

export const SAVE_STORAGE_KEY = 'grimdarkRoguelite.save.v1';
export const SETTINGS_PRESET = Object.freeze({
  masterVolume: 0.52
});
export const DEFAULT_SAVE_DATA = Object.freeze({
  ashes: 0,
  totalWins: 0,
  selectedClass: DEFAULT_CLASS_ID,
  maxHp: 120,
  maxStamina: 100,
  maxHpLevel: 0,
  maxStaminaLevel: 0,
  weaponUpgrades: Object.freeze(Object.fromEntries(
    STARTING_WEAPON_IDS.map((itemId) => [itemId, 0])
  )),
  unlockedSkills: DEFAULT_UNLOCKED_SKILLS,
  expedition: null,
  settings: Object.freeze({
    masterVolume: SETTINGS_PRESET.masterVolume
  }),
  inventory: Object.freeze(['pitchfork']),
  equipment: Object.freeze({
    weapon: 'pitchfork',
    armor: null,
    accessory: null
  })
});

export const STAT_UPGRADE_PRESET = Object.freeze({
  baseCost: 50,
  increase: 10,
  maxLevel: 10
});

export const ASH_FLASK_PRESET = Object.freeze({
  capacity: 2,
  healAmount: 40
});

const STAT_CONFIG = Object.freeze({
  maxHp: Object.freeze({
    levelKey: 'maxHpLevel',
    baseValue: DEFAULT_SAVE_DATA.maxHp
  }),
  maxStamina: Object.freeze({
    levelKey: 'maxStaminaLevel',
    baseValue: DEFAULT_SAVE_DATA.maxStamina
  })
});

function resolveBrowserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normaliseAshes(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return 0;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(numericValue));
}

function normaliseWins(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return 0;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(numericValue));
}

function normaliseVolume(value, fallback = SETTINGS_PRESET.masterVolume) {
  const numericValue = Number(value);
  const resolvedValue = Number.isFinite(numericValue) ? numericValue : fallback;
  return Math.round(Math.max(0, Math.min(1, resolvedValue)) * 1000) / 1000;
}

function normaliseSettings(value) {
  return {
    masterVolume: normaliseVolume(value?.masterVolume)
  };
}

function normaliseStat(value, fallback) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue < 1) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(numericValue));
}

function normaliseLevel(value, inferredLevel = 0) {
  const numericValue = Number(value);
  const resolvedValue = Number.isFinite(numericValue)
    ? Math.floor(numericValue)
    : inferredLevel;
  return Math.max(0, Math.min(STAT_UPGRADE_PRESET.maxLevel, resolvedValue));
}

function normaliseWeaponUpgrades(value) {
  const upgrades = {};
  for (const itemId of STARTING_WEAPON_IDS) {
    const level = Math.floor(Number(value?.[itemId]) || 0);
    upgrades[itemId] = Math.max(0, Math.min(WEAPON_FORGE_TIERS.length, level));
  }
  return upgrades;
}

function immutableWeaponUpgrades(value) {
  return Object.freeze(normaliseWeaponUpgrades(value));
}

function normaliseInventory(value) {
  if (!Array.isArray(value)) return [];
  const inventory = [];
  const seen = new Set();
  for (const candidate of value) {
    if (typeof candidate !== 'string') continue;
    const itemId = candidate.trim();
    if (!isKnownItem(itemId) || seen.has(itemId)) continue;
    seen.add(itemId);
    inventory.push(itemId);
  }
  return inventory;
}

function normaliseSelectedClass(value) {
  return isKnownClass(value) ? value : DEFAULT_CLASS_ID;
}

function normaliseHealth(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  const numericValue = Number(value);
  const fallbackValue = Number.isFinite(Number(fallback)) ? Number(fallback) : 1;
  const resolvedValue = Number.isFinite(numericValue) ? numericValue : fallbackValue;
  return Math.round(Math.max(0, Math.min(maximum, resolvedValue)) * 100) / 100;
}

function normaliseFlaskCharges(value, fallback = ASH_FLASK_PRESET.capacity) {
  const numericValue = Number(value);
  const resolvedValue = Number.isFinite(numericValue)
    ? Math.floor(numericValue)
    : Math.floor(Number(fallback) || 0);
  return Math.max(0, Math.min(ASH_FLASK_PRESET.capacity, resolvedValue));
}

function normaliseRunSnapshot(value, fallback = {}) {
  const fallbackInventory = normaliseInventory(fallback.inventory);
  const inventory = Array.isArray(value?.inventory)
    ? normaliseInventory(value.inventory)
    : [...fallbackInventory];
  const equipmentSource = value?.equipment && typeof value.equipment === 'object'
    ? { equipment: value.equipment }
    : { equipment: fallback.equipment ?? {} };
  return {
    ashes: normaliseAshes(value?.ashes ?? fallback.ashes),
    weaponUpgrades: normaliseWeaponUpgrades(
      value?.weaponUpgrades ?? fallback.weaponUpgrades
    ),
    inventory,
    equipment: normaliseEquipment(equipmentSource, inventory)
  };
}

function immutableRunSnapshot(snapshot) {
  if (!snapshot) return null;
  return Object.freeze({
    ashes: snapshot.ashes,
    weaponUpgrades: immutableWeaponUpgrades(snapshot.weaponUpgrades),
    inventory: Object.freeze([...snapshot.inventory]),
    equipment: Object.freeze({
      weapon: snapshot.equipment.weapon,
      armor: snapshot.equipment.armor,
      accessory: snapshot.equipment.accessory
    })
  });
}

function normaliseExpedition(value, fallbackMaxHp = 100, snapshotFallback = {}) {
  if (!value || typeof value !== 'object') return null;
  const map = normaliseOverworldMap(value.map);
  if (!map) return null;
  const nodeIds = new Set(map.nodes.map((node) => node.id));
  const completedNodeIds = Array.isArray(value.completedNodeIds)
    ? [...new Set(value.completedNodeIds.filter((nodeId) => nodeIds.has(nodeId)))]
    : [];
  const completed = new Set(completedNodeIds);
  const currentNodeId = nodeIds.has(value.currentNodeId) ? value.currentNodeId : null;
  let activeNodeId = nodeIds.has(value.activeNodeId) ? value.activeNodeId : null;
  if (activeNodeId && completed.has(activeNodeId)) activeNodeId = null;
  if (activeNodeId && activeNodeId !== currentNodeId) activeNodeId = null;
  const startedAt = Number.isFinite(Number(value.startedAt))
    ? Math.max(0, Math.floor(Number(value.startedAt)))
    : 0;
  const maxHp = Math.max(1, normaliseHealth(value.maxHp, fallbackMaxHp));
  const currentHp = normaliseHealth(value.currentHp, maxHp, maxHp);
  const merchantPurchaseIds = Array.isArray(value.merchantPurchaseIds)
    ? [...new Set(value.merchantPurchaseIds
        .filter((purchaseId) => typeof purchaseId === 'string')
        .map((purchaseId) => purchaseId.trim())
        .filter((purchaseId) => purchaseId.length > 0 && purchaseId.length <= 160))]
    : [];
  return {
    id: typeof value.id === 'string' && value.id.trim() !== ''
      ? value.id.trim()
      : `expedition-${map.seed}`,
    seed: map.seed,
    startedAt,
    map,
    currentNodeId,
    activeNodeId,
    completedNodeIds,
    currentHp,
    maxHp,
    runAshesEarned: normaliseAshes(value.runAshesEarned),
    runAshesSpent: normaliseAshes(value.runAshesSpent),
    flaskCharges: normaliseFlaskCharges(value.flaskCharges),
    merchantPurchaseIds,
    snapshot: normaliseRunSnapshot(value.snapshot, snapshotFallback)
  };
}

function immutableExpedition(expedition) {
  if (!expedition) return null;
  return Object.freeze({
    id: expedition.id,
    seed: expedition.seed,
    startedAt: expedition.startedAt,
    map: expedition.map,
    currentNodeId: expedition.currentNodeId,
    activeNodeId: expedition.activeNodeId,
    completedNodeIds: Object.freeze([...expedition.completedNodeIds]),
    currentHp: expedition.currentHp,
    maxHp: expedition.maxHp,
    runAshesEarned: expedition.runAshesEarned,
    runAshesSpent: expedition.runAshesSpent,
    flaskCharges: expedition.flaskCharges,
    merchantPurchaseIds: Object.freeze([...expedition.merchantPurchaseIds]),
    snapshot: immutableRunSnapshot(expedition.snapshot)
  });
}

function ensureInventoryItem(inventory, itemId) {
  if (!isKnownItem(itemId) || inventory.includes(itemId)) return inventory;
  return [...inventory, itemId];
}

function normaliseEquipment(value, inventory) {
  const hasModernEquipment = Boolean(
    value?.equipment &&
    typeof value.equipment === 'object' &&
    !Array.isArray(value.equipment)
  );
  // Phase 3A kaydı yalnızca bu migrasyon dalında okunur; yeni kayıt artık equipment yazar.
  const source = hasModernEquipment
    ? value.equipment
    : { weapon: value?.equippedWeapon ?? null };
  const equipment = {};
  for (const slot of EQUIPMENT_SLOT_NAMES) {
    const itemId = source?.[slot];
    const item = getItemDefinition(itemId);
    equipment[slot] = (
      typeof itemId === 'string' &&
      inventory.includes(itemId) &&
      item?.type === slot
    ) ? itemId : null;
  }
  return equipment;
}

function normaliseSaveData(value) {
  const hadKnownClass = isKnownClass(value?.selectedClass);
  const selectedClass = normaliseSelectedClass(value?.selectedClass);
  const classDefinition = resolveClassDefinition(selectedClass);
  const inferenceHpBase = hadKnownClass ? classDefinition.stats.maxHp : 100;
  const inferenceStaminaBase = hadKnownClass ? classDefinition.stats.maxStamina : 100;
  const storedMaxHp = normaliseStat(value?.maxHp, inferenceHpBase);
  const storedMaxStamina = normaliseStat(value?.maxStamina, inferenceStaminaBase);
  const hadInventoryArray = Array.isArray(value?.inventory);
  let inventory = normaliseInventory(value?.inventory);
  if (!hadInventoryArray || !hadKnownClass) {
    inventory = ensureInventoryItem(inventory, classDefinition.startingWeapon);
  }
  const inferredHpLevel = Math.ceil(Math.max(0, storedMaxHp - inferenceHpBase) /
    STAT_UPGRADE_PRESET.increase);
  const inferredStaminaLevel = Math.ceil(
    Math.max(0, storedMaxStamina - inferenceStaminaBase) /
    STAT_UPGRADE_PRESET.increase
  );
  const maxHpLevel = Math.max(
    normaliseLevel(value?.maxHpLevel, inferredHpLevel),
    normaliseLevel(inferredHpLevel)
  );
  const maxStaminaLevel = Math.max(
    normaliseLevel(value?.maxStaminaLevel, inferredStaminaLevel),
    normaliseLevel(inferredStaminaLevel)
  );
  const equipment = normaliseEquipment(value, inventory);
  if (!hadKnownClass && equipment.weapon === null) {
    equipment.weapon = classDefinition.startingWeapon;
  }
  const unlockedSkills = normaliseUnlockedSkills(value?.unlockedSkills);
  const baseMaxHp = classDefinition.stats.maxHp +
    maxHpLevel * STAT_UPGRADE_PRESET.increase;
  const effectiveMaxHp = Math.min(
    Number.MAX_SAFE_INTEGER,
    baseMaxHp + getEquipmentBonuses(equipment).bonusMaxHp +
      deriveActiveClassSkillEffects(selectedClass, unlockedSkills).maxHpBonus
  );
  const ashes = normaliseAshes(value?.ashes);
  const totalWins = normaliseWins(value?.totalWins);
  const weaponUpgrades = normaliseWeaponUpgrades(value?.weaponUpgrades);
  const snapshotFallback = { ashes, weaponUpgrades, inventory, equipment };
  return {
    ashes,
    totalWins,
    selectedClass,
    maxHp: baseMaxHp,
    maxStamina: classDefinition.stats.maxStamina +
      maxStaminaLevel * STAT_UPGRADE_PRESET.increase,
    maxHpLevel,
    maxStaminaLevel,
    weaponUpgrades,
    unlockedSkills,
    expedition: normaliseExpedition(
      value?.expedition,
      effectiveMaxHp,
      snapshotFallback
    ),
    settings: normaliseSettings(value?.settings),
    inventory,
    equipment
  };
}

function immutableSnapshot(data) {
  return Object.freeze({
    ashes: data.ashes,
    totalWins: data.totalWins,
    selectedClass: data.selectedClass,
    maxHp: data.maxHp,
    maxStamina: data.maxStamina,
    maxHpLevel: data.maxHpLevel,
    maxStaminaLevel: data.maxStaminaLevel,
    weaponUpgrades: immutableWeaponUpgrades(data.weaponUpgrades),
    unlockedSkills: immutableUnlockedSkills(data.unlockedSkills),
    expedition: immutableExpedition(data.expedition),
    settings: Object.freeze({
      masterVolume: data.settings.masterVolume
    }),
    inventory: Object.freeze([...data.inventory]),
    equipment: Object.freeze({
      weapon: data.equipment.weapon,
      armor: data.equipment.armor,
      accessory: data.equipment.accessory
    })
  });
}

export class SaveManager {
  constructor(options = {}) {
    this.storageKey = String(options.storageKey ?? SAVE_STORAGE_KEY);
    this.storage = Object.prototype.hasOwnProperty.call(options, 'storage')
      ? options.storage
      : resolveBrowserStorage();
    this.data = normaliseSaveData(DEFAULT_SAVE_DATA);
    this.listeners = new Set();
    this.loaded = false;
    this.lastError = null;
    this.lastSaveSucceeded = false;
  }

  load() {
    let nextData = normaliseSaveData(DEFAULT_SAVE_DATA);
    let shouldInitialiseStorage = false;
    this.lastError = null;

    if (this.#hasUsableStorage()) {
      try {
        const rawData = this.storage.getItem(this.storageKey);
        if (rawData === null) {
          shouldInitialiseStorage = true;
        } else {
          nextData = normaliseSaveData(JSON.parse(rawData));
          shouldInitialiseStorage = rawData !== JSON.stringify(nextData);
        }
      } catch (error) {
        this.lastError = error;
        shouldInitialiseStorage = true;
      }
    }

    this.data = nextData;
    this.loaded = true;
    this.lastSaveSucceeded = false;

    if (shouldInitialiseStorage && this.#hasUsableStorage()) {
      this.lastSaveSucceeded = this.#persistCurrentData();
    }

    this.#emit();
    return this.snapshot;
  }

  save(data = this.data) {
    this.data = normaliseSaveData({ ...this.data, ...data });
    this.loaded = true;
    this.lastError = null;
    this.lastSaveSucceeded = this.#persistCurrentData();
    this.#emit();
    return this.snapshot;
  }

  addAshes(amount) {
    const safeAmount = normaliseAshes(amount);
    if (safeAmount <= 0) return this.snapshot;
    const currentAshes = this.loaded ? this.data.ashes : this.load().ashes;
    return this.save({
      ...this.data,
      ashes: Math.min(Number.MAX_SAFE_INTEGER, currentAshes + safeAmount)
    });
  }

  setMasterVolume(value) {
    if (!this.loaded) this.load();
    const masterVolume = normaliseVolume(value, this.data.settings.masterVolume);
    const changed = masterVolume !== this.data.settings.masterVolume;
    const data = changed
      ? this.save({
          ...this.data,
          settings: {
            ...this.data.settings,
            masterVolume
          }
        })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      reason: changed ? 'MASTER_VOLUME_UPDATED' : 'MASTER_VOLUME_UNCHANGED',
      masterVolume: data.settings.masterVolume,
      data
    });
  }

  selectClass(classId) {
    if (!this.loaded) this.load();
    if (this.data.expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'RUN_LOCKED',
        classId,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }
    const classDefinition = getClassDefinition(classId);
    if (!classDefinition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'UNKNOWN_CLASS',
        classId,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }
    if (!isClassUnlocked(classDefinition.id, this.data.totalWins)) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'CLASS_LOCKED_BY_VICTORY',
        classId,
        requiredWins: classDefinition.unlockWins ?? 1,
        totalWins: this.data.totalWins,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }

    const inventory = ensureInventoryItem(
      [...this.data.inventory],
      classDefinition.startingWeapon
    );
    const nextEquipment = {
      ...this.data.equipment,
      weapon: classDefinition.startingWeapon
    };
    const changed = this.data.selectedClass !== classDefinition.id ||
      this.data.equipment.weapon !== classDefinition.startingWeapon ||
      inventory.length !== this.data.inventory.length;
    const data = changed
      ? this.save({
          ...this.data,
          selectedClass: classDefinition.id,
          maxHp: classDefinition.stats.maxHp +
            this.data.maxHpLevel * STAT_UPGRADE_PRESET.increase,
          maxStamina: classDefinition.stats.maxStamina +
            this.data.maxStaminaLevel * STAT_UPGRADE_PRESET.increase,
          inventory,
          equipment: nextEquipment
        })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      reason: changed ? 'CLASS_SELECTED' : 'CLASS_ALREADY_SELECTED',
      classId: classDefinition.id,
      startingWeapon: classDefinition.startingWeapon,
      data,
      effectiveStats: this.effectiveStats
    });
  }

  getClassSkillQuote(tier, classId = this.data.selectedClass) {
    if (!this.loaded) this.load();
    const tree = getSkillTreeDefinition(classId);
    const tierNumber = Math.floor(Number(tier));
    const skill = tree?.skills?.[tierNumber - 1] ?? null;
    if (!tree || !skill) {
      throw new RangeError(`Bilinmeyen sınıf yeteneği: ${classId} / T${tier}`);
    }
    const storageKey = getSkillTreeStorageKey(classId);
    const flags = this.data.unlockedSkills[storageKey];
    const unlocked = flags[tierNumber - 1] === 1;
    const prerequisiteUnlocked = tierNumber === 1 || flags[tierNumber - 2] === 1;
    const activeClass = classId === this.data.selectedClass;
    const canAfford = this.data.ashes >= skill.cost;
    return Object.freeze({
      classId,
      storageKey,
      tier: tierNumber,
      skill,
      cost: skill.cost,
      ashes: this.data.ashes,
      unlocked,
      prerequisiteUnlocked,
      activeClass,
      canAfford,
      canUnlock: activeClass && !unlocked && prerequisiteUnlocked && canAfford
    });
  }

  purchaseClassSkill(tier) {
    if (!this.loaded) this.load();
    const classId = this.data.selectedClass;
    const quote = this.getClassSkillQuote(tier, classId);
    let reason = null;
    if (quote.unlocked) reason = 'ALREADY_UNLOCKED';
    else if (!quote.prerequisiteUnlocked) reason = 'PREREQUISITE_LOCKED';
    else if (!quote.canAfford) reason = 'INSUFFICIENT_ASHES';

    if (reason) {
      return Object.freeze({
        success: false,
        reason,
        classId,
        tier: quote.tier,
        skill: quote.skill,
        cost: quote.cost,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }

    const unlockedSkills = normaliseUnlockedSkills(this.data.unlockedSkills);
    unlockedSkills[quote.storageKey][quote.tier - 1] = 1;
    const data = this.save({
      ...this.data,
      ashes: this.data.ashes - quote.cost,
      unlockedSkills
    });
    return Object.freeze({
      success: true,
      reason: 'CLASS_SKILL_UNLOCKED',
      classId,
      tier: quote.tier,
      skill: quote.skill,
      cost: quote.cost,
      data,
      effectiveStats: this.effectiveStats
    });
  }

  addInventoryItem(itemId) {
    if (!this.loaded) this.load();
    const item = getItemDefinition(itemId);
    if (!item) {
      return Object.freeze({
        success: false,
        added: false,
        reason: 'UNKNOWN_ITEM',
        itemId,
        data: this.snapshot
      });
    }
    if (this.data.inventory.includes(item.id)) {
      return Object.freeze({
        success: true,
        added: false,
        reason: 'ALREADY_OWNED',
        itemId: item.id,
        data: this.snapshot
      });
    }

    const data = this.save({
      ...this.data,
      inventory: [...this.data.inventory, item.id]
    });
    return Object.freeze({
      success: true,
      added: true,
      reason: 'ITEM_ADDED',
      itemId: item.id,
      data
    });
  }

  claimRelic(itemId, options = {}) {
    if (!this.loaded) this.load();
    const item = getItemDefinition(itemId);
    if (!item || !isRelicItem(item)) {
      return Object.freeze({
        success: false,
        added: false,
        duplicate: false,
        ashAwarded: 0,
        reason: item ? 'ITEM_NOT_RELIC' : 'UNKNOWN_ITEM',
        itemId,
        data: this.snapshot
      });
    }

    const alreadyOwned = this.data.inventory.includes(item.id);
    const duplicateAshReward = normaliseAshes(
      options.duplicateAshReward ?? RELIC_DUPLICATE_ASH_REWARD
    );
    const data = alreadyOwned
      ? this.save({
          ...this.data,
          ashes: Math.min(
            Number.MAX_SAFE_INTEGER,
            this.data.ashes + duplicateAshReward
          ),
          expedition: this.data.expedition
            ? {
                ...this.data.expedition,
                runAshesEarned: Math.min(
                  Number.MAX_SAFE_INTEGER,
                  this.data.expedition.runAshesEarned + duplicateAshReward
                )
              }
            : null
        })
      : this.save({
          ...this.data,
          inventory: [...this.data.inventory, item.id]
        });

    return Object.freeze({
      success: true,
      added: !alreadyOwned,
      duplicate: alreadyOwned,
      ashAwarded: alreadyOwned ? duplicateAshReward : 0,
      reason: alreadyOwned ? 'RELIC_DUPLICATE_CONVERTED' : 'RELIC_ADDED',
      itemId: item.id,
      data
    });
  }

  equipItem(itemId) {
    if (!this.loaded) this.load();
    if (this.data.expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        equipped: false,
        reason: 'RUN_LOCKED',
        itemId,
        slot: null,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }
    const item = getItemDefinition(itemId);
    const slot = getEquipmentSlotForItem(item);
    let reason = null;
    if (!item) reason = 'UNKNOWN_ITEM';
    else if (!slot) reason = 'NOT_EQUIPPABLE';
    else if (!this.data.inventory.includes(item.id)) reason = 'ITEM_NOT_OWNED';

    if (reason) {
      return Object.freeze({
        success: false,
        changed: false,
        reason,
        itemId,
        slot,
        data: this.snapshot
      });
    }

    const changed = this.data.equipment[slot] !== item.id;
    const data = changed
      ? this.save({
          ...this.data,
          equipment: { ...this.data.equipment, [slot]: item.id }
        })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      equipped: true,
      reason: changed ? 'ITEM_EQUIPPED' : 'ALREADY_EQUIPPED',
      itemId: item.id,
      slot,
      data,
      effectiveStats: this.effectiveStats
    });
  }

  unequipItem(slot) {
    if (!this.loaded) this.load();
    if (this.data.expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        equipped: false,
        reason: 'RUN_LOCKED',
        slot,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }
    if (!EQUIPMENT_SLOT_NAMES.includes(slot)) {
      return Object.freeze({
        success: false,
        changed: false,
        equipped: false,
        reason: 'UNKNOWN_EQUIPMENT_SLOT',
        slot,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }

    const itemId = this.data.equipment[slot];
    const changed = itemId !== null;
    const data = changed
      ? this.save({
          ...this.data,
          equipment: { ...this.data.equipment, [slot]: null }
        })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      equipped: false,
      reason: changed ? 'ITEM_UNEQUIPPED' : 'SLOT_ALREADY_EMPTY',
      itemId,
      slot,
      data,
      effectiveStats: this.effectiveStats
    });
  }

  toggleEquipItem(itemId) {
    if (!this.loaded) this.load();
    const item = getItemDefinition(itemId);
    const slot = getEquipmentSlotForItem(item);
    if (slot && this.data.equipment[slot] === itemId) {
      return this.unequipItem(slot);
    }
    return this.equipItem(itemId);
  }

  startExpedition(options = {}) {
    if (!this.loaded) this.load();
    if (this.data.expedition && options.force !== true) {
      return Object.freeze({
        success: true,
        created: false,
        reason: 'EXPEDITION_ALREADY_ACTIVE',
        expedition: immutableExpedition(this.data.expedition),
        data: this.snapshot
      });
    }

    const map = generateOverworldMap(options.seed);
    const startedAt = Number.isFinite(Number(options.startedAt))
      ? Math.max(0, Math.floor(Number(options.startedAt)))
      : Date.now();
    const maxHp = Math.max(
      1,
      normaliseHealth(options.maxHp, this.effectiveStats.maxHp)
    );
    const expedition = {
      id: `expedition-${map.seed}-${startedAt}`,
      seed: map.seed,
      startedAt,
      map,
      currentNodeId: null,
      activeNodeId: null,
      completedNodeIds: [],
      currentHp: maxHp,
      maxHp,
      runAshesEarned: 0,
      runAshesSpent: 0,
      flaskCharges: ASH_FLASK_PRESET.capacity,
      merchantPurchaseIds: [],
      snapshot: {
        ashes: this.data.ashes,
        weaponUpgrades: { ...this.data.weaponUpgrades },
        inventory: [...this.data.inventory],
        equipment: { ...this.data.equipment }
      }
    };
    const data = this.save({ ...this.data, expedition });
    return Object.freeze({
      success: true,
      created: true,
      reason: 'EXPEDITION_STARTED',
      expedition: data.expedition,
      data
    });
  }

  selectExpeditionNode(nodeId) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    const node = getMapNode(expedition?.map, nodeId);
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        node: null,
        data: this.snapshot
      });
    }
    if (!node) {
      return Object.freeze({
        success: false,
        reason: 'UNKNOWN_MAP_NODE',
        node: null,
        data: this.snapshot
      });
    }
    if (!canSelectMapNode(expedition.map, expedition, node.id)) {
      return Object.freeze({
        success: false,
        reason: 'MAP_NODE_LOCKED',
        node,
        data: this.snapshot
      });
    }

    const alreadyActive = expedition.activeNodeId === node.id;
    const data = alreadyActive
      ? this.snapshot
      : this.save({
          ...this.data,
          expedition: {
            ...expedition,
            currentNodeId: node.id,
            activeNodeId: node.id
          }
        });
    return Object.freeze({
      success: true,
      reason: alreadyActive ? 'MAP_NODE_ALREADY_ACTIVE' : 'MAP_NODE_SELECTED',
      node,
      data
    });
  }

  completeExpeditionNode(nodeId = this.data.expedition?.activeNodeId) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    const node = getMapNode(expedition?.map, nodeId);
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        node: null,
        data: this.snapshot
      });
    }
    if (!node || expedition.activeNodeId !== node.id) {
      return Object.freeze({
        success: false,
        reason: node ? 'MAP_NODE_NOT_ACTIVE' : 'UNKNOWN_MAP_NODE',
        node,
        data: this.snapshot
      });
    }

    const completedNodeIds = [...new Set([...expedition.completedNodeIds, node.id])];
    const data = this.save({
      ...this.data,
      expedition: {
        ...expedition,
        currentNodeId: node.id,
        activeNodeId: null,
        completedNodeIds
      }
    });
    return Object.freeze({
      success: true,
      reason: 'MAP_NODE_COMPLETED',
      node,
      expeditionFinished: node.depth === ACT_TWO_PRESET.finalDepth,
      data
    });
  }

  setExpeditionHealth(currentHp, options = {}) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        currentHp: 0,
        maxHp: 0,
        data: this.snapshot
      });
    }

    const maxHp = Math.max(
      1,
      normaliseHealth(options.maxHp, expedition.maxHp)
    );
    const resolvedHp = normaliseHealth(currentHp, expedition.currentHp, maxHp);
    const changed = Math.abs(resolvedHp - expedition.currentHp) >= 0.01 ||
      Math.abs(maxHp - expedition.maxHp) >= 0.01;
    const data = changed
      ? this.save({
          ...this.data,
          expedition: {
            ...expedition,
            currentHp: resolvedHp,
            maxHp
          }
        })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      reason: changed ? 'EXPEDITION_HEALTH_UPDATED' : 'EXPEDITION_HEALTH_UNCHANGED',
      currentHp: data.expedition.currentHp,
      maxHp: data.expedition.maxHp,
      isDead: data.expedition.currentHp <= 0,
      data
    });
  }

  reconcileExpeditionMaxHp(maxHp = this.effectiveStats.maxHp) {
    if (!this.loaded) this.load();
    if (!this.data.expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        currentHp: 0,
        maxHp: 0,
        data: this.snapshot
      });
    }
    return this.setExpeditionHealth(this.data.expedition.currentHp, { maxHp });
  }

  healExpeditionByFraction(fraction = 0.45) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        healed: 0,
        currentHp: 0,
        maxHp: 0,
        data: this.snapshot
      });
    }
    const safeFraction = Math.max(0, Math.min(1, Number(fraction) || 0));
    const requestedHealing = expedition.maxHp * safeFraction;
    const nextHp = Math.min(expedition.maxHp, expedition.currentHp + requestedHealing);
    const healed = Math.round((nextHp - expedition.currentHp) * 100) / 100;
    const healthResult = this.setExpeditionHealth(nextHp);
    return Object.freeze({
      success: true,
      changed: healthResult.changed,
      reason: healed > 0 ? 'EXPEDITION_HEALED' : 'EXPEDITION_ALREADY_FULL_HEALTH',
      healed,
      currentHp: healthResult.currentHp,
      maxHp: healthResult.maxHp,
      data: healthResult.data
    });
  }

  useExpeditionFlask(options = {}) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        healed: 0,
        remainingCharges: 0,
        data: this.snapshot
      });
    }
    if (expedition.flaskCharges <= 0) {
      return Object.freeze({
        success: false,
        reason: 'NO_FLASK_CHARGES',
        healed: 0,
        remainingCharges: 0,
        currentHp: expedition.currentHp,
        maxHp: expedition.maxHp,
        data: this.snapshot
      });
    }
    if (expedition.currentHp <= 0) {
      return Object.freeze({
        success: false,
        reason: 'PLAYER_DEAD',
        healed: 0,
        remainingCharges: expedition.flaskCharges,
        currentHp: expedition.currentHp,
        maxHp: expedition.maxHp,
        data: this.snapshot
      });
    }

    const healAmount = Math.max(
      1,
      Number(options.healAmount ?? ASH_FLASK_PRESET.healAmount) ||
        ASH_FLASK_PRESET.healAmount
    );
    const finalHp = Math.min(expedition.maxHp, expedition.currentHp + healAmount);
    const healed = Math.round((finalHp - expedition.currentHp) * 100) / 100;
    if (healed <= 0) {
      return Object.freeze({
        success: false,
        reason: 'ALREADY_FULL_HEALTH',
        healed: 0,
        remainingCharges: expedition.flaskCharges,
        currentHp: expedition.currentHp,
        maxHp: expedition.maxHp,
        data: this.snapshot
      });
    }

    const data = this.save({
      ...this.data,
      expedition: {
        ...expedition,
        currentHp: finalHp,
        flaskCharges: expedition.flaskCharges - 1
      }
    });
    return Object.freeze({
      success: true,
      reason: 'ASH_FLASK_USED',
      healed,
      requestedHealing: healAmount,
      remainingCharges: data.expedition.flaskCharges,
      currentHp: data.expedition.currentHp,
      maxHp: data.expedition.maxHp,
      data
    });
  }

  addExpeditionAshes(amount, source = 'EXPEDITION') {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    const safeAmount = normaliseAshes(amount);
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        amount: 0,
        source: String(source),
        runAshesEarned: 0,
        data: this.snapshot
      });
    }
    if (safeAmount <= 0) {
      return Object.freeze({
        success: false,
        reason: 'INVALID_ASH_AMOUNT',
        amount: 0,
        source: String(source),
        runAshesEarned: expedition.runAshesEarned,
        data: this.snapshot
      });
    }

    const data = this.save({
      ...this.data,
      ashes: Math.min(Number.MAX_SAFE_INTEGER, this.data.ashes + safeAmount),
      expedition: {
        ...expedition,
        runAshesEarned: Math.min(
          Number.MAX_SAFE_INTEGER,
          expedition.runAshesEarned + safeAmount
        )
      }
    });
    return Object.freeze({
      success: true,
      reason: 'EXPEDITION_ASHES_ADDED',
      amount: safeAmount,
      source: String(source),
      runAshesEarned: data.expedition.runAshesEarned,
      data
    });
  }

  purchaseMerchantOffer(offerType, options = {}) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        offerType,
        cost: 0,
        data: this.snapshot
      });
    }

    const activeNode = getMapNode(expedition.map, expedition.activeNodeId);
    if (activeNode?.type !== MAP_NODE_TYPES.MERCHANT) {
      return Object.freeze({
        success: false,
        reason: 'MERCHANT_NODE_NOT_ACTIVE',
        offerType,
        cost: 0,
        data: this.snapshot
      });
    }

    const purchasePrefix = `${activeNode.id}:${offerType}`;
    if (expedition.merchantPurchaseIds.some((entry) => (
      entry === purchasePrefix || entry.startsWith(`${purchasePrefix}:`)
    ))) {
      return Object.freeze({
        success: false,
        reason: 'OFFER_ALREADY_PURCHASED',
        offerType,
        purchaseId: purchasePrefix,
        cost: 0,
        data: this.snapshot
      });
    }

    let cost = 0;
    let itemId = null;
    if (offerType === MERCHANT_OFFER_TYPES.FLASK_REFILL) {
      cost = MERCHANT_PRESET.flaskRefillCost;
      if (expedition.flaskCharges >= ASH_FLASK_PRESET.capacity) {
        return Object.freeze({
          success: false,
          reason: 'FLASK_ALREADY_FULL',
          offerType,
          purchaseId: purchasePrefix,
          cost,
          data: this.snapshot
        });
      }
    } else if (offerType === MERCHANT_OFFER_TYPES.RANDOM_ITEM) {
      cost = MERCHANT_PRESET.randomItemCost;
      itemId = typeof options.itemId === 'string' ? options.itemId : null;
      const item = getItemDefinition(itemId);
      if (!item || isRelicItem(item)) {
        return Object.freeze({
          success: false,
          reason: 'INVALID_MERCHANT_ITEM',
          offerType,
          purchaseId: purchasePrefix,
          cost,
          itemId,
          data: this.snapshot
        });
      }
      if (this.data.inventory.includes(itemId)) {
        return Object.freeze({
          success: false,
          reason: 'ITEM_ALREADY_OWNED',
          offerType,
          purchaseId: purchasePrefix,
          cost,
          itemId,
          data: this.snapshot
        });
      }
    } else if (offerType === MERCHANT_OFFER_TYPES.MAX_HP) {
      cost = MERCHANT_PRESET.maxHpCost;
    } else {
      return Object.freeze({
        success: false,
        reason: 'UNKNOWN_MERCHANT_OFFER',
        offerType,
        cost: 0,
        data: this.snapshot
      });
    }

    if (this.data.ashes < cost) {
      return Object.freeze({
        success: false,
        reason: 'INSUFFICIENT_ASHES',
        offerType,
        purchaseId: purchasePrefix,
        cost,
        ashes: this.data.ashes,
        data: this.snapshot
      });
    }

    const purchaseId = itemId
      ? `${purchasePrefix}:${itemId}`
      : purchasePrefix;
    const nextExpedition = {
      ...expedition,
      runAshesSpent: Math.min(
        Number.MAX_SAFE_INTEGER,
        expedition.runAshesSpent + cost
      ),
      merchantPurchaseIds: [...expedition.merchantPurchaseIds, purchaseId]
    };
    let inventory = [...this.data.inventory];
    if (offerType === MERCHANT_OFFER_TYPES.FLASK_REFILL) {
      nextExpedition.flaskCharges = ASH_FLASK_PRESET.capacity;
    } else if (offerType === MERCHANT_OFFER_TYPES.RANDOM_ITEM) {
      inventory.push(itemId);
    } else if (offerType === MERCHANT_OFFER_TYPES.MAX_HP) {
      nextExpedition.maxHp = Math.min(
        Number.MAX_SAFE_INTEGER,
        expedition.maxHp + MERCHANT_PRESET.maxHpIncrease
      );
      nextExpedition.currentHp = Math.min(
        nextExpedition.maxHp,
        expedition.currentHp + MERCHANT_PRESET.maxHpIncrease
      );
    }

    const data = this.save({
      ...this.data,
      ashes: this.data.ashes - cost,
      inventory,
      expedition: nextExpedition
    });
    return Object.freeze({
      success: true,
      reason: 'MERCHANT_PURCHASED',
      offerType,
      purchaseId,
      nodeId: activeNode.id,
      cost,
      itemId,
      ashesRemaining: data.ashes,
      flaskCharges: data.expedition.flaskCharges,
      currentHp: data.expedition.currentHp,
      maxHp: data.expedition.maxHp,
      runAshesSpent: data.expedition.runAshesSpent,
      data
    });
  }

  resetExpedition(reason = 'EXPEDITION_RESET') {
    if (!this.loaded) this.load();
    const previousExpedition = immutableExpedition(this.data.expedition);
    const changed = previousExpedition !== null;
    const data = changed
      ? this.save({ ...this.data, expedition: null })
      : this.snapshot;
    return Object.freeze({
      success: true,
      changed,
      reason: String(reason),
      previousExpedition,
      data
    });
  }

  rollbackExpedition(reason = 'PLAYER_DEATH') {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        lostRunAshes: 0,
        restoredAshes: this.data.ashes,
        restoredInventory: Object.freeze([...this.data.inventory]),
        previousExpedition: null,
        data: this.snapshot
      });
    }

    const previousExpedition = immutableExpedition(expedition);
    const snapshot = expedition.snapshot;
    const lostRunAshes = Math.max(
      0,
      expedition.runAshesEarned - expedition.runAshesSpent
    );
    const data = this.save({
      ...this.data,
      ashes: snapshot.ashes,
      weaponUpgrades: { ...snapshot.weaponUpgrades },
      inventory: [...snapshot.inventory],
      equipment: { ...snapshot.equipment },
      expedition: null
    });
    return Object.freeze({
      success: true,
      changed: true,
      reason: String(reason),
      lostRunAshes,
      restoredAshes: data.ashes,
      restoredInventory: data.inventory,
      previousExpedition,
      data
    });
  }

  surrenderExpedition(options = {}) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        changed: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        committedRunAshes: 0,
        forfeitedRunAshes: 0,
        sacrificedItemId: null,
        remainingAshes: this.data.ashes,
        previousExpedition: null,
        data: this.snapshot
      });
    }

    const previousExpedition = immutableExpedition(expedition);
    const committedRunAshes = Math.floor(expedition.runAshesEarned * 0.50);
    const forfeitedRunAshes = expedition.runAshesEarned - committedRunAshes;
    const equippedIds = new Set(
      Object.values(this.data.equipment).filter((itemId) => typeof itemId === 'string')
    );
    const eligibleItemIds = this.data.inventory.filter(
      (itemId) => !equippedIds.has(itemId) && !isRelicItem(itemId)
    );
    const random = typeof options.random === 'function' ? options.random : Math.random;
    const randomSample = Math.max(
      0,
      Math.min(0.999999, Number(random()) || 0)
    );
    const sacrificedItemId = eligibleItemIds.length > 0
      ? eligibleItemIds[Math.floor(randomSample * eligibleItemIds.length)]
      : null;
    const inventory = sacrificedItemId
      ? this.data.inventory.filter((itemId) => itemId !== sacrificedItemId)
      : [...this.data.inventory];
    const remainingAshes = Math.max(0, Math.min(
      Number.MAX_SAFE_INTEGER,
      expedition.snapshot.ashes + committedRunAshes - expedition.runAshesSpent
    ));
    const data = this.save({
      ...this.data,
      ashes: remainingAshes,
      weaponUpgrades: { ...expedition.snapshot.weaponUpgrades },
      inventory,
      equipment: { ...this.data.equipment },
      expedition: null
    });
    return Object.freeze({
      success: true,
      changed: true,
      reason: String(options.reason ?? 'PLAYER_SURRENDERED'),
      committedRunAshes,
      forfeitedRunAshes,
      runAshesSpent: expedition.runAshesSpent,
      lostRunAshes: forfeitedRunAshes,
      sacrificedItemId,
      eligibleItemIds: Object.freeze([...eligibleItemIds]),
      remainingAshes: data.ashes,
      previousExpedition,
      data
    });
  }

  abandonExpedition(reason = 'PLAYER_ABANDONED') {
    return this.surrenderExpedition({ reason });
  }

  completeExpeditionVictory(options = {}) {
    if (!this.loaded) this.load();
    const expedition = this.data.expedition;
    if (!expedition) {
      return Object.freeze({
        success: false,
        reason: 'NO_ACTIVE_EXPEDITION',
        victoryBonusAsh: 0,
        totalRunAshes: 0,
        data: this.snapshot
      });
    }

    const finalNode = getMapNode(expedition.map, expedition.currentNodeId);
    const finalNodeCompleted = Boolean(
      finalNode?.depth === ACT_TWO_PRESET.finalDepth &&
      expedition.completedNodeIds.includes(finalNode.id)
    );
    if (!finalNodeCompleted && options.force !== true) {
      return Object.freeze({
        success: false,
        reason: 'ACT_TWO_FINALE_NOT_COMPLETED',
        victoryBonusAsh: 0,
        totalRunAshes: Math.max(0, expedition.runAshesEarned - expedition.runAshesSpent),
        data: this.snapshot
      });
    }

    const victoryBonusAsh = normaliseAshes(
      options.victoryBonusAsh ?? ACT_TWO_PRESET.victoryBonusAsh
    );
    const previousExpedition = immutableExpedition(expedition);
    const grossRunAshes = Math.min(
      Number.MAX_SAFE_INTEGER,
      expedition.runAshesEarned + victoryBonusAsh
    );
    const totalRunAshes = Math.max(0, grossRunAshes - expedition.runAshesSpent);
    const restoredMaxHp = this.effectiveStats.maxHp;
    const data = this.save({
      ...this.data,
      ashes: Math.min(
        Number.MAX_SAFE_INTEGER,
        expedition.snapshot.ashes + totalRunAshes
      ),
      totalWins: Math.min(Number.MAX_SAFE_INTEGER, this.data.totalWins + 1),
      expedition: null
    });
    return Object.freeze({
      success: true,
      reason: 'ACT_TWO_CLEARED',
      victoryBonusAsh,
      grossRunAshes,
      runAshesSpent: expedition.runAshesSpent,
      totalRunAshes,
      restoredHp: restoredMaxHp,
      restoredMaxHp,
      restoredFlaskCharges: ASH_FLASK_PRESET.capacity,
      totalWins: data.totalWins,
      previousExpedition,
      data
    });
  }

  getWeaponForgeQuote(classId = this.data.selectedClass) {
    if (!this.loaded) this.load();
    const classDefinition = getClassDefinition(classId);
    if (!classDefinition || !isStartingWeapon(classDefinition.startingWeapon)) {
      return Object.freeze({
        success: false,
        reason: classDefinition ? 'WEAPON_NOT_FORGEABLE' : 'UNKNOWN_CLASS',
        classId,
        weaponId: classDefinition?.startingWeapon ?? null,
        level: 0,
        maxLevel: WEAPON_FORGE_TIERS.length,
        currentBonusDamage: 0,
        nextTier: null,
        runLocked: Boolean(this.data.expedition),
        canAfford: false,
        canUpgrade: false,
        ashes: this.data.ashes
      });
    }
    const weaponId = classDefinition.startingWeapon;
    const level = this.data.weaponUpgrades[weaponId] ?? 0;
    const isMaxLevel = level >= WEAPON_FORGE_TIERS.length;
    const nextTier = isMaxLevel ? null : WEAPON_FORGE_TIERS[level];
    const runLocked = Boolean(this.data.expedition);
    const canAfford = Boolean(nextTier && this.data.ashes >= nextTier.cost);
    return Object.freeze({
      success: true,
      reason: isMaxLevel ? 'MAX_LEVEL' : 'FORGE_QUOTE_READY',
      classId: classDefinition.id,
      weaponId,
      weapon: getItemDefinition(weaponId),
      level,
      maxLevel: WEAPON_FORGE_TIERS.length,
      currentBonusDamage: getWeaponForgeBonusDamage(level),
      nextTier,
      isMaxLevel,
      runLocked,
      canAfford,
      canUpgrade: !runLocked && !isMaxLevel && canAfford,
      ashes: this.data.ashes
    });
  }

  purchaseStartingWeaponUpgrade(classId = this.data.selectedClass) {
    const quote = this.getWeaponForgeQuote(classId);
    if (!quote.success || quote.runLocked || quote.isMaxLevel || !quote.canAfford) {
      const reason = !quote.success
        ? quote.reason
        : quote.runLocked
          ? 'RUN_LOCKED'
          : quote.isMaxLevel
            ? 'MAX_LEVEL'
            : 'INSUFFICIENT_ASHES';
      return Object.freeze({
        success: false,
        reason,
        quote,
        data: this.snapshot,
        effectiveStats: this.effectiveStats
      });
    }
    const nextLevel = quote.nextTier.level;
    const data = this.save({
      ...this.data,
      ashes: this.data.ashes - quote.nextTier.cost,
      weaponUpgrades: {
        ...this.data.weaponUpgrades,
        [quote.weaponId]: nextLevel
      }
    });
    return Object.freeze({
      success: true,
      reason: 'STARTING_WEAPON_FORGED',
      classId: quote.classId,
      weaponId: quote.weaponId,
      level: nextLevel,
      cost: quote.nextTier.cost,
      bonusDamage: quote.nextTier.bonusDamage,
      data,
      effectiveStats: this.effectiveStats
    });
  }

  applyDeathPenalty(rate = 0.50) {
    if (!this.loaded) this.load();
    const safeRate = Math.max(0, Math.min(1, Number(rate) || 0));
    const before = this.data.ashes;
    const remaining = Math.floor(before * (1 - safeRate));
    const lost = before - remaining;
    const data = lost > 0
      ? this.save({ ...this.data, ashes: remaining })
      : this.snapshot;
    return Object.freeze({
      rate: safeRate,
      before,
      lost,
      remaining,
      data
    });
  }

  getUpgradeQuote(stat, options = {}) {
    const config = STAT_CONFIG[stat];
    if (!config) throw new RangeError(`Bilinmeyen kalıcı stat: ${stat}`);
    if (!this.loaded) this.load();

    const baseCost = Math.max(
      0,
      Math.floor(Number(options.baseCost ?? STAT_UPGRADE_PRESET.baseCost) || 0)
    );
    const increase = Math.max(
      1,
      Math.floor(Number(options.increase ?? STAT_UPGRADE_PRESET.increase) || 1)
    );
    const maxLevel = Math.min(
      STAT_UPGRADE_PRESET.maxLevel,
      Math.max(
        1,
        Math.floor(Number(options.maxLevel ?? STAT_UPGRADE_PRESET.maxLevel) || 1)
      )
    );
    const level = Math.min(maxLevel, this.data[config.levelKey]);
    const isMaxLevel = level >= maxLevel;
    const cost = isMaxLevel
      ? 0
      : Math.min(Number.MAX_SAFE_INTEGER, baseCost * (level + 1));
    const runLocked = Boolean(this.data.expedition);
    return Object.freeze({
      stat,
      level,
      maxLevel,
      cost,
      increase,
      isMaxLevel,
      runLocked,
      canAfford: !runLocked && !isMaxLevel && this.data.ashes >= cost,
      currentValue: this.data[stat],
      ashes: this.data.ashes
    });
  }

  purchaseStatUpgrade(stat, options = {}) {
    const config = STAT_CONFIG[stat];
    const quote = this.getUpgradeQuote(stat, options);
    if (quote.runLocked) {
      return Object.freeze({
        success: false,
        reason: 'RUN_LOCKED',
        stat,
        cost: quote.cost,
        increase: quote.increase,
        level: quote.level,
        maxLevel: quote.maxLevel,
        data: this.snapshot
      });
    }
    if (quote.isMaxLevel) {
      return Object.freeze({
        success: false,
        reason: 'MAX_LEVEL',
        stat,
        cost: quote.cost,
        increase: quote.increase,
        level: quote.level,
        maxLevel: quote.maxLevel,
        data: this.snapshot
      });
    }
    if (!quote.canAfford) {
      return Object.freeze({
        success: false,
        reason: 'INSUFFICIENT_ASHES',
        stat,
        cost: quote.cost,
        increase: quote.increase,
        level: quote.level,
        maxLevel: quote.maxLevel,
        data: this.snapshot
      });
    }

    const nextValue = Math.min(Number.MAX_SAFE_INTEGER, this.data[stat] + quote.increase);
    const data = this.save({
      ...this.data,
      ashes: this.data.ashes - quote.cost,
      [stat]: nextValue,
      [config.levelKey]: quote.level + 1
    });
    return Object.freeze({
      success: true,
      reason: 'UPGRADE_PURCHASED',
      stat,
      cost: quote.cost,
      increase: quote.increase,
      level: quote.level + 1,
      maxLevel: quote.maxLevel,
      data
    });
  }

  subscribe(listener, options = {}) {
    if (typeof listener !== 'function') {
      throw new TypeError('SaveManager.subscribe bir fonksiyon bekler.');
    }
    this.listeners.add(listener);
    if (options.emitCurrent !== false) listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  dispose() {
    this.listeners.clear();
  }

  #hasUsableStorage() {
    return Boolean(
      this.storage &&
      typeof this.storage.getItem === 'function' &&
      typeof this.storage.setItem === 'function'
    );
  }

  #persistCurrentData() {
    if (!this.#hasUsableStorage()) return false;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.data));
      return true;
    } catch (error) {
      this.lastError = error;
      return false;
    }
  }

  #emit() {
    const snapshot = this.snapshot;
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch (error) {
        console.error('Kayıt dinleyicisi güncellenemedi.', error);
      }
    }
  }

  get ashes() {
    return this.data.ashes;
  }

  get totalWins() {
    return this.data.totalWins;
  }

  get selectedClass() {
    return this.data.selectedClass;
  }

  get classDefinition() {
    return resolveClassDefinition(this.data.selectedClass);
  }

  get maxHp() {
    return this.data.maxHp;
  }

  get maxStamina() {
    return this.data.maxStamina;
  }

  get maxHpLevel() {
    return this.data.maxHpLevel;
  }

  get maxStaminaLevel() {
    return this.data.maxStaminaLevel;
  }

  get unlockedSkills() {
    return immutableUnlockedSkills(this.data.unlockedSkills);
  }

  get weaponUpgrades() {
    return immutableWeaponUpgrades(this.data.weaponUpgrades);
  }

  get inventory() {
    return Object.freeze([...this.data.inventory]);
  }

  get relics() {
    return Object.freeze(this.data.inventory.filter((itemId) => isRelicItem(itemId)));
  }

  get equipment() {
    return Object.freeze({ ...this.data.equipment });
  }

  get expedition() {
    return immutableExpedition(this.data.expedition);
  }

  get settings() {
    return Object.freeze({
      masterVolume: this.data.settings.masterVolume
    });
  }

  get masterVolume() {
    return this.data.settings.masterVolume;
  }

  get expeditionHealth() {
    const expedition = this.data.expedition;
    return Object.freeze({
      currentHp: expedition?.currentHp ?? 0,
      maxHp: expedition?.maxHp ?? 0,
      ratio: expedition
        ? Math.max(0, Math.min(1, expedition.currentHp / expedition.maxHp))
        : 0
    });
  }

  get expeditionFlask() {
    const expedition = this.data.expedition;
    return Object.freeze({
      charges: expedition?.flaskCharges ?? 0,
      capacity: ASH_FLASK_PRESET.capacity,
      healAmount: ASH_FLASK_PRESET.healAmount,
      available: Boolean(expedition && expedition.flaskCharges > 0)
    });
  }

  get hasActiveExpedition() {
    return this.data.expedition !== null;
  }

  get isRunLocked() {
    return this.hasActiveExpedition;
  }

  get equipmentBonuses() {
    return getEquipmentBonuses(this.data.equipment);
  }

  get effectiveStats() {
    const data = this.snapshot;
    const equipmentBonuses = getEquipmentBonuses(data.equipment);
    const classDefinition = resolveClassDefinition(data.selectedClass);
    const activeClassSkills = deriveActiveClassSkillEffects(
      data.selectedClass,
      data.unlockedSkills
    );
    const hasClassSkillTree = Boolean(activeClassSkills.storageKey);
    const weaponUpgradeLevel = data.weaponUpgrades[classDefinition.startingWeapon] ?? 0;
    const weaponUpgradeApplies = data.equipment.weapon === classDefinition.startingWeapon;
    const weaponUpgradeBonusDamage = weaponUpgradeApplies
      ? getWeaponForgeBonusDamage(weaponUpgradeLevel)
      : 0;
    const isSparkClass = classDefinition.mechanics.heavyAction === 'spark_projectile';
    const classMechanics = Object.freeze({
      ...classDefinition.mechanics,
      poisonChance: Math.max(
        0,
        Math.min(1, classDefinition.mechanics.poisonChance + activeClassSkills.poisonChanceBonus)
      ),
      dashStaminaCost: hasClassSkillTree
        ? activeClassSkills.dashStaminaCost
        : classDefinition.mechanics.dashStaminaCost,
      dashRecoveryDuration: hasClassSkillTree
        ? activeClassSkills.dashRecoveryDuration
        : classDefinition.mechanics.dashRecoveryDuration,
      heavyStaminaCost: isSparkClass
        ? activeClassSkills.sparkStaminaCost
        : classDefinition.mechanics.heavyStaminaCost,
      pitchforkStunChance: activeClassSkills.pitchforkStunChance,
      pitchforkStunDuration: activeClassSkills.pitchforkStunDuration,
      poisonedTargetDamageMultiplier: activeClassSkills.poisonedTargetDamageMultiplier,
      projectileAoeRadius: activeClassSkills.sparkAoeRadius,
      projectileAoeDamage: activeClassSkills.sparkAoeDamage,
      lowHealthThreshold: activeClassSkills.lowHealthThreshold,
      lowHealthDamageReduction: activeClassSkills.lowHealthDamageReduction,
      etherealBarrierEnabled: activeClassSkills.etherealBarrierEnabled,
      etherealBarrierDuration: activeClassSkills.etherealBarrierDuration,
      etherealBarrierReduction: activeClassSkills.etherealBarrierReduction,
      etherealBarrierCooldown: activeClassSkills.etherealBarrierCooldown
    });
    const classSkillMaxHpBonus = activeClassSkills.maxHpBonus;
    return Object.freeze({
      ...data,
      baseMaxHp: data.maxHp,
      baseMaxStamina: data.maxStamina,
      classSkillMaxHpBonus,
      maxHp: Math.min(
        Number.MAX_SAFE_INTEGER,
        data.maxHp + equipmentBonuses.bonusMaxHp + classSkillMaxHpBonus
      ),
      maxStamina: data.maxStamina,
      moveSpeed: classDefinition.stats.moveSpeed,
      startingWeapon: classDefinition.startingWeapon,
      weaponUpgradeLevel,
      weaponUpgradeBonusDamage,
      weaponUpgradeApplies,
      classMechanics,
      activeClassSkills,
      classVisual: classDefinition.visual,
      damageReduction: equipmentBonuses.damageReduction,
      equipmentBonuses
    });
  }

  get snapshot() {
    return immutableSnapshot(this.data);
  }

  get hasPersistentStorage() {
    return this.#hasUsableStorage();
  }
}
