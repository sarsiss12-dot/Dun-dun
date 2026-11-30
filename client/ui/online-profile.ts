import { openOnlineCreator } from './online-creator.js'
import { levelForXp } from '../../shared/rpg/progression.js'
import type { Character, World } from '../../shared/rpg/save.js'

type Profiles = { characters: { character: Character; revision: number }[]; worlds: {world:World; revision:number}[]; expeditions:{room:string; character:string}[] }

export async function loadOnlineProfile(panel: HTMLElement, resume:(room:string,character:string)=>void) {
  const status = panel.querySelector('output')!
  const setStatus = (message: string) => { status.textContent = message }
  const details = panel.querySelector('details')!
  let selection = '', worldSelection = ''
  async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
    const response = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined })
    if (!response.ok) throw new Error(response.status === 409 ? 'Profil mevcut veya üç gezgin yuvası dolu.' :
      response.status === 401 ? 'Oturum aç veya kurtarma anahtarını kontrol et.' :
      response.status === 429 ? 'Çok sık denendi. Bir dakika sonra tekrar dene.' : 'İşlem tamamlanamadı.')
    return response.json() as Promise<T>
  }
  async function show() {
    const records = await request<Profiles>('profile').catch(() => undefined)
    if (!panel.isConnected) return
    details.innerHTML = '<summary>Doğrulanmış gezginler</summary><section class="online-profile-fields"></section>'
    const fields = details.querySelector('section')!
    if (!records) {
      fields.innerHTML = '<p>İlk profilde bir kurtarma anahtarı gösterilir. Anahtarı güvenli bir yerde sakla.</p>' +
        '<button type="button" data-profile="signup">Profil oluştur</button>' +
        '<label>Kurtarma anahtarı <input name="recovery" type="password" autocomplete="off" maxlength="43"></label>' +
        '<button type="button" data-profile="login">Oturum aç</button>'
      return
    }
    fields.innerHTML = '<label>Bu odada kullanılacak gezgin <select name="online-character"><option value="">Geçici misafir</option></select></label>' +
      (records.characters.length < 3 ? '<button type="button" data-profile="character">Çevrimiçi gezgin oluştur</button>' : '') +
      '<label>Ev sahibi dünyası <select name="online-world"><option value="">Geçici dünya</option></select></label>' +
      '<label>Yeni dünya adı <input name="online-world-name" maxlength="24" autocomplete="off"></label>' +
      '<button type="button" data-profile="world">Çevrimiçi dünya oluştur</button>' +
      '<button type="button" data-profile="logout">Oturumu kapat</button>'
    const select = fields.querySelector<HTMLSelectElement>('[name="online-character"]')!
    for (const { character } of records.characters) {
      select.add(new Option(character.name + ' · Sv. ' + levelForXp(character.xp) + ' · ' + character.xp + ' XP', character.id))
    }
    select.value = selection
    const worldSelect = fields.querySelector<HTMLSelectElement>('[name="online-world"]')!
    for (const {world} of records.worlds) worldSelect.add(new Option(world.name + ' · Derinlik ' + world.depth,world.id))
    worldSelect.value = worldSelection
    for(const expedition of records.expeditions){
      const button=document.createElement('button')
      const character=records.characters.find(({character})=>character.id===expedition.character)?.character
      button.textContent='Aktif sefere dön · '+(character?.name??expedition.room)
      button.addEventListener('click',()=>resume(expedition.room,expedition.character))
      fields.prepend(button)
    }
  }
  const health = await fetch('/health').then(response => response.json()).catch(() => undefined)
  if (!panel.isConnected) return
  if (health?.persistence !== 'ready') {
    setStatus('Bu sunucu geçici misafir odaları sunuyor. Çevrimiçi takas ve kalıcı kayıt kapalı.')
    return
  }
  details.hidden = false
  setStatus('Kalıcı gezgin tek başına oda açabilir veya arkadaşının odasına katılabilir. Yerel kayıt ilerlemesi ayrı tutulur.')
  await show()
  let busy = false
  details.addEventListener('click', async event => {
    const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-profile]')?.dataset.profile
    if (!action || busy) return
    const value = (name: string) => details.querySelector<HTMLInputElement | HTMLSelectElement>('[name="' + name + '"]')?.value
    if(action==='character'){
      openOnlineCreator(panel,async draft=>{
        const created=await request<{character:Character}>('characters','POST',draft)
        selection=created.character.id
        worldSelection=value('online-world')??worldSelection
        setStatus('Başlangıç gezgini oluşturuldu.')
        await show()
      })
      return
    }
    busy = true
    selection = value('online-character') ?? selection
    worldSelection = value('online-world') ?? worldSelection
    try {
      if (action === 'signup') {
        const created = await request<{ recovery: string }>('profile', 'POST')
        const code = panel.querySelector('code')!
        code.textContent = created.recovery
        code.hidden = false
        setStatus('Kurtarma anahtarını sakla. Bu ekrandan ayrılınca tekrar gösterilmez.')
      } else if (action === 'login') {
        await request('session', 'POST', { recovery: value('recovery')?.trim() })
        setStatus('Doğrulanmış profil açıldı.')
      } else if (action === 'logout') {
        await request('session', 'DELETE')
        panel.querySelector('code')!.hidden = true
        panel.querySelector('code')!.textContent = ''
        selection = worldSelection = ''
        setStatus('Oturum kapatıldı.')
      } else if (action === 'world') {
        const created = await request<{world:World}>('worlds','POST',{name:value('online-world-name')})
        worldSelection = created.world.id
        setStatus('Dünya oluşturuldu. Oda açarken kendi gezginini seç.')
      }
      await show()
    } catch (error) { setStatus(error instanceof Error ? error.message : 'İşlem tamamlanamadı.') }
    finally { busy = false }
  })
}
