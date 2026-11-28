import { dungeonLab } from '../shared/world/dungeon.js'
import './ui/style.css'
import { Simulation, createActor, type Actor } from '../shared/combat/simulation.js'
import { moveBody } from '../shared/world/collision.js'
import type { CombatEvent } from '../shared/combat/simulation.js'
import type { Snapshot } from '../shared/protocol/messages.js'
import { SnapshotTimeline } from './networking/snapshots.js'
import { STEP, FixedClock } from '../shared/world/timestep.js'
import { BrowserPresentation } from './platform/pwa.js'
import type { Outfit } from './assets/starting-kit.js'
import { LabAudio } from './audio/lab-audio.js'
import { Controls } from './input/controls.js'
import { Connection } from './networking/connection.js'
import { defaults, loadPreferences, savePreferences, type Preferences } from './persistence/preferences.js'
import { LabScene, type View } from './rendering/scene.js'
import { Shell } from './ui/shell.js'
import { tr } from './ui/tr.js'

async function main() {
  const root = document.getElementById('app')!
  const portrait = matchMedia('(pointer:coarse) and (orientation:portrait)')
  const params = new URLSearchParams(location.search)
  const capture = params.has('capture')
  const persist = !capture || params.has('persist')
  let prefs = !persist ? defaults(matchMedia('(pointer:coarse)').matches) :
    await loadPreferences(defaults(matchMedia('(pointer:coarse)').matches))
  let simulation = new Simulation()
  let player = simulation.addPlayer('local')
  let mode: 'menu' | 'lab' | 'game' | 'dungeon' | 'online' | 'lobby' = 'menu'
  let scene: LabScene
  let connection: Connection | undefined
  let roomState: Snapshot | undefined
  let soloSeed = 0
  let handledEvent = 0
  const timeline = new SnapshotTimeline()
  const offset = { x: 0, z: 0 }
  let onlineId = ''
  let labOutfit: Outfit = 'armor'
  let inspectOutfit = false
  let controls: Controls
  let presentation: BrowserPresentation | undefined
  const appEvents = new AbortController()
  function present(kind: 'camera' | 'fullscreen' | 'install') {
    if (kind === 'fullscreen') { void presentation?.fullscreen(); return }
    if (kind === 'install') { void presentation?.install(); return }
    if (mode === 'menu' || mode === 'lobby' || inspectOutfit) return
    scene.shoulder.toggle()
    shell.setCamera(scene.shoulder.mode)
    if (controls) controls.deadzone = shell.currentHud().deadzone
  }
  let previous = new Map<string, { x: number; z: number }>()
  let clock = new FixedClock()
  const audio = new LabAudio()

  function apply(value: Preferences, initial = false) {
    const changedStyle = initial || value.style !== prefs.style
    const changedQuality = initial || Object.keys(value.quality).some(key =>
      value.quality[key as keyof Preferences['quality']] !== prefs.quality[key as keyof Preferences['quality']])
    const changedCamera = initial || value.cameraMode !== prefs.cameraMode
    prefs = value
    if (changedStyle) scene?.setArt(mode === 'lab' ? value.style : 'B')
    if (changedQuality) scene?.setQuality(value.quality)
    if (scene) {
      scene.adaptiveResolution = value.adaptiveResolution
      if (changedCamera) { scene.shoulder.mode = value.cameraMode; shell.setCamera(value.cameraMode) }
      scene.shoulder.settings = value
      scene.setBrightness(value.brightness)
      scene.shoulder.sensitivity = value.sensitivity
      scene.shoulder.distance = value.cameraDistance
    }
    if (controls) { controls.cameraKey = value.cameraKey; controls.deadzone = shell.currentHud().deadzone }
    audio.toggle(value.sound)
  }
  function reset() {
    const dungeon = mode === 'dungeon' ? dungeonLab(soloSeed) :
      mode === 'online' && roomState?.world.kind === 'dungeon' ? dungeonLab(roomState.world.seed) : undefined
    simulation = new Simulation(undefined, mode !== 'online' && mode !== 'lobby', Boolean(dungeon), dungeon)
    player = simulation.addPlayer(mode === 'online' || mode === 'lobby' ? onlineId : 'local', undefined, mode === 'lab' ? labOutfit : prefs.rootKit)
    previous = new Map()
    timeline.clear()
    offset.x = offset.z = 0
    clock = new FixedClock()
    scene?.setWorld(simulation.lab)
    scene?.reset()
    shell.setDungeon(mode === 'lobby' ? undefined : simulation.lab.dungeon)
    bloodTick = -1000
    inspectOutfit = false
    if (scene) { scene.shoulder.yaw = Math.PI; scene.shoulder.pitch = .21; scene.shoulder.locked = undefined; scene.view = undefined }
  }
  function enter(next: typeof mode) {
    if (next !== 'online' && next !== 'lobby') {
      connection?.dispose(); connection = undefined; roomState = undefined
    }
    mode = next
    reset()
    shell.scene(mode)
    scene.setArt(mode === 'lab' ? prefs.style : 'B')
    scene.setOutfit(player.id, mode === 'lab' ? labOutfit : prefs.rootKit)
    if (mode !== 'menu') {
      scene?.renderer.domElement.focus()
      void audio.start().catch(() => undefined)
    } else if (document.pointerLockElement) document.exitPointerLock()
  }

  function releaseInput() {
    controls?.clear()
    if (mode === 'online' && roomState) connection?.input({ x: 0, z: 0 }, undefined, roomState.epoch)
  }
  const shell = new Shell(root, prefs, {
    presentation: present, clearInput: releaseInput,
    enter: lab => enter(lab ? 'lab' : 'game'),
    explore: seed => { soloSeed = seed; enter('dungeon') },
    menu: () => enter('menu'),
    restart: () => { if (mode !== 'online') enter(mode) },
    settings: value => { apply(value); if (persist) void savePreferences(value) },
    outfit: outfit => {
      labOutfit = outfit
      if (mode === 'lab') { player.kit = outfit; scene.setOutfit(player.id, outfit) }
    },
    inspect: active => {
      inspectOutfit = active
      scene.view = active ? 'outfit' : undefined
      scene.shoulder.reset()
    },
    roomAction: action => {
      if (action === 'ready') connection?.send({ type: 'ready', ready: !roomState?.members.find(member => member.id === onlineId)?.ready })
      else connection?.send({ type: action })
    },
    connect: request => {
      onlineId = ''
      handledEvent = 0
      roomState = undefined
      enter('lobby')
      shell.message(tr.connecting)
      let rejected = false
      connection = new Connection(request, packet => {
        if (packet.type === 'error') {
          rejected = true
          const errors = { ...tr.networkErrors, host: 'Yalnız oda sahibi', ready: 'Tüm gezginler hazır olmalı',
            input: 'Geçersiz giriş', session: 'Oturum süresi doldu veya zaten bağlı' }
          shell.message(errors[packet.code])
        } else if (packet.type === 'welcome') {
          const resumed = onlineId === packet.id
          onlineId = packet.id
          if (resumed) { offset.x = offset.z = 0; timeline.clear(); previous.clear() }
          shell.message(resumed ? 'Yeniden bağlandı' : 'Oda ' + packet.room)
        } else if (packet.type === 'snapshot' && onlineId) applySnapshot(packet)
      }, status => {
        if (status === 'waiting') shell.message('Sunucu yanıtı bekleniyor · İlk bağlantıda sunucu uykudan uyanıyor olabilir.')
        if (status === 'resuming') shell.message('Bağlantı koptu · Yeniden bağlanılıyor…')
        if (status === 'closed' && !rejected) shell.message('Bağlantı kapalı · Ana menüden tekrar deneyebilirsin.')
        controls?.clear()
      })
    }
  })
  function playEvent(event: CombatEvent) {
    scene.effects.onEvent(event, prefs.quality, player.id)
    if (event.type === 'blood' && event.target === player.id) {
      bloodTick = simulation.tick
      if (prefs.vibration) navigator.vibrate?.(25)
    }
    if (event.source === player.id) {
      if (event.type === 'exit') shell.message('Çıkış bulundu · Mahzen rotası tamamlandı.')
      if (event.type === 'key') shell.message('Demir anahtar bulundu.')
      if (event.type === 'chest') shell.message('Sandık açıldı.')
    }
    audio.play(event, Math.hypot(player.x - event.x, player.z - event.z))
  }
  function applySnapshot(packet: Snapshot) {
    if ((!roomState || roomState.epoch !== packet.epoch) && packet.world.kind === 'dungeon') {
      const definition = dungeonLab(packet.world.seed).dungeon!
      if (definition.version !== packet.world.generator || definition.checksum !== packet.world.checksum) {
        connection?.dispose()
        shell.message('Dungeon sürümü uyuşmuyor. Ana menüden uygulamayı güncelle.')
        return
      }
    }
    const next = packet.stage === 'playing' ? 'online' : 'lobby'
    const changed = !roomState || packet.epoch !== roomState.epoch || mode !== next
    roomState = packet
    if (changed) {
      mode = next
      reset()
      connection?.resetPrediction()
      shell.scene(mode)
      scene.setArt('B')
      controls.clear()
      if (next === 'online') scene.renderer.domElement.focus()
    }
    shell.updateLobby(packet, onlineId)
    simulation.tick = packet.tick
    simulation.open.clear(); simulation.keys.clear(); simulation.escaped.clear()
    for (const id of packet.open) simulation.open.add(id)
    for (const id of packet.keys) simulation.keys.add(id)
    for (const id of packet.escaped) simulation.escaped.add(id)
    simulation.invalidateWalls()
    simulation.broken.clear()
    for (const prop of packet.broken) simulation.broken.add(prop)
    simulation.drops.splice(0, simulation.drops.length, ...packet.drops)
    timeline.accept(packet.peers, performance.now())
    const known = new Map(simulation.actors.map(actor => [actor.id, actor]))
    simulation.actors.length = 0
    for (const data of packet.peers) {
      const actor = known.get(data.id) ?? createActor(data.id, data.kind, data, data.kit)
      const x = actor.x, z = actor.z
      Object.assign(actor, data)
      simulation.actors.push(actor)
      if (data.id === onlineId) {
        player = actor
        if (changed) scene.setOutfit(onlineId, data.kit)
        connection?.reconcile(data.ack, command => simulation.predict(actor, command))
        const difference = Math.hypot(x - actor.x, z - actor.z)
        if (!changed && difference > .015 && connection) {
          connection.stats.corrections++
          connection.stats.correction = difference
          if (difference < .55) { offset.x = x - actor.x; offset.z = z - actor.z }
          else { offset.x = offset.z = 0; previous.delete(actor.id) }
        }
      } else if (!changed && known.has(data.id)) { actor.x = x; actor.z = z }
    }
    for (const event of packet.events) {
      if (event.id <= handledEvent) continue
      handledEvent = event.id
      if (!changed && next === 'online') playEvent(event)
    }
  }
  shell.scene('menu')
  try { scene = new LabScene(shell.host, simulation, prefs.quality) }
  catch (error) {
    root.querySelector<HTMLElement>('.menu p')!.textContent = tr.webgl
    root.querySelectorAll<HTMLButtonElement>('[data-enter]').forEach(button => { button.disabled = true })
    console.error(error)
    return
  }
  presentation = new BrowserPresentation(root, text => shell.platformStatus(text), active => shell.fullscreen(active))
  apply(prefs, true)
  controls = new Controls(scene.renderer.domElement, shell.joystick, shell.touch, (dx, dy) => {
    if (mode !== 'menu' && !shell.modalOpen) scene.shoulder.look(dx, dy)
  }, present, () => !shell.modalOpen && !portrait.matches && !inspectOutfit)
  controls.cameraKey = prefs.cameraKey
  controls.deadzone = shell.currentHud().deadzone
  portrait.addEventListener('change', releaseInput, { signal: appEvents.signal })
  window.addEventListener('blur', releaseInput, { signal: appEvents.signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseInput() }, { signal: appEvents.signal })
  let raf = 0, last = performance.now(), prevDraw = last, lastMetric = last, measuredFrames = 0, simMs = 0
  let alpha = 0
  type Freeze = 'fight' | 'dodge' | 'break' | 'blood'
  let freezeOn: Freeze | undefined
  let bloodTick = -1000
  let frozen = false
  let compareFrame = false
  function frame(now: number) {
    const dt = (now - last) / 1000
    last = now
    if (frozen) { raf = requestAnimationFrame(frame); return }
    if (mode !== 'menu' && mode !== 'lobby' && !shell.modalOpen && !portrait.matches && !compareFrame && !inspectOutfit) alpha = clock.advance(dt, () => {
      const began = performance.now()
      if (controls.takeLock()) scene.shoulder.cycle(player, simulation.actors)
      const targetYaw = scene.shoulder.trackTarget(player, simulation.actors, STEP)
      const command = controls.sample(scene.shoulder.yaw)
      command.targetYaw = targetYaw
      if (scene.shoulder.mode === 'fps') command.facingYaw = scene.shoulder.yaw
      for (const actor of simulation.actors) {
        const point = previous.get(actor.id)
        if (point) { point.x = actor.x; point.z = actor.z }
        else previous.set(actor.id, { x: actor.x, z: actor.z })
      }
      if (mode === 'online') {
        if (connection?.input(command, scene.shoulder.locked, roomState?.epoch ?? 0)) simulation.predict(player, command)
        for (const actor of simulation.actors) {
          if (actor === player) continue
          const point = timeline.sample(actor.id, now)
          if (point) { actor.x = point.x; actor.z = point.z }
        }
      } else {
        simulation.step(new Map([[player.id, command]]))
        for (const event of simulation.events) playEvent(event)
      }
      simMs += performance.now() - began
    })
    const renderInterval = 1000 / (mode === 'lobby' ? 8 : prefs.quality.fps)
    const renderElapsed = now - prevDraw
    if (renderElapsed >= renderInterval - .75) {
      prevDraw = now - Math.max(0, Math.min(renderInterval, renderElapsed - renderInterval))
      const decay = Math.exp(-Math.min(.12, dt) * 17)
      offset.x *= decay; offset.z *= decay
      const visual = { x: player.x, z: player.z }
      if (offset.x || offset.z) moveBody(visual, offset.x, offset.z, .31, simulation.solids)
      scene.draw(simulation, player, Math.min(.08, renderElapsed / 1000), mode !== 'menu' && mode !== 'lobby', previous, alpha,
        { x: visual.x - player.x, z: visual.z - player.z })
      if (mode !== 'menu') shell.hudFrame(player,
        simulation.nearbyInteraction(player),
        mode !== 'lobby' && !simulation.lab.dungeon && simulation.actors.some(a => a.kind !== 'human') && simulation.actors.filter(a => a.kind !== 'human').every(a => a.hp <= 0))
      shell.map.move(player)
      if (capture && freezeOn) {
        const fighting = simulation.actors.some(a => a.kind !== 'human' && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 2.35)
        if ((freezeOn === 'fight' && fighting && player.action === 'heavy' && player.elapsed >= 14 && player.elapsed <= 40) ||
          (freezeOn === 'dodge' && player.action === 'dodge' && player.elapsed >= 8) ||
          (freezeOn === 'blood' && simulation.tick - bloodTick < 12 && scene.effects.active > 0) ||
          (freezeOn === 'break' && simulation.broken.size > 0 && scene.effects.active > 0)) {
          frozen = true
          freezeOn = undefined
        }
      }
      measuredFrames++
    }
    if (now - lastMetric >= 600 && measuredFrames) {
      const fps = measuredFrames * 1000 / (now - lastMetric)
      const data = scene.renderer.info.render
      const bytes = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
      const metrics = { [tr.framerate]: fps.toFixed(1), [tr.frame]: (1000 / fps).toFixed(1) + ' ms',
        [tr.calls]: String(data.calls), [tr.tris]: data.triangles.toLocaleString('tr-TR'),
        [tr.lights]: String(scene.lights), [tr.particles]: String(scene.effects.active),
        [tr.bodies]: String(simulation.solids.length + simulation.actors.length + scene.effects.physical),
        [tr.sim]: (simMs / measuredFrames).toFixed(2) + ' ms',
        [tr.memory]: bytes ? (bytes / 1048576).toFixed(1) + ' MiB' : '—' }
      if (connection) {
        const stats = connection.stats
        Object.assign(metrics, { 'RTT / jitter': stats.rtt.toFixed(0) + ' / ' + stats.jitter.toFixed(0) + ' ms',
          'Ağ G / Ç': stats.incoming + ' / ' + stats.outgoing + ' B', 'Snapshot / input': stats.snapshots + ' / ' + stats.inputs,
          'Sunucu tick': (roomState?.tickMs ?? 0).toFixed(2) + ' ms', 'Düzeltme': stats.corrections + ' / ' + stats.correction.toFixed(2) + ' m' })
      }
      shell.metrics(metrics)
      if (capture) root.dataset.metrics = JSON.stringify(metrics)
      lastMetric = now; measuredFrames = simMs = 0
    }
    raf = requestAnimationFrame(frame)
  }
  let disposed = false
  function teardown() {
    if (!disposed) {
      disposed = true
      cancelAnimationFrame(raf)
      appEvents.abort()
      connection?.dispose()
      controls.dispose()
      presentation?.dispose()
      scene.dispose()
      audio.dispose()
    }
    return { ...scene.renderer.info.memory, canvas: Boolean(shell.host.querySelector('canvas')) }
  }
  if (capture) {
    Object.assign(window, { abyss: {
      view(value?: View) { scene.view = value },
      compare(active: boolean) { compareFrame = active },
      teardown,
      interrupt() { connection?.interrupt() },
      dungeonLocation(kind: 'corridor' | 'treasure' | 'trap' | 'door') {
        if (mode !== 'dungeon' || !simulation.lab.dungeon) return
        const { corridors, cells, entities } = simulation.lab.dungeon
        const point = kind === 'corridor' ? corridors[0] : kind === 'door' ? entities.find(e => e.kind === 'door') : cells.find(c => c.kind === kind)
        if (!point) return
        player.x = point.x; player.z = point.z + (kind === 'door' ? 1.2 : 0)
        if (kind === 'corridor') scene.shoulder.yaw = corridors[0].width < corridors[0].depth ? Math.PI / 2 : Math.PI
        previous.clear()
        scene.shoulder.reset()
      },
      freeze(value?: Freeze) { freezeOn = value; frozen = false },
      state() {
        const memory = scene.renderer.info.memory
        return { mode, frozen, cameraMode: scene.shoulder.mode, cameraBlend: scene.shoulder.blend, fov: scene.camera.fov, room: roomState?.room, members: roomState?.members, network: connection?.stats, outfit: labOutfit, tick: simulation.tick, yaw: scene.shoulder.yaw, lock: scene.shoulder.locked,
          lighting: scene.lighting(),
          player: { x: player.x, z: player.z, action: player.action, facing: player.yaw, attackYaw: player.attackYaw, gait: player.gait, stride: player.stride, elapsed: player.elapsed, hp: player.hp, stamina: player.stamina, gold: player.gold },
          prefs, camera: scene.camera.position.toArray(), actors: simulation.actors.map((a: Actor) => ({ id: a.id, x: a.x, z: a.z, hp: a.hp, action: a.action, elapsed: a.elapsed })),
          world: simulation.lab.dungeon && { seed: simulation.lab.seed, checksum: simulation.lab.dungeon.checksum },
          open: [...simulation.open], escaped: [...simulation.escaped],
          broken: [...simulation.broken], drops: simulation.drops.length, effects: scene.effects.active, memory: { ...memory } }
      }
    } })
  }
  raf = requestAnimationFrame(frame)
  window.addEventListener('pagehide', e => {
    if (e.persisted) return
    teardown()
  })
}
void main()
