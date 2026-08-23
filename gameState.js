import * as THREE from 'three';
import { BGM_MODES } from './audioManager.js';

export const STATE_LOBBY = 'STATE_LOBBY';
export const STATE_MAP = 'STATE_MAP';
export const STATE_DUNGEON = 'STATE_DUNGEON';
export const GAME_STATES = Object.freeze([STATE_LOBBY, STATE_MAP, STATE_DUNGEON]);

export function getBgmModeForGameState(state) {
  return state === STATE_DUNGEON ? BGM_MODES.COMBAT : BGM_MODES.CHILL;
}
export const GAME_TRANSITION_REASONS = Object.freeze({
  OPEN_MAP: 'OPEN_MAP',
  MAP_RETURN_LOBBY: 'MAP_RETURN_LOBBY',
  MAP_NODE_ENTER: 'MAP_NODE_ENTER',
  NODE_CLEARED: 'NODE_CLEARED',
  ACT_TWO_CONTINUE: 'ACT_TWO_CONTINUE',
  ENTER_DUNGEON: 'ENTER_DUNGEON',
  SAFE_EXTRACTION: 'SAFE_EXTRACTION',
  VICTORY_RETURN: 'VICTORY_RETURN',
  ACT_CLEARED_RETURN: 'ACT_CLEARED_RETURN',
  RUN_ABANDONED: 'RUN_ABANDONED',
  RUN_SURRENDERED: 'RUN_SURRENDERED',
  DEATH_RETURN: 'DEATH_RETURN',
  RUN_RESUME: 'RUN_RESUME'
});
export const GAME_STATE_SIGNALS = Object.freeze({
  ORIGIN_SELECTED: 'ORIGIN_SELECTED',
  CLASS_SKILL_UNLOCKED: 'CLASS_SKILL_UNLOCKED',
  STARTING_WEAPON_FORGED: 'STARTING_WEAPON_FORGED',
  BOSS_ENCOUNTER_STARTED: 'BOSS_ENCOUNTER_STARTED',
  BOSS_DEFEATED: 'BOSS_DEFEATED',
  BOSS_CHEST_REVEALED: 'BOSS_CHEST_REVEALED',
  BOSS_RELIC_CLAIMED: 'BOSS_RELIC_CLAIMED',
  DUNGEON_CLEARED: 'DUNGEON_CLEARED',
  ACT_CLEARED: 'ACT_CLEARED',
  MAP_GENERATED: 'MAP_GENERATED',
  MAP_NODE_SELECTED: 'MAP_NODE_SELECTED',
  MAP_NODE_CLEARED: 'MAP_NODE_CLEARED',
  EXPEDITION_HEALTH_CHANGED: 'EXPEDITION_HEALTH_CHANGED',
  ASH_FLASK_USED: 'ASH_FLASK_USED',
  SHRINE_RESOLVED: 'SHRINE_RESOLVED',
  MERCHANT_PURCHASED: 'MERCHANT_PURCHASED',
  MERCHANT_RESOLVED: 'MERCHANT_RESOLVED',
  RUN_LOCK_REDIRECTED: 'RUN_LOCK_REDIRECTED',
  PAUSE_CHANGED: 'PAUSE_CHANGED',
  EXPEDITION_ABANDONED: 'EXPEDITION_ABANDONED',
  EXPEDITION_SURRENDERED: 'EXPEDITION_SURRENDERED',
  ITEM_SACRIFICED: 'ITEM_SACRIFICED',
  EXPEDITION_RESET: 'EXPEDITION_RESET'
});

function normaliseRunCount(value, fallback = 0) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.floor(numericValue));
}

export class DungeonRunStats {
  constructor(options = {}) {
    this.seed = options.seed ?? null;
    this.nodeId = options.nodeId ?? null;
    this.nodeType = options.nodeType ?? null;
    this.startingHp = Math.max(0, Number(options.startingHp) || 0);
    this.endingHp = this.startingHp;
    this.maxHp = Math.max(0, Number(options.maxHp) || 0);
    this.enemiesKilled = 0;
    this.ashesEarned = 0;
    this.items = [];
    this.bossDefeated = false;
    this.cleared = false;
  }

  recordAsh(amount, source = 'UNKNOWN') {
    const safeAmount = normaliseRunCount(amount);
    if (safeAmount <= 0) return this.snapshot();
    this.ashesEarned = Math.min(
      Number.MAX_SAFE_INTEGER,
      this.ashesEarned + safeAmount
    );
    return Object.freeze({ amount: safeAmount, source: String(source), ...this.snapshot() });
  }

  recordEnemyKill(options = {}) {
    const count = normaliseRunCount(options.count, 1);
    this.enemiesKilled = Math.min(
      Number.MAX_SAFE_INTEGER,
      this.enemiesKilled + count
    );
    const ashEarned = normaliseRunCount(options.ashEarned);
    if (ashEarned > 0) this.recordAsh(ashEarned, options.source ?? 'ENEMY_KILL');
    return this.snapshot();
  }

  recordItem(item, options = {}) {
    const id = typeof item === 'string' ? item : item?.id;
    const name = typeof item === 'string' ? item : item?.name;
    if (typeof id !== 'string' || id.trim() === '') return this.snapshot();
    const ashCompensation = normaliseRunCount(options.ashCompensation);
    const entry = Object.freeze({
      id: id.trim(),
      name: typeof name === 'string' && name.trim() !== '' ? name.trim() : id.trim(),
      duplicate: options.duplicate === true,
      ashCompensation
    });
    this.items.push(entry);
    if (ashCompensation > 0) {
      this.recordAsh(ashCompensation, options.source ?? 'DUPLICATE_ITEM');
    }
    return this.snapshot();
  }

  markBossDefeated() {
    this.bossDefeated = true;
    return this.snapshot();
  }

  markCleared() {
    this.cleared = true;
    return this.snapshot();
  }

  recordEndingHealth(health, maxHp = this.maxHp) {
    const safeMaxHp = Math.max(0, Number(maxHp) || 0);
    this.maxHp = safeMaxHp;
    this.endingHp = Math.max(0, Math.min(safeMaxHp, Number(health) || 0));
    return this.snapshot();
  }

  snapshot() {
    return Object.freeze({
      seed: this.seed,
      nodeId: this.nodeId,
      nodeType: this.nodeType,
      startingHp: this.startingHp,
      endingHp: this.endingHp,
      maxHp: this.maxHp,
      enemiesKilled: this.enemiesKilled,
      ashesEarned: this.ashesEarned,
      items: Object.freeze([...this.items]),
      bossDefeated: this.bossDefeated,
      cleared: this.cleared
    });
  }
}

export class MerchantOverlayUI {
  constructor(options = {}) {
    const required = ['overlay', 'slots', 'closeButton'];
    for (const key of required) {
      if (!options[key]?.addEventListener) {
        throw new TypeError(`MerchantOverlayUI geçerli bir ${key} öğesi bekler.`);
      }
    }
    this.overlay = options.overlay;
    this.slots = options.slots;
    this.closeButton = options.closeButton;
    this.ashesElement = options.ashesElement ?? null;
    this.messageElement = options.messageElement ?? null;
    this.document = options.document ?? this.overlay.ownerDocument ?? globalThis.document;
    this.onPurchase = typeof options.onPurchase === 'function'
      ? options.onPurchase
      : () => Object.freeze({ success: false, reason: 'NO_PURCHASE_HANDLER' });
    this.onClose = typeof options.onClose === 'function' ? options.onClose : () => {};
    this.getContext = typeof options.getContext === 'function' ? options.getContext : null;
    this.opened = false;
    this.resolving = false;
    this.resolved = false;
    this.offers = [];
    this.ashes = 0;
    this.purchasedOfferTypes = new Set();
    this.boundClose = () => this.close({ resolve: true });
    this.boundSlots = (event) => this.#handleOfferClick(event);
    this.boundKeydown = (event) => this.#handleKeydown(event);
    this.closeButton.addEventListener('click', this.boundClose);
    this.slots.addEventListener('click', this.boundSlots);
    this.document?.addEventListener?.('keydown', this.boundKeydown, true);
  }

  open(context = {}) {
    this.opened = true;
    this.resolving = false;
    this.resolved = false;
    this.#applyContext(context);
    this.overlay.hidden = false;
    this.overlay.classList.add('is-visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.#render();
    this.slots.querySelector('button:not(:disabled)')?.focus?.({ preventScroll: true });
    return true;
  }

  close(options = {}) {
    if (!this.opened) return false;
    const shouldResolve = options.resolve !== false && !this.resolved;
    this.opened = false;
    this.resolving = false;
    this.overlay.hidden = true;
    this.overlay.classList.remove('is-visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    if (shouldResolve) {
      this.resolved = true;
      this.onClose();
    }
    return true;
  }

  refresh(context = this.getContext?.() ?? {}) {
    this.#applyContext(context);
    this.#render();
  }

  #applyContext(context = {}) {
    this.offers = Array.isArray(context.offers) ? [...context.offers] : this.offers;
    this.ashes = Math.max(0, Math.floor(Number(context.ashes) || 0));
    this.purchasedOfferTypes = new Set(
      Array.isArray(context.purchasedOfferTypes) ? context.purchasedOfferTypes : []
    );
  }

  #render() {
    if (this.ashesElement) this.ashesElement.textContent = `KASA // ${this.ashes} KÜL`;
    const fragment = this.document?.createDocumentFragment?.();
    const target = fragment ?? this.slots;
    if (fragment) this.slots.replaceChildren();
    else this.slots.textContent = '';

    for (const offer of this.offers.slice(0, 3)) {
      const card = this.document.createElement('article');
      card.className = 'merchant-offer';
      card.dataset.offerType = String(offer.type);
      const title = this.document.createElement('h2');
      title.textContent = String(offer.title ?? offer.type);
      const detail = this.document.createElement('p');
      detail.textContent = String(offer.description ?? '');
      const button = this.document.createElement('button');
      button.type = 'button';
      button.dataset.merchantOffer = String(offer.type);
      const purchased = this.purchasedOfferTypes.has(offer.type);
      const disabledReason = purchased
        ? 'SATIN ALINDI'
        : offer.disabledReason || (this.ashes < offer.cost ? 'YETERSİZ KÜL' : '');
      button.disabled = Boolean(disabledReason) || this.resolving;
      button.textContent = purchased
        ? 'SATIN ALINDI'
        : disabledReason
          ? String(disabledReason)
          : `SATIN AL // ${offer.cost} KÜL`;
      card.append(title, detail, button);
      target.append(card);
    }
    if (fragment) this.slots.append(fragment);
    this.closeButton.disabled = this.resolving;
  }

  #handleOfferClick(event) {
    const button = event.target?.closest?.('[data-merchant-offer]');
    if (!button || !this.opened || this.resolving || button.disabled) return;
    const offer = this.offers.find((candidate) => candidate.type === button.dataset.merchantOffer);
    if (!offer) return;
    this.resolving = true;
    this.#render();
    let result;
    try {
      result = this.onPurchase(offer);
    } catch (error) {
      console.error('Tüccar alışverişi uygulanamadı.', error);
      result = Object.freeze({ success: false, reason: 'PURCHASE_HANDLER_FAILED' });
    }
    this.resolving = false;
    if (this.messageElement) {
      this.messageElement.textContent = result?.success
        ? `${offer.title} ALINDI // -${result.cost ?? offer.cost} KÜL`
        : result?.reason === 'INSUFFICIENT_ASHES'
          ? 'KÜLÜN YETMİYOR.'
          : result?.reason === 'FLASK_ALREADY_FULL'
            ? 'MATARA ZATEN DOLU.'
            : result?.reason === 'ITEM_ALREADY_OWNED'
              ? 'BU EŞYA ZATEN ÇANTANDA.'
              : 'TOPLAYICI TEKLİFİ GERİ ÇEKTİ.';
    }
    this.refresh(this.getContext?.() ?? {});
  }

  #handleKeydown(event) {
    if (!this.opened) return;
    if (event.code === 'Escape' || event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.close({ resolve: true });
    }
  }

  dispose() {
    this.close({ resolve: false });
    this.closeButton.removeEventListener('click', this.boundClose);
    this.slots.removeEventListener('click', this.boundSlots);
    this.document?.removeEventListener?.('keydown', this.boundKeydown, true);
    this.onPurchase = () => Object.freeze({ success: false, reason: 'DISPOSED' });
    this.onClose = () => {};
    this.getContext = null;
  }
}

export class PauseSettingsMenu {
  constructor(options = {}) {
    const required = [
      'button',
      'overlay',
      'continueButton',
      'volumeInput',
      'volumeValue',
      'abandonButton',
      'confirmation',
      'confirmButton',
      'cancelButton'
    ];
    for (const key of required) {
      if (!options[key]?.addEventListener) {
        throw new TypeError(`PauseSettingsMenu geçerli bir ${key} öğesi bekler.`);
      }
    }

    this.button = options.button;
    this.overlay = options.overlay;
    this.continueButton = options.continueButton;
    this.volumeInput = options.volumeInput;
    this.volumeValue = options.volumeValue;
    this.abandonButton = options.abandonButton;
    this.confirmation = options.confirmation;
    this.confirmButton = options.confirmButton;
    this.cancelButton = options.cancelButton;
    this.confirmationMessage = options.confirmationMessage ?? null;
    this.document = options.document ?? this.overlay.ownerDocument ?? globalThis.document;
    this.audioManager = options.audioManager ?? null;
    this.onPauseChange = typeof options.onPauseChange === 'function'
      ? options.onPauseChange
      : () => {};
    this.onVolumeChange = typeof options.onVolumeChange === 'function'
      ? options.onVolumeChange
      : () => {};
    this.onAbandon = typeof options.onAbandon === 'function'
      ? options.onAbandon
      : () => Object.freeze({ success: false, reason: 'NO_ABANDON_HANDLER' });
    this.state = null;
    this.hasActiveExpedition = false;
    this.escapeAllowed = false;
    this.liveEnemyCount = 0;
    this.blocked = false;
    this.opened = false;
    this.confirming = false;
    this.disposed = false;
    this.previousFocus = null;

    this.boundToggle = () => this.toggle();
    this.boundContinue = () => this.close();
    this.boundVolume = () => this.#applyVolume();
    this.boundAbandon = () => this.#showConfirmation();
    this.boundConfirm = () => this.#confirmAbandon();
    this.boundCancel = () => this.#hideConfirmation();
    this.boundKeydown = (event) => this.#handleKeydown(event);

    this.button.addEventListener('click', this.boundToggle);
    this.continueButton.addEventListener('click', this.boundContinue);
    this.volumeInput.addEventListener('input', this.boundVolume);
    this.abandonButton.addEventListener('click', this.boundAbandon);
    this.confirmButton.addEventListener('click', this.boundConfirm);
    this.cancelButton.addEventListener('click', this.boundCancel);
    this.document?.addEventListener?.('keydown', this.boundKeydown, true);
    this.#syncVolume();
    this.#syncAvailability();
  }

  setContext(options = {}) {
    this.state = options.state ?? this.state;
    this.hasActiveExpedition = Boolean(options.hasActiveExpedition);
    if (Object.prototype.hasOwnProperty.call(options, 'escapeAllowed')) {
      this.escapeAllowed = Boolean(options.escapeAllowed);
    }
    if (Object.prototype.hasOwnProperty.call(options, 'liveEnemyCount')) {
      this.liveEnemyCount = Math.max(
        0,
        Math.floor(Number(options.liveEnemyCount) || 0)
      );
    }
    this.#syncAvailability();
    if (!this.available && this.opened) this.close({ restoreFocus: false });
    return this.available;
  }

  setEscapeState(options = {}) {
    this.escapeAllowed = Boolean(options.allowed);
    this.liveEnemyCount = Math.max(
      0,
      Math.floor(Number(options.liveEnemyCount) || 0)
    );
    this.#syncAvailability();
    if (!this.escapeAllowed && this.confirming) this.#hideConfirmation();
    return Object.freeze({
      allowed: this.escapeAllowed,
      liveEnemyCount: this.liveEnemyCount
    });
  }

  setBlocked(blocked) {
    this.blocked = Boolean(blocked);
    this.#syncAvailability();
    if (this.blocked && this.opened) this.close({ restoreFocus: false });
    return this.blocked;
  }

  open() {
    if (this.disposed || this.opened || !this.available) return false;
    this.previousFocus = this.document?.activeElement ?? null;
    this.opened = true;
    this.#hideConfirmation();
    this.#syncVolume();
    this.overlay.hidden = false;
    this.overlay.dataset.active = 'true';
    this.overlay.classList.add('is-visible');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.button.setAttribute('aria-expanded', 'true');
    this.onPauseChange(true);
    this.continueButton.focus?.({ preventScroll: true });
    return true;
  }

  close(options = {}) {
    if (!this.opened) return false;
    const restoreFocus = options.restoreFocus !== false;
    this.opened = false;
    this.#hideConfirmation();
    this.overlay.hidden = true;
    this.overlay.dataset.active = 'false';
    this.overlay.classList.remove('is-visible');
    this.overlay.setAttribute('aria-hidden', 'true');
    this.button.setAttribute('aria-expanded', 'false');
    this.onPauseChange(false);
    if (restoreFocus && !this.button.hidden) {
      (this.previousFocus?.isConnected ? this.previousFocus : this.button)
        ?.focus?.({ preventScroll: true });
    }
    this.previousFocus = null;
    return true;
  }

  toggle() {
    return this.opened ? this.close() : this.open();
  }

  #syncAvailability() {
    const stateAllowsPause = this.state === STATE_MAP || this.state === STATE_DUNGEON;
    this.button.hidden = !stateAllowsPause || this.blocked;
    this.button.disabled = this.button.hidden;
    this.abandonButton.hidden = !this.hasActiveExpedition;
    const canSurrender = this.hasActiveExpedition && this.escapeAllowed;
    this.abandonButton.disabled = !canSurrender || this.confirming;
    this.abandonButton.dataset.escape = canSurrender ? 'safe' : 'blocked';
    this.abandonButton.setAttribute('aria-disabled', String(!canSurrender));
    this.abandonButton.textContent = canSurrender
      ? 'KARANLIĞA TESLİM OL'
      : 'KAÇIŞ YOK (Savaş Bölgesi)';
  }

  #syncVolume() {
    const volume = Math.max(
      0,
      Math.min(1, Number(this.audioManager?.state?.masterVolume) || 0)
    );
    const percent = Math.round(volume * 100);
    this.volumeInput.value = String(percent);
    this.volumeValue.textContent = `%${percent}`;
    this.volumeInput.setAttribute('aria-valuenow', String(percent));
    return volume;
  }

  #applyVolume() {
    const volume = Math.max(0, Math.min(1, Number(this.volumeInput.value) / 100));
    const applied = this.audioManager?.setMasterVolume?.(volume) ?? volume;
    const percent = Math.round(applied * 100);
    this.volumeValue.textContent = `%${percent}`;
    this.volumeInput.setAttribute('aria-valuenow', String(percent));
    this.onVolumeChange(applied);
  }

  #showConfirmation() {
    if (!this.opened || !this.hasActiveExpedition || !this.escapeAllowed) return;
    this.confirming = true;
    this.confirmation.hidden = false;
    this.confirmation.dataset.active = 'true';
    this.abandonButton.disabled = true;
    if (this.confirmationMessage) {
      this.confirmationMessage.textContent = 'Küllerinin yarısını ve rastgele bir eşyanı kurban edip kaçmak istediğine emin misin?';
    }
    this.confirmButton.textContent = 'EVET, TESLİM OL';
    this.confirmButton.disabled = false;
    this.cancelButton.disabled = false;
    this.confirmButton.focus?.({ preventScroll: true });
  }

  #hideConfirmation() {
    this.confirming = false;
    this.confirmation.hidden = true;
    this.confirmation.dataset.active = 'false';
    this.#syncAvailability();
    this.confirmButton.disabled = false;
    this.cancelButton.disabled = false;
  }

  #confirmAbandon() {
    if (!this.confirming || !this.hasActiveExpedition || !this.escapeAllowed) return;
    this.confirmButton.disabled = true;
    this.cancelButton.disabled = true;
    const result = this.onAbandon();
    if (result?.success) return;
    this.confirmButton.disabled = false;
    this.cancelButton.disabled = false;
    if (this.confirmationMessage) {
      this.confirmationMessage.textContent = 'SEFER SONLANDIRILAMADI. TEKRAR DENE.';
    }
  }

  #handleKeydown(event) {
    if (!this.opened) {
      if (
        !this.button.hidden &&
        !event.repeat &&
        (event.code === 'Escape' || event.key === 'Escape')
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.open();
      }
      return;
    }

    if (event.code === 'Escape' || event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (this.confirming) {
        this.#hideConfirmation();
        this.abandonButton.focus?.({ preventScroll: true });
      } else {
        this.close();
      }
      return;
    }

    const tagName = String(event.target?.tagName ?? '').toUpperCase();
    const editingControl = tagName === 'INPUT' || tagName === 'BUTTON' ||
      tagName === 'SELECT' || tagName === 'TEXTAREA';
    if (!editingControl) event.preventDefault();
    event.stopImmediatePropagation();
  }

  get available() {
    return !this.blocked && (this.state === STATE_MAP || this.state === STATE_DUNGEON);
  }

  dispose() {
    if (this.disposed) return;
    if (this.opened) this.close({ restoreFocus: false });
    this.disposed = true;
    this.button.removeEventListener('click', this.boundToggle);
    this.continueButton.removeEventListener('click', this.boundContinue);
    this.volumeInput.removeEventListener('input', this.boundVolume);
    this.abandonButton.removeEventListener('click', this.boundAbandon);
    this.confirmButton.removeEventListener('click', this.boundConfirm);
    this.cancelButton.removeEventListener('click', this.boundCancel);
    this.document?.removeEventListener?.('keydown', this.boundKeydown, true);
    this.onPauseChange = () => {};
    this.onVolumeChange = () => {};
    this.onAbandon = () => Object.freeze({ success: false, reason: 'DISPOSED' });
  }
}

function collectTextures(value, textures, visited = new Set()) {
  if (!value || typeof value !== 'object' || visited.has(value)) return;
  visited.add(value);
  if (value.isTexture) {
    textures.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectTextures(item, textures, visited);
    return;
  }
  if (value.value !== undefined) collectTextures(value.value, textures, visited);
}

export function disposeSceneObject(root) {
  if (!root?.isObject3D) {
    return Object.freeze({ objects: 0, geometries: 0, materials: 0, textures: 0 });
  }

  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const disposableObjects = new Set();
  let objectCount = 0;

  root.removeFromParent();
  root.traverse((object) => {
    objectCount += 1;
    if (object.geometry && !object.geometry.userData?.preserveAcrossStates) {
      geometries.add(object.geometry);
    }
    if (object.material) {
      const objectMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      for (const material of objectMaterials) {
        if (material && !material.userData?.preserveAcrossStates) materials.add(material);
      }
    }
    if (object.isInstancedMesh && typeof object.dispose === 'function') {
      disposableObjects.add(object);
    }
  });

  for (const material of materials) {
    for (const value of Object.values(material)) collectTextures(value, textures);
    if (material.uniforms) {
      for (const uniform of Object.values(material.uniforms)) {
        collectTextures(uniform, textures);
      }
    }
  }

  for (const object of disposableObjects) object.dispose();
  for (const texture of textures) {
    if (!texture.userData?.preserveAcrossStates) texture.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  root.clear();

  return Object.freeze({
    objects: objectCount,
    geometries: geometries.size,
    materials: materials.size,
    textures: [...textures].filter(
      (texture) => !texture.userData?.preserveAcrossStates
    ).length
  });
}

export class SceneResourceScope {
  constructor(scene, name = 'scene-state') {
    if (!(scene instanceof THREE.Scene)) {
      throw new TypeError('SceneResourceScope geçerli bir THREE.Scene bekler.');
    }
    this.scene = scene;
    this.name = name;
    this.root = new THREE.Group();
    this.root.name = `${name}-resource-root`;
    this.cleanups = [];
    this.disposed = false;
    this.scene.add(this.root);
  }

  add(object) {
    if (this.disposed) throw new Error('Serbest bırakılmış scope içine obje eklenemez.');
    if (!object?.isObject3D) throw new TypeError('scope.add bir THREE.Object3D bekler.');
    this.root.add(object);
    return object;
  }

  defer(cleanup) {
    if (this.disposed) throw new Error('Serbest bırakılmış scope içine cleanup eklenemez.');
    if (typeof cleanup !== 'function') throw new TypeError('scope.defer bir fonksiyon bekler.');
    this.cleanups.push(cleanup);
    return cleanup;
  }

  dispose() {
    if (this.disposed) {
      return Object.freeze({
        state: this.name,
        cleanups: 0,
        cleanupErrors: 0,
        objects: 0,
        geometries: 0,
        materials: 0,
        textures: 0,
        alreadyDisposed: true
      });
    }

    this.disposed = true;
    let cleanupCount = 0;
    let cleanupErrors = 0;
    for (let index = this.cleanups.length - 1; index >= 0; index -= 1) {
      try {
        this.cleanups[index]();
      } catch (error) {
        cleanupErrors += 1;
        console.error(`State cleanup başarısız (${this.name})`, error);
      }
      cleanupCount += 1;
    }
    this.cleanups.length = 0;

    const resources = disposeSceneObject(this.root);
    return Object.freeze({
      state: this.name,
      cleanups: cleanupCount,
      cleanupErrors,
      ...resources,
      alreadyDisposed: false
    });
  }
}

export class GameStateManager {
  constructor(engine, options = {}) {
    if (!engine?.scene?.isScene) {
      throw new TypeError('GameStateManager geçerli bir RenderEngine bekler.');
    }
    this.engine = engine;
    this.services = Object.freeze({ ...(options.services ?? {}) });
    this.audioManager = options.audioManager ?? this.services.audioManager ?? null;
    this.factories = new Map();
    this.active = null;
    this.transitioning = false;
    this.transitionCount = 0;
    this.paused = false;
    this.lastDisposalStats = null;
    this.listeners = new Set();
    this.signalListeners = new Set();
  }

  register(state, factory) {
    if (!GAME_STATES.includes(state)) throw new RangeError(`Bilinmeyen oyun durumu: ${state}`);
    if (typeof factory !== 'function') throw new TypeError('Durum fabrikası bir fonksiyon olmalıdır.');
    this.factories.set(state, factory);
    return this;
  }

  transitionTo(state, payload = {}) {
    const runLocked = Boolean(this.services.saveManager?.hasActiveExpedition);
    if (state === STATE_LOBBY && runLocked) {
      state = STATE_MAP;
      payload = {
        ...payload,
        reason: GAME_TRANSITION_REASONS.RUN_RESUME,
        runLockRedirected: true,
        requestedState: STATE_LOBBY
      };
    }
    if (!this.factories.has(state)) throw new RangeError(`Kayıtlı olmayan oyun durumu: ${state}`);
    if (this.transitioning) throw new Error('Bir sahne geçişi zaten devam ediyor.');
    if (this.active?.state === state && payload.force !== true) return this.active.controller;

    this.transitioning = true;
    this.paused = false;
    const previousState = this.active?.state ?? null;
    try {
      if (this.active) {
        let lifecycleError = null;
        try {
          this.active.controller.exit?.({ nextState: state });
        } catch (error) {
          lifecycleError = error;
        }
        try {
          this.active.controller.dispose?.();
        } catch (error) {
          lifecycleError ??= error;
        }
        this.lastDisposalStats = this.active.scope.dispose();
        this.active = null;
        this.engine.releaseSceneCaches?.();
        if (lifecycleError) throw lifecycleError;
      }

      const scope = new SceneResourceScope(this.engine.scene, state.toLowerCase());
      let controller;
      try {
        controller = this.factories.get(state)({
          state,
          payload,
          engine: this.engine,
          manager: this,
          scope,
          services: this.services
        }) ?? {};
        this.active = { state, scope, controller };
        controller.enter?.({ previousState, payload });
      } catch (error) {
        scope.dispose();
        this.engine.releaseSceneCaches?.();
        throw error;
      }

      this.transitionCount += 1;
      this.audioManager?.setBgmMode?.(getBgmModeForGameState(state));
      const event = Object.freeze({
        state,
        previousState,
        reason: payload?.reason ?? null,
        transitionCount: this.transitionCount,
        lastDisposalStats: this.lastDisposalStats
      });
      for (const listener of this.listeners) listener(event);
      if (payload?.runLockRedirected === true) {
        this.dispatchSignal(GAME_STATE_SIGNALS.RUN_LOCK_REDIRECTED, {
          requestedState: payload.requestedState,
          destinationState: state,
          reason: payload.reason
        });
      }
      return controller;
    } finally {
      this.transitioning = false;
    }
  }

  update(delta, elapsed) {
    if (this.transitioning || this.paused || !this.active) return;
    this.active.controller.update?.(delta, elapsed);
  }

  setPaused(paused, source = 'PAUSE_MENU') {
    const nextPaused = Boolean(paused);
    if (nextPaused === this.paused) return this.paused;
    this.paused = nextPaused;
    this.active?.controller.onPauseChanged?.(nextPaused);
    this.dispatchSignal(GAME_STATE_SIGNALS.PAUSE_CHANGED, {
      paused: nextPaused,
      source: String(source)
    });
    return this.paused;
  }

  onChange(listener) {
    if (typeof listener !== 'function') throw new TypeError('onChange bir fonksiyon bekler.');
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  dispatchSignal(signal, payload = {}) {
    if (!Object.values(GAME_STATE_SIGNALS).includes(signal)) {
      throw new RangeError(`Bilinmeyen oyun durumu sinyali: ${signal}`);
    }
    const event = Object.freeze({
      signal,
      state: this.state,
      payload: Object.freeze({ ...payload })
    });
    this.active?.controller.onSignal?.(event);
    for (const listener of this.signalListeners) listener(event);
    return event;
  }

  onSignal(listener) {
    if (typeof listener !== 'function') throw new TypeError('onSignal bir fonksiyon bekler.');
    this.signalListeners.add(listener);
    return () => this.signalListeners.delete(listener);
  }

  dispose() {
    this.paused = false;
    if (this.active) {
      try {
        this.active.controller.exit?.({ nextState: null });
      } catch (error) {
        console.error('Aktif durum exit işlemi başarısız.', error);
      }
      try {
        this.active.controller.dispose?.();
      } catch (error) {
        console.error('Aktif durum dispose işlemi başarısız.', error);
      }
      this.lastDisposalStats = this.active.scope.dispose();
      this.active = null;
      this.engine.releaseSceneCaches?.();
    }
    this.factories.clear();
    this.listeners.clear();
    this.signalListeners.clear();
  }

  get state() {
    return this.active?.state ?? null;
  }

  get controller() {
    return this.active?.controller ?? null;
  }

  getService(name) {
    return this.services[name] ?? null;
  }
}
