export type CameraMode = 'tps' | 'fps'
export const CAMERA_DEFAULTS = {
  fpsFov: 70, tpsFov: 57, shoulderOffset: .43, fpsSensitivity: 1, invertX: false, invertY: false,
  headBob: .45, fpsSway: .35, shakeIntensity: .5, motion:.35, smoothing: 1, cameraMode: 'tps' as CameraMode, cameraKey: 'KeyV'
}
export const CAMERA_KEYS = ['KeyV', 'KeyB', 'KeyT', 'KeyX'] as const
export function cameraBlend(value: number, target: CameraMode, seconds: number) {
  const delta = Math.max(0, seconds) / .22
  return target === 'fps' ? Math.min(1, value + delta) : Math.max(0, value - delta)
}

export const response = (seconds:number,rate:number) => 1-Math.exp(-Math.max(0,seconds)*rate)
