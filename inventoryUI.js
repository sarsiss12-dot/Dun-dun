import {
  formatItemBonus,
  getEquipmentBonuses,
  getEquipmentSlotForItem,
  getItemDefinition,
  ITEM_TYPES
} from './items.js';

const TYPE_LABELS = Object.freeze({
  [ITEM_TYPES.WEAPON]: 'SİLAH',
  [ITEM_TYPES.ARMOR]: 'ZIRH',
  [ITEM_TYPES.ACCESSORY]: 'AKSESUAR'
});

function requireElement(element, name) {
  if (!element?.addEventListener) {
    throw new TypeError(`InventoryUI geçerli bir ${name} elementi bekler.`);
  }
  return element;
}

export class InventoryUI {
  constructor(options = {}) {
    if (!options.saveManager?.subscribe || !options.saveManager?.toggleEquipItem) {
      throw new TypeError('InventoryUI geçerli bir SaveManager bekler.');
    }

    this.saveManager = options.saveManager;
    this.triggerButton = requireElement(options.triggerButton, 'tetikleyici');
    this.overlay = requireElement(options.overlay, 'overlay');
    this.list = requireElement(options.list, 'liste');
    this.emptyState = options.emptyState ?? null;
    this.details = options.details ?? null;
    this.equipButton = requireElement(options.equipButton, 'kuşanma butonu');
    this.weaponSlot = requireElement(options.weaponSlot, 'silah slotu');
    this.armorSlot = requireElement(options.armorSlot, 'zırh slotu');
    this.accessorySlot = requireElement(options.accessorySlot, 'aksesuar slotu');
    this.bonusSummary = requireElement(options.bonusSummary, 'aktif bonus özeti');
    this.closeButton = requireElement(options.closeButton, 'kapatma butonu');
    this.message = options.message ?? null;
    this.onOpenChange = typeof options.onOpenChange === 'function'
      ? options.onOpenChange
      : null;
    this.onEquipmentChanged = typeof options.onEquipmentChanged === 'function'
      ? options.onEquipmentChanged
      : null;
    this.requestedAvailable = options.available !== false;
    this.runLocked = Boolean(this.saveManager.hasActiveExpedition);
    this.available = this.requestedAvailable && !this.runLocked;
    this.isOpen = false;
    this.selectedItemId = null;
    this.data = this.saveManager.snapshot;
    this.disposed = false;

    this.onTriggerClick = () => this.open();
    this.onCloseClick = () => this.close();
    this.onEquipClick = () => this.#toggleItem(this.selectedItemId);
    this.onListClick = (event) => {
      const button = event.target?.closest?.('[data-item-id]');
      if (!button || !this.list.contains(button)) return;
      this.selectedItemId = button.dataset.itemId;
      this.#toggleItem(this.selectedItemId);
    };
    this.onOverlayPointer = (event) => {
      if (event.target === this.overlay) this.close();
    };
    this.onKeyDown = (event) => {
      if (this.isOpen && event.key === 'Escape') this.close();
    };

    this.triggerButton.addEventListener('click', this.onTriggerClick);
    this.closeButton.addEventListener('click', this.onCloseClick);
    this.equipButton.addEventListener('click', this.onEquipClick);
    this.list.addEventListener('click', this.onListClick);
    this.overlay.addEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.addEventListener('keydown', this.onKeyDown);
    this.unsubscribe = this.saveManager.subscribe((data) => {
      this.data = data;
      this.runLocked = Boolean(data.expedition);
      if (this.runLocked) this.close({ restoreFocus: false });
      this.#syncAvailability();
      if (!data.inventory.includes(this.selectedItemId)) {
        this.selectedItemId = data.equipment.weapon ??
          data.equipment.armor ??
          data.equipment.accessory ??
          data.inventory[0] ??
          null;
      }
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
    this.#syncAvailability();
    if (!this.available) this.close({ restoreFocus: false });
    return this.available;
  }

  #syncAvailability() {
    this.available = this.requestedAvailable && !this.runLocked;
    this.triggerButton.hidden = !this.available;
    this.triggerButton.disabled = !this.available;
  }

  open() {
    if (!this.available || this.isOpen || this.disposed) return false;
    this.data = this.saveManager.snapshot;
    if (!this.data.inventory.includes(this.selectedItemId)) {
      this.selectedItemId = this.data.equipment.weapon ??
        this.data.equipment.armor ??
        this.data.equipment.accessory ??
        this.data.inventory[0] ??
        null;
    }
    this.isOpen = true;
    this.overlay.hidden = false;
    this.overlay.classList.add('is-visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.triggerButton.setAttribute('aria-expanded', 'true');
    if (this.message) this.message.textContent = 'BİR EŞYA SEÇ.';
    this.#render();
    this.onOpenChange?.(true);
    this.closeButton.focus?.({ preventScroll: true });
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

  #toggleItem(itemId) {
    if (this.runLocked || this.saveManager.hasActiveExpedition) {
      if (this.message) {
        this.message.textContent = 'SEFER AKTİF // TEÇHİZAT SEFER SONUNA KADAR KİLİTLİ.';
      }
      return false;
    }
    const item = getItemDefinition(itemId);
    if (!item || !getEquipmentSlotForItem(item)) return false;
    const result = this.saveManager.toggleEquipItem(item.id);
    if (this.message) {
      this.message.textContent = result.success
        ? `${item.name.toLocaleUpperCase('tr-TR')} ${result.equipped ? 'KUŞANILDI' : 'ÇIKARILDI'}.`
        : 'BU EŞYA KUŞANILAMADI.';
    }
    if (result.success) this.onEquipmentChanged?.(result.effectiveStats, result);
    this.#render();
    return result.success;
  }

  #render() {
    if (!this.list?.ownerDocument || !this.data) return;
    const document = this.list.ownerDocument;
    this.list.replaceChildren();

    for (const itemId of this.data.inventory) {
      const item = getItemDefinition(itemId);
      if (!item) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'inventory-item';
      button.dataset.itemId = item.id;
      button.dataset.selected = String(item.id === this.selectedItemId);
      button.dataset.relic = String(item.relic === true);
      const slot = getEquipmentSlotForItem(item);
      const isEquipped = Boolean(slot && this.data.equipment[slot] === item.id);
      button.dataset.equipped = String(isEquipped);
      button.setAttribute('aria-pressed', String(item.id === this.selectedItemId));
      button.disabled = this.runLocked;

      const name = document.createElement('span');
      name.textContent = item.name;
      const meta = document.createElement('small');
      const typeLabel = item.relic === true
        ? 'ESER // EŞSİZ'
        : TYPE_LABELS[item.type] ?? 'EŞYA';
      meta.textContent = isEquipped
        ? `KUŞANILDI // ${formatItemBonus(item)}`
        : `${typeLabel} // ${formatItemBonus(item)}`;
      button.append(name, meta);
      this.list.appendChild(button);
    }

    const hasItems = this.list.childElementCount > 0;
    if (this.emptyState) this.emptyState.hidden = hasItems;
    this.#renderSlot(this.weaponSlot, 'SİLAH', this.data.equipment.weapon);
    this.#renderSlot(this.armorSlot, 'ZIRH', this.data.equipment.armor);
    this.#renderSlot(this.accessorySlot, 'AKSESUAR', this.data.equipment.accessory);
    this.#renderBonusSummary();
    const selectedItem = getItemDefinition(this.selectedItemId);
    const selectedSlot = getEquipmentSlotForItem(selectedItem);
    const canEquip = Boolean(
      !this.runLocked &&
      selectedSlot &&
      this.data.inventory.includes(selectedItem.id)
    );
    const isEquipped = canEquip && this.data.equipment[selectedSlot] === selectedItem.id;

    if (this.details) {
      this.details.hidden = !selectedItem;
      this.details.textContent = selectedItem
        ? `${selectedItem.relic === true ? '[ ESER ] // ' : ''}${selectedItem.description} // ${formatItemBonus(selectedItem)}`
        : '';
    }
    this.equipButton.hidden = !selectedSlot;
    this.equipButton.disabled = !canEquip;
    this.equipButton.textContent = this.runLocked
      ? 'SEFER KİLİTLİ'
      : isEquipped ? 'ÇIKAR' : 'KUŞAN';
  }

  #renderSlot(element, label, itemId) {
    const item = getItemDefinition(itemId);
    element.dataset.filled = String(Boolean(item));
    element.textContent = `[ ${label} ]\n${item?.name ?? 'BOŞ'}`;
  }

  #renderBonusSummary() {
    const bonuses = getEquipmentBonuses(this.data.equipment);
    const parts = [];
    if (bonuses.bonusDamage > 0) parts.push(`HASAR +${bonuses.bonusDamage}`);
    if (bonuses.damageReduction > 0) {
      parts.push(`HASAR AZALTMA ${bonuses.damageReduction}`);
    }
    if (bonuses.bonusMaxHp > 0) parts.push(`MAKS. HP +${bonuses.bonusMaxHp}`);
    if (bonuses.normalAttackPoisonDamage > 0) {
      parts.push(`NORMAL VURUŞ ZEHİRİ +${bonuses.normalAttackPoisonDamage}`);
    }
    this.bonusSummary.textContent = parts.length > 0
      ? `AKTİF BONUSLAR // ${parts.join(' // ')}`
      : 'AKTİF BONUSLAR // YOK';
  }

  dispose() {
    if (this.disposed) return;
    this.close({ restoreFocus: false });
    this.disposed = true;
    this.unsubscribe?.();
    this.triggerButton.removeEventListener('click', this.onTriggerClick);
    this.closeButton.removeEventListener('click', this.onCloseClick);
    this.equipButton.removeEventListener('click', this.onEquipClick);
    this.list.removeEventListener('click', this.onListClick);
    this.overlay.removeEventListener('pointerdown', this.onOverlayPointer);
    this.overlay.ownerDocument.removeEventListener('keydown', this.onKeyDown);
    this.triggerButton.hidden = true;
    this.triggerButton.disabled = true;
    this.triggerButton.setAttribute('aria-expanded', 'false');
    this.overlay.hidden = true;
    this.overlay.setAttribute('aria-hidden', 'true');
  }
}
