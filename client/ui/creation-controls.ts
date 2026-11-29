import { RACES, RACE_IDS } from '../../shared/rpg/races.js'
import { ROOTS } from '../../shared/rpg/classes.js'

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
  return Object.entries(groups).map(([name,[label,values]]) => {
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
