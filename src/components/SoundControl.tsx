import { useEffect, useState } from "react"
import {
  playSound,
  readSoundPreference,
  setSoundEnabled,
  soundKey,
  unlockSound,
} from "../utils/sound"

const controls = "button:not(:disabled), a[href], [role=tab], summary"
const choice =
  ".catalog-filters, .post-map-switch, .post-map-points, .store-policies .post-demos, [role=tablist], .segmented"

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
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key === soundKey) sync()
    }
    const click = (event: MouseEvent) => {
      const button = control(event.target)
      if (
        !button ||
        button.closest(
          ".sound-control, .shop-add-control, .shop-coupon, .shop-checkout button[type=submit]",
        )
      ) {
        return
      }
      playSound(button.closest(choice) ? "tick" : "press")
    }
    window.addEventListener("storage", storage)
    document.addEventListener("pointerdown", unlockSound, true)
    document.addEventListener("keydown", unlockSound, true)
    document.addEventListener("click", click, true)
    return () => {
      window.removeEventListener("storage", storage)
      document.removeEventListener("pointerdown", unlockSound, true)
      document.removeEventListener("keydown", unlockSound, true)
      document.removeEventListener("click", click, true)
    }
  }, [])

  function toggle() {
    setSoundEnabled(!enabled, true)
    setEnabled(!enabled)
    if (!enabled) {
      unlockSound()
      playSound("press")
    }
  }

  return (
    <button
      className="sound-toggle sound-control"
      type="button"
      aria-label="Sonido de la interfaz"
      title={enabled ? "Silenciar interfaz" : "Activar sonido de la interfaz"}
      aria-pressed={enabled}
      onClick={toggle}
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        {enabled ? (
          <path d="M15 8a6 6 0 0 1 0 8m2.8-11a10 10 0 0 1 0 14" />
        ) : (
          <path d="m16 10 4 4m0-4-4 4" />
        )}
      </svg>
    </button>
  )
}
