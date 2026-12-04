import { PROTOCOL, type Join, type Snapshot } from '../../shared/protocol/messages.js'
import { RACES } from '../../shared/rpg/races.js'
import { ROOTS } from '../../shared/rpg/classes.js'
import { BIOME_NAMES } from '../../shared/rpg/routes.js'
import { validName, type Save } from '../../shared/rpg/save.js'
import { guestTemplate, type GuestTemplate } from '../../shared/rpg/guest.js'
import { dungeonOptions } from '../../shared/world/dungeon-options.js'
import { glyphSvg } from './icons.js'
import { openOnlineCreator } from './online-creator.js'
import { loadOnlineProfile } from './online-profile.js'

export type RoomRequest = Omit<Join, 'type' | 'v' | 'token'>
type Context = 'menu' | 'camp' | 'dungeon'
type Choice = 'create' | 'join'

export class MultiplayerPanel {
  private readonly dialog = document.createElement('dialog')
  private template?: GuestTemplate
  private snapshot?: Snapshot
  private self = ''
  private attempt = 0
  private pending = false
  private connected = false
  private signature = ''
  private context: Context = 'menu'
  private persistence: 'temporary' | 'ready' | undefined
  private choice?: Choice

  constructor(root:HTMLElement, private readonly save:()=>Save, private readonly actions: {
    connect:(request:RoomRequest)=>void; cancel:()=>void; access:(accepting:boolean)=>void;
    leave:()=>void; returnSolo:()=>void; canReturn:()=>boolean; clear:()=>void
  }) {
    this.dialog.className = 'multiplayer-dialog settings'
    root.append(this.dialog)
    this.dialog.addEventListener('close',()=>{
      if (!this.pending || this.connected) return
      this.pending = false
      this.actions.cancel()
    })
    this.dialog.addEventListener('click', event=>{
      const button=(event.target as Element).closest<HTMLButtonElement>('button')
      if(!button) return
      switch(button.dataset.mp){
        case 'close': this.dialog.close(); break
        case 'create': case 'join': this.select(button.dataset.mp); break
        case 'back': this.open(this.context); break
        case 'creator': this.create(); break
        case 'submit': this.submit(); break
        case 'copy': void this.share(false); break
        case 'share': void this.share(true); break
        case 'access': if(this.snapshot?.roomInfo) this.actions.access(!this.snapshot.roomInfo.accepting); break
        case 'leave': case 'solo': {
          const confirm=this.dialog.querySelector<HTMLButtonElement>('[data-mp=confirm]')!
          confirm.hidden=false
          confirm.dataset.target=button.dataset.mp
          confirm.focus()
          this.status(this.snapshot?.stage==='playing' && this.snapshot.result==='active' ?
            'Aktif online seferden çıkacaksın. Geçici odada dönüş süresi sınırlıdır.' : 'Bu odadan ayrılmayı onayla.')
          break
        }
        case 'confirm': if(button.dataset.target==='solo') this.actions.returnSolo(); else this.actions.leave(); break
        case 'save-wait': this.status('Yerel seferin korunuyor. Abyss’e dönünce Arkadaşlar üzerinden davet gönderebilirsin.'); break
      }
    })
    this.dialog.addEventListener('change',e=>{
      const target=e.target as HTMLSelectElement
      if(target.name==='local-world') this.worldPreset()
      if(target.name==='account-mode') this.accountMode()
    })
    this.dialog.addEventListener('submit',e=>{e.preventDefault();this.submit()})
  }

  private frame(content:string) {
    this.dialog.innerHTML='<header class="dialog-head"><h2>Arkadaşlar</h2><button data-mp="close">Kapat</button></header>'+content+
      '<output class="mp-status" aria-live="polite"></output>'
    if(!this.dialog.open) this.dialog.showModal()
  }
  status(text:string) {
    const target=this.dialog.querySelector('output.mp-status')
    if(target) target.textContent=text
  }
  open(context: Context) {
    this.actions.clear()
    this.context=context
    if(this.snapshot){this.showRoom();return}
    const invite = new URLSearchParams(location.search).get('room')?.trim().toUpperCase()
    if(context==='dungeon') {
      this.frame('<p>Yerel seferin sürüyor. Abyss’e güvenli dönüşten sonra bu gezginle geçici oda açabilirsin.</p><button data-mp="save-wait">Davet için sonraki Abyss’i bekle</button>')
      return
    }
    this.choice=undefined
    this.frame('<div class="mp-options"><button data-mp="create">'+glyphSvg('portal')+'<strong>Oda oluştur</strong><small>Gezginini ve dünyanı seç</small></button>'+
      '<button data-mp="join">'+glyphSvg('dagger')+'<strong>Odaya katıl</strong><small>Gezginini seç ve arkadaşının kodunu gir</small></button></div>'+
      '<section data-mp="recovery" hidden></section><p class="mp-mode" role="status"></p><details class="mp-technical"><summary>Bağlantı ayrıntıları</summary><p>Ağ protokolü '+PROTOCOL+'</p></details>')
    if(context==='camp') this.status('Abyss’teki yerel gezginin korunur. Geçici oda başlangıç donanımıyla açılır.')
    void this.health()
    if(invite&&/^[A-Z0-9]{8}$/.test(invite)) {
      this.select('join')
      this.dialog.querySelector<HTMLInputElement>('[name=room]')!.value=invite
    }
  }
  private async health() {
    const probe=++this.attempt
    const health=await fetch('/health',{cache:'no-store',signal:AbortSignal.timeout(15_000)}).then(r=>r.ok?r.json():undefined).catch(()=>undefined)
    if(probe!==this.attempt || !this.dialog.open) return
    this.persistence=health?.protocol===PROTOCOL ? health.persistence : undefined
    const out=this.dialog.querySelector('.mp-mode')
    if(out) out.textContent=!health?'Sunucuya ulaşılamıyor. Sunucu uyanıyorsa biraz sonra tekrar dene.':
      health.protocol!==PROTOCOL?'Oyun sürümü uyuşmuyor. Uygulamayı güncelle.':
      health.persistence==='ready'?'Sunucu hazır · Kalıcı ve geçici oyun kullanılabilir.':'Sunucu hazır · Geçici oyun. Sunucu kapanırsa oda ilerlemesi kaybolur.'
    const verified=this.dialog.querySelector<HTMLOptionElement>('[value=verified]')
    if(verified) verified.disabled=this.persistence!=='ready'
    const reconnect=this.dialog.querySelector<HTMLElement>('[data-mp=recovery]')
    if(reconnect&&this.persistence==='ready') {
      const profile=await fetch('/api/profile',{cache:'no-store'}).then(r=>r.ok?r.json():undefined).catch(()=>undefined)
      if(probe!==this.attempt || !reconnect.isConnected || !profile?.expeditions?.length) return
      reconnect.hidden=false
      for(const run of profile.expeditions as {room:string;character:string}[]){
        const button=document.createElement('button')
        const character=profile.characters?.find((row:{character:{id:string;name:string}})=>row.character.id===run.character)?.character
        button.textContent='Oyununa devam et'+(character?' · '+character.name:'')
        button.addEventListener('click',()=>this.connect({mode:'join',room:run.room,characterId:run.character,kit:'farmer',name:'Gezgin'}))
        reconnect.append(button)
      }
    }
  }
  private select(choice:Choice) {
    this.choice=choice
    const local=this.save()
    this.frame(`<form class="mp-form"><div class="mp-step"><button type="button" data-mp="back">Geri</button><strong>${choice==='create'?'Oda oluştur':'Odaya katıl'}</strong></div>
      <label>Kayıt alanı <select name="account-mode"><option value="temporary">Geçici gezgin</option><option value="verified" ${this.persistence==='ready'?'':'disabled'}>Kalıcı gezgin</option></select></label>
      <div class="mp-local"><label>1 · Gezgin <select name="local-character" required><option value="">Gezgin seç</option></select></label>
      <button type="button" data-mp="creator">Yeni gezgin yarat</button><p>Aynı görünüş, ırk ve meslek. Seviye 1 ve başlangıç eşyaları. Yerel ilerlemen cihazında kalır.</p></div>
      <div class="mp-verified" hidden><div class="online-profile"><output aria-live="polite"></output><code hidden></code><details hidden></details></div></div>
      ${choice==='create'?`<section class="mp-world"><label>2 · Yerel dünya şablonu <select name="local-world"><option value="">Yeni dünya</option></select></label>
      <div class="mp-fields"><label>Dünya adı <input name="world-name" value="Kül Yolu" maxlength="24" required></label><label>Seed (isteğe bağlı) <input name="seed" type="number" min="0" max="4294967295" step="1" inputmode="numeric"></label>
      <label>Uzunluk <select name="length"><option value="short">Kısa</option><option value="normal" selected>Normal</option><option value="long">Uzun</option></select></label><label>Biyom <select name="biome">${Object.entries(BIOME_NAMES).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label></div></section>
      <div class="mp-fields"><label>Oda adı <input name="room-name" value="Abyss Ekibi" maxlength="24" required></label><label>Kapasite <select name="capacity"><option>1</option><option>2</option><option>3</option><option selected>4</option></select></label></div>`:
      '<label>2 · Oda kodu <input name="room" maxlength="8" pattern="[A-Za-z0-9]{8}" autocomplete="off" autocapitalize="characters" required></label><p>Ev sahibinin dünyasına katılırsın.</p>'}
      <p class="mp-mode" role="status"></p><button type="submit" class="primary mp-submit" data-action="${choice==='create'?'create-room':'connect'}">${choice==='create'?'Odayı oluştur':'Kodu kullan ve katıl'}</button></form>`)
    const characters=this.dialog.querySelector<HTMLSelectElement>('[name=local-character]')!
    for(const c of local.slots) if(c) characters.add(new Option(c.name+' · '+RACES[c.race].name+' · '+ROOTS[c.root],c.id))
    if(this.template) characters.add(new Option(this.template.name+' · '+RACES[this.template.race].name+' · '+ROOTS[this.template.root],'draft'))
    characters.value=this.template?'draft':local.active??''
    const worlds=this.dialog.querySelector<HTMLSelectElement>('[name=local-world]')
    if(worlds) for(const world of local.worlds) worlds.add(new Option(world.name+' · Yeni sefer',world.id))
    if(this.context==='camp') this.status('Devam etmen halinde yeni oda açılır. Yerel Abyss kaydına geri dönebilirsin.')
    void this.health()
  }
  private worldPreset() {
    const form=this.dialog.querySelector('form')!
    const field=(name:string)=>form.elements.namedItem(name) as HTMLInputElement|HTMLSelectElement
    const world=this.save().worlds.find(row=>row.id===field('local-world').value)
    if(!world)return
    field('world-name').value=world.name
    field('seed').value=String(world.seed)
    field('length').value=world.options.length
    field('biome').value=world.options.biome
  }
  private accountMode() {
    const verified=this.dialog.querySelector<HTMLSelectElement>('[name=account-mode]')!.value==='verified'
    for(const selector of ['.mp-local','.mp-world']) {
      const section=this.dialog.querySelector<HTMLElement>(selector)
      if(!section)continue
      section.hidden=verified
      for(const control of section.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select')) control.disabled=verified
    }
    this.dialog.querySelector<HTMLElement>('.mp-verified')!.hidden=!verified
    if(verified) this.loadProfile(this.dialog.querySelector('.online-profile')!)
  }
  private loadProfile(panel:HTMLElement) {
    if(panel.dataset.requested)return
    panel.dataset.requested='yes'
    panel.querySelector('details')!.open=true
    void loadOnlineProfile(panel,(room,characterId)=>this.connect({mode:'join',room,characterId,kit:'farmer',name:'Gezgin'}))
  }
  private create() {
    openOnlineCreator(this.dialog, async draft=>{
      this.template=draft
      const select=this.dialog.querySelector<HTMLSelectElement>('[name=local-character]')!
      select.querySelector('[value=draft]')?.remove()
      select.add(new Option(draft.name+' · '+RACES[draft.race].name+' · '+ROOTS[draft.root],'draft'))
      select.value='draft'
    }, 'Geçici gezgin')
  }
  private submit() {
    const form=this.dialog.querySelector('form')
    if(!form||this.pending||!this.choice||!form.reportValidity())return
    const fields=new FormData(form), read=(key:string)=>String(fields.get(key)??'').trim()
    const verified=read('account-mode')==='verified', create=this.choice==='create'
    const local=this.save().slots.find(c=>c?.id===read('local-character'))
    const guest=verified?undefined:guestTemplate(read('local-character')==='draft'?this.template:local&&{name:local.name,race:local.race,root:local.root,look:local.look})
    const characterId=verified?read('online-character')||undefined:undefined
    const worldId=verified&&create?read('online-world')||undefined:undefined
    if(!guest&&!characterId){this.status('Önce gezginini seç veya yarat.');return}
    if(verified&&create&&!worldId){this.status('Kalıcı oda için kendi dünyanı seç veya oluştur.');return}
    const worldName=verified?'Kalıcı dünya':read('world-name'), roomName=read('room-name')
    if(create&&(!validName(roomName)||!validName(worldName))){this.status('Oda ve dünya adı 2–24 harf veya rakam içermeli, harfle başlamalı.');return}
    const worldPreset=!verified&&create?this.save().worlds.find(row=>row.id===read('local-world')):undefined
    const seed=!verified&&create&&read('seed')!==''?Number(read('seed')):undefined
    this.connect({ mode:this.choice, room:read('room').toUpperCase(), world:create?'camp':undefined, name:guest?.name??'Gezgin',kit:guest?.root??'farmer', guest,characterId,worldId,
      setup:create?{name:roomName,worldName,capacity:Number(read('capacity'))}:undefined,seed,
      options:!verified&&create?dungeonOptions({...worldPreset?.options,length:read('length'),biome:read('biome')}):undefined })
  }
  private connect(request:RoomRequest) {
    if(this.pending)return
    this.pending=true
    const submit=this.dialog.querySelector<HTMLButtonElement>('.mp-submit')
    if(submit) submit.disabled=true
    this.status('Odaya bağlanılıyor…')
    this.actions.connect(request)
  }
  failed(text:string) {
    this.pending=false
    const submit=this.dialog.querySelector<HTMLButtonElement>('.mp-submit')
    if(submit) submit.disabled=false
    this.status(text)
  }
  update(packet:Snapshot,self:string) {
    this.snapshot=packet
    this.self=self
    if(this.pending){this.pending=false;this.connected=true;this.dialog.close()}
    if(this.dialog.open) this.showRoom()
  }
  reset() {
    this.snapshot=undefined;this.connected=false;this.pending=false;this.signature=''
    if(this.dialog.open)this.dialog.close()
  }
  private showRoom() {
    const packet=this.snapshot!
    const signature=JSON.stringify([packet.room,packet.stage,packet.host,packet.roomInfo,packet.members.map(({id,ready,connected})=>[id,ready,connected])])
    if(this.dialog.open&&this.signature===signature&&this.dialog.querySelector('.mp-room'))return
    this.signature=signature
    this.frame('<div class="mp-room"><h3></h3><p class="mp-room-world"></p><p>Oda kodu <strong class="mp-code"></strong></p><ol></ol><div class="mp-options">'+
      '<button data-mp="copy">Kodu kopyala</button><button data-mp="share">Daveti paylaş</button>'+
      (packet.host===this.self&&packet.roomInfo?'<button data-mp="access">'+(packet.roomInfo.accepting?'Yeni katılımı kapat':'Davetle katılımı aç')+'</button>':'')+
      '<button data-mp="leave">Odadan ayrıl</button>'+(this.actions.canReturn()?'<button data-mp="solo">Yerel Abyss’e dön</button>':'')+
      '<button data-mp="confirm" hidden>Ayrılmayı onayla</button></div></div>')
    this.dialog.querySelector('.mp-room h3')!.textContent=packet.roomInfo?.name??'Co-op odası'
    this.dialog.querySelector('.mp-code')!.textContent=packet.room
    this.dialog.querySelector('.mp-room-world')!.textContent=(packet.roomInfo?.worldName??'Abyss')+' · '+
      (packet.stage==='playing'?'Sefer açık. Yeni gezginler sonraki Abyss’te katılabilir.':packet.stage==='camp'?'Abyss · Rota seç ve hazır ol.':'Lobi · Hazır ol, ev sahibi Abyss’i açsın.')
    for(const member of packet.members){
      const row=document.createElement('li')
      row.textContent=member.name+(member.id===packet.host?' · Ev sahibi':'')+' · '+(member.connected?(member.ready?'Hazır':'Hazırlanıyor'):'Bağlantı bekleniyor')
      this.dialog.querySelector('ol')!.append(row)
    }
  }
  private async share(url:boolean) {
    const code=this.snapshot?.room
    if(!code)return
    const link=new URL(location.pathname,location.origin)
    link.searchParams.set('room',code)
    try{
      if(url&&navigator.share)await navigator.share({title:'Dun & Dun: Abyss',url:link.href})
      else await navigator.clipboard.writeText(url?link.href:code)
      this.status(url?'Davet hazır.':'Oda kodu kopyalandı.')
    }catch{this.status('Oda kodu · '+code)}
  }
}
