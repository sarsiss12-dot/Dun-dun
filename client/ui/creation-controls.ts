import { isRootKit } from '../../shared/characters/kit.js'
import { template } from '../../shared/rpg/items.js'
import { statsFor } from '../../shared/rpg/progression.js'
import { newCharacter, validName, type Character } from '../../shared/rpg/save.js'
import { randomAppearance, raceAppearance, DEFAULT_LOOK, RACES, RACE_IDS, type Race, type Appearance } from '../../shared/rpg/races.js'
import { ROOTS } from '../../shared/rpg/classes.js'
import { glyphSvg } from './icons.js'

const groups = {
  race: ['Irk', Object.entries(RACES).map(([id,race]) => [id,race.name])],
  root: ['Kök meslek',Object.entries(ROOTS)],
  build: ['Vücut',['Dengeli','Geniş','İri']],
  skin: ['Ten veya pul',['Kil','Toprak','Kül','Gece']],
  face: ['Yüz',['Dengeli','Belirgin çene','Geniş çene']],
  hair: ['Saç',['Tıraşlı','Kısa','Uzun','Bağlı','Dağınık']],
  hairColor: ['Saç rengi',['Koyu','Kestane','Kır','Siyah']],
  beard: ['Sakal',['Yok','Kirli','Tam veya örgülü','Bıyık']],
  eyes: ['Göz',['Yeşil','Mavi','Kahve','Kehribar']],
} as const

export function creationControls() {
  return '<div class="creator-random"><button type="button" data-rpg="random-look">'+glyphSvg('dice')+
    'Rastgele Görünüş</button><button type="button" data-rpg="undo-look" disabled>Geri Al</button></div>'+Object.entries(groups).map(([name,[label,values]]) => {
    const options = values.map((value,index) => typeof value === 'string' ? [index,value] : value)
    return '<div class="creator-choice" data-option="'+name+'"><span id="creator-'+name+'">'+label+'</span>' +
      '<button type="button" data-rpg="choice" data-dir="-1" aria-label="'+label+' · önceki">‹</button>' +
      '<select name="'+name+'" aria-labelledby="creator-'+name+'">'+options.map(([value,text]) => '<option value="'+value+'">'+text+'</option>').join('') +
      '</select><button type="button" data-rpg="choice" data-dir="1" aria-label="'+label+' · sonraki">›</button></div>'
  }).join('')
}

export function syncCreationControls(dialog: HTMLDialogElement) {
  const race = dialog.querySelector<HTMLSelectElement>('[name=race]')?.value
  if (!RACE_IDS.some(id => id === race)) return
  for (const name of ['race','root']){
    const control=dialog.querySelector<HTMLSelectElement>('[name='+name+']')
    const label=control?.closest('.creator-choice')?.querySelector('span')
    if(!control||!label||label.dataset.icon===control.value)continue
    label.querySelector('svg')?.remove()
    label.insertAdjacentHTML('afterbegin',glyphSvg(control.value))
    label.dataset.icon=control.value
  }
  const form=dialog.querySelector('form')
  const history=form&&priorLooks.get(form)
  const undo=dialog.querySelector<HTMLButtonElement>('[data-rpg=undo-look]')
  if(history&&history.race!==race)priorLooks.delete(form!)
  if(undo)undo.disabled=!history||history.race!==race
  for (const key of ['hair','hairColor','beard']) {
    const select = dialog.querySelector<HTMLSelectElement>('[name='+key+']')!
    const hidden = race === 'reptile' || (race === 'elf' && key === 'beard')
    select.disabled = hidden
    select.closest<HTMLElement>('.creator-choice')!.hidden = hidden
  }
}

export function shiftCreationControl(button: HTMLButtonElement) {
  const select = button.closest('.creator-choice')?.querySelector('select')
  if (!select || select.disabled) return
  select.selectedIndex = (select.selectedIndex + Number(button.dataset.dir) + select.length) % select.length
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

export function readCreation(form:HTMLFormElement, profile:string) {
  const data=new FormData(form), name=data.get('name'), race=data.get('race'), root=data.get('root')
  if(!RACE_IDS.some(id=>id===race)||!isRootKit(root))return
  const raw=Object.fromEntries(Object.keys(DEFAULT_LOOK).map(key=>[key,Number(data.get(key)??DEFAULT_LOOK[key as keyof Appearance])]))
  const look=raceAppearance(race as Race,raw)
  return newCharacter('preview',profile,validName(name)?name:'Gezgin',race as Race,root,look)
}

export function creationNotes(out:Element,character:Character) {
  const {race:raceId,root,gear}=character, race=RACES[raceId], stats=statsFor(character.stats,raceId,gear)
  out.innerHTML='<h3>'+race.name+'</h3><dl><dt>Pasif</dt><dd>'+race.passives.map(([,name])=>name).join(' · ')+
    '</dd><dt>Aktif</dt><dd>'+race.active[1]+'</dd><dt>Zayıflık</dt><dd>'+race.weakness+'</dd><dt>'+ROOTS[root]+
    '</dt><dd>'+template(gear.right!).name+' · '+template(gear.torso!).name+'</dd><dt>Başlangıç değerleri</dt><dd>'+
    stats.hp+' can · '+stats.stamina+' stamina · '+stats.mana+' mana</dd></dl>'
}

const priorLooks = new WeakMap<HTMLFormElement,{race:Race;look:Appearance}>()
const cosmeticRandom = ()=>crypto.getRandomValues(new Uint32Array(1))[0]/0x100000000

export function changeAppearance(form:HTMLFormElement, undo:boolean) {
  const current=readCreation(form,'preview')
  if(!current)return
  const stored=priorLooks.get(form)
  if(undo&&stored?.race!==current.race)return
  const next=undo?stored!.look:randomAppearance(current.race,current.look,cosmeticRandom)
  if(undo)priorLooks.delete(form)
  else priorLooks.set(form,{race:current.race,look:current.look})
  for(const [key,value] of Object.entries(next)) form.querySelector<HTMLSelectElement>('[name="'+key+'"]')!.value=String(value)
  form.dispatchEvent(new Event('change',{bubbles:true}))
}
