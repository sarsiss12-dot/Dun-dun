export const AUDIO_EFFECTS = Object.freeze({
  SWORD_SWING: 'SWORD_SWING',
  COMBO_FINISHER: 'COMBO_FINISHER',
  IMPACT: 'IMPACT',
  DASH: 'DASH',
  PARRY_CLANG: 'PARRY_CLANG',
  MENU_CLICK: 'MENU_CLICK',
  FOOTSTEP: 'FOOTSTEP'
});

export const AUDIO_PRESET = Object.freeze({
  masterVolume: 0.52,
  maximumVoices: 18,
  swingDuration: 0.18,
  impactDuration: 0.22,
  dashDuration: 0.20,
  parryClangDuration: 0.34,
  menuClickDuration: 0.055,
  footstepDuration: 0.075,
  footstepInterval: 0.38
});

export const BGM_MODES = Object.freeze({
  SILENT: 'SILENT',
  CHILL: 'CHILL',
  COMBAT: 'COMBAT'
});

export const BGM_PRESET = Object.freeze({
  crossfadeDuration: 1.35,
  schedulerIntervalMs: 90,
  scheduleAhead: 0.72,
  chillTempo: 66,
  combatTempo: 116,
  chillLevel: 0.20,
  combatLevel: 0.17
});

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, Number(value) || 0));
}

function resolveAudioContextConstructor(scope) {
  return scope?.AudioContext ?? scope?.webkitAudioContext ?? null;
}

function setParam(param, value, time) {
  param.cancelScheduledValues(time);
  param.setValueAtTime(value, time);
}

function exponentialRamp(param, value, time) {
  param.exponentialRampToValueAtTime(Math.max(0.0001, value), time);
}

export class AudioManager {
  constructor(options = {}) {
    this.scope = options.scope ?? globalThis;
    this.contextFactory = typeof options.contextFactory === 'function'
      ? options.contextFactory
      : null;
    this.closeContextOnDispose = options.closeContextOnDispose !== false;
    this.masterVolume = clamp(
      options.masterVolume ?? AUDIO_PRESET.masterVolume,
      0,
      1
    );
    this.maximumVoices = Math.max(
      4,
      Math.floor(Number(options.maximumVoices) || AUDIO_PRESET.maximumVoices)
    );
    this.context = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.activeSources = new Set();
    this.unlockBindings = new Set();
    this.uiBindings = new Set();
    this.disposed = false;
    this.unlockAttempts = 0;
    this.effectsPlayed = 0;
    this.footstepTimer = 0;
    this.footstepSide = 0;
    this.footstepsPlayed = 0;
    this.desiredBgmMode = BGM_MODES.SILENT;
    this.bgmMode = BGM_MODES.SILENT;
    this.bgmTracks = null;
    this.bgmSources = new Set();
    this.bgmScheduler = null;
    this.bgmNextTime = 0;
    this.bgmSteps = {
      [BGM_MODES.CHILL]: 0,
      [BGM_MODES.COMBAT]: 0
    };
    this.bgmNotesScheduled = 0;
  }

  #ensureContext() {
    if (this.disposed) return null;
    if (this.context && this.context.state !== 'closed') return this.context;

    try {
      if (this.contextFactory) {
        this.context = this.contextFactory();
      } else {
        const AudioContextConstructor = resolveAudioContextConstructor(this.scope);
        if (!AudioContextConstructor) return null;
        try {
          this.context = new AudioContextConstructor({ latencyHint: 'interactive' });
        } catch {
          this.context = new AudioContextConstructor();
        }
      }
      if (!this.context) return null;
      this.masterGain = this.context.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.context.destination);
      this.noiseBuffer = this.#createNoiseBuffer();
      this.#createBgmGraph();
      return this.context;
    } catch (error) {
      console.warn('Web Audio başlatılamadı.', error);
      this.context = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      this.bgmTracks = null;
      return null;
    }
  }

  #createBgmGraph() {
    if (!this.context || !this.masterGain || this.bgmTracks) return;
    const context = this.context;

    const chillInput = context.createGain();
    const chillOutput = context.createGain();
    const chillDelay = context.createDelay(1.5);
    const chillFeedback = context.createGain();
    const chillDamping = context.createBiquadFilter();
    chillOutput.gain.value = 0.0001;
    chillDelay.delayTime.value = 0.36;
    chillFeedback.gain.value = 0.27;
    chillDamping.type = 'lowpass';
    chillDamping.frequency.value = 1850;
    chillInput.connect(chillOutput);
    chillInput.connect(chillDelay);
    chillDelay.connect(chillDamping);
    chillDamping.connect(chillOutput);
    chillDamping.connect(chillFeedback);
    chillFeedback.connect(chillDelay);
    chillOutput.connect(this.masterGain);

    const combatInput = context.createGain();
    const combatFilter = context.createBiquadFilter();
    const combatOutput = context.createGain();
    combatFilter.type = 'lowpass';
    combatFilter.frequency.value = 980;
    combatFilter.Q.value = 0.72;
    combatOutput.gain.value = 0.0001;
    combatInput.connect(combatFilter);
    combatFilter.connect(combatOutput);
    combatOutput.connect(this.masterGain);

    this.bgmTracks = {
      [BGM_MODES.CHILL]: {
        input: chillInput,
        output: chillOutput,
        nodes: [chillInput, chillDelay, chillFeedback, chillDamping, chillOutput]
      },
      [BGM_MODES.COMBAT]: {
        input: combatInput,
        output: combatOutput,
        nodes: [combatInput, combatFilter, combatOutput]
      }
    };
  }

  #createNoiseBuffer() {
    const context = this.context;
    const frameCount = Math.max(1, Math.floor(context.sampleRate * 0.40));
    const buffer = context.createBuffer(1, frameCount, context.sampleRate);
    const channel = buffer.getChannelData(0);
    let previous = 0;
    for (let index = 0; index < channel.length; index += 1) {
      const white = Math.random() * 2 - 1;
      previous = previous * 0.18 + white * 0.82;
      channel[index] = previous;
    }
    return buffer;
  }

  async unlock() {
    if (this.disposed) return false;
    this.unlockAttempts += 1;
    const context = this.#ensureContext();
    if (!context) return false;
    try {
      if (context.state !== 'running') await context.resume?.();
    } catch (error) {
      console.warn('AudioContext kullanıcı etkileşiminden sonra açılamadı.', error);
      return false;
    }
    const running = context.state === 'running';
    if (running) {
      this.#removeUnlockBindings();
      this.#applyBgmMode(this.desiredBgmMode, { immediate: true });
    }
    return running;
  }

  attachGestureUnlock(target = this.scope?.document) {
    if (!target?.addEventListener || this.disposed) return () => {};
    const handler = () => {
      void this.unlock();
    };
    const events = ['pointerdown', 'touchstart', 'keydown'];
    for (const eventName of events) {
      target.addEventListener(eventName, handler, {
        capture: true,
        passive: eventName !== 'keydown'
      });
    }
    const binding = { target, handler, events };
    this.unlockBindings.add(binding);
    return () => this.#removeUnlockBinding(binding);
  }

  #removeUnlockBinding(binding) {
    if (!this.unlockBindings.has(binding)) return;
    for (const eventName of binding.events) {
      binding.target.removeEventListener(eventName, binding.handler, true);
    }
    this.unlockBindings.delete(binding);
  }

  #removeUnlockBindings() {
    for (const binding of [...this.unlockBindings]) this.#removeUnlockBinding(binding);
  }

  bindUiClicks(root = this.scope?.document, options = {}) {
    if (!root?.addEventListener || this.disposed) return () => {};
    const selector = String(options.selector ?? 'button');
    const exclude = String(options.exclude ?? '[data-audio="none"]');
    const handler = (event) => {
      const button = event.target?.closest?.(selector);
      if (!button || button.disabled || button.hidden) return;
      if (exclude && button.matches?.(exclude)) return;
      void this.unlock().then((unlocked) => {
        if (unlocked) this.playMenuClick();
      });
    };
    root.addEventListener('click', handler);
    const binding = { root, handler };
    this.uiBindings.add(binding);
    return () => {
      if (!this.uiBindings.has(binding)) return;
      root.removeEventListener('click', handler);
      this.uiBindings.delete(binding);
    };
  }

  #getPlayableContext() {
    const context = this.#ensureContext();
    if (!context || context.state === 'closed' || !this.masterGain) return null;
    return context;
  }

  #trackSource(source, nodes = []) {
    if (this.activeSources.size >= this.maximumVoices) {
      const oldest = this.activeSources.values().next().value;
      try {
        oldest?.source.stop();
      } catch {}
      oldest?.cleanup();
    }

    let cleaned = false;
    const record = {
      source,
      cleanup: () => {
        if (cleaned) return;
        cleaned = true;
        this.activeSources.delete(record);
        for (const node of [source, ...nodes]) {
          try {
            node.disconnect?.();
          } catch {}
        }
      }
    };
    this.activeSources.add(record);
    source.addEventListener?.('ended', record.cleanup, { once: true });
    source.onended = record.cleanup;
    return record;
  }

  #startSource(source, startTime, stopTime, nodes = []) {
    const record = this.#trackSource(source, nodes);
    try {
      source.start(startTime);
      source.stop(stopTime);
      return true;
    } catch (error) {
      record.cleanup();
      console.warn('Prosedürel ses kaynağı oynatılamadı.', error);
      return false;
    }
  }

  #makeNoiseSource() {
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    return source;
  }

  #trackBgmSource(source, nodes = []) {
    let cleaned = false;
    const record = {
      source,
      cleanup: () => {
        if (cleaned) return;
        cleaned = true;
        this.bgmSources.delete(record);
        for (const node of [source, ...nodes]) {
          try {
            node.disconnect?.();
          } catch {}
        }
      }
    };
    this.bgmSources.add(record);
    source.addEventListener?.('ended', record.cleanup, { once: true });
    source.onended = record.cleanup;
    return record;
  }

  #startBgmSource(source, startTime, stopTime, nodes = []) {
    const record = this.#trackBgmSource(source, nodes);
    try {
      source.start(startTime);
      source.stop(stopTime);
      return true;
    } catch {
      record.cleanup();
      return false;
    }
  }

  #scheduleChillNote(time, step) {
    const context = this.context;
    const track = this.bgmTracks?.[BGM_MODES.CHILL];
    if (!context || !track) return;
    const notes = [220.00, 261.63, 329.63, 392.00, 329.63, 261.63, 196.00, 261.63];
    const frequency = notes[step % notes.length];
    const beat = 60 / BGM_PRESET.chillTempo;
    const duration = beat * 1.72;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.105, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain);
    gain.connect(track.input);
    this.#startBgmSource(oscillator, time, time + duration + 0.04, [gain]);

    if (step % 4 === 0) {
      const drone = context.createOscillator();
      const droneGain = context.createGain();
      const droneFilter = context.createBiquadFilter();
      drone.type = 'triangle';
      drone.frequency.setValueAtTime(step % 8 === 0 ? 55.00 : 65.41, time);
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 330;
      droneGain.gain.setValueAtTime(0.0001, time);
      droneGain.gain.linearRampToValueAtTime(0.035, time + 0.48);
      droneGain.gain.exponentialRampToValueAtTime(0.0001, time + beat * 4.2);
      drone.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(track.input);
      this.#startBgmSource(drone, time, time + beat * 4.3, [droneFilter, droneGain]);
    }
    this.bgmNotesScheduled += 1;
  }

  #scheduleCombatNote(time, step) {
    const context = this.context;
    const track = this.bgmTracks?.[BGM_MODES.COMBAT];
    if (!context || !track) return;
    const notes = [110.00, 110.00, 123.47, 98.00, 110.00, 130.81, 98.00, 92.50];
    const beat = 60 / BGM_PRESET.combatTempo / 2;
    const frequency = notes[step % notes.length];
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.detune.setValueAtTime(step % 2 === 0 ? -7 : 6, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(step % 4 === 0 ? 0.135 : 0.09, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + beat * 0.88);
    oscillator.connect(gain);
    gain.connect(track.input);
    this.#startBgmSource(oscillator, time, time + beat, [gain]);

    if (step % 2 === 0) {
      const noise = this.#makeNoiseSource();
      const filter = context.createBiquadFilter();
      const noiseGain = context.createGain();
      filter.type = 'bandpass';
      filter.frequency.value = step % 4 === 0 ? 92 : 180;
      filter.Q.value = 0.72;
      noiseGain.gain.setValueAtTime(step % 4 === 0 ? 0.13 : 0.072, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(track.input);
      this.#startBgmSource(noise, time, time + 0.13, [filter, noiseGain]);
    }
    this.bgmNotesScheduled += 1;
  }

  #scheduleBgm() {
    if (
      this.disposed ||
      !this.context ||
      this.context.state !== 'running' ||
      this.bgmMode === BGM_MODES.SILENT
    ) return;
    const horizon = this.context.currentTime + BGM_PRESET.scheduleAhead;
    if (this.bgmNextTime < this.context.currentTime) {
      this.bgmNextTime = this.context.currentTime + 0.035;
    }
    const interval = this.bgmMode === BGM_MODES.CHILL
      ? 60 / BGM_PRESET.chillTempo
      : 60 / BGM_PRESET.combatTempo / 2;
    while (this.bgmNextTime < horizon) {
      const step = this.bgmSteps[this.bgmMode] ?? 0;
      if (this.bgmMode === BGM_MODES.CHILL) {
        this.#scheduleChillNote(this.bgmNextTime, step);
      } else {
        this.#scheduleCombatNote(this.bgmNextTime, step);
      }
      this.bgmSteps[this.bgmMode] = step + 1;
      this.bgmNextTime += interval;
    }
  }

  #startBgmScheduler() {
    if (this.bgmScheduler || this.disposed) return;
    const setIntervalFunction = this.scope?.setInterval?.bind(this.scope) ?? globalThis.setInterval;
    this.bgmScheduler = setIntervalFunction(
      () => this.#scheduleBgm(),
      BGM_PRESET.schedulerIntervalMs
    );
    this.#scheduleBgm();
  }

  #stopBgmScheduler() {
    if (!this.bgmScheduler) return;
    const clearIntervalFunction = this.scope?.clearInterval?.bind(this.scope) ?? globalThis.clearInterval;
    clearIntervalFunction(this.bgmScheduler);
    this.bgmScheduler = null;
  }

  #applyBgmMode(mode, options = {}) {
    const resolved = Object.values(BGM_MODES).includes(mode) ? mode : BGM_MODES.SILENT;
    if (!this.context || !this.bgmTracks) return false;
    const now = this.context.currentTime;
    const duration = options.immediate === true ? 0.08 : BGM_PRESET.crossfadeDuration;

    for (const [trackMode, track] of Object.entries(this.bgmTracks)) {
      const target = trackMode === resolved
        ? (trackMode === BGM_MODES.CHILL ? BGM_PRESET.chillLevel : BGM_PRESET.combatLevel)
        : 0.0001;
      const parameter = track.output.gain;
      parameter.cancelScheduledValues(now);
      parameter.setValueAtTime(Math.max(0.0001, parameter.value), now);
      parameter.linearRampToValueAtTime(target, now + duration);
    }

    if (this.bgmMode !== resolved) this.bgmNextTime = now + 0.035;
    this.bgmMode = resolved;
    if (resolved === BGM_MODES.SILENT) this.#stopBgmScheduler();
    else this.#startBgmScheduler();
    return true;
  }

  setBgmMode(mode, options = {}) {
    const resolved = Object.values(BGM_MODES).includes(mode) ? mode : BGM_MODES.SILENT;
    this.desiredBgmMode = resolved;
    // iOS/Android autoplay politikaları için AudioContext yalnızca unlock()
    // içindeki gerçek kullanıcı jestinde yaratılır.
    if (!this.context) return false;
    const context = this.#ensureContext();
    if (!context || context.state !== 'running') return false;
    return this.#applyBgmMode(resolved, options);
  }

  stopBgm(options = {}) {
    return this.setBgmMode(BGM_MODES.SILENT, options);
  }

  playSwordSwing(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const heavy = options.heavy === true;
    const intensity = clamp(options.intensity ?? 1, 0.15, 1.5);
    const pitch = clamp(options.pitch ?? 1, 0.55, 1.8);
    const now = context.currentTime + 0.003;
    const duration = (heavy ? 0.235 : AUDIO_PRESET.swingDuration) / pitch;

    const noise = this.#makeNoiseSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = 'bandpass';
    filter.Q.value = heavy ? 0.85 : 1.25;
    setParam(filter.frequency, (heavy ? 1180 : 1760) * pitch, now);
    exponentialRamp(filter.frequency, 420 * pitch, now + duration);
    setParam(gain.gain, 0.0001, now);
    gain.gain.linearRampToValueAtTime((heavy ? 0.22 : 0.16) * intensity, now + 0.018);
    exponentialRamp(gain.gain, 0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    const noiseStarted = this.#startSource(noise, now, now + duration, [filter, gain]);

    const tone = context.createOscillator();
    const toneGain = context.createGain();
    tone.type = heavy ? 'sawtooth' : 'triangle';
    setParam(tone.frequency, (heavy ? 620 : 880) * pitch, now);
    exponentialRamp(tone.frequency, (heavy ? 105 : 180) * pitch, now + duration * 0.84);
    setParam(toneGain.gain, 0.0001, now);
    toneGain.gain.linearRampToValueAtTime((heavy ? 0.040 : 0.026) * intensity, now + 0.012);
    exponentialRamp(toneGain.gain, 0.0001, now + duration * 0.88);
    tone.connect(toneGain);
    toneGain.connect(this.masterGain);
    const toneStarted = this.#startSource(tone, now, now + duration, [toneGain]);

    if (noiseStarted || toneStarted) this.effectsPlayed += 1;
    return noiseStarted || toneStarted;
  }

  playComboFinisher(options = {}) {
    const intensity = clamp(options.intensity ?? 1, 0.20, 1.5);
    const pitch = clamp(options.pitch ?? 0.72, 0.55, 1.15);
    const swingStarted = this.playSwordSwing({
      heavy: true,
      intensity,
      pitch
    });
    const context = this.#getPlayableContext();
    if (!context) return swingStarted;
    const now = context.currentTime + 0.004;
    const duration = 0.31 / pitch;
    const body = context.createOscillator();
    const bodyGain = context.createGain();
    body.type = 'square';
    setParam(body.frequency, 78 * pitch, now);
    exponentialRamp(body.frequency, 29 * pitch, now + duration);
    setParam(bodyGain.gain, 0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.19 * intensity, now + 0.009);
    exponentialRamp(bodyGain.gain, 0.0001, now + duration);
    body.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    const bodyStarted = this.#startSource(body, now, now + duration, [bodyGain]);

    const metal = context.createOscillator();
    const metalGain = context.createGain();
    metal.type = 'triangle';
    setParam(metal.frequency, 360 * pitch, now);
    exponentialRamp(metal.frequency, 96 * pitch, now + duration * 0.72);
    setParam(metalGain.gain, 0.065 * intensity, now);
    exponentialRamp(metalGain.gain, 0.0001, now + duration * 0.78);
    metal.connect(metalGain);
    metalGain.connect(this.masterGain);
    const metalStarted = this.#startSource(
      metal,
      now,
      now + duration * 0.82,
      [metalGain]
    );
    if (bodyStarted || metalStarted) this.effectsPlayed += 1;
    return swingStarted || bodyStarted || metalStarted;
  }

  playImpact(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const heavy = options.heavy === true;
    const intensity = clamp(options.intensity ?? 1, 0.15, 1.5);
    const pitch = clamp(options.pitch ?? 1, 0.55, 1.6);
    const now = context.currentTime + 0.002;
    const duration = heavy ? 0.28 : AUDIO_PRESET.impactDuration;

    const bass = context.createOscillator();
    const bassGain = context.createGain();
    bass.type = heavy ? 'square' : 'sine';
    setParam(bass.frequency, (heavy ? 92 : 118) * pitch, now);
    exponentialRamp(bass.frequency, (heavy ? 34 : 46) * pitch, now + duration);
    setParam(bassGain.gain, 0.0001, now);
    bassGain.gain.linearRampToValueAtTime((heavy ? 0.24 : 0.18) * intensity, now + 0.008);
    exponentialRamp(bassGain.gain, 0.0001, now + duration);
    bass.connect(bassGain);
    bassGain.connect(this.masterGain);
    const bassStarted = this.#startSource(bass, now, now + duration, [bassGain]);

    const crack = this.#makeNoiseSource();
    const crackFilter = context.createBiquadFilter();
    const crackGain = context.createGain();
    crackFilter.type = 'lowpass';
    crackFilter.Q.value = 0.72;
    setParam(crackFilter.frequency, (heavy ? 520 : 760) * pitch, now);
    exponentialRamp(crackFilter.frequency, 120 * pitch, now + duration * 0.72);
    setParam(crackGain.gain, (heavy ? 0.13 : 0.085) * intensity, now);
    exponentialRamp(crackGain.gain, 0.0001, now + duration * 0.64);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    const crackStarted = this.#startSource(
      crack,
      now,
      now + duration * 0.70,
      [crackFilter, crackGain]
    );

    if (bassStarted || crackStarted) this.effectsPlayed += 1;
    return bassStarted || crackStarted;
  }

  playDash(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const intensity = clamp(options.intensity ?? 1, 0.15, 1.5);
    const now = context.currentTime + 0.003;
    const duration = AUDIO_PRESET.dashDuration;
    const noise = this.#makeNoiseSource();
    const highpass = context.createBiquadFilter();
    const lowpass = context.createBiquadFilter();
    const gain = context.createGain();
    highpass.type = 'highpass';
    lowpass.type = 'lowpass';
    highpass.Q.value = 0.65;
    lowpass.Q.value = 0.72;
    setParam(highpass.frequency, 280, now);
    exponentialRamp(highpass.frequency, 1180, now + duration * 0.72);
    setParam(lowpass.frequency, 3200, now);
    exponentialRamp(lowpass.frequency, 920, now + duration);
    setParam(gain.gain, 0.0001, now);
    gain.gain.linearRampToValueAtTime(0.17 * intensity, now + 0.014);
    exponentialRamp(gain.gain, 0.0001, now + duration);
    noise.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.masterGain);
    const started = this.#startSource(noise, now, now + duration, [highpass, lowpass, gain]);
    if (started) this.effectsPlayed += 1;
    return started;
  }

  playMenuClick(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const intensity = clamp(options.intensity ?? 1, 0.15, 1.25);
    const now = context.currentTime + 0.002;
    const duration = AUDIO_PRESET.menuClickDuration;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'square';
    setParam(oscillator.frequency, 720, now);
    exponentialRamp(oscillator.frequency, 410, now + duration);
    setParam(gain.gain, 0.055 * intensity, now);
    exponentialRamp(gain.gain, 0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    const started = this.#startSource(oscillator, now, now + duration, [gain]);
    if (started) this.effectsPlayed += 1;
    return started;
  }

  playParryClang(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const intensity = clamp(options.intensity ?? 1, 0.20, 1.50);
    const now = context.currentTime + 0.002;
    const duration = AUDIO_PRESET.parryClangDuration;
    let started = false;

    for (const [frequency, level, type] of [
      [920, 0.075, 'square'],
      [1470, 0.045, 'triangle']
    ]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      setParam(oscillator.frequency, frequency, now);
      exponentialRamp(oscillator.frequency, frequency * 0.72, now + duration);
      setParam(gain.gain, level * intensity, now);
      exponentialRamp(gain.gain, 0.0001, now + duration);
      oscillator.connect(gain);
      gain.connect(this.masterGain);
      started = this.#startSource(oscillator, now, now + duration, [gain]) || started;
    }

    const noise = this.#makeNoiseSource();
    const filter = context.createBiquadFilter();
    const noiseGain = context.createGain();
    filter.type = 'highpass';
    filter.frequency.value = 1850;
    filter.Q.value = 1.2;
    setParam(noiseGain.gain, 0.085 * intensity, now);
    exponentialRamp(noiseGain.gain, 0.0001, now + duration * 0.52);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    started = this.#startSource(
      noise,
      now,
      now + duration * 0.55,
      [filter, noiseGain]
    ) || started;
    if (started) this.effectsPlayed += 1;
    return started;
  }

  playFootstep(options = {}) {
    const context = this.#getPlayableContext();
    if (!context) return false;
    const intensity = clamp(options.intensity ?? 1, 0.20, 1.15);
    const pitch = clamp(options.pitch ?? 1, 0.72, 1.35);
    const now = context.currentTime + 0.002;
    const duration = AUDIO_PRESET.footstepDuration;
    const noise = this.#makeNoiseSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = 'bandpass';
    filter.Q.value = 1.55;
    setParam(filter.frequency, 510 * pitch, now);
    exponentialRamp(filter.frequency, 280 * pitch, now + duration);
    setParam(gain.gain, 0.0001, now);
    gain.gain.linearRampToValueAtTime(0.038 * intensity, now + 0.008);
    exponentialRamp(gain.gain, 0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    const started = this.#startSource(noise, now, now + duration, [filter, gain]);
    if (started) {
      this.effectsPlayed += 1;
      this.footstepsPlayed += 1;
    }
    return started;
  }

  updateFootsteps(delta, options = {}) {
    if (this.disposed) return false;
    const moving = options.moving === true;
    if (!moving) {
      this.footstepTimer = Math.min(this.footstepTimer, 0.065);
      return false;
    }

    const safeDelta = Math.max(0, Math.min(Number(delta) || 0, 0.10));
    this.footstepTimer -= safeDelta;
    if (this.footstepTimer > 0) return false;

    const speed = Math.max(0, Number(options.speed) || 0);
    const maxSpeed = Math.max(0.1, Number(options.maxSpeed) || 1);
    const speedRatio = clamp(options.speedRatio ?? speed / maxSpeed, 0.20, 1);
    this.footstepSide = 1 - this.footstepSide;
    const pitch = (this.footstepSide === 0 ? 0.94 : 1.06) *
      (0.94 + speedRatio * 0.10);
    const played = this.playFootstep({
      intensity: 0.55 + speedRatio * 0.30,
      pitch
    });
    this.footstepTimer = 0.47 - speedRatio * 0.16;
    return played;
  }

  play(effect, options = {}) {
    switch (effect) {
      case AUDIO_EFFECTS.SWORD_SWING:
        return this.playSwordSwing(options);
      case AUDIO_EFFECTS.COMBO_FINISHER:
        return this.playComboFinisher(options);
      case AUDIO_EFFECTS.IMPACT:
        return this.playImpact(options);
      case AUDIO_EFFECTS.DASH:
        return this.playDash(options);
      case AUDIO_EFFECTS.PARRY_CLANG:
        return this.playParryClang(options);
      case AUDIO_EFFECTS.MENU_CLICK:
        return this.playMenuClick(options);
      case AUDIO_EFFECTS.FOOTSTEP:
        return this.playFootstep(options);
      default:
        return false;
    }
  }

  setMasterVolume(value) {
    this.masterVolume = clamp(value, 0, 1);
    if (this.masterGain && this.context?.state !== 'closed') {
      this.masterGain.gain.setTargetAtTime(
        this.masterVolume,
        this.context.currentTime,
        0.015
      );
    }
    return this.masterVolume;
  }

  get state() {
    return Object.freeze({
      supported: Boolean(this.contextFactory || resolveAudioContextConstructor(this.scope)),
      contextState: this.context?.state ?? 'UNINITIALISED',
      unlocked: this.context?.state === 'running',
      masterVolume: this.masterVolume,
      activeVoices: this.activeSources.size,
      unlockAttempts: this.unlockAttempts,
      effectsPlayed: this.effectsPlayed,
      footstepsPlayed: this.footstepsPlayed,
      footstepTimer: this.footstepTimer,
      bgmMode: this.bgmMode,
      desiredBgmMode: this.desiredBgmMode,
      bgmVoices: this.bgmSources.size,
      bgmNotesScheduled: this.bgmNotesScheduled,
      disposed: this.disposed
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.#stopBgmScheduler();
    this.#removeUnlockBindings();
    for (const binding of [...this.uiBindings]) {
      binding.root.removeEventListener('click', binding.handler);
      this.uiBindings.delete(binding);
    }
    for (const record of [...this.activeSources]) {
      try {
        record.source.stop();
      } catch {}
      record.cleanup();
    }
    for (const record of [...this.bgmSources]) {
      try {
        record.source.stop();
      } catch {}
      record.cleanup();
    }
    for (const track of Object.values(this.bgmTracks ?? {})) {
      for (const node of track.nodes ?? []) {
        try {
          node.disconnect?.();
        } catch {}
      }
    }
    try {
      this.masterGain?.disconnect();
    } catch {}
    if (this.closeContextOnDispose && this.context?.state !== 'closed') {
      try {
        void this.context.close?.();
      } catch {}
    }
    this.noiseBuffer = null;
    this.bgmTracks = null;
    this.bgmMode = BGM_MODES.SILENT;
    this.desiredBgmMode = BGM_MODES.SILENT;
    this.footstepTimer = 0;
    this.masterGain = null;
    this.context = null;
  }
}
