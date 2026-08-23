export const ITEM_TYPES = Object.freeze({
  WEAPON: 'weapon',
  ARMOR: 'armor',
  ACCESSORY: 'accessory'
});

export const EQUIPMENT_SLOT_NAMES = Object.freeze([
  ITEM_TYPES.WEAPON,
  ITEM_TYPES.ARMOR,
  ITEM_TYPES.ACCESSORY
]);

export const ASH_HEART_ITEM_ID = 'ash_heart';
export const RELIC_DUPLICATE_ASH_REWARD = 75;
export const ANCIENT_ESSENCE_ITEM_ID = 'ancient_essence';
export const ANCIENT_ESSENCE_DUPLICATE_ASH_REWARD = 150;
export const STARTING_WEAPON_IDS = Object.freeze([
  'pitchfork',
  'dagger',
  'oak_stick',
  'broken_sword',
  'whip',
  'ritual_dagger'
]);
export const WEAPON_FORGE_TIERS = Object.freeze([
  Object.freeze({ level: 1, cost: 500, bonusDamage: 2 }),
  Object.freeze({ level: 2, cost: 1500, bonusDamage: 5 }),
  Object.freeze({ level: 3, cost: 3000, bonusDamage: 10 })
]);

export const ITEM_DATABASE = Object.freeze({
  pitchfork: Object.freeze({
    id: 'pitchfork',
    name: 'Paslı Dirgen',
    type: ITEM_TYPES.WEAPON,
    damage: 12,
    staminaCost: 14,
    attackRange: 2.10,
    attackArcDegrees: 32,
    attackDuration: 0.72,
    attackCooldown: 0.92,
    attackHitTime: 0.31,
    attackStyle: 'thrust',
    comboStyle: 'spear',
    comboLength: 3,
    description: 'Toprağı sürmekten çok uzaktaki eti delmeye yarayan paslı bir dirgen.'
  }),
  dagger: Object.freeze({
    id: 'dagger',
    name: 'Kör Hançer',
    type: ITEM_TYPES.WEAPON,
    damage: 8,
    staminaCost: 8,
    attackRange: 1.22,
    attackArcDegrees: 70,
    attackDuration: 0.42,
    attackCooldown: 0.55,
    attackHitTime: 0.15,
    attackStyle: 'dagger_slash',
    comboStyle: 'dagger',
    comboLength: 3,
    sheathed: true,
    drawFraction: 0.22,
    strikeFraction: 0.56,
    description: 'Kısa, hızlı ve kirli; keskinliğinden çok taşıdığı zehre güvenir.'
  }),
  oak_stick: Object.freeze({
    id: 'oak_stick',
    name: 'Meşe Sopa',
    type: ITEM_TYPES.WEAPON,
    damage: 10,
    staminaCost: 12,
    attackRange: 1.52,
    attackArcDegrees: 78,
    attackDuration: 0.62,
    attackCooldown: 0.76,
    attackHitTime: 0.27,
    attackStyle: 'swing',
    comboStyle: 'blade',
    comboLength: 3,
    description: 'Bir talebenin ilk asası; büyüden çok nasır taşır.'
  }),
  broken_sword: Object.freeze({
    id: 'broken_sword',
    name: 'Kırık Kılıç',
    type: ITEM_TYPES.WEAPON,
    damage: 15,
    staminaCost: 12,
    attackRange: 1.48,
    attackArcDegrees: 84,
    attackDuration: 0.66,
    attackCooldown: 0.80,
    attackHitTime: 0.28,
    attackStyle: 'swing',
    comboStyle: 'blade',
    comboLength: 3,
    description: 'Firarın son tanığı; yarım namlusu hâlâ bir darbeyi karşılayacak kadar çeliktir.'
  }),
  whip: Object.freeze({
    id: 'whip',
    name: 'Kırbaç',
    type: ITEM_TYPES.WEAPON,
    damage: 12,
    staminaCost: 11,
    attackRange: 3.0,
    attackArcDegrees: 26,
    attackDuration: 0.70,
    attackCooldown: 0.88,
    attackHitTime: 0.34,
    attackStyle: 'whip',
    comboStyle: 'whip',
    comboLength: 3,
    description: 'Mezar iplerinden örülmüş uzun kırbaç; kaçanı yakalar, ölüyü rahatsız eder.'
  }),
  ritual_dagger: Object.freeze({
    id: 'ritual_dagger',
    name: 'Ritüel Hançeri',
    type: ITEM_TYPES.WEAPON,
    damage: 10,
    staminaCost: 9,
    attackRange: 1.30,
    attackArcDegrees: 72,
    attackDuration: 0.46,
    attackCooldown: 0.60,
    attackHitTime: 0.17,
    attackStyle: 'dagger_slash',
    comboStyle: 'dagger',
    comboLength: 3,
    sheathed: true,
    drawFraction: 0.22,
    strikeFraction: 0.56,
    description: 'Oluklarında sahibinin kanı kuruyan, kızıl bir ayin bıçağı.'
  }),
  dual_daggers: Object.freeze({
    id: 'dual_daggers',
    name: 'Çift Bıçak',
    type: ITEM_TYPES.WEAPON,
    damage: 7,
    staminaCost: 6,
    attackRange: 1.34,
    attackArcDegrees: 76,
    attackDuration: 0.30,
    attackCooldown: 0.38,
    attackHitTime: 0.13,
    attackStyle: 'dual_daggers',
    comboStyle: 'dual_daggers',
    comboLength: 3,
    comboWindowStart: 0.46,
    comboWindowEnd: 0.94,
    finisherDamageMultiplier: 1.50,
    sheathed: true,
    compatibleClasses: Object.freeze(['vagrant', 'grave_robber', 'cultist']),
    description: 'Bir sağdan, bir soldan; üçüncü kesişte karanlığa bir X çizer.'
  }),
  spear: Object.freeze({
    id: 'spear',
    name: 'Uzun Mızrak',
    type: ITEM_TYPES.WEAPON,
    damage: 14,
    staminaCost: 13,
    attackRange: 2.85,
    attackArcDegrees: 30,
    attackDuration: 0.50,
    attackCooldown: 0.68,
    attackHitTime: 0.24,
    attackStyle: 'spear',
    comboStyle: 'spear',
    comboLength: 3,
    comboWindowStart: 0.52,
    comboWindowEnd: 0.93,
    finisherDamageMultiplier: 1.50,
    compatibleClasses: Object.freeze(['farmer', 'deserter']),
    description: 'İki seri saplamayı yukarıdan inen ağır bir bitirişe bağlayan uzun harp mızrağı.'
  }),
  war_mace: Object.freeze({
    id: 'war_mace',
    name: 'Kül Balyozu',
    type: ITEM_TYPES.WEAPON,
    damage: 23,
    staminaCost: 20,
    attackRange: 1.92,
    attackArcDegrees: 118,
    attackDuration: 0.82,
    attackCooldown: 1.12,
    attackHitTime: 0.43,
    attackStyle: 'heavy_two_hand',
    comboStyle: 'heavy_two_hand',
    comboLength: 2,
    comboWindowStart: 0.58,
    comboWindowEnd: 0.94,
    finisherDamageMultiplier: 1.50,
    compatibleClasses: Object.freeze(['farmer', 'deserter']),
    description: 'İlk savuruş alan açar; ikinci vuruş zemini ve kamerayı birlikte sarsar.'
  }),
  rusty_sword: Object.freeze({
    id: 'rusty_sword',
    name: 'Paslı Kılıç',
    type: ITEM_TYPES.WEAPON,
    bonusDamage: 10,
    staminaCost: 15,
    attackRange: 1.62,
    attackArcDegrees: 86,
    attackDuration: 0.66,
    attackCooldown: 0.82,
    attackHitTime: 0.28,
    attackStyle: 'swing',
    comboStyle: 'blade',
    comboLength: 3,
    description: 'Körleşmiş ağzı hâlâ et ve kemik için yeterince ağır.'
  }),
  rusty_cuirass: Object.freeze({
    id: 'rusty_cuirass',
    name: 'Paslı Göğüslük',
    type: ITEM_TYPES.ARMOR,
    damageReduction: 5,
    description: 'Çatlak levhaları her darbeyi durduramaz; yine de etten daha dirençlidir.'
  }),
  blood_ring: Object.freeze({
    id: 'blood_ring',
    name: 'Kanlı Yüzük',
    type: ITEM_TYPES.ACCESSORY,
    bonusMaxHp: 25,
    description: 'Pıhtılaşmış bir yemine benzeyen yüzük, taşıyıcısına direnç verir.'
  }),
  ash_heart: Object.freeze({
    id: ASH_HEART_ITEM_ID,
    name: 'Kül Kalbi',
    type: ITEM_TYPES.ACCESSORY,
    bonusDamage: 8,
    bonusMaxHp: 20,
    relic: true,
    unique: true,
    description: 'Kül Şövalyesi\'nin sönmeyen özü; kana güç, bedene dayanıklılık taşır.'
  }),
  ancient_essence: Object.freeze({
    id: ANCIENT_ESSENCE_ITEM_ID,
    name: 'Kadim Öz',
    type: ITEM_TYPES.ACCESSORY,
    bonusMaxHp: 15,
    normalAttackPoisonDamage: 2,
    relic: true,
    unique: true,
    description: 'Lanetli Kadim\'den sökülen yeşil öz; bedeni güçlendirir ve normal vuruşlara zehirli artçı hasar ekler.'
  })
});

export const CHEST_LOOT_TABLE = Object.freeze([
  Object.freeze({ itemId: ITEM_DATABASE.rusty_sword.id, weight: 30 }),
  Object.freeze({ itemId: ITEM_DATABASE.rusty_cuirass.id, weight: 22 }),
  Object.freeze({ itemId: ITEM_DATABASE.blood_ring.id, weight: 18 }),
  Object.freeze({ itemId: ITEM_DATABASE.dual_daggers.id, weight: 10 }),
  Object.freeze({ itemId: ITEM_DATABASE.spear.id, weight: 10 }),
  Object.freeze({ itemId: ITEM_DATABASE.war_mace.id, weight: 10 })
]);

export const CHEST_LOOT_ITEM_IDS = Object.freeze(
  CHEST_LOOT_TABLE.map((entry) => entry.itemId)
);

export function getItemDefinition(itemId) {
  if (typeof itemId !== 'string') return null;
  return ITEM_DATABASE[itemId] ?? null;
}

export function isStartingWeapon(itemId) {
  return STARTING_WEAPON_IDS.includes(itemId);
}

export function getWeaponForgeTier(level) {
  const normalizedLevel = Math.max(0, Math.min(
    WEAPON_FORGE_TIERS.length,
    Math.floor(Number(level) || 0)
  ));
  return normalizedLevel > 0 ? WEAPON_FORGE_TIERS[normalizedLevel - 1] : null;
}

export function getWeaponForgeBonusDamage(level) {
  return getWeaponForgeTier(level)?.bonusDamage ?? 0;
}

export function isKnownItem(itemId) {
  return getItemDefinition(itemId) !== null;
}

export function isRelicItem(itemOrId) {
  const item = typeof itemOrId === 'string'
    ? getItemDefinition(itemOrId)
    : itemOrId;
  return item?.relic === true;
}

export function getEquipmentSlotForItem(itemOrId) {
  const item = typeof itemOrId === 'string'
    ? getItemDefinition(itemOrId)
    : itemOrId;
  return EQUIPMENT_SLOT_NAMES.includes(item?.type) ? item.type : null;
}

export function getWeaponBonusDamage(itemId) {
  const item = getItemDefinition(itemId);
  if (!item || item.type !== ITEM_TYPES.WEAPON) return 0;
  const bonusDamage = Number(item.bonusDamage);
  return Number.isFinite(bonusDamage) ? Math.max(0, bonusDamage) : 0;
}

export function getWeaponCombatProfile(itemId, fallback = {}) {
  const item = getItemDefinition(itemId);
  const isWeapon = item?.type === ITEM_TYPES.WEAPON;
  const fallbackDamage = Math.max(0, Number(fallback.damage) || 0);
  const fixedDamage = Number(item?.damage);
  const damage = isWeapon && Number.isFinite(fixedDamage)
    ? Math.max(1, fixedDamage)
    : fallbackDamage + getWeaponBonusDamage(itemId);
  const numberOrFallback = (key, minimum = 0) => {
    const itemValue = Number(item?.[key]);
    const fallbackValue = Number(fallback?.[key]);
    const resolved = Number.isFinite(itemValue) ? itemValue : fallbackValue;
    return Number.isFinite(resolved) ? Math.max(minimum, resolved) : minimum;
  };
  return Object.freeze({
    itemId: isWeapon ? item.id : null,
    damage,
    staminaCost: numberOrFallback('staminaCost'),
    attackRange: numberOrFallback('attackRange', 0.1),
    attackArcDegrees: numberOrFallback('attackArcDegrees', 1),
    attackDuration: numberOrFallback('attackDuration', 0.20),
    attackCooldown: numberOrFallback('attackCooldown'),
    attackHitTime: numberOrFallback('attackHitTime'),
    attackStyle: isWeapon && typeof item.attackStyle === 'string'
      ? item.attackStyle
      : String(fallback.attackStyle ?? 'swing'),
    comboStyle: isWeapon && typeof item.comboStyle === 'string'
      ? item.comboStyle
      : String(fallback.comboStyle ?? item?.attackStyle ?? 'blade'),
    comboLength: Math.max(1, Math.min(
      3,
      Math.floor(Number(item?.comboLength ?? fallback.comboLength) || 3)
    )),
    comboWindowStart: Math.max(0.20, Math.min(
      0.88,
      Number(item?.comboWindowStart ?? fallback.comboWindowStart) || 0.52
    )),
    comboWindowEnd: Math.max(0.55, Math.min(
      0.99,
      Number(item?.comboWindowEnd ?? fallback.comboWindowEnd) || 0.94
    )),
    finisherDamageMultiplier: Math.max(
      1,
      Number(item?.finisherDamageMultiplier ?? fallback.finisherDamageMultiplier) || 1.50
    ),
    sheathed: item?.sheathed === true,
    drawFraction: numberOrFallback('drawFraction'),
    strikeFraction: numberOrFallback('strikeFraction')
  });
}

export function getEquipmentBonuses(equipment = {}) {
  let bonusDamage = 0;
  let bonusMaxHp = 0;
  let damageReduction = 0;
  let normalAttackPoisonDamage = 0;
  for (const slot of EQUIPMENT_SLOT_NAMES) {
    const item = getItemDefinition(equipment?.[slot]);
    if (!item || item.type !== slot) continue;
    bonusDamage += Math.max(0, Number(item.bonusDamage) || 0);
    bonusMaxHp += Math.max(0, Number(item.bonusMaxHp) || 0);
    damageReduction += Math.max(0, Number(item.damageReduction) || 0);
    normalAttackPoisonDamage += Math.max(0, Number(item.normalAttackPoisonDamage) || 0);
  }
  return Object.freeze({
    bonusDamage,
    damageReduction,
    bonusMaxHp,
    normalAttackPoisonDamage
  });
}

export function formatItemBonus(itemOrId) {
  const item = typeof itemOrId === 'string'
    ? getItemDefinition(itemOrId)
    : itemOrId;
  if (!item) return '';
  if (item.type === ITEM_TYPES.WEAPON) {
    if (Number.isFinite(Number(item.damage))) {
      const details = [`${item.damage} HASAR`];
      if (Number.isFinite(Number(item.staminaCost))) {
        details.push(`${item.staminaCost} STAMINA`);
      }
      if (item.attackStyle === 'thrust') details.push('UZUN SAPLAMA');
      if (item.attackStyle === 'dagger_slash') details.push('BEL KINI // SERİ KESİŞ');
      if (item.attackStyle === 'whip') details.push('3.0 MENZİL // AĞIR: ÇEKME');
      if (item.comboLength === 3) details.push('3 VURUŞ KOMBO');
      if (item.comboLength === 2) details.push('2 VURUŞ KOMBO');
      return details.join(' // ');
    }
    return `+${item.bonusDamage ?? 0} HASAR`;
  }
  if (item.type === ITEM_TYPES.ARMOR) return `${item.damageReduction ?? 0} HASAR AZALTMA`;
  if (item.type === ITEM_TYPES.ACCESSORY) {
    const details = [];
    if (Number(item.bonusDamage) > 0) details.push(`+${item.bonusDamage} HASAR`);
    if (Number(item.bonusMaxHp) > 0) details.push(`+${item.bonusMaxHp} MAKS. HP`);
    if (Number(item.normalAttackPoisonDamage) > 0) {
      details.push(`NORMAL VURUŞ +${item.normalAttackPoisonDamage} ZEHİR`);
    }
    return details.length > 0 ? details.join(' // ') : 'AKSESUAR';
  }
  return 'EKİPMAN';
}

export function listItemDefinitions(itemIds = []) {
  if (!Array.isArray(itemIds)) return [];
  return itemIds
    .map((itemId) => getItemDefinition(itemId))
    .filter(Boolean);
}
