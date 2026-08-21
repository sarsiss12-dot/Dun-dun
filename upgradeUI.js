import { STAT_UPGRADE_PRESET } from './saveManager.js';

function requireElement(element, name) {
  if (!element?.addEventListener) {
    throw new TypeError(`UpgradeUI için ${name} elementi bulunamadı.`);
  }
  return element;
}

export class UpgradeUI {
  constructor(options = {}) {
    if (typeof options.saveManager?.purchaseStatUpgrade !== 'function') {
      throw new TypeError('UpgradeUI geçerli bir SaveManager bekler.');
    }

    this.saveManager = options.saveManager;
    this.triggerButton = requireElement(options.triggerButton, 'GELİŞTİR butonu');
    this.overlay = requireElement(options.overlay, 'geliştirme menüsü');
    this.hpButton = requireElement(options.hpButton, 'CAN ARTIR butonu');
    this.staminaButton = requireElement(options.staminaButton, 'STAMINA ARTIR butonu');
    this.closeButton = requireElement(options.closeButton, 'KAPAT butonu');
    this.hpCost = requireElement(options.hpCost, 'CAN maliyet etiketi');
    this.staminaCost = requireElement(options.staminaCost, 'STAMINA maliyet etiketi');
    this.hpCurrent = options.hpCurrent ?? null;
    this.staminaCurrent = options.staminaCurrent ?? null;
    this.message = options.message ?? null;
    this.baseCost = Math.max(
      0,
      Math.floor(options.baseCost ?? STAT_UPGRADE_PRESET.baseCost)
    );
    this.increase = Math.max(1, Math.floor(options.increase ?? STAT_UPGRADE_PRESET.increase));
    this.maxLevel = Math.min(
      STAT_UPGRADE_PRESET.maxLevel,
      Math.max(1, Math.floor(options.maxLevel ?? STAT_UPGRADE_PRESET.maxLevel))
    );
    this.onOpenChange = typeof options.onOpenChange === 'function'
      ? options.onOpenChange
      : null;
    this.onStatsChanged = typeof options.onStatsChanged === 'function'
      ? options.onStatsChanged
      : null;
    this.requestedAvailable = false;
    this.runLocked = Boolean(this.saveManager.hasActiveExpedition);
    this.available = false;
    this.opened = false;
    this.disposed = false;

    this.handleTrigger = () => this.open();
    this.handleClose = () => this.close();
    this.handleHpUpgrade = () => this.#purchase('maxHp');
    this.handleStaminaUpgrade = () => this.#purchase('maxStamina');
    this.handleOverlayPointer = (event) => {
      if (event.target === this.overlay) this.close();
    };
    this.handleKeyDown = (event) => {
      if (this.opened && event.key === 'Escape') this.close();
    };

    this.triggerButton.addEventListener('click', this.handleTrigger);
    this.closeButton.addEventListener('click', this.handleClose);
    this.hpButton.addEventListener('click', this.handleHpUpgrade);
    this.staminaButton.addEventListener('click', this.handleStaminaUpgrade);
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
    if (this.message) this.message.textContent = 'KÜLÜNÜ KALICI GÜCE DÖNÜŞTÜR.';
    this.onOpenChange?.(true);
    const focusTarget = !this.hpButton.disabled
      ? this.hpButton
      : !this.staminaButton.disabled
        ? this.staminaButton
        : this.closeButton;
    focusTarget.focus({ preventScroll: true });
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

  #purchase(stat) {
    if (!this.opened) return;
    const result = this.saveManager.purchaseStatUpgrade(stat, {
      baseCost: this.baseCost,
      increase: this.increase,
      maxLevel: this.maxLevel
    });
    if (!result.success) {
      if (this.message) {
        this.message.textContent = result.reason === 'RUN_LOCKED'
          ? 'SEFER AKTİF // STAT ANITI KİLİTLİ.'
          : result.reason === 'MAX_LEVEL'
          ? 'BU STAT MAKSİMUM SEVİYEDE.'
          : 'YETERSİZ KÜL.';
      }
      return;
    }

    if (this.message) {
      this.message.textContent = stat === 'maxHp'
        ? `MAKSİMUM CAN +${this.increase}.`
        : `MAKSİMUM STAMINA +${this.increase}.`;
    }
    this.onStatsChanged?.(result.data, result);
  }

  #sync(data) {
    this.runLocked = Boolean(data.expedition);
    this.available = this.requestedAvailable && !this.runLocked;
    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
    if (this.runLocked && this.opened) this.close({ restoreFocus: false });
    const hpQuote = this.saveManager.getUpgradeQuote('maxHp', {
      baseCost: this.baseCost,
      increase: this.increase,
      maxLevel: this.maxLevel
    });
    const staminaQuote = this.saveManager.getUpgradeQuote('maxStamina', {
      baseCost: this.baseCost,
      increase: this.increase,
      maxLevel: this.maxLevel
    });
    if (this.hpCurrent) {
      this.hpCurrent.textContent = `MEVCUT: ${data.maxHp} HP // SV ${hpQuote.level}/${hpQuote.maxLevel}`;
    }
    if (this.staminaCurrent) {
      this.staminaCurrent.textContent = `MEVCUT: ${data.maxStamina} STAMINA // SV ${staminaQuote.level}/${staminaQuote.maxLevel}`;
    }
    this.hpCost.textContent = hpQuote.isMaxLevel
      ? 'MAKSİMUM'
      : `MALİYET: ${hpQuote.cost} KÜL`;
    this.staminaCost.textContent = staminaQuote.isMaxLevel
      ? 'MAKSİMUM'
      : `MALİYET: ${staminaQuote.cost} KÜL`;
    this.hpButton.disabled = !hpQuote.canAfford;
    this.staminaButton.disabled = !staminaQuote.canAfford;
    this.hpButton.dataset.state = hpQuote.isMaxLevel ? 'MAXIMUM' : 'UPGRADE';
    this.staminaButton.dataset.state = staminaQuote.isMaxLevel ? 'MAXIMUM' : 'UPGRADE';
    this.hpButton.setAttribute('aria-disabled', String(!hpQuote.canAfford));
    this.staminaButton.setAttribute('aria-disabled', String(!staminaQuote.canAfford));
  }

  #setOverlayVisible(visible) {
    this.overlay.hidden = !visible;
    this.overlay.classList.toggle('is-visible', visible);
    this.overlay.setAttribute('aria-hidden', String(!visible));
  }

  dispose() {
    if (this.disposed) return;
    if (this.opened) {
      this.opened = false;
      this.onOpenChange?.(false);
    }
    this.disposed = true;
    this.triggerButton.removeEventListener('click', this.handleTrigger);
    this.closeButton.removeEventListener('click', this.handleClose);
    this.hpButton.removeEventListener('click', this.handleHpUpgrade);
    this.staminaButton.removeEventListener('click', this.handleStaminaUpgrade);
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
