export type Profile = 'low' | 'medium' | 'high' | 'ultra'
export interface Quality {
  resolution: number; fps: number; shadow: number; lights: number; detail: number; decor: boolean
  particles: number; blood: number; decals: number; bloom: boolean; fog: boolean; shake: boolean
}
export const QUALITY: Record<Profile, Quality> = {
  low: { resolution: .64, fps: 30, shadow: 0, lights: 2, detail: 0, decor: false, particles: 28, blood: .3, decals: 8, bloom: false, fog: true, shake: false },
  medium: { resolution: .86, fps: 60, shadow: 512, lights: 4, detail: 1, decor: true, particles: 56, blood: .7, decals: 16, bloom: false, fog: true, shake: true },
  high: { resolution: 1, fps: 60, shadow: 1024, lights: 6, detail: 1, decor: true, particles: 88, blood: 1, decals: 24, bloom: true, fog: true, shake: true },
  ultra: { resolution: 1.25, fps: 60, shadow: 2048, lights: 9, detail: 1, decor: true, particles: 128, blood: 1, decals: 36, bloom: true, fog: true, shake: true }
}
