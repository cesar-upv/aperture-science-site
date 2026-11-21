import { useEffect, useState } from "react"
import { playSound, readSoundPreference, setSoundEnabled, soundKey, unlockSound } from "../utils/sound"

const controls = "button:not(:disabled), a[href], [role=tab], summary"
const choice = ".catalog-filters, .post-map-switch, .post-map-points, .store-policies .post-demos, [role=tablist], .mode-selector, .hero-portal-selector"
function control(target: EventTarget | null) {
  return target instanceof Element ? target.closest(controls) : null
}

export default function SoundControl() {
  const [enabled, setEnabled] = useState(readSoundPreference)
  useEffect(() => {
    const sync = () => {
      const saved = readSoundPreference()
      setSoundEnabled(saved)
      setEnabled(saved)
    }
    sync()
    const storage = (event: StorageEvent) => { if (event.key === null || event.key === soundKey) sync() }
    const hover = (event: PointerEvent) => {
      const button = control(event.target)
      if (event.pointerType === "mouse" && button && !button.contains(event.relatedTarget as Node | null)) playSound("tick")
    }
    const click = (event: MouseEvent) => {
      const button = control(event.target)
      if (!button || button.closest(".sound-control, .shop-add-control, .shop-coupon, .shop-checkout button[type=submit]")) return
      playSound(button.closest(choice) ? "tick" : "press")
    }
    window.addEventListener("storage", storage)
    document.addEventListener("pointerdown", unlockSound, true)
    document.addEventListener("keydown", unlockSound, true)
    document.addEventListener("pointerover", hover)
    document.addEventListener("click", click, true)
    return () => {
      window.removeEventListener("storage", storage)
      document.removeEventListener("pointerdown", unlockSound, true)
      document.removeEventListener("keydown", unlockSound, true)
      document.removeEventListener("pointerover", hover)
      document.removeEventListener("click", click, true)
    }
  }, [])
  function toggle() {
    setSoundEnabled(!enabled, true)
    setEnabled(!enabled)
    if (!enabled) { unlockSound(); playSound("press") }
  }
  return <button className="sound-control" type="button" aria-label="Sonido de la interfaz" title={enabled ? "Silenciar interfaz" : "Activar sonido de la interfaz"} aria-pressed={enabled} onClick={toggle}>
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      {enabled ? <g className="sound-waves"><path d="M15 8a6 6 0 0 1 0 8m2.8-11a10 10 0 0 1 0 14" /></g> : <path d="m16 10 4 4m0-4-4 4" />}
    </svg>
  </button>
}
