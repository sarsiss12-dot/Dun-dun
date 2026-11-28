export interface OnlineCharacter {
  id: string
  ownerId: string
  profileId?: string
  xp: number
}

export interface OnlineCharacterRepository {
  load(id: string): OnlineCharacter | undefined
  put(character: OnlineCharacter): void
  acquire(id: string, ownerId: string, sessionId: string): boolean
  release(id: string, sessionId: string): void
}

export class MemoryCharacters implements OnlineCharacterRepository {
  private readonly characters = new Map<string, OnlineCharacter>()
  private readonly locks = new Map<string, string>()
  load(id: string) {
    const character = this.characters.get(id)
    return character && { ...character }
  }
  put(character: OnlineCharacter) { this.characters.set(character.id, { ...character }) }
  acquire(id: string, ownerId: string, sessionId: string) {
    if (this.characters.get(id)?.ownerId !== ownerId || this.locks.has(id)) return false
    this.locks.set(id, sessionId)
    return true
  }
  release(id: string, sessionId: string) {
    if (this.locks.get(id) === sessionId) this.locks.delete(id)
  }
}
