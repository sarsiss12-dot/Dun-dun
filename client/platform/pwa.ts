import { VERSION } from '../../shared/configuration/version.js'

interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export class BrowserPresentation {
  private installPrompt?: InstallEvent
  private readonly abort = new AbortController()
  private timer?: number
  private fullscreenPending = false
  constructor(private root: HTMLElement, private say: (value: string) => void, private onFullscreen: (value: boolean) => void) {
    const { signal } = this.abort
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault()
      this.installPrompt = event as InstallEvent
    }, { signal })
    window.addEventListener('appinstalled', () => { this.installPrompt = undefined; say('Abyss kuruldu.') }, { signal })
    document.addEventListener('fullscreenchange', () => {
      this.onFullscreen(Boolean(document.fullscreenElement))
      if (!document.fullscreenElement) screen.orientation?.unlock?.()
    }, { signal })
    window.addEventListener('offline', () => say('Çevrimdışı · Co-op için bağlantı gerekli.'), { signal })
    if (import.meta.env.PROD && isSecureContext && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js?v=' + encodeURIComponent(VERSION)).catch(() => {})
      const versionCheck = async () => {
        if (document.hidden || !navigator.onLine) return
        try {
          const response = await fetch('/health', { cache: 'no-store', signal })
          if (response.ok && (await response.json()).version !== VERSION) say('Yeni sürüm hazır. Oturumdan ayrıldıktan sonra sayfayı yenileyebilirsin.')
        } catch { /* Temporary disconnection is handled by the room connection. */ }
      }
      this.timer = window.setInterval(() => void versionCheck(), 45_000)
    }
  }
  async fullscreen() {
    if (this.fullscreenPending) return
    this.fullscreenPending = true
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return }
      if (!this.root.requestFullscreen) { this.say('Bu tarayıcı tam ekran API’sini desteklemiyor.'); return }
      const focus = document.activeElement
      await this.root.requestFullscreen()
      // Fullscreen promotes the app above dialogs already in the browser's top layer.
      // Reopening those same elements restores their order without rebuilding panel content.
      for (const dialog of this.root.querySelectorAll<HTMLDialogElement>('dialog:modal')) {
        dialog.close(dialog.returnValue)
        dialog.showModal()
      }
      if (focus instanceof HTMLElement && this.root.contains(focus)) focus.focus({ preventScroll: true })
      if (matchMedia('(pointer:coarse)').matches) {
        const orientation = screen.orientation as ScreenOrientation & { lock?: (kind: string) => Promise<void> }
        try { await orientation?.lock?.('landscape') }
        catch { if (matchMedia('(orientation:portrait)').matches) this.say('Oynamak için cihazı yatay çevir.') }
      }
    } catch { this.say('Tarayıcı tam ekran isteğini engelledi.') }
    finally { this.fullscreenPending = false }
  }
  async install() {
    const prompt = this.installPrompt
    if (!prompt) {
      this.say(matchMedia('(display-mode: standalone)').matches ? 'Abyss kurulu uygulama olarak çalışıyor.' :
        'Kurulum için tarayıcı menüsündeki “Uygulamayı yükle” veya “Ana ekrana ekle” seçeneğini kontrol et.')
      return
    }
    this.installPrompt = undefined
    try { await prompt.prompt(); if ((await prompt.userChoice).outcome === 'accepted') this.say('Kurulum kabul edildi.') }
    catch { this.say('Tarayıcı kurulum penceresini açamadı.') }
  }
  dispose() { this.abort.abort(); window.clearInterval(this.timer) }
}
