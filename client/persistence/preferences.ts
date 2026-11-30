import { isRootKit, type RootKit } from '../../shared/characters/kit.js'
import { CAMERA_DEFAULTS } from '../camera/settings.js'
import { normalizeHud, type HudLayout } from '../ui/hud-layout.js'
import type { Style } from '../assets/materials.js'
import { QUALITY, type Profile, type Quality } from '../rendering/quality.js'

type typeofCameraDefaults = typeof CAMERA_DEFAULTS
export interface Preferences extends typeofCameraDefaults {
  version: 5; rootKit: RootKit; adaptiveResolution: boolean; separateHud: boolean; fpsHud: HudLayout; hud: HudLayout; brightness: number; vibration: boolean; style: Style; profile: Profile; quality: Quality; cameraDistance: number; sensitivity: number; sound: boolean; masterVolume:number; musicVolume:number; ambientVolume:number; effectsVolume:number; uiVolume:number
}
export function defaults(mobile: boolean): Preferences {
  const profile = mobile ? 'low' : 'medium'
  return { ...CAMERA_DEFAULTS, version: 5, rootKit: 'farmer', adaptiveResolution: true, separateHud: false, fpsHud: normalizeHud(), hud: normalizeHud(), brightness: 1.25, vibration: false, style: 'B', profile, quality: { ...QUALITY[profile] }, cameraDistance: 3.1, sensitivity: 1, sound:true, masterVolume:1, musicVolume:.5, ambientVolume:1, effectsVolume:1, uiVolume:.5 }
}
function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('dun-abyss', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('preferences')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function loadPreferences(fallback: Preferences): Promise<Preferences> {
  try {
    const db = await open()
    try {
      return await new Promise<Preferences>((resolve, reject) => {
        const request = db.transaction('preferences').objectStore('preferences').get('current')
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const data = request.result
          if (!data || ![1, 2, 3, 4, 5].includes(data.version) || !Object.hasOwn(QUALITY, data.profile) || !['A', 'B', 'C'].includes(data.style)) {
            resolve(fallback); return
          }
          resolve({ ...fallback, ...data, ...Object.fromEntries(['masterVolume','musicVolume','ambientVolume','effectsVolume','uiVolume'].filter(key=>![0,.25,.5,.75,1].includes(data[key])).map(key=>[key,fallback[key as keyof Preferences]])), version: 5, rootKit: isRootKit(data.rootKit) ? data.rootKit : 'farmer', style: 'B', hud: normalizeHud({ ...data.hud, joystickMode: data.version<5?'fixed':data.hud?.joystickMode }), fpsHud: normalizeHud({ ...data.fpsHud, joystickMode: data.version<5?'fixed':data.fpsHud?.joystickMode }), quality: { ...QUALITY[data.profile as Profile], ...data.quality } })
        }
      })
    } finally { db.close() }
  } catch { return fallback }
}
export async function savePreferences(value: Preferences) {
  try {
    const db = await open()
    const tx = db.transaction('preferences', 'readwrite')
    tx.oncomplete = tx.onabort = () => db.close()
    tx.objectStore('preferences').put({ ...value, style: 'B' }, 'current')
  } catch { /* Browser storage can be disabled. Settings still work in memory. */ }
}
