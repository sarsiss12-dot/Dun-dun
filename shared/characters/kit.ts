export const ROOT_KITS = ['farmer', 'drifter', 'student'] as const
export type RootKit = typeof ROOT_KITS[number]
export type Kit = RootKit | 'armor'
export function isRootKit(value: unknown): value is RootKit {
  return value === 'farmer' || value === 'drifter' || value === 'student'
}
