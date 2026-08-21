function requireElement(element, name) {
  if (!element?.addEventListener) {
    throw new TypeError(`BlacksmithUI için ${name} elementi bulunamadı.`);
  }
  return element;
}

export class BlacksmithUI {
  constructor(options = {}) {
    if (typeof options.saveManager?.purchaseStartingWeaponUpgrade !== 'function') {
      throw new TypeError('BlacksmithUI geçerli bir SaveManager bekler.');
    }
    this.saveManager = options.saveManager;
    this.triggerButton = requireElement(options.triggerButton, 'DEMİRCİ butonu');
    this.overlay = requireElement(options.overlay, 'demirci menüsü');
    this.forgeButton = requireElement(options.forgeButton, 'DÖV butonu');
    this.closeButton = requireElement(options.closeButton, 'KAPAT butonu');
    this.weaponName = options.weaponName ?? null;
    this.level = options.level ?? null;
    this.currentBonus = options.currentBonus ?? null;
    this.nextBonus = options.nextBonus ?? null;
    this.cost = options.cost ?? null;
    this.message = options.message ?? null;
    this.onOpenChange = typeof options.onOpenChange === 'function'
      ? options.onOpenChange
      : null;
    this.onWeaponForged = typeof options.onWeaponForged === 'function'
      ? options.onWeaponForged
      : null;
    this.requestedAvailable = false;
    this.runLocked = this.saveManager.hasActiveExpedition;
    this.available = false;
    this.opened = false;
    this.disposed = false;

    this.handleTrigger = () => this.open();
    this.handleClose = () => this.close();
    this.handleForge = () => this.#forge();
    this.handleOverlayPointer = (event) => {
      if (event.target === this.overlay) this.close();
    };
    this.handleKeyDown = (event) => {
      if (this.opened && event.key === 'Escape') this.close();
    };
    this.triggerButton.addEventListener('click', this.handleTrigger);
    this.closeButton.addEventListener('click', this.handleClose);
    this.forgeButton.addEventListener('click', this.handleForge);
    this.overlay.addEventListener('pointerdown', this.handleOverlayPointer);
    this.overlay.ownerDocument.addEventListener('keydown', this.handleKeyDown);
    this.removeSaveListener = this.saveManager.subscribe((data) => this.#sync(data));
    this.setAvailable(false);
    this.#setOverlayVisible(false);
  }

  setAvailable(available) {
    if (this.disposed) return false;
    this.requestedAvailable = Boolean(available);
    this.available = this.requestedAvailable && !this.runLocked;
    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
    if (!this.available && this.opened) this.close({ restoreFocus: false });
    return this.available;
  }

  open() {
    if (this.disposed || !this.available || this.opened) return false;
    this.opened = true;
    this.#setOverlayVisible(true);
    this.triggerButton.setAttribute('aria-expanded', 'true');
    if (this.message) this.message.textContent = 'BAŞLANGIÇ SİLAHININ ÇELİĞİNİ KALICI OLARAK GÜÇLENDİR.';
    this.onOpenChange?.(true);
    (this.forgeButton.disabled ? this.closeButton : this.forgeButton)
      .focus({ preventScroll: true });
    return true;
  }

  close(options = {}) {
    if (this.disposed || !this.opened) {
      this.#setOverlayVisible(false);
      return false;
    }
    this.opened = false;
    this.#setOverlayVisible(false);
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.onOpenChange?.(false);
    if (options.restoreFocus !== false && this.available) {
      this.triggerButton.focus({ preventScroll: true });
    }
    return true;
  }

  #forge() {
    if (!this.opened) return;
    const result = this.saveManager.purchaseStartingWeaponUpgrade();
    if (!result.success) {
      if (this.message) {
        this.message.textContent = result.reason === 'RUN_LOCKED'
          ? 'SEFER AKTİF // DEMİRCİ KİLİTLİ.'
          : result.reason === 'MAX_LEVEL'
            ? 'BU SİLAH USTALIK SINIRINA ULAŞTI.'
            : 'YETERSİZ KÜL.';
      }
      return;
    }
    if (this.message) {
      this.message.textContent = `${result.level}. SEVİYE DÖVÜLDÜ // +${result.bonusDamage} HASAR.`;
    }
    this.onWeaponForged?.(result.effectiveStats, result);
  }

  #sync(data) {
    this.runLocked = Boolean(data.expedition);
    this.available = this.requestedAvailable && !this.runLocked;
    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
    if (this.runLocked && this.opened) this.close({ restoreFocus: false });
    const quote = this.saveManager.getWeaponForgeQuote();
    const weaponName = quote.weapon?.name ?? quote.weaponId ?? 'BİLİNMEYEN SİLAH';
    if (this.weaponName) this.weaponName.textContent = weaponName.toLocaleUpperCase('tr-TR');
    if (this.level) this.level.textContent = `SEVİYE ${quote.level}/${quote.maxLevel}`;
    if (this.currentBonus) {
      this.currentBonus.textContent = `MEVCUT DÖVME BONUSU // +${quote.currentBonusDamage} HASAR`;
    }
    if (this.nextBonus) {
      this.nextBonus.textContent = quote.isMaxLevel
        ? 'USTALIK SINIRINA ULAŞILDI'
        : `SONRAKİ SEVİYE // +${quote.nextTier.bonusDamage} HASAR`;
    }
    if (this.cost) {
      this.cost.textContent = quote.isMaxLevel
        ? 'MAKSİMUM'
        : `MALİYET // ${quote.nextTier.cost} KÜL`;
    }
    this.forgeButton.disabled = !quote.canUpgrade;
    this.forgeButton.dataset.state = quote.isMaxLevel
      ? 'MAXIMUM'
      : quote.canAfford ? 'READY' : 'INSUFFICIENT';
    this.forgeButton.textContent = quote.isMaxLevel
      ? 'MAKSİMUM SEVİYE'
      : `SİLAHI DÖV // ${quote.nextTier.cost} KÜL`;
  }

  #setOverlayVisible(visible) {
    this.overlay.hidden = !visible;
    this.overlay.classList.toggle('is-visible', visible);
    this.overlay.setAttribute('aria-hidden', String(!visible));
  }

  dispose() {
    if (this.disposed) return;
    if (this.opened) this.onOpenChange?.(false);
    this.disposed = true;
    this.opened = false;
    this.triggerButton.removeEventListener('click', this.handleTrigger);
    this.closeButton.removeEventListener('click', this.handleClose);
    this.forgeButton.removeEventListener('click', this.handleForge);
    this.overlay.removeEventListener('pointerdown', this.handleOverlayPointer);
    this.overlay.ownerDocument.removeEventListener('keydown', this.handleKeyDown);
    this.removeSaveListener?.();
    this.triggerButton.hidden = true;
    this.triggerButton.disabled = true;
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.#setOverlayVisible(false);
  }

  get isOpen() {
    return this.opened;
  }
}
