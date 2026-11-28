import { generateDungeon } from '../../shared/world/dungeon.js'
import { localId } from './local-id.js'
import { blankSave, decodeSave, readArchive, MAX_SAVE_BYTES, type Save } from '../../shared/rpg/save.js'

export class RpgStore {
  private db?: IDBDatabase
  private state: Save = blankSave(localId())

  async open(persist: boolean) {
    if (!persist || !globalThis.indexedDB) return this.state
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('abyss-rpg', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('archives')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
      r.onblocked = () => reject(new Error('Açık bir sekme kayıt sürümünü tutuyor.'))
    })
    this.db = db
    return this.transact(() => undefined, true)
  }

  change(update: (draft: Save) => void) { return this.transact(update) }

  private async transact(update: (draft: Save) => void, verify = false): Promise<Save> {
    if (!this.db) {
      const draft = structuredClone(this.state)
      update(draft)
      return this.state = draft
    }
    return new Promise((resolve, reject) => {
      const tx = this.db!.transaction('archives', 'readwrite')
      const store = tx.objectStore('archives')
      const current = store.get('current'), previous = store.get('previous')
      let written: Save
      let error: unknown
      previous.onsuccess = () => {
        try {
          const read = (value: unknown) => {
            const save = decodeSave(value)
            if (verify && save?.runs.some(run => {
              const layout = generateDungeon(run.seed,run.options)
              return layout.version !== run.generator || layout.checksum !== run.checksum
            })) return
            return save
          }
          const valid = read(current.result) ?? read(previous.result) ?? this.state
          written = structuredClone(valid)
          update(written)
          if (new TextEncoder().encode(JSON.stringify(written)).length > MAX_SAVE_BYTES) throw new Error('Kayıt boyutu aşıldı.')
          store.put(valid, 'previous')
          store.put(written, 'current')
        } catch (cause) { error = cause; tx.abort() }
      }
      tx.oncomplete = () => { this.state = written; resolve(written) }
      tx.onabort = tx.onerror = () => reject(error ?? tx.error ?? new Error('Kayıt tamamlanamadı.'))
    })
  }

  async import(text: string) {
    const save = readArchive(text)
    if (!save) throw new Error('Bu kayıt dosyası geçersiz.')
    return this.change(draft => {
      for (const key of Object.keys(draft)) delete draft[key as keyof Save]
      Object.assign(draft, save)
    })
  }

  close() { this.db?.close() }
}
