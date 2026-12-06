import { MultiplayerPanel, type RoomRequest } from './ui/multiplayer.js'
import { applyDepthScale, applyPartyScale, reinforcements } from '../shared/combat/tuning.js'
import { chosenQuantity, quantitySelect } from './ui/quantity.js'
import { confirmAction, fillEmpty, itemCard, itemGrid } from './ui/rpg-visuals.js'
import { party, rewardable } from '../shared/combat/summons.js'
import { explorationHint } from '../shared/world/senses.js'
import { rollQuality } from '../shared/rpg/loot-quality.js'
import { goldMessage, goldSplit } from './ui/gold-share.js'
import { racialHint } from '../shared/combat/perception.js'
import { ROOT_TECHNIQUE } from '../shared/rpg/skills.js'
import { RACES } from '../shared/rpg/races.js'
import { techniqueBlock } from '../shared/combat/technique-reason.js'
import { OnlineEconomy } from './ui/online-economy.js'
import { PanelLayout, layoutStore } from './ui/panel-layout.js'
import { supplyCount, supplyLimit } from '../shared/rpg/economy.js'
import { configureCharacter } from '../shared/combat/character.js'
import { routesFor, type Route } from '../shared/rpg/routes.js'
import { localId } from './persistence/local-id.js'
import { CAMP_POINTS } from '../shared/rpg/camp.js'
import { bossName, bossRole, ENEMIES, enemyAttackName } from '../shared/combat/enemies.js'
import { support } from '../shared/world/ground.js'
import { RpgPanel } from './ui/rpg-panel.js'
import { RpgStore } from './persistence/rpg-store.js'
import { blankSave, finishSavedRun, writeRun, type ActiveRun, type Character, type World, type Outcome } from '../shared/rpg/save.js'
import { levelForXp, statsFor, XP_CLEAR, XP_KILL } from '../shared/rpg/progression.js'
import { bagCapacity, isConsumable, itemName, itemTemplate, itemUnits, quantity, storeStack, takeStack, template, type Item } from '../shared/rpg/items.js'
import type { DungeonOptions } from '../shared/world/dungeon-options.js'
import { dungeonLab, roomAt, DUNGEON_VERSION, supportedDungeon } from '../shared/world/dungeon.js'
import './ui/style.css'
import { Simulation, createActor, type Actor, type ItemDrop } from '../shared/combat/simulation.js'
import { moveBody } from '../shared/world/collision.js'
import type { CombatEvent } from '../shared/combat/simulation.js'
import type { Snapshot } from '../shared/protocol/messages.js'
import { SnapshotTimeline } from './networking/snapshots.js'
import { STEP, FixedClock } from '../shared/world/timestep.js'
import { BrowserPresentation } from './platform/pwa.js'
import type { Outfit } from './assets/starting-kit.js'
import { LabAudio } from './audio/lab-audio.js'
import { hitMaterial } from './audio/materials.js'
import { Controls } from './input/controls.js'
import { Connection } from './networking/connection.js'
import { VERSION } from '../shared/configuration/version.js'
import { defaults, loadPreferences, savePreferences, type Preferences } from './persistence/preferences.js'
import { LabScene, type View } from './rendering/scene.js'
import { Shell } from './ui/shell.js'
import { tr } from './ui/tr.js'

async function main() {
  performance.mark('abyss:start')
  const root = document.getElementById('app')!
  const portrait = matchMedia('(pointer:coarse) and (orientation:portrait)')
  const params = new URLSearchParams(location.search)
  const capture = params.has('capture')
  const persist = !capture || params.has('persist')
  let prefs = !persist ? defaults(matchMedia('(pointer:coarse)').matches) :
    await loadPreferences(defaults(matchMedia('(pointer:coarse)').matches))
  const store = new RpgStore()
  let save = blankSave(localId()), storageError = false
  try { save = await store.open(persist) } catch { storageError = true }
  performance.mark('abyss:storage-ready')
  let panel: RpgPanel | undefined
  let run: { id: string; owner: string; character: Character; world: World; xp: number; claimed: Set<string>; loot: Item[]; spent: Set<string>; wear: number; finished: boolean } | undefined
  let loadingRun = false
  let checkpointTick = 0
  let lastRacialHint:string|undefined
  let lastRoom: number | undefined
  let campCharacter: Character | undefined
  let simulation = new Simulation()
  let player = simulation.addPlayer('local')
  let multiplayer: MultiplayerPanel
  let soloReturn: Character | undefined
  let connectTurn = 0
  let mode: 'menu' | 'lab' | 'game' | 'dungeon' | 'abyss' | 'online' | 'lobby' = 'menu'
  let scene: LabScene
  let connection: Connection | undefined
  let roomState: Snapshot | undefined
  let soloGenerator=DUNGEON_VERSION
  let soloSeed = 0
  let soloOptions: Partial<DungeonOptions> | undefined
  let handledEvent = 0
  let spectatorIndex = 0
  const timeline = new SnapshotTimeline()
  const offset = { x: 0, z: 0 }
  let onlineId = ''
  let onlineEconomy:OnlineEconomy
  const onlineAvatars=new Map<string,Snapshot['members'][number]['avatar']>()
  let labOutfit: Outfit = 'armor'
  let inspectOutfit = false
  let controls: Controls
  let presentation: BrowserPresentation | undefined
  const appEvents = new AbortController()
  function present(kind: 'camera' | 'fullscreen' | 'install') {
    if (kind === 'fullscreen') { void presentation?.fullscreen(); return }
    if (kind === 'install') { void presentation?.install(); return }
    if (mode === 'menu' || mode === 'lobby' || inspectOutfit || (mode === 'online' && player.hp <= 0)) return
    scene.shoulder.toggle()
    shell.setCamera(scene.shoulder.mode)
    if (controls) controls.setHud(shell.currentHud())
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
    if (controls) { controls.cameraKey = value.cameraKey; controls.setHud(shell.currentHud()) }
    audio.mix(value)
    audio.toggle(value.sound)
  }
  function reset() {
    const dungeon = mode === 'dungeon' ? dungeonLab(soloSeed,soloOptions,soloGenerator) :
      mode === 'online' && roomState?.world.kind === 'dungeon' ? dungeonLab(roomState.world.seed,roomState.world.options,roomState.world.generator) : undefined
    simulation = new Simulation(undefined, mode !== 'online' && mode !== 'lobby' && mode !== 'abyss', Boolean(dungeon), dungeon, Boolean(run))
    player = simulation.addPlayer(mode === 'online' || mode === 'lobby' ? onlineId : 'local', undefined, mode === 'lab' ? labOutfit : run?.character.root ?? campCharacter?.root ?? prefs.rootKit)
    if (mode === 'dungeon' && run) configureCharacter(player,run.character)
    // Local runs are always solo; the same start-of-run scale as an online party of one.
    if (mode === 'dungeon') {
      // Same start-of-run rules as an online party of one; a restored run then overwrites them with its saved actors.
      const depth = (run?.world.depth ?? 0) + 1
      if (dungeon) simulation.reinforce(reinforcements(dungeon, 1, undefined, depth))
      applyPartyScale(simulation.actors, 1)
      simulation.hazardScale = applyDepthScale(simulation.actors, depth).trap
    }
    if (mode === 'abyss' && campCharacter) updateCampAvatar(campCharacter)
    previous = new Map()
    timeline.clear()
    offset.x = offset.z = 0
    clock = new FixedClock()
    scene?.setWorld(simulation.lab)
    const inCamp = mode === 'abyss' || roomState?.stage === 'camp'
    scene?.setCamp(inCamp)
    audio.scene(mode==='menu'?'menu':inCamp?'camp':'explore')
    audio.ambience(inCamp ? 'camp' : dungeon?.dungeon?.options.biome ?? 'ash')
    scene?.reset()
    shell.setDungeon(mode === 'lobby' ? undefined : simulation.lab.dungeon)
    lastRacialHint=undefined
    bloodTick = -1000
    inspectOutfit = false
    if (scene) { scene.shoulder.yaw = Math.PI; scene.shoulder.pitch = .21; scene.shoulder.locked = undefined; scene.view = undefined }
  }
  function enter(next: typeof mode) {
    bagDialog.close()
    onlineEconomy?.close()
    if (next !== 'online' && next !== 'lobby') {
      connection?.dispose(); connection = undefined; roomState = undefined; multiplayer?.reset()
    }
    mode = next
    reset()
    shell.scene(mode)
    shell.techniques(Boolean(run), Boolean(player.rpg?.technique), Boolean(run), player.rpg?.abilities, skillArt(run?.character))
    scene.setArt(mode === 'lab' ? prefs.style : 'B')
    scene.setOutfit(player.id, mode === 'lab' ? labOutfit : run?.character.root ?? campCharacter?.root ?? prefs.rootKit, run?.character ?? campCharacter)
    if (mode === 'abyss' && campCharacter) { shell.campTitle(); campProgress(campCharacter) }
    else if(run)showRunProgress()
    else shell.progress()
    if (mode !== 'menu') {
      scene?.renderer.domElement.focus()
      void audio.start().catch(() => undefined)
    } else if (document.pointerLockElement) document.exitPointerLock()
  }

  function releaseInput() {
    controls?.clear()
    if (mode === 'online' && roomState) connection?.input({ x: 0, z: 0 }, undefined, roomState.epoch)
  }
  function updateCampAvatar(character: Character) {
    const stats = statsFor(character.stats,character.race,character.gear,character.skills)
    player.gold = character.gold
    player.hp = player.maxHp = stats.hp
    player.stamina = player.maxStamina = stats.stamina
    player.staminaRate = stats.staminaRegen
  }
  function campProgress(character: Character) {
    shell.progress('Sv. ' + levelForXp(character.xp) + ' · ' + character.xp + ' XP · ' + character.sp + ' SP',character.xp)
  }
  function showRunProgress() {
    if(!run)return
    const xp=run.character.xp+run.xp
    shell.progress('Sv. '+levelForXp(xp)+' · +'+run.xp+' XP · '+runItems().length+'/'+bagCapacity(run.character.gear),xp)
  }
  function enterCamp(character: Character) {
    run = undefined
    campCharacter = character
    enter('abyss')
  }
  function campNearby() {
    if (mode !== 'abyss' && !(mode==='online' && roomState?.stage==='camp')) return
    return CAMP_POINTS.find(point => Math.hypot(point.x-player.x,point.z-player.z) < 1.52)
  }
  function updateSave(next: typeof save) {
    save = next
    panel?.refresh(next)
  }
  function captureRun(): ActiveRun {
    const current = run!
    const dungeon = simulation.lab.dungeon!
    return { id: current.id, owner: current.owner, character: current.character.id, world: current.world.id,
      depth: current.world.depth, seed: dungeon.seed, options: dungeon.options, generator: dungeon.version,
      checksum: dungeon.checksum, state: simulation.checkpoint(), xp: current.xp, claimed: [...current.claimed], loot: [...current.loot], spent: [...current.spent], wear: current.wear }
  }
  function checkpoint(force = false) {
    if (mode !== 'dungeon' || !run || run.finished || loadingRun || (!force && checkpointTick === simulation.tick)) return
    const current = run
    const snapshot = captureRun()
    checkpointTick = snapshot.state.tick
    void store.change(draft => {
      if (!writeRun(draft, snapshot)) throw new Error('Sefer başka bir sekmede açık.')
    }).then(updateSave, () => {
      if (run === current) shell.message('Sefer işlenemedi · Son geçerli kayıt korunuyor.', true)
    })
  }
  async function beginRun(character: Character, world: World, route?: Route) {
    if (loadingRun) return
    const saved = save.runs.find(active => active.character === character.id)
    if (saved && saved.world !== world.id) {
      shell.message('Önce aktif seferi tamamla.', true)
      return
    }
    const choice = routesFor(world).find(candidate => candidate.id === route?.id) ?? routesFor(world)[0]
    if (!saved && supplyCount(character) > supplyLimit(character)) {
      shell.message('Sarf sınırı ' + supplyLimit(character) + '. Fazlasını Abyss deposunda bırak.', true)
      return
    }
    loadingRun = true
    campCharacter = undefined
    soloGenerator=saved?.generator??(supportedDungeon(world.generator)?world.generator:DUNGEON_VERSION)
    soloSeed = saved?.seed ?? choice.seed
    soloOptions = saved?.options ?? choice.options
    run = { id: saved?.id ?? localId(), owner: localId(), character, world, xp: saved?.xp ?? 0,
      claimed: new Set(saved?.claimed), loot: saved?.loot ?? [], spent: new Set(saved?.spent), wear: saved?.wear ?? 0, finished: false }
    try {
      enter('dungeon')
      if (saved) {
        if (saved.generator !== simulation.lab.dungeon?.version || saved.checksum !== simulation.lab.dungeon.checksum ||
            !simulation.restore(saved.state)) throw new Error('Seferin dünya tanımı doğrulanamadı.')
        showRunProgress()
      }
      const snapshot = captureRun()
      checkpointTick = snapshot.state.tick
      lastRoom = undefined
      updateSave(await store.change(draft => {
        if (!saved) {
          if (!writeRun(draft, snapshot, true)) throw new Error('Bu gezgin veya dünya açık bir sefere bağlı.')
          return
        }
        const index = draft.runs.findIndex(candidate => candidate.id === saved.id)
        const latest = draft.runs[index]
        if (!latest || latest.owner !== saved.owner || latest.state.tick !== saved.state.tick)
          throw new Error('Sefer değişti. Dünyalar listesini tekrar aç.')
        draft.runs[index] = snapshot
      }))
      if (saved) shell.message('Sefer kaldığı yerden açıldı.', true)
      if (player.hp <= 0 || simulation.escaped.has(player.id)) finishRun(simulation.escaped.has(player.id))
    } catch (error) {
      enterCamp(character)
      shell.message(error instanceof Error ? error.message : 'Sefer kaydedilemedi.', true)
    } finally { loadingRun = false }
  }
  function finishRun(won: boolean) {
    if (!run || run.finished) return
    const current = run
    current.finished = true
    const snapshot = captureRun()
    const outcome: Outcome = { id: current.id, character: current.character.id, world: current.world.id, won,
      xp: current.xp + (won ? XP_CLEAR : 0), gold: player.gold, seconds: Math.floor(simulation.tick / 60), loot: current.loot, spent: [...current.spent], wear: current.wear, mastery:player.rpg?.mastery }
    void store.change(draft => {
      if (!finishSavedRun(draft, snapshot, outcome)) throw new Error('Kayıt artık erişilebilir değil.')
    }).then(next => {
      updateSave(next)
      if (run === current) {
        const character = next.slots.find(c => c?.id === current.character.id)
        if (character) enterCamp(character)
        shell.message((won ? 'Mahzen tamamlandı' : 'Keşif başarısız') + ' · ' + outcome.xp + ' XP kaydedildi', true)
      }
    }, () => { if (run === current) shell.message('Sonuç kaydedilemedi. Önceki sefer kaydı korunuyor.', true) })
  }
  const bagDialog = document.createElement('dialog')
  bagDialog.className = 'rpg-dialog journal run-bag'
  // One logical inventory layout shared by the local bag, local gear and online gear/expedition views.
  const inventoryLayout = new PanelLayout('inventory', layoutStore('dun-abyss:panel-layout:inventory:1', persist))
  function runItems() {
    return run ? [...run.character.bag.filter(item => !run!.spent.has(item.id)),...run.loot] : []
  }
  function inventory() {
    if(mode==='online'&&roomState?.stage==='playing'&&roomState.members.find(member=>member.id===onlineId)?.avatar){
      onlineEconomy.open('expedition');return
    }
    if (!run || run.finished || mode !== 'dungeon') return
    releaseInput()
    bagDialog.innerHTML = '<header class="dialog-head"><h2>Sefer çantası</h2><button data-bag="close">Kapat</button></header>'
    const items = runItems()
    const usage = document.createElement('p')
    usage.textContent = items.length + ' / ' + bagCapacity(run.character.gear) + ' yuva'
    bagDialog.append(usage)
    const grid=itemGrid('Sefer çantası')
    for (const item of items) {
      const controls: HTMLElement[] = []
      if(quantity(item)>1)controls.push(quantitySelect(quantity(item),quantity(item)))
      for (const action of [...(isConsumable(item.template)?['use']:[]), 'drop']) {
        const button = document.createElement('button')
        button.type='button'
        button.dataset.bag = action
        button.dataset.id = item.id
        button.textContent = action === 'use' ? 'Kullan' : 'Yere bırak'
        controls.push(button)
      }
      grid.append(itemCard(item,controls,run.character.gear))
    }
    fillEmpty(grid,bagCapacity(run.character.gear)-items.length)
    bagDialog.append(grid)
    if (!bagDialog.open) bagDialog.showModal()
    inventoryLayout.attach(bagDialog)
  }
  function replaceRunItems(bag:readonly Item[]) {
    if(!run)return
    const prior=new Map(run.character.bag.map(item=>[item.id,item]))
    const present=new Map(bag.map(item=>[item.id,item]))
    for(const item of prior.values())if(present.get(item.id)!==item)run.spent.add(item.id)
    run.loot=bag.filter(item=>!prior.has(item.id)||run!.spent.has(item.id))
    player.bagSpace=bagCapacity(run.character.gear)-bag.length
    showRunProgress()
    syncAmmo()
  }
  function pickupRunItem(actor:Actor, drop:ItemDrop) {
    if(!run||actor!==player||!drop.item)return false
    const instance=drop.instance??rollQuality({id:run.id+':'+drop.id,template:drop.item,durability:100},
      simulation.lab.seed,drop.id,run.world.depth)
    const bag=runItems()
    if(!storeStack(bag,instance,bagCapacity(run.character.gear)))return false
    replaceRunItems(bag)
    return true
  }
  function removeRunItem(item: Item, units?: number) {
    if (!run) return
    const bag = runItems()
    const moved = takeStack(bag,item.id,units,localId())
    if (!moved) return
    replaceRunItems(bag)
    return moved
  }
  function syncAmmo() {
    if(player.rpg?.ammo){
      const bag=runItems()
      player.rpg.ammo.arrow=itemUnits(bag,'arrow')
      player.rpg.ammo.bolt=itemUnits(bag,'bolt')
    }
  }
  bagDialog.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-bag]')
    if (!button || !run || run.finished) return
    const type = button.dataset.bag, item = runItems().find(entry => entry.id === button.dataset.id)
    if (type === 'close') { bagDialog.close(); return }
    if (type==='drop'&&!confirmAction(button,'Bırakmayı onayla',String(chosenQuantity(button)??1)))return
    if (!item || player.hp <= 0) return
    if (type === 'use') {
      if (!isConsumable(item.template) || !simulation.useSupply(player,item.template)) {
        shell.message('Sarf kullanmak için hareketi ve saldırıyı bırak.', true); bagDialog.close(); return
      }
      removeRunItem(item,1)
    } else {
      let id = 4000
      while (simulation.drops.some(drop => drop.id === id)) id++
      if (simulation.drops.length >= 250) return
      const instance = removeRunItem(item,chosenQuantity(button))
      if (!instance) return
      simulation.drops.push({ id,x:player.x,y:player.y,z:player.z,amount:0,item:item.template,instance })
    }
    checkpoint(true)
    bagDialog.close()
    shell.message(template(item).name + (type === 'use' ? ' · Kullanılıyor' : ' · Yere bırakıldı'),true)
  }, { signal:appEvents.signal })
  window.addEventListener('keydown', event => {
    if (event.code === 'KeyH' && !event.repeat && !modalOpen()) inventory()
  }, { signal:appEvents.signal })
  const shell = new Shell(root, prefs, {
    presentation: present, clearInput: releaseInput, inventory,
    trade:()=>onlineEconomy.showPeers((roomState?.members??[]).filter(member=>{
      const peer=simulation.actors.find(actor=>actor.id===member.id)
      return member.id!==onlineId && member.avatar && peer && Math.hypot(peer.x-player.x,peer.z-player.z)<=2.8
    })), technique: kind => controls?.queueTechnique(kind),
    spectate: () => { spectatorIndex++ },
    rpg: view => panel?.open(view),
    enter: lab => {
      run = undefined; campCharacter = undefined
      if (!lab && save.active) panel?.open('worlds')
      else enter(lab ? 'lab' : 'game')
    },
    explore: (seed, options) => { run = undefined; campCharacter = undefined; soloGenerator=DUNGEON_VERSION; soloSeed = seed; soloOptions = options; enter('dungeon') },
    menu: () => { checkpoint(); run = undefined; campCharacter = undefined; enter('menu') },
    restart: () => {
      if (run) {
        if (run.finished) { run.finished = false; finishRun(simulation.escaped.has(player.id)) }
        else shell.message('Aktif sefer korunuyor. Ana menüden devam edebilirsin.', true)
      }
      else if (mode !== 'online') enter(mode)
    },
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
    roomAction: (action,index) => {
      if (action === 'ready') connection?.send({ type: 'ready', ready: !roomState?.members.find(member => member.id === onlineId)?.ready })
      else if (action === 'route' && index !== undefined) connection?.send({ type:action,index })
      else if (action !== 'route') connection?.send({ type:action })
    },
    multiplayer: () => multiplayer.open(mode==='abyss'?'camp':mode==='dungeon'?'dungeon':'menu')
  })
  multiplayer = new MultiplayerPanel(root,()=>save,{
    connect:request=>void connectOnline(request),
    cancel:()=>{connectTurn++;connection?.dispose();connection=undefined},
    access:accepting=>{connection?.send({type:'access',accepting})},
    leave:()=>{soloReturn=undefined;enter('menu')},
    returnSolo:()=>{
      if(!soloReturn)return
      campCharacter=save.slots.find(character=>character?.id===soloReturn?.id)??soloReturn
      soloReturn=undefined
      enter('abyss')
    },
    canReturn:()=>Boolean(soloReturn),clear:releaseInput
  })
  async function connectOnline(request: RoomRequest) {
    if(mode==='dungeon' || roomState || connection)return
    const turn=++connectTurn
    if(mode==='abyss'&&campCharacter){
      const origin=campCharacter
      try { await store.change(draft=>{if(!draft.slots.some(c=>c?.id===origin.id))throw new Error('Yerel gezgin bulunamadı.')}) }
      catch {multiplayer.failed('Yerel kayıt doğrulanamadı. Abyss’te kaldın.');return}
      if(turn!==connectTurn||mode!=='abyss'||campCharacter?.id!==origin.id)return
    }
    onlineId = ''
    handledEvent = 0
    let rejected = false
    try {
      connection = new Connection(request, packet => {
        if (packet.type === 'error') {
          const errors = { ...tr.networkErrors, host: 'Yalnız oda sahibi', ready: 'Tüm gezginler hazır olmalı',
            input: 'Gezgin, dünya veya oda bilgisi geçersiz.', storage: 'Kalıcı ilerleme yazılamadı', session: 'Gezgin kullanımda veya oturum süresi doldu.',
            selection:'Bu oda farklı kayıt alanı veya gezgin seçimi gerektiriyor.', active:'Sefer devam ediyor. Ev sahibi Abyss’e dönünce tekrar katıl.', private:'Ev sahibi yeni katılımı kapattı.' }
          if(!roomState) {rejected=true;multiplayer.failed(errors[packet.code])}
          else {shell.message(errors[packet.code], true);multiplayer.status(errors[packet.code])}
        } else if (packet.type === 'welcome') {
          const resumed = onlineId === packet.id
          onlineId = packet.id
          if (resumed) { offset.x = offset.z = 0; timeline.clear(); previous.clear() }
          shell.message(resumed ? 'Yeniden bağlandı' : 'Oda ' + packet.room, true)
        } else if (packet.type === 'snapshot' && onlineId) {
          if(!roomState){soloReturn=mode==='abyss'?campCharacter:undefined;run=undefined;campCharacter=undefined}
          applySnapshot(packet)
        } else if(packet.type==='inventory'||packet.type==='trade'||packet.type==='economy-result')onlineEconomy.receive(packet)
      }, status => {
        if (status === 'waiting') multiplayer.status('Sunucu uykudan uyanıyor olabilir · Yanıt bekleniyor.')
        if (status === 'resuming') {shell.message('Bağlantı koptu · Yeniden bağlanılıyor…',true);multiplayer.status('Yeniden bağlanılıyor…')}
        if (status === 'closed') {
          if(!roomState){connection?.dispose();connection=undefined;if(!rejected)multiplayer.failed('Sunucuya bağlanılamadı. Tekrar deneyebilirsin.')}
          else shell.message('Oturum kapandı · Arkadaşlar’dan ayrılıp tekrar deneyebilirsin.',true)
        }
        controls?.clear()
      })
    } catch {multiplayer.failed('Bağlantı kurulamadı. Tekrar deneyebilirsin.')}
  }
  const goldNote={found:0,mine:0,finds:0,legacy:false,people:new Set<string>(),timer:0}
  function noteGold(event: CombatEvent) {
    const split=goldSplit(event,player.id)
    goldNote.found+=split.found; goldNote.mine+=split.mine; goldNote.finds++; goldNote.legacy||=split.legacy
    for(const id of split.people)goldNote.people.add(id)
    if(!goldNote.timer)goldNote.timer=window.setTimeout(()=>{
      const {found,mine,finds,people,legacy}=goldNote
      shell.message(goldMessage(found,mine,people.size,finds,player.gold,legacy))
      Object.assign(goldNote,{found:0,mine:0,finds:0,legacy:false,timer:0}); people.clear()
    },900)
  }
  function playEvent(event: CombatEvent) {
    scene.effects.onEvent(event, prefs.quality, player.id)
    if (event.type === 'omen') scene.omen(event)
    if (event.type === 'blood' && event.target === player.id) {
      bloodTick = simulation.tick
      if (prefs.vibration) navigator.vibrate?.(25)
    }
    if(event.type==='boss-phase'&&Math.hypot(event.x-player.x,event.z-player.z)<17)shell.message('Muhafız yeni bir saldırı düzenine geçti.',true)
    if(event.type==='revive'&&(event.source===player.id||event.target===player.id)) shell.message('Bir gezgin ayağa kaldırıldı.',true)
    if(event.type==='regenerate'&&event.target===player.id) shell.message('Yaralı uzuv yeniden oluştu.',true)
    if(event.type==='forceDoor'&&event.source===player.id) shell.message('Kaba Kuvvet · Geçit açıldı.',true)
    // Party gold (option D): the finder and everyone with a real contribution in the last 20 s share the coins.
    // Messages are merged for a short moment so a burst of pickups gives one line, not a notification storm.
    if(event.type==='loot'&&event.amount&&event.source&&mode==='online')noteGold(event)
    if (event.source === player.id) {
      if(event.type==='item'&&event.item&&event.lootId!==undefined)
        shell.message((event.instance?itemName(event.instance):itemTemplate(event.item).name)+' · Çantaya alındı',true)
      if(event.type==='loot'&&event.amount&&mode!=='online')shell.message('+'+event.amount+' altın · Seferde '+player.gold)
      if(event.type==='bagfull'&&!run)shell.message('Çanta dolu · Eşya yerde kaldı',true)
      if (run && !run.finished) {
        if (event.type === 'death' && event.target && !run.claimed.has(event.target)) {
          run.claimed.add(event.target)
          const target = simulation.actors.find(actor => actor.id === event.target)
          if (target && rewardable(target) && target.kind !== 'human') run.xp += Math.round((target.role ? ENEMIES[target.role].xp : XP_KILL[target.kind]) * (target.rewardScale ?? 1))
        }
        if(event.type==='item') syncAmmo()
        if(event.type==='ammo'){
          const ammo=runItems().find(item=>item.template===event.item)
          if(ammo) removeRunItem(ammo,1)
        }
        if(event.type==='fieldRepair')run.wear=Math.max(0,run.wear-(event.amount??0))
        if (event.type === 'swing' || event.type==='ammo') run.wear = Math.min(100,run.wear + 1)
        if (event.type === 'bagfull') shell.message('Çanta dolu · Eşya yerde kaldı', true)
        showRunProgress()
        if (event.type === 'exit') finishRun(true)
      }
      if(event.type==='fieldRepair')shell.message('Usta Demirci · Bu seferin aşınması azaltıldı.',true)
      if (event.type === 'bossAlive') shell.message('Çıkış mühürlü · Mezar Muhafızı ayakta.', true)
      if (event.type === 'exit' && !run) shell.message('Çıkış bulundu · Mahzen rotası tamamlandı.')
      if (event.type === 'disarm') shell.message('Tuzak etkisizleştirildi.',true)
      if (event.type === 'key') shell.message('Demir anahtar bulundu.')
      if (event.type === 'chest') shell.message('Sandık açıldı.')
    }
    const struck = event.target ? simulation.actors.find(actor => actor.id === event.target) : undefined
    audio.play(event, Math.hypot(player.x - event.x, player.z - event.z), event.type === 'block' ? 'metal' : struck && hitMaterial(struck))
    // Cosmetic recoil: a blocked or parried swing kicks the attacker's arm; a solid hit gives a small kick.
    if (event.source && (event.type === 'block' || event.type === 'parry' || event.type === 'blood' || event.type === 'bone'))
      scene.recoil(event.source, event.type === 'parry' ? 1 : event.type === 'block' ? .7 : .25, event.source === player.id)
  }
  function applySnapshot(packet: Snapshot) {
    if ((!roomState || roomState.epoch !== packet.epoch) && packet.world.kind === 'dungeon') {
      const definition=supportedDungeon(packet.world.generator)?dungeonLab(packet.world.seed,packet.world.options,packet.world.generator).dungeon:undefined
      if (!definition||definition.checksum !== packet.world.checksum) {
        connection?.dispose()
        shell.message('Dungeon sürümü uyuşmuyor. Ana menüden uygulamayı güncelle.')
        return
      }
    }
    const next = packet.stage === 'lobby' ? 'lobby' : 'online'
    const changed = !roomState || packet.epoch !== roomState.epoch || mode !== next
    const priorResult = roomState?.result
    roomState = packet
    if (changed) {
      onlineEconomy.close()
      onlineAvatars.clear()
      mode = next
      reset()
      connection?.resetPrediction()
      shell.scene(mode)
      scene.setArt('B')
      controls.clear()
      if (next === 'online') scene.renderer.domElement.focus()
    }
    multiplayer.update(packet, onlineId)
    shell.updateLobby(packet, onlineId)
    const member = packet.members.find(m => m.id === onlineId)
    if (changed) {
      shell.techniques(packet.stage==='playing'&&Boolean(member?.avatar),Boolean(member?.avatar&&member.skills?.includes(ROOT_TECHNIQUE[member.avatar.root])),Boolean(member?.avatar&&(packet.durable||packet.temporaryRpg)),member?.activeSkills,skillArt(member?.avatar))
      if (packet.stage === 'camp') shell.campTitle()
    }
    if (next === 'online' && member) shell.progress((member.avatar&&!packet.temporaryRpg ? 'Doğrulanmış gezgin' : 'Geçici gezgin') + ' · Sv. ' + member.level + ' · ' + member.xp + ' XP',member.xp)
    if (packet.result !== priorResult && packet.result !== 'active') shell.message(packet.result === 'success' ? 'Takım mahzenden çıktı.' : 'Takım yenildi.', true)
    simulation.tick = packet.tick
    simulation.open.clear(); simulation.keys.clear(); simulation.escaped.clear()
    for (const id of packet.open) simulation.open.add(id)
    for (const id of packet.keys) simulation.keys.add(id)
    for (const id of packet.escaped) simulation.escaped.add(id)
    simulation.invalidateWalls()
    simulation.broken.clear()
    for (const prop of packet.broken) simulation.broken.add(prop)
    simulation.drops.splice(0, simulation.drops.length, ...packet.drops)
    scene.projectileViews=packet.projectiles??[]
    timeline.accept(packet.peers, performance.now())
    const known = new Map(simulation.actors.map(actor => [actor.id, actor]))
    simulation.actors.length = 0
    for (const data of packet.peers) {
      const actor = known.get(data.id) ?? createActor(data.id, data.kind, data, data.kit)
      const x = actor.x, z = actor.z, y = actor.y
      Object.assign(actor, data)
      simulation.actors.push(actor)
      if(data.kind==='human'){
        const avatar=packet.members.find(member=>member.id===data.id)?.avatar
        const priorAvatar=onlineAvatars.get(data.id)
        if(changed||!known.has(data.id)||(avatar!==priorAvatar&&JSON.stringify(avatar)!==JSON.stringify(priorAvatar)))
          scene.setOutfit(data.id,data.kit,avatar)
        onlineAvatars.set(data.id,avatar)
      }
      if (data.id === onlineId) {
        player = actor
        connection?.reconcile(data.ack, command => simulation.predict(actor, command))
        const difference = Math.hypot(x - actor.x, z - actor.z)
        if (!changed && difference > .015 && connection) {
          connection.stats.corrections++
          connection.stats.correction = difference
          if (difference < .55) { offset.x = x - actor.x; offset.z = z - actor.z }
          else { offset.x = offset.z = 0; previous.delete(actor.id) }
        }
      } else if (!changed && known.has(data.id)) { actor.x = x; actor.z = z; actor.y = y }
    }
    for (const event of packet.events) {
      if (event.id <= handledEvent) continue
      handledEvent = event.id
      if (!changed && next === 'online') playEvent(event)
    }
  }
  root.addEventListener('click',event=>{
    if(event.target instanceof HTMLElement&&event.target.closest('button')) {
      if(prefs.sound)void audio.start().then(()=>audio.ui()).catch(()=>undefined)
    }
  },{signal:appEvents.signal})
  root.append(bagDialog)
  onlineEconomy=new OnlineEconomy(root,packet=>connection?.send(packet)??false,releaseInput,text=>shell.message(text,true))
  onlineEconomy.layout=inventoryLayout
  shell.scene('menu')
  performance.mark('abyss:shell-ready')
  try { scene = new LabScene(shell.host, simulation, prefs.quality) }
  catch (error) {
    root.querySelector<HTMLElement>('.menu p')!.textContent = tr.webgl
    root.querySelectorAll<HTMLButtonElement>('[data-enter]').forEach(button => { button.disabled = true })
    console.error(error)
    return
  }
  performance.mark('abyss:scene-ready')
  panel = new RpgPanel(root, save, store, next => {
    save = next
    if (mode === 'abyss') {
      const prior = campCharacter
      campCharacter = next.slots.find(c => c?.id === prior?.id) ?? undefined
      if (!campCharacter) return
      if (JSON.stringify(prior?.gear) !== JSON.stringify(campCharacter.gear)) scene.setOutfit(player.id,campCharacter.root,campCharacter)
      updateCampAvatar(campCharacter)
      campProgress(campCharacter)
    }
  }, beginRun, enterCamp, () => mode === 'abyss')
  panel.layout = inventoryLayout
  if (storageError) shell.platformStatus('Kayıt alanı açılamadı. Bu sekme geçici çalışıyor.')
  const modalOpen = () => root.querySelector('dialog[open]') !== null
  const dialogObserver = new MutationObserver(changes => {
    if (changes.some(change => change.target instanceof HTMLDialogElement && change.target.open)) releaseInput()
  })
  dialogObserver.observe(root, { subtree: true, attributes: true, attributeFilter: ['open'] })
  appEvents.signal.addEventListener('abort', () => dialogObserver.disconnect(), { once: true })
  presentation = new BrowserPresentation(root, text => shell.platformStatus(text), active => { releaseInput(); shell.fullscreen(active) })
  apply(prefs, true)
  controls = new Controls(scene.renderer.domElement, shell.joystick, shell.touch, (dx, dy) => {
    if (mode !== 'menu' && !(mode === 'online' && player.hp <= 0) && !modalOpen()) scene.shoulder.look(dx, dy)
  }, present, () => !modalOpen() && !portrait.matches && !inspectOutfit, () => player.rpg?.ranged==='bow' ||
    ['bow','longbow'].some(key=>roomState?.members.find(member=>member.id===player.id)?.avatar?.gear.right?.template===key))
  controls.cameraKey = prefs.cameraKey
  controls.setHud(shell.currentHud())
  portrait.addEventListener('change', releaseInput, { signal: appEvents.signal })
  window.addEventListener('blur', releaseInput, { signal: appEvents.signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseInput(); checkpoint() } }, { signal: appEvents.signal })
  let raf = 0, last = performance.now(), prevDraw = last, lastMetric = last, measuredFrames = 0, simMs = 0
  let alpha = 0, lastSense = -1000
  type Freeze = 'fight' | 'dodge' | 'break' | 'blood' | 'cast' | 'projectile'
  let freezeOn: Freeze | undefined
  let bloodTick = -1000
  let frozen = false
  let compareFrame = false
  let lastRefusal = -999
  function frame(now: number) {
    const dt = (now - last) / 1000
    last = now
    if (frozen) { raf = requestAnimationFrame(frame); return }
    if (mode !== 'menu' && mode !== 'lobby' && !modalOpen() && !portrait.matches && !compareFrame && !inspectOutfit && !run?.finished && !loadingRun) alpha = clock.advance(dt, () => {
      const began = performance.now()
      if (controls.takeLock()) scene.shoulder.cycle(player, simulation.actors)
      const targetYaw = scene.shoulder.trackTarget(player, simulation.actors, STEP)
      const command = controls.sample(scene.shoulder.yaw)
      command.targetYaw = targetYaw
      if(command.attack||command.technique||command.draw) {
        const locked=simulation.actors.find(actor=>actor.id===scene.shoulder.locked)
        const pitch=locked?Math.atan2(locked.y-player.y,Math.max(.1,Math.hypot(locked.x-player.x,locked.z-player.z))):
          (scene.shoulder.mode==='tps'?.21:0)-scene.shoulder.pitch
        command.aimPitch=Math.max(-.85,Math.min(.85,pitch))
      }
      if (scene.shoulder.mode === 'fps') command.facingYaw = scene.shoulder.yaw
      // A refused G/Z/X/B press tells the player why (local rules mirror the simulation; online the server decides).
      if (command.technique && mode !== 'online') {
        const reason = techniqueBlock(player, command.technique, simulation.tick)
        if (reason && simulation.tick - lastRefusal > 40) { shell.message(reason); lastRefusal = simulation.tick }
      }
      for (const actor of simulation.actors) {
        const point = previous.get(actor.id)
        if (point) { point.x = actor.x; point.z = actor.z }
        else previous.set(actor.id, { x: actor.x, z: actor.z })
      }
      if (mode === 'online') {
        if(roomState?.stage==='camp' && command.interact){
          const station=campNearby()
          if(station && station.id!=='portal'){
            if(roomState.temporaryRpg&&station.id==='merchant') shell.message('Bu istasyon kalıcı gezgin gerektirir.',true)
            else onlineEconomy.open(station.id)
          }
        }
        const intent = roomState?.stage === 'camp' ? { x:command.x,z:command.z,walk:command.walk,sprint:command.sprint,facingYaw:command.facingYaw } : command
        if (player.hp > 0 && connection?.input(intent, scene.shoulder.locked, roomState?.epoch ?? 0)) simulation.predict(player, intent)
        for (const actor of simulation.actors) {
          if (actor === player) continue
          const point = timeline.sample(actor.id, now)
          if (point) { actor.x = point.x; actor.z = point.z; actor.y = point.y }
        }
      } else if (mode === 'abyss') {
        simulation.step(new Map([[player.id, { x: command.x, z: command.z, sprint: command.sprint, walk: command.walk, facingYaw: command.facingYaw }]]))
        if (command.interact) {
          const point = campNearby()
          if (point) {
            releaseInput()
            panel?.open(point.id === 'portal' ? 'worlds' : point.id)
          }
        }
      } else {
        simulation.step(new Map([[player.id, command]]),run?pickupRunItem:undefined)
        for (const event of simulation.events) playEvent(event)
        if (player.hp <= 0) finishRun(false)
        if (run && !run.finished) {
          const room = roomAt(simulation.lab.dungeon, player)?.id
          const important = simulation.events.some(event => ['death','loot','break','item','ammo','fieldRepair','chest','door','key','disarm','revive','regenerate','forceDoor'].includes(event.type))
          if (simulation.tick - checkpointTick >= 120 || important || (room !== undefined && room !== lastRoom)) checkpoint()
          lastRoom = room
        }
      }
      simMs += performance.now() - began
    })
    const foregroundPanel = modalOpen()
    const renderInterval = 1000 / (foregroundPanel ? 4 : mode === 'lobby' || mode === 'menu' ? 10 : prefs.quality.fps)
    const renderElapsed = now - prevDraw
    if (renderElapsed >= renderInterval - .75) {
      prevDraw = now - Math.max(0, Math.min(renderInterval, renderElapsed - renderInterval))
      const decay = Math.exp(-Math.min(.12, dt) * 17)
      offset.x *= decay; offset.z *= decay
      const visual = { x: player.x, z: player.z, y: player.y }
      if (offset.x || offset.z) moveBody(visual, offset.x, offset.z, .31, simulation.solids)
      const living = mode === 'online' && player.hp <= 0 ?
        simulation.actors.filter(actor => actor.kind === 'human' && actor.id !== player.id && actor.hp > 0) : []
      const spectator = living[spectatorIndex % living.length]
      const observedName = roomState?.members.find(member => member.id === spectator?.id)?.name
      shell.spectating(observedName, mode === 'online')
      const boss = simulation.actors.find(actor => bossRole(actor.role) && actor.hp > 0 && Math.hypot(actor.x - (spectator ?? player).x, actor.z - (spectator ?? player).z) < 8.5)
      shell.boss(boss?.hp,boss?.maxHp,boss?.action === 'enemy' ? enemyAttackName(boss.role,boss.pattern) : '',bossName(boss?.role))
      if(mode!=='online') scene.projectileViews=undefined
      scene.draw(simulation, player, Math.min(.25, renderElapsed / 1000), mode !== 'menu' && mode !== 'lobby', previous, alpha,
        { x: visual.x - player.x, z: visual.z - player.z }, spectator, foregroundPanel)
      const station = campNearby()
      const target = simulation.drops.find(drop=>Math.abs((drop.y??0)-player.y)<.8&&Math.hypot(drop.x-player.x,drop.z-player.z)<1.45)
      const groundLabel=target?.item ? (target.instance?itemName(target.instance):itemTemplate(target.item).name)
        :target?.amount?target.amount+' altın':undefined
      if (mode !== 'menu') shell.hudFrame(player,
        mode === 'abyss' || roomState?.stage==='camp' ? Boolean(station) : simulation.nearbyInteraction(player),
        mode !== 'lobby' && !simulation.lab.dungeon && simulation.actors.some(a => !party(a)) && simulation.actors.filter(a => !party(a)).every(a => a.hp <= 0), station?.label??groundLabel,target?.item??(target?.amount?'gold':undefined))
      if(now-lastSense>=210){
        lastSense=now
        shell.showSkillReadiness(player,roomState?.tick??simulation.tick,roomState?.members.find(member=>member.id===player.id)?.activeSkills)
        const member=roomState?.members.find(entry=>entry.id===player.id)
        const race=mode==='online'?member?.avatar?.race:player.rpg?.race
        const tracker=mode==='online'?Boolean(member?.skills?.some(skill=>skill==='tracking'||skill==='mechanisms')):
          player.rpg?.passive==='tracking'||player.rpg?.gift==='mechanisms'
        shell.sense(player.hp>0?explorationHint(simulation.lab.dungeon,player,simulation.open,simulation.walls,race,tracker):'')
      }
      if (simulation.lab.dungeon) shell.map.reveal(simulation.open)
      shell.map.move(spectator ?? player, mode==='online'?simulation.actors.filter(actor=>actor.kind==='human'&&actor!==player&&actor!==spectator&&actor.hp>0):[])
      if (capture && freezeOn) {
        const fighting = simulation.actors.some(a => !party(a) && a.hp > 0 && Math.hypot(a.x - player.x, a.z - player.z) < 2.35)
        if ((freezeOn === 'fight' && fighting && player.action === 'heavy' && player.elapsed >= 14 && player.elapsed <= 40) ||
          (freezeOn === 'dodge' && player.action === 'dodge' && player.elapsed >= 8) ||
          (freezeOn === 'blood' && simulation.tick - bloodTick < 12 && scene.effects.active > 0) ||
          (freezeOn==='cast'&&player.action==='cast'&&player.elapsed>=9) ||
          (freezeOn==='projectile'&&simulation.projectiles.length>0) ||
          (freezeOn === 'break' && simulation.broken.size > 0 && scene.effects.active > 0)) {
          frozen = true
          freezeOn = undefined
        }
      }
      measuredFrames++
    }
    if (now - lastMetric >= 600 && measuredFrames) {
      const race=player.rpg?.race??roomState?.members.find(member=>member.id===player.id)?.avatar?.race
      const senseOf=run?.character??campCharacter
      const sense=senseOf?statsFor(senseOf.stats,senseOf.race,senseOf.gear,senseOf.skills).senseRange:0
      const hint=player.hp>0 ? racialHint(race,player,simulation,sense) : undefined
      if(hint&&hint!==lastRacialHint)shell.message(hint)
      lastRacialHint=hint
      const inCamp=mode==='abyss'||mode==='online'&&roomState?.stage==='camp'
      const threats=simulation.actors.some(actor=>!party(actor)&&actor.alert&&actor.hp>0&&Math.hypot(actor.x-player.x,actor.z-player.z)<12)
      const completed=roomState?.result==='success'||Boolean(run?.finished&&player.hp>0)
      audio.scene(mode==='menu'||mode==='lobby'?'menu':inCamp?'camp':completed?'success':player.hp<=0?'failure':
        simulation.actors.some(actor=>bossRole(actor.role)&&actor.hp>0&&Math.hypot(actor.x-player.x,actor.z-player.z)<7)?'boss':threats?'combat':'explore')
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
          'Sunucu tick': (roomState?.tickMs ?? 0).toFixed(2) + ' ms', 'Düzeltme': stats.corrections + ' / ' + stats.correction.toFixed(2) + ' m',
          'Snapshot yaşı': (connection.diagnostics.snapshotAge ?? '—') + ' ms',
          'Yeniden bağlantı / eşitleme': connection.diagnostics.reconnects + ' / ' + connection.diagnostics.resyncs })
      }
      shell.metrics(metrics, connection ? () => {
        if (!connection) return
        const diagnostic = { version: VERSION, persistence: roomState?.durable ? 'verified-room' : 'temporary-room',
          serverTick: roomState?.tick, serverTickMs: roomState?.tickMs, stats: { ...connection.stats }, ...connection.diagnostics.export() }
        const url = URL.createObjectURL(new Blob([JSON.stringify(diagnostic, null, 2)], { type: 'application/json' }))
        const link = document.createElement('a')
        link.href = url
        link.download = 'abyss-network-' + VERSION + '.json'
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } : undefined)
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
      panel?.dispose()
      store.close()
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
      dungeonLocation(kind: 'corridor' | 'treasure' | 'trap' | 'door' | 'exit' | 'chest' | 'ramp' | 'secret' | 'boss' | 'stacked-stair' | 'upper-room') {
        if (mode !== 'dungeon' || !simulation.lab.dungeon) return
        const dungeon = simulation.lab.dungeon
        const { corridors, cells, entities, ground } = dungeon
        const ramp = kind === 'stacked-stair' ? ground.find(piece=>piece.steps===27) :
          kind === 'ramp' ? ground.find(piece=>piece.sx||piece.sz) : undefined
        const secret = kind === 'secret' ? entities.find(e => e.kind === 'secretWall') : undefined
        const upper=kind==='upper-room'?cells.find(cell=>cell.elevation===5.4):undefined
        const point = ramp ?? secret ?? upper ?? (kind === 'corridor' ? corridors[0] :
          kind === 'door' || kind === 'chest' || kind === 'exit' ? entities.find(e => e.kind === kind) : cells.find(c => c.kind === kind))
        if (!point) return
        player.x = point.x; player.z = point.z
        if (kind === 'chest' || kind === 'exit' || kind === 'door') player.z += .86
        if (kind === 'boss') { player.z += 3.55; scene.shoulder.yaw = Math.PI }
        if (ramp) {
          const sx = Math.sign(ramp.sx ?? 0), sz = Math.sign(ramp.sz ?? 0)
          player.x -= sx * .94; player.z -= sz * .94
          scene.shoulder.yaw = Math.atan2(sx,sz)
        }
        if (secret?.solid) {
          if (secret.solid.width < .5) { player.x += 1.05; scene.shoulder.yaw = -Math.PI / 2 }
          else { player.z += 1.05; scene.shoulder.yaw = Math.PI }
        }
        if (kind === 'corridor') scene.shoulder.yaw = corridors[0].width < corridors[0].depth ? Math.PI / 2 : Math.PI
        if(upper){player.z+=2.4;scene.shoulder.yaw=Math.PI}
        player.y = support(ground,player.x,player.z,upper?Infinity:ramp?ramp.y+1.5:kind==='chest'?3:2.7) ?? 0
        player.yaw = scene.shoulder.yaw
        player.fall = 0
        previous.clear()
        scene.shoulder.reset()
      },
      campLocation(id: string) {
        if (mode !== 'abyss' && !(mode==='online' && roomState?.stage==='camp')) return
        const point = CAMP_POINTS.find(point => point.id === id)
        if (point) { player.x=point.x; player.z=point.z+.6; previous.clear(); scene.shoulder.reset() }
      },
      anatomy() { return scene.anatomy(player.id) },
      freeze(value?: Freeze) { freezeOn = value; frozen = false },
      state() {
        const memory = scene.renderer.info.memory
        return { mode, frozen, cameraMode: scene.shoulder.mode, cameraBlend: scene.shoulder.blend, fov: scene.camera.fov, room: roomState?.room, members: roomState?.members, network: connection?.stats, outfit: labOutfit, tick: simulation.tick, yaw: scene.shoulder.yaw, lock: scene.shoulder.locked,
          lighting: scene.lighting(),
          player: { x: player.x, z: player.z, y: player.y, action: player.action, facing: player.yaw, attackYaw: player.attackYaw, gait: player.gait, stride: player.stride, elapsed: player.elapsed, hp: player.hp, stamina: player.stamina, gold: player.gold, mana:player.mana, limbs:player.limbs, ammo:player.rpg?.ammo,draw:player.drawTicks },
          prefs, camera: scene.camera.position.toArray(), projectiles:(scene.projectileViews??simulation.projectiles).map(({shot,x,y,z})=>({shot,x,y,z})), actors: simulation.actors.map((a: Actor) => ({ id: a.id, x: a.x, z: a.z, hp: a.hp, action: a.action, elapsed: a.elapsed })),
          run: run && { xp: run.xp, loot: run.loot.length, finished: run.finished },
          world: simulation.lab.dungeon && { seed: simulation.lab.seed, checksum: simulation.lab.dungeon.checksum },
          open: [...simulation.open], escaped: [...simulation.escaped],
          broken: [...simulation.broken], drops: simulation.drops.length, effects: scene.effects.active, memory: { ...memory } }
      }
    } })
  }
  performance.mark('abyss:interactive')
  raf = requestAnimationFrame(frame)
  window.addEventListener('pagehide', e => {
    checkpoint()
    if (e.persisted) return
    teardown()
  })
}
function skillArt(character?:{root:keyof typeof ROOT_TECHNIQUE;race:keyof typeof RACES}) {
  return character ? { root: ROOT_TECHNIQUE[character.root], race: RACES[character.race].active[0] } : {}
}
void main()
