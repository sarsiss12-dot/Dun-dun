import { CLASS_IDS, resolveClassDefinition } from './classes.js';

export const SKILL_TREE_STORAGE_KEYS = Object.freeze({
  [CLASS_IDS.FARMER]: 'farmer',
  [CLASS_IDS.VAGRANT]: 'vagrant',
  [CLASS_IDS.NOVICE_STUDENT]: 'student'
});

export const SKILL_TREE_TIER_COUNT = 3;

export const DEFAULT_UNLOCKED_SKILLS = Object.freeze({
  farmer: Object.freeze([0, 0, 0]),
  vagrant: Object.freeze([0, 0, 0]),
  student: Object.freeze([0, 0, 0])
});

const makeSkill = (definition) => Object.freeze({
  ...definition,
  effect: Object.freeze({ ...definition.effect })
});

export const CLASS_SKILL_TREES = Object.freeze({
  [CLASS_IDS.FARMER]: Object.freeze({
    classId: CLASS_IDS.FARMER,
    storageKey: SKILL_TREE_STORAGE_KEYS[CLASS_IDS.FARMER],
    title: 'Çiftçi Ağacı',
    theme: 'Dayanıklılık & Sersemletme',
    skills: Object.freeze([
      makeSkill({
        id: 'fertile_soil',
        tier: 1,
        name: 'Bereketli Toprak',
        cost: 75,
        description: 'Taban Can değerini 20 HP artırır.',
        effect: { maxHpBonus: 20 }
      }),
      makeSkill({
        id: 'heavy_thrust',
        tier: 2,
        name: 'Ağır Saplama',
        cost: 150,
        description: 'Paslı Dirgen vuruşları %20 ihtimalle 0.6 sn sersemletir.',
        effect: { pitchforkStunChance: 0.20, pitchforkStunDuration: 0.60 }
      }),
      makeSkill({
        id: 'farmers_grit',
        tier: 3,
        name: 'Çiftçi İnadı',
        cost: 300,
        description: 'Can %30 altındayken +6 düz Hasar Azaltma sağlar.',
        effect: { lowHealthThreshold: 0.30, lowHealthDamageReduction: 6 }
      })
    ])
  }),
  [CLASS_IDS.VAGRANT]: Object.freeze({
    classId: CLASS_IDS.VAGRANT,
    storageKey: SKILL_TREE_STORAGE_KEYS[CLASS_IDS.VAGRANT],
    title: 'Serseri Ağacı',
    theme: 'Mobilite & Zehir Uzmanlığı',
    skills: Object.freeze([
      makeSkill({
        id: 'shadow_step',
        tier: 1,
        name: 'Gölge Adımı',
        cost: 75,
        description: 'Dash maliyetini 15\'ten 10\'a, toparlanmayı 0.40\'tan 0.25 sn\'ye düşürür.',
        effect: { dashStaminaCost: 10, dashRecoveryDuration: 0.25 }
      }),
      makeSkill({
        id: 'deadly_toxin',
        tier: 2,
        name: 'Ölümcül Toksin',
        cost: 150,
        description: 'Zehir bulaşma ihtimalini %25\'ten %45\'e çıkarır.',
        effect: { poisonChanceBonus: 0.20 }
      }),
      makeSkill({
        id: 'opportunistic_ambush',
        tier: 3,
        name: 'Fırsatçı Pusu',
        cost: 300,
        description: 'Zehirlenmiş düşmanlara doğrudan vuruşlar %35 fazla hasar verir.',
        effect: { poisonedTargetDamageMultiplier: 1.35 }
      })
    ])
  }),
  [CLASS_IDS.NOVICE_STUDENT]: Object.freeze({
    classId: CLASS_IDS.NOVICE_STUDENT,
    storageKey: SKILL_TREE_STORAGE_KEYS[CLASS_IDS.NOVICE_STUDENT],
    title: 'Öğrenci Ağacı',
    theme: 'Büyü & Alan Etkisi',
    skills: Object.freeze([
      makeSkill({
        id: 'mind_focus',
        tier: 1,
        name: 'Zihin Odaklanması',
        cost: 75,
        description: 'Kıvılcım Büyüsü stamina maliyetini 50\'den 35\'e düşürür.',
        effect: { sparkStaminaCost: 35 }
      }),
      makeSkill({
        id: 'arc_burst',
        tier: 2,
        name: 'Ark Patlaması',
        cost: 150,
        description: 'Kıvılcım isabetinde 1.2 yarıçapta çevre hedeflere 15 hasar verir.',
        effect: { sparkAoeRadius: 1.20, sparkAoeDamage: 15 }
      }),
      makeSkill({
        id: 'aether_barrier',
        tier: 3,
        name: 'Eter Bariyeri',
        cost: 300,
        description: 'Darbe sonrası 2.5 sn boyunca %30 azaltma sağlar. Bekleme: 12 sn.',
        effect: {
          etherealBarrierEnabled: true,
          etherealBarrierDuration: 2.50,
          etherealBarrierReduction: 0.30,
          etherealBarrierCooldown: 12
        }
      })
    ])
  })
});

export const ACTIVE_SKILL_EFFECT_DEFAULTS = Object.freeze({
  maxHpBonus: 0,
  pitchforkStunChance: 0,
  pitchforkStunDuration: 0,
  lowHealthThreshold: 0.30,
  lowHealthDamageReduction: 0,
  dashStaminaCost: 15,
  dashRecoveryDuration: 0.40,
  poisonChanceBonus: 0,
  poisonedTargetDamageMultiplier: 1,
  sparkStaminaCost: 50,
  sparkAoeRadius: 0,
  sparkAoeDamage: 0,
  etherealBarrierEnabled: false,
  etherealBarrierDuration: 0,
  etherealBarrierReduction: 0,
  etherealBarrierCooldown: 0
});

function normaliseSkillFlags(value) {
  const source = Array.isArray(value) ? value : [];
  const flags = [0, 0, 0];
  let prerequisiteOpen = true;
  for (let index = 0; index < SKILL_TREE_TIER_COUNT; index += 1) {
    flags[index] = prerequisiteOpen && Number(source[index]) === 1 ? 1 : 0;
    prerequisiteOpen = flags[index] === 1;
  }
  return flags;
}

export function normaliseUnlockedSkills(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
  return {
    farmer: normaliseSkillFlags(source.farmer),
    vagrant: normaliseSkillFlags(source.vagrant),
    student: normaliseSkillFlags(source.student)
  };
}

export function immutableUnlockedSkills(value) {
  const normalised = normaliseUnlockedSkills(value);
  return Object.freeze({
    farmer: Object.freeze([...normalised.farmer]),
    vagrant: Object.freeze([...normalised.vagrant]),
    student: Object.freeze([...normalised.student])
  });
}

export function getSkillTreeDefinition(classId) {
  return CLASS_SKILL_TREES[classId] ?? null;
}

export function resolveSkillTreeDefinition(classId) {
  const classDefinition = resolveClassDefinition(classId);
  return CLASS_SKILL_TREES[classDefinition.id] ?? null;
}

export function getSkillTreeStorageKey(classId) {
  return SKILL_TREE_STORAGE_KEYS[classId] ?? null;
}

export function getUnlockedSkillFlags(unlockedSkills, classId) {
  const storageKey = getSkillTreeStorageKey(classId);
  if (!storageKey) return Object.freeze([0, 0, 0]);
  const normalised = normaliseUnlockedSkills(unlockedSkills);
  return Object.freeze([...normalised[storageKey]]);
}

export function deriveActiveClassSkillEffects(classId, unlockedSkills) {
  const tree = resolveSkillTreeDefinition(classId);
  if (!tree) {
    const classDefinition = resolveClassDefinition(classId);
    return Object.freeze({
      ...ACTIVE_SKILL_EFFECT_DEFAULTS,
      classId: classDefinition.id,
      storageKey: null,
      unlockedTierCount: 0,
      unlockedSkillIds: Object.freeze([])
    });
  }
  const flags = getUnlockedSkillFlags(unlockedSkills, tree.classId);
  const effects = { ...ACTIVE_SKILL_EFFECT_DEFAULTS };
  const unlockedSkillIds = [];
  for (let index = 0; index < tree.skills.length; index += 1) {
    if (flags[index] !== 1) continue;
    Object.assign(effects, tree.skills[index].effect);
    unlockedSkillIds.push(tree.skills[index].id);
  }
  return Object.freeze({
    ...effects,
    classId: tree.classId,
    storageKey: tree.storageKey,
    unlockedTierCount: unlockedSkillIds.length,
    unlockedSkillIds: Object.freeze(unlockedSkillIds)
  });
}

function requireElement(element, label) {
  if (!element?.addEventListener) {
    throw new TypeError(`SkillTreeUI geçerli bir ${label} elementi bekler.`);
  }
  return element;
}

export class SkillTreeUI {
  constructor(options = {}) {
    if (
      !options.saveManager?.subscribe ||
      typeof options.saveManager.getClassSkillQuote !== 'function' ||
      typeof options.saveManager.purchaseClassSkill !== 'function'
    ) {
      throw new TypeError('SkillTreeUI beceri satın alma destekli SaveManager bekler.');
    }
    this.saveManager = options.saveManager;
    this.triggerButton = requireElement(options.triggerButton, 'tetikleyici');
    this.overlay = requireElement(options.overlay, 'overlay');
    this.nodeContainer = requireElement(options.nodeContainer, 'düğüm alanı');
    this.closeButton = requireElement(options.closeButton, 'kapatma butonu');
    this.current = options.current ?? null;
    this.message = options.message ?? null;
    this.onOpenChange = typeof options.onOpenChange === 'function'
      ? options.onOpenChange
      : null;
    this.onSkillUnlocked = typeof options.onSkillUnlocked === 'function'
      ? options.onSkillUnlocked
      : null;
    this.available = options.available === true;
    this.isOpen = false;
    this.disposed = false;
    this.data = this.saveManager.snapshot;

    this.onTriggerClick = () => this.open();
    this.onCloseClick = () => this.close();
    this.onNodeClick = (event) => {
      const button = event.target?.closest?.('[data-skill-unlock-tier]');
      if (!button || !this.nodeContainer.contains(button)) return;
      this.#purchase(Number(button.dataset.skillUnlockTier));
    };
    this.onOverlayPointer = (event) => {
      if (event.target === this.overlay) this.close();
    };
    this.onKeyDown = (event) => {
      if (this.isOpen && event.key === 'Escape') this.close();
    };

    this.triggerButton.addEventListener('click', this.onTriggerClick);
    this.closeButton.addEventListener('click', this.onCloseClick);
    this.nodeContainer.addEventListener('click', this.onNodeClick);
    this.overlay.addEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.addEventListener('keydown', this.onKeyDown);
    this.unsubscribe = this.saveManager.subscribe((data) => {
      this.data = data;
      this.#render();
    });

    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.overlay.hidden = true;
    this.overlay.setAttribute('aria-hidden', 'true');
    this.#render();
  }

  setAvailable(available) {
    if (this.disposed) return false;
    this.available = Boolean(available);
    if (!this.available) this.close({ restoreFocus: false });
    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
    return this.available;
  }

  open() {
    if (!this.available || this.isOpen || this.disposed) return false;
    this.isOpen = true;
    this.overlay.hidden = false;
    this.overlay.classList.add('is-visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.triggerButton.setAttribute('aria-expanded', 'true');
    if (this.message) this.message.textContent = 'KÜL, HATIRLANAN BİR USTALIĞA DÖNÜŞÜR.';
    this.#render();
    this.onOpenChange?.(true);
    const available = this.nodeContainer.querySelector('[data-state="AVAILABLE"] button');
    (available ?? this.closeButton).focus?.({ preventScroll: true });
    return true;
  }

  close(options = {}) {
    if (!this.isOpen) return false;
    this.isOpen = false;
    this.overlay.hidden = true;
    this.overlay.classList.remove('is-visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.onOpenChange?.(false);
    if (options.restoreFocus !== false) {
      this.triggerButton.focus?.({ preventScroll: true });
    }
    return true;
  }

  #purchase(tier) {
    const result = this.saveManager.purchaseClassSkill(tier);
    if (!result.success) {
      if (this.message) {
        this.message.textContent = result.reason === 'INSUFFICIENT_ASHES'
          ? `YETERSİZ KÜL // ${result.cost} GEREKLİ`
          : result.reason === 'PREREQUISITE_LOCKED'
            ? 'ÖNCEKİ AŞAMA HENÜZ AÇILMADI.'
            : result.reason === 'ALREADY_UNLOCKED'
              ? 'BU YETENEK ZATEN AÇIK.'
              : 'YETENEK AÇILAMADI.';
      }
      return false;
    }
    if (this.message) {
      this.message.textContent = `${result.skill.name.toLocaleUpperCase('tr-TR')} AÇILDI // -${result.cost} KÜL`;
    }
    this.onSkillUnlocked?.(result.effectiveStats, result);
    return true;
  }

  #render() {
    const classId = this.data?.selectedClass;
    const tree = resolveSkillTreeDefinition(classId);
    const classDefinition = resolveClassDefinition(classId);
    if (!tree) {
      this.nodeContainer.dataset.skillClass = classDefinition.id;
      for (const node of this.nodeContainer.querySelectorAll('[data-skill-tier]')) {
        const tier = Number(node.dataset.skillTier);
        node.dataset.state = 'UNAVAILABLE';
        const name = node.querySelector('[data-skill-name]');
        const description = node.querySelector('[data-skill-description]');
        const cost = node.querySelector('[data-skill-cost]');
        const button = node.querySelector('[data-skill-unlock-tier]');
        if (name) name.textContent = `T${tier} // KAYIP ÖĞRETİ`;
        if (description) description.textContent = 'Bu gelişmiş köken için beceri ağacı henüz yazılmadı.';
        if (cost) cost.textContent = 'KÜL KABUL ETMİYOR';
        if (button) {
          button.disabled = true;
          button.textContent = 'KİLİTLİ';
        }
      }
      if (this.current) {
        this.current.textContent = `${classDefinition.name.toLocaleUpperCase('tr-TR')} // GELİŞMİŞ KÖKEN // AĞAÇ YOK`;
      }
      this.triggerButton.textContent = 'YETENEK AĞACI // --';
      return;
    }
    const flags = getUnlockedSkillFlags(this.data?.unlockedSkills, tree.classId);
    this.nodeContainer.dataset.skillClass = tree.classId;
    for (const node of this.nodeContainer.querySelectorAll('[data-skill-tier]')) {
      const tier = Number(node.dataset.skillTier);
      const definition = tree.skills[tier - 1];
      if (!definition) continue;
      const quote = this.saveManager.getClassSkillQuote(tier, tree.classId);
      const name = node.querySelector('[data-skill-name]');
      const description = node.querySelector('[data-skill-description]');
      const cost = node.querySelector('[data-skill-cost]');
      const button = node.querySelector('[data-skill-unlock-tier]');
      if (name) name.textContent = `T${tier} // ${definition.name}`;
      if (description) description.textContent = definition.description;
      if (cost) cost.textContent = `MALİYET // ${definition.cost} KÜL`;
      const state = quote.unlocked
        ? 'UNLOCKED'
        : !quote.prerequisiteUnlocked
          ? 'LOCKED'
          : quote.canAfford
            ? 'AVAILABLE'
            : 'INSUFFICIENT';
      node.dataset.state = state;
      if (button) {
        button.dataset.skillUnlockTier = String(tier);
        button.disabled = !quote.canUnlock;
        button.textContent = quote.unlocked
          ? 'AÇIK'
          : !quote.prerequisiteUnlocked
            ? 'ÖNCEKİ AŞAMA GEREKLİ'
            : quote.canAfford
              ? `AÇ // ${definition.cost} KÜL`
              : `KÜL YETERSİZ // ${definition.cost}`;
      }
    }
    const unlockedCount = flags.reduce((total, flag) => total + flag, 0);
    if (this.current) {
      this.current.textContent = `${classDefinition.name.toLocaleUpperCase('tr-TR')} // ${tree.theme.toLocaleUpperCase('tr-TR')} // ${unlockedCount}/3 AÇIK`;
    }
    this.triggerButton.textContent = `YETENEK AĞACI // ${unlockedCount}/3`;
  }

  dispose() {
    if (this.disposed) return;
    this.close({ restoreFocus: false });
    this.disposed = true;
    this.unsubscribe?.();
    this.triggerButton.removeEventListener('click', this.onTriggerClick);
    this.closeButton.removeEventListener('click', this.onCloseClick);
    this.nodeContainer.removeEventListener('click', this.onNodeClick);
    this.overlay.removeEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.removeEventListener('keydown', this.onKeyDown);
    this.triggerButton.hidden = true;
    this.triggerButton.disabled = true;
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.overlay.hidden = true;
    this.overlay.setAttribute('aria-hidden', 'true');
  }
}
