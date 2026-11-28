import './ui/style.css'
import { Simulation, type Actor } from '../shared/combat/simulation.js'
import { GAITS, gaitFor } from '../shared/combat/locomotion.js'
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
  let mode: 'menu' | 'lab' | 'game' | 'online' = 'menu'
  let scene: LabScene
  let connection: Connection | undefined
  let roomId = ''
  let onlineId = ''
  let labOutfit: Outfit = 'armor'
  let inspectOutfit = false
  let controls: Controls
  let presentation: BrowserPresentation | undefined
  function present(kind: 'camera' | 'fullscreen' | 'install') {
    if (kind === 'fullscreen') { void presentation?.fullscreen(); return }
    if (kind === 'install') { void presentation?.install(); return }
    if (mode === 'menu' || inspectOutfit) return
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
    simulation = new Simulation(undefined, mode !== 'online')
    player = simulation.addPlayer(mode === 'online' ? onlineId : 'local', undefined, mode === 'lab' ? labOutfit : prefs.rootKit)
    previous = new Map()
    peers.clear()
    clock = new FixedClock()
    scene?.reset()
    bloodTick = -1000
    inspectOutfit = false
    if (scene) { scene.shoulder.yaw = Math.PI; scene.shoulder.pitch = .21; scene.shoulder.locked = undefined; scene.view = undefined }
  }
  function enter(next: typeof mode) {
    if (next !== 'online') { connection?.dispose(); connection = undefined }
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

  const shell = new Shell(root, prefs, {
    presentation: present, clearInput: () => controls?.clear(),
    enter: lab => enter(lab ? 'lab' : 'game'),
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
    connect: code => {
      onlineId = ''
      roomId = code
      enter('online')
      shell.message(tr.connecting)
      connection = new Connection(code, packet => {
        if (packet.type === 'error') {
          shell.message(tr.connectionError + ' · ' + tr.networkErrors[packet.code])
        } else if (packet.type === 'welcome') {
          onlineId = packet.id
          roomId = packet.room
          reset()
          shell.message(tr.room + ' ' + roomId)
        } else if (onlineId) {
          const old = new Map(simulation.actors.map(actor => [actor.id, actor]))
          for (let i = simulation.actors.length - 1; i >= 0; i--) {
            const actor = simulation.actors[i]
            if (actor === player || packet.peers.some(p => p.id === actor.id)) continue
            simulation.actors.splice(i, 1)
            previous.delete(actor.id)
          }
          for (const data of packet.peers) {
            const actor = old.get(data.id) ?? simulation.addPlayer(data.id, data)
            if (actor === player && !previous.has(actor.id)) { actor.x = data.x; actor.z = data.z }
            peers.set(data.id, data)
          }
          for (const id of peers.keys()) if (!packet.peers.some(p => p.id === id)) peers.delete(id)
          shell.message(roomId + ' · ' + packet.peers.length + '/4 ' + tr.players)
        }
      }, () => { if (mode === 'online' && onlineId) shell.message(tr.connectionLost) })
    }
  })
  const peers = new Map<string, { x: number; z: number; yaw: number; speed: number }>()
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
  portrait.addEventListener('change', () => controls.clear())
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
    if (mode !== 'menu' && !shell.modalOpen && !portrait.matches && !compareFrame && !inspectOutfit) alpha = clock.advance(dt, () => {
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
        connection?.move(command, now)
        for (const actor of simulation.actors) {
          const target = peers.get(actor.id)
          if (!target) continue
          actor.motionX = (target.x - actor.x) * 12
          actor.motionZ = (target.z - actor.z) * 12
          actor.x += (target.x - actor.x) * .22; actor.z += (target.z - actor.z) * .22
          actor.yaw = target.yaw; actor.speed = target.speed
          actor.gait = gaitFor(target.speed / GAITS.run.pace, { locked: false, enemy: false })
          actor.stride = (actor.stride + target.speed * STEP / GAITS[actor.gait].stride) % 1
        }
      } else {
        simulation.step(new Map([[player.id, command]]))
        for (const e of simulation.events) {
          scene.effects.onEvent(e, prefs.quality, player.id)
          if (e.type === 'blood' && e.target === player.id) {
            bloodTick = simulation.tick
            if (prefs.vibration) navigator.vibrate?.(25)
          }
          audio.play(e, Math.hypot(player.x - e.x, player.z - e.z))
        }
      }
      simMs += performance.now() - began
    })
    const renderInterval = 1000 / prefs.quality.fps
    const renderElapsed = now - prevDraw
    if (renderElapsed >= renderInterval - .75) {
      prevDraw = now - Math.max(0, Math.min(renderInterval, renderElapsed - renderInterval))
      scene.draw(simulation, player, Math.min(.08, renderElapsed / 1000), mode !== 'menu', previous, alpha)
      if (mode !== 'menu') shell.hudFrame(player,
        simulation.drops.some(d => Math.hypot(d.x - player.x, d.z - player.z) < 1.45),
        mode !== 'online' && simulation.actors.slice(0, -1).every(a => a.hp <= 0))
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
      freeze(value?: Freeze) { freezeOn = value; frozen = false },
      state() {
        const memory = scene.renderer.info.memory
        return { mode, frozen, cameraMode: scene.shoulder.mode, cameraBlend: scene.shoulder.blend, fov: scene.camera.fov, outfit: labOutfit, tick: simulation.tick, yaw: scene.shoulder.yaw, lock: scene.shoulder.locked,
          lighting: scene.lighting(),
          player: { x: player.x, z: player.z, action: player.action, facing: player.yaw, attackYaw: player.attackYaw, gait: player.gait, stride: player.stride, elapsed: player.elapsed, hp: player.hp, stamina: player.stamina, gold: player.gold },
          prefs, camera: scene.camera.position.toArray(), actors: simulation.actors.map((a: Actor) => ({ id: a.id, x: a.x, z: a.z, hp: a.hp, action: a.action, elapsed: a.elapsed })),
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
