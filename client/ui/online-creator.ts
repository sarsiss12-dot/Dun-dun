import type { Character } from '../../shared/rpg/save.js'
import { validName } from '../../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../../shared/rpg/races.js'
import { CharacterPreview } from './character-preview.js'
import { changeAppearance, creationControls, creationNotes, readCreation, shiftCreationControl, syncCreationControls } from './creation-controls.js'

type Draft = Pick<Character,'name'|'race'|'root'|'look'>
export function openOnlineCreator(parent:HTMLElement, save:(draft:Draft)=>Promise<void>,title='Çevrimiçi gezgin') {
  const dialog=document.createElement('dialog')
  dialog.className='rpg-dialog creator online-creator'
  dialog.innerHTML=`<header class="dialog-head"><h2>${title}</h2><button type="button" data-rpg="close">Kapat</button></header>
    <output class="rpg-note" aria-live="polite"></output><div class="rpg-layout">
    <section class="rpg-fields"><form id="online-creator-form">${creationControls()}</form></section>
    <section class="rpg-preview"><div class="rpg-orbit">
      <button type="button" data-rpg="portrait">Yüz</button><button type="button" data-rpg="bust">Gövde</button>
      <button type="button" data-rpg="turn">Döndür</button><button type="button" data-rpg="zoom-in" aria-label="Yakınlaştır">+</button>
      <button type="button" data-rpg="zoom-out" aria-label="Uzaklaştır">−</button><button type="button" data-rpg="angle">Açı</button><button type="button" data-rpg="preview-scale" aria-pressed="false">Eş ölçek</button><button type="button" data-rpg="preview-weapon" aria-pressed="false">Silahı gizle</button>
    </div></section><aside class="race-notes" aria-live="polite"></aside></div>
    <footer class="creator-footer"><button type="button" data-rpg="close">Geri</button>
      <label>Karakter adı <input name="name" form="online-creator-form" maxlength="24" required autocomplete="off"></label>
      <button type="submit" form="online-creator-form" data-rpg="create">Karakteri kaydet</button></footer>`
  const form=dialog.querySelector('form')!, note=dialog.querySelector('output')!, confirm=dialog.querySelector<HTMLButtonElement>('[type=submit]')!
  for(const [key,value] of Object.entries(DEFAULT_LOOK))form.querySelector<HTMLSelectElement>('[name="'+key+'"]')!.value=String(value)
  const opener=parent.closest('dialog')
  ;(opener?.parentElement??parent).append(dialog)
  let preview:CharacterPreview|undefined, frame=0, busy=false, ended=false
  const schedule=()=>{
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(()=>{
      syncCreationControls(dialog)
      const draft=readCreation(form,'preview')
      if(!draft)return
      creationNotes(dialog.querySelector('.race-notes')!,draft)
      try { (preview??=new CharacterPreview(dialog.querySelector('.rpg-preview')!)).show(draft) }
      catch { note.textContent='3D önizleme bu cihazda açılamadı.' }
    })
  }
  function dispose() {
    if(ended)return
    ended=true
    cancelAnimationFrame(frame)
    preview?.dispose()
    dialog.remove()
    observer.disconnect()
  }
  const observer=new MutationObserver(()=>{ if(!parent.isConnected||opener&&!opener.open)dispose() })
  if(opener){
    observer.observe(opener,{attributes:true,attributeFilter:['open'],childList:true,subtree:true})
  }
  dialog.addEventListener('close',()=>{ if(!dialog.open)dispose() })
  dialog.addEventListener('change',schedule)
  dialog.addEventListener('click',event=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('[data-rpg]')
    switch(button?.dataset.rpg){
      case 'random-look': case 'undo-look': changeAppearance(form,button.dataset.rpg==='undo-look'); break
      case 'choice': shiftCreationControl(button!); break
      case 'close': if(!busy)dialog.close(); break
      case 'preview-scale': button.setAttribute('aria-pressed',String(preview?.toggleScale()??false)); break
      case 'preview-weapon': button.setAttribute('aria-pressed',String(preview?.toggleWeapon()??false)); break
      case 'turn': preview?.rotate(Math.PI/4); break
      case 'angle': preview?.reset(); break
      case 'portrait': preview?.frameOn('face'); break
      case 'bust': preview?.frameOn('torso'); break
      case 'zoom-in': preview?.zoom(-.35); break
      case 'zoom-out': preview?.zoom(.35); break
    }
  })
  dialog.addEventListener('cancel',event=>{ if(busy)event.preventDefault() })
  form.addEventListener('submit',async event=>{
    event.preventDefault()
    const name=new FormData(form).get('name'), draft=readCreation(form,'preview')
    if(!draft||!validName(name)){note.textContent='Ad 2–24 karakter olmalı ve harfle başlamalı.';return}
    if(busy)return
    confirm.disabled=busy=true
    try { await save({name:draft.name,race:draft.race,root:draft.root,look:draft.look}); dialog.close() }
    catch(error){note.textContent=error instanceof Error?error.message:'Karakter oluşturulamadı.'}
    finally { confirm.disabled=busy=false }
  })
  dialog.showModal()
  schedule()
}
