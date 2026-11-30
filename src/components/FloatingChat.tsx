import { useEffect, useState } from "react"
import CareChat from "./CareChat"
import atlasAvatar from "../assets/atlas-avatar.webp"
import LineIcon from "./LineIcon"

export default function FloatingChat() {
  const [open, setOpen] = useState(false)
  const [dismissedBubble, setDismissedBubble] = useState(false)

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === "#chat-atencion") {
        setOpen(true)
        setDismissedBubble(true)
      }
    }
    const openFromEvent = () => {
      setOpen(true)
      setDismissedBubble(true)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    openFromHash()
    window.addEventListener("hashchange", openFromHash)
    window.addEventListener("aperture:open-chat", openFromEvent)
    document.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("hashchange", openFromHash)
      window.removeEventListener("aperture:open-chat", openFromEvent)
      document.removeEventListener("keydown", onKey)
    }
  }, [])

  return (
    <div className="floating-support">
      {open && (
        <div
          className="floating-chat-popover"
          role="dialog"
          aria-label="Asistente de soporte Aperture Science"
        >
          <CareChat onClose={() => setOpen(false)} />
        </div>
      )}

      {!open && !dismissedBubble && (
        <div className="floating-prompt">
          <button
            type="button"
            className="floating-prompt-body"
            onClick={() => {
              setOpen(true)
              setDismissedBubble(true)
            }}
          >
            <strong>¿Necesitas ayuda?</strong>
            <span>Estamos para ayudarte.</span>
          </button>
          <button
            type="button"
            className="floating-prompt-close"
            aria-label="Ocultar aviso de ayuda"
            onClick={() => setDismissedBubble(true)}
          >
            ×
          </button>
        </div>
      )}

      <button
        type="button"
        className={`floating-launcher${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-label={open ? "Cerrar chat de soporte" : "Abrir chat de soporte"}
        onClick={() => {
          setOpen((prev) => !prev)
          setDismissedBubble(true)
        }}
      >
        {open ? (
          <LineIcon name="close" size={22} />
        ) : (
          <img src={atlasAvatar} alt="" className="floating-avatar" />
        )}
      </button>
    </div>
  )
}
