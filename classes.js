export const CLASS_IDS = Object.freeze({
  FARMER: 'farmer',
  VAGRANT: 'vagrant',
  NOVICE_STUDENT: 'novice_student',
  DESERTER: 'deserter',
  GRAVE_ROBBER: 'grave_robber',
  CULTIST: 'cultist'
});

export const HEAVY_ACTION_TYPES = Object.freeze({
  CLEAVE: 'cleave',
  SPARK_PROJECTILE: 'spark_projectile',
  WHIP_PULL: 'whip_pull',
  BLOOD_SPEAR: 'blood_spear'
});

export const MOBILITY_ACTION_TYPES = Object.freeze({
  DASH: 'dash',
  PARRY: 'parry'
});

export const DEFAULT_CLASS_ID = CLASS_IDS.FARMER;

export const CLASS_DEFINITIONS = Object.freeze({
  [CLASS_IDS.FARMER]: Object.freeze({
    id: CLASS_IDS.FARMER,
    name: 'Çiftçi',
    englishName: 'Farmer',
    summary: 'Toprağın sabrı; yüksek can ve uzun menzilli dirgen.',
    stats: Object.freeze({ maxHp: 120, maxStamina: 100, moveSpeed: 2.10 }),
    startingWeapon: 'pitchfork',
    compatibleWeapons: Object.freeze(['pitchfork', 'spear', 'war_mace']),
    skillTreeKey: 'farmer',
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.DASH,
      heavyAction: HEAVY_ACTION_TYPES.CLEAVE,
      dashStaminaCost: 15,
      dashRecoveryDuration: 0.40,
      heavyStaminaCost: 50,
      sprintSpeedMultiplier: 1.40,
      sprintStaminaPerSecond: 15,
      poisonChance: 0,
      poisonDuration: 0,
      poisonDamagePerSecond: 0
    }),
    visual: Object.freeze({
      cloak: 0x6b5037,
      cape: 0x35271f,
      leather: 0x513925,
      sash: 0x8a6539,
      darkMetal: 0x5b5145
    })
  }),
  [CLASS_IDS.VAGRANT]: Object.freeze({
    id: CLASS_IDS.VAGRANT,
    name: 'Serseri',
    englishName: 'Vagrant',
    summary: 'Çevik ve kırılgan; hançer darbeleri zehir taşır.',
    stats: Object.freeze({ maxHp: 85, maxStamina: 120, moveSpeed: 2.40 }),
    startingWeapon: 'dagger',
    compatibleWeapons: Object.freeze(['dagger', 'dual_daggers']),
    skillTreeKey: 'vagrant',
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.DASH,
      heavyAction: HEAVY_ACTION_TYPES.CLEAVE,
      dashStaminaCost: 15,
      dashRecoveryDuration: 0.40,
      heavyStaminaCost: 50,
      sprintSpeedMultiplier: 1.70,
      sprintStaminaPerSecond: 8,
      poisonChance: 0.25,
      poisonDuration: 3,
      poisonDamagePerSecond: 3
    }),
    visual: Object.freeze({
      cloak: 0x292930,
      cape: 0x0e0f13,
      leather: 0x343239,
      sash: 0x514b52,
      darkMetal: 0x41434a
    })
  }),
  [CLASS_IDS.NOVICE_STUDENT]: Object.freeze({
    id: CLASS_IDS.NOVICE_STUDENT,
    name: 'Öğrenci',
    englishName: 'Novice Student',
    summary: 'Kırılgan bir talebe; ağır saldırısı soluk bir kıvılcımdır.',
    stats: Object.freeze({ maxHp: 90, maxStamina: 90, moveSpeed: 2.15 }),
    startingWeapon: 'oak_stick',
    compatibleWeapons: Object.freeze(['oak_stick', 'spear']),
    skillTreeKey: 'student',
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.DASH,
      heavyAction: HEAVY_ACTION_TYPES.SPARK_PROJECTILE,
      dashStaminaCost: 15,
      dashRecoveryDuration: 0.40,
      heavyStaminaCost: 50,
      sprintSpeedMultiplier: 1.50,
      sprintStaminaPerSecond: 12,
      poisonChance: 0,
      poisonDuration: 0,
      poisonDamagePerSecond: 0,
      projectileDamage: 28,
      projectileSpeed: 7.5,
      projectileLifetime: 2.25,
      projectileRadius: 0.13
    }),
    visual: Object.freeze({
      cloak: 0x37385f,
      cape: 0x17182e,
      leather: 0x30324f,
      sash: 0x68578e,
      darkMetal: 0x575570
    })
  }),
  [CLASS_IDS.DESERTER]: Object.freeze({
    id: CLASS_IDS.DESERTER,
    name: 'Firari Asker',
    englishName: 'Deserter',
    summary: 'Kırık yeminin ardında kalan çelik; kaçınmak yerine darbeyi karşılar.',
    advanced: true,
    unlockWins: 1,
    stats: Object.freeze({ maxHp: 140, maxStamina: 80, moveSpeed: 1.90 }),
    startingWeapon: 'broken_sword',
    compatibleWeapons: Object.freeze(['broken_sword', 'spear', 'war_mace']),
    skillTreeKey: null,
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.PARRY,
      heavyAction: HEAVY_ACTION_TYPES.CLEAVE,
      dashStaminaCost: 20,
      dashRecoveryDuration: 0.18,
      heavyStaminaCost: 50,
      parryStaminaCost: 20,
      parryWindow: 0.40,
      parryStunDuration: 1.50,
      sprintSpeedMultiplier: 1.25,
      sprintStaminaPerSecond: 18,
      poisonChance: 0,
      poisonDuration: 0,
      poisonDamagePerSecond: 0
    }),
    visual: Object.freeze({
      cloak: 0x272b30,
      leather: 0x252326,
      sash: 0x5b3631,
      darkMetal: 0x454b52,
      shield: 0x353b42
    })
  }),
  [CLASS_IDS.GRAVE_ROBBER]: Object.freeze({
    id: CLASS_IDS.GRAVE_ROBBER,
    name: 'Mezar Soyguncusu',
    englishName: 'Grave Robber',
    summary: 'Mezarlardan öğrendiği mesafeyi kırbaçla kapatır ve karanlığı daha geniş görür.',
    advanced: true,
    unlockWins: 1,
    stats: Object.freeze({ maxHp: 100, maxStamina: 110, moveSpeed: 2.20 }),
    startingWeapon: 'whip',
    compatibleWeapons: Object.freeze(['whip', 'dual_daggers']),
    skillTreeKey: null,
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.DASH,
      heavyAction: HEAVY_ACTION_TYPES.WHIP_PULL,
      dashStaminaCost: 15,
      dashRecoveryDuration: 0.40,
      heavyStaminaCost: 50,
      heavyRange: 3.0,
      whipPullDistance: 1.5,
      playerLightRadiusMultiplier: 1.40,
      sprintSpeedMultiplier: 1.55,
      sprintStaminaPerSecond: 10,
      poisonChance: 0,
      poisonDuration: 0,
      poisonDamagePerSecond: 0
    }),
    visual: Object.freeze({
      cloak: 0x4a3b2d,
      leather: 0x34291f,
      sash: 0x746044,
      darkMetal: 0x4c4540,
      hoodAccent: 0x2a211a
    })
  }),
  [CLASS_IDS.CULTIST]: Object.freeze({
    id: CLASS_IDS.CULTIST,
    name: 'Kültist',
    englishName: 'Cultist',
    summary: 'Kendi kanını bedel gösterir; çizgisindeki her bedeni delen bir mızrak çağırır.',
    advanced: true,
    unlockWins: 1,
    stats: Object.freeze({ maxHp: 110, maxStamina: 100, moveSpeed: 2.10 }),
    startingWeapon: 'ritual_dagger',
    compatibleWeapons: Object.freeze(['ritual_dagger', 'dual_daggers']),
    skillTreeKey: null,
    mechanics: Object.freeze({
      mobilityAction: MOBILITY_ACTION_TYPES.DASH,
      heavyAction: HEAVY_ACTION_TYPES.BLOOD_SPEAR,
      dashStaminaCost: 15,
      dashRecoveryDuration: 0.40,
      heavyStaminaCost: 0,
      bloodSpearHealthCost: 15,
      projectileDamage: 40,
      projectileSpeed: 9.0,
      projectileLifetime: 2.40,
      projectileRadius: 0.12,
      projectilePiercing: true,
      sprintSpeedMultiplier: 1.45,
      sprintStaminaPerSecond: 12,
      poisonChance: 0,
      poisonDuration: 0,
      poisonDamagePerSecond: 0
    }),
    visual: Object.freeze({
      cloak: 0x521c25,
      leather: 0x2b171b,
      sash: 0xa12f38,
      darkMetal: 0x443136,
      ritualGlow: 0xc6192e
    })
  })
});

export const CLASS_LIST = Object.freeze(Object.values(CLASS_DEFINITIONS));

export function getClassDefinition(classId) {
  if (typeof classId !== 'string') return null;
  return CLASS_DEFINITIONS[classId] ?? null;
}

export function isKnownClass(classId) {
  return getClassDefinition(classId) !== null;
}

export function isClassUnlocked(classId, totalWins = 0) {
  const definition = getClassDefinition(classId);
  if (!definition) return false;
  if (definition.advanced !== true) return true;
  return Math.max(0, Math.floor(Number(totalWins) || 0)) >=
    Math.max(1, Math.floor(Number(definition.unlockWins) || 1));
}

export function resolveClassDefinition(classId, fallbackId = DEFAULT_CLASS_ID) {
  return getClassDefinition(classId) ?? getClassDefinition(fallbackId);
}

function requireElement(element, name) {
  if (!element?.addEventListener) {
    throw new TypeError(`OriginSelectionUI geçerli bir ${name} elementi bekler.`);
  }
  return element;
}

export class OriginSelectionUI {
  constructor(options = {}) {
    if (!options.saveManager?.subscribe || !options.saveManager?.selectClass) {
      throw new TypeError('OriginSelectionUI geçerli bir SaveManager bekler.');
    }

    this.saveManager = options.saveManager;
    this.triggerButton = requireElement(options.triggerButton, 'tetikleyici');
    this.overlay = requireElement(options.overlay, 'overlay');
    this.cardContainer = requireElement(options.cardContainer, 'kart alanı');
    this.closeButton = requireElement(options.closeButton, 'kapatma butonu');
    this.message = options.message ?? null;
    this.current = options.current ?? null;
    this.onOpenChange = typeof options.onOpenChange === 'function'
      ? options.onOpenChange
      : null;
    this.onClassSelected = typeof options.onClassSelected === 'function'
      ? options.onClassSelected
      : null;
    this.requestedAvailable = options.available === true;
    this.runLocked = Boolean(this.saveManager.hasActiveExpedition);
    this.available = this.requestedAvailable && !this.runLocked;
    this.isOpen = false;
    this.disposed = false;
    this.data = this.saveManager.snapshot;

    this.onTriggerClick = () => this.open();
    this.onCloseClick = () => this.close();
    this.onCardClick = (event) => {
      const button = event.target?.closest?.('[data-origin-class]');
      if (!button || !this.cardContainer.contains(button)) return;
      this.#select(button.dataset.originClass);
    };
    this.onOverlayPointer = (event) => {
      if (event.target === this.overlay) this.close();
    };
    this.onKeyDown = (event) => {
      if (this.isOpen && event.key === 'Escape') this.close();
    };

    this.triggerButton.addEventListener('click', this.onTriggerClick);
    this.closeButton.addEventListener('click', this.onCloseClick);
    this.cardContainer.addEventListener('click', this.onCardClick);
    this.overlay.addEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.addEventListener('keydown', this.onKeyDown);
    this.unsubscribe = this.saveManager.subscribe((data) => {
      this.data = data;
      this.runLocked = Boolean(data.expedition);
      this.available = this.requestedAvailable && !this.runLocked;
      if (this.runLocked) this.close({ restoreFocus: false });
      this.triggerButton.hidden = !this.available;
      this.triggerButton.disabled = !this.available;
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
    this.requestedAvailable = Boolean(available);
    this.available = this.requestedAvailable && !this.runLocked;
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
    if (this.message) this.message.textContent = 'ATEŞ HANGİ GEÇMİŞİ HATIRLAYACAK?';
    this.#render();
    this.onOpenChange?.(true);
    const selected = this.cardContainer.querySelector('[data-selected="true"]');
    (selected ?? this.closeButton).focus?.({ preventScroll: true });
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

  #select(classId) {
    const definition = getClassDefinition(classId);
    if (!definition) return false;
    if (!isClassUnlocked(definition.id, this.data?.totalWins)) {
      if (this.message) {
        this.message.textContent = 'KİLİTLİ // KÜL ŞÖVALYESİ\'Nİ YENEREK AÇILIR.';
      }
      return false;
    }
    const result = this.saveManager.selectClass(definition.id);
    if (!result.success) {
      if (this.message) {
        this.message.textContent = result.reason === 'RUN_LOCKED'
          ? 'SEFER AKTİF // KÖKEN SEFER SONUNA KADAR KİLİTLİ.'
          : result.reason === 'CLASS_LOCKED_BY_VICTORY'
            ? 'KİLİTLİ // KÜL ŞÖVALYESİ\'Nİ YENEREK AÇILIR.'
          : 'BU KÖKEN HATIRLANAMADI.';
      }
      return false;
    }
    if (this.message) {
      this.message.textContent = `${definition.name.toLocaleUpperCase('tr-TR')} SEÇİLDİ.`;
    }
    this.onClassSelected?.(result.effectiveStats, result);
    this.close();
    return true;
  }

  #render() {
    const selectedClass = this.data?.selectedClass ?? DEFAULT_CLASS_ID;
    const selectedDefinition = resolveClassDefinition(selectedClass);
    const totalWins = Math.max(0, Math.floor(Number(this.data?.totalWins) || 0));
    for (const button of this.cardContainer.querySelectorAll('[data-origin-class]')) {
      const selected = button.dataset.originClass === selectedClass;
      const definition = getClassDefinition(button.dataset.originClass);
      const locked = !isClassUnlocked(definition?.id, totalWins);
      button.dataset.selected = String(selected);
      button.dataset.locked = String(locked);
      button.disabled = locked;
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-disabled', String(locked));
      const lockMessage = button.querySelector('[data-origin-lock-message]');
      if (lockMessage) lockMessage.hidden = !locked;
    }
    if (this.current) {
      this.current.textContent = `MEVCUT KÖKEN // ${selectedDefinition.name.toLocaleUpperCase('tr-TR')}`;
    }
    this.triggerButton.textContent = `SINIF SEÇ // ${selectedDefinition.name.toLocaleUpperCase('tr-TR')}`;
  }

  dispose() {
    if (this.disposed) return;
    this.close({ restoreFocus: false });
    this.disposed = true;
    this.unsubscribe?.();
    this.triggerButton.removeEventListener('click', this.onTriggerClick);
    this.closeButton.removeEventListener('click', this.onCloseClick);
    this.cardContainer.removeEventListener('click', this.onCardClick);
    this.overlay.removeEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.removeEventListener('keydown', this.onKeyDown);
    this.triggerButton.hidden = true;
    this.triggerButton.disabled = true;
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.overlay.hidden = true;
    this.overlay.setAttribute('aria-hidden', 'true');
  }
}
