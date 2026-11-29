export type CameraMode = 'tps' | 'fps'
export const CAMERA_DEFAULTS = {
  fpsFov: 70, tpsFov: 57, shoulderOffset: .53, fpsSensitivity: 1, invertX: false, invertY: false,
  headBob: .45, fpsSway: .35, shakeIntensity: 1, smoothing: 1, cameraMode: 'tps' as CameraMode, cameraKey: 'KeyV'
}
export const CAMERA_KEYS = ['KeyV', 'KeyB', 'KeyT', 'KeyX'] as const
export function cameraBlend(value: number, target: CameraMode, seconds: number) {
  const delta = Math.max(0, seconds) / .36
  return target === 'fps' ? Math.min(1, value + delta) : Math.max(0, value - delta)
}
