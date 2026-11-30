import { useEffect, useRef, useState } from "react"
import { dismissDialog } from "../utils/dialog-motion"
import chamber from "../assets/test-chamber.webp"
import architecture from "../assets/architecture.webp"
import repulsion from "../assets/repulsion.webp"
import chamberSmall from "../assets/test-chamber-small.webp"
import architectureSmall from "../assets/architecture-small.webp"
import repulsionSmall from "../assets/repulsion-small.webp"

const facilities = [
  {
    image: chamber,
    small: chamberSmall,
    title: "Cámaras de pruebas",
    description: "Cada superficie abre un nuevo recorrido.",
    alt: "Cámara de Portal 2 con paneles blancos, vegetación y señalización de salida",
  },
  {
    image: architecture,
    small: architectureSmall,
    title: "Ingeniería en movimiento",
    description: "Paneles y mecanismos transforman las cámaras de prueba.",
    alt: "Paneles mecánicos y pasarelas en las instalaciones de Portal 2",
  },
  {
    image: repulsion,
    small: repulsionSmall,
    title: "Ciencia aplicada",
    description: "Materiales experimentales para nuevas pruebas.",
    alt: "Gel de repulsión azul en una cámara de pruebas de Portal 2",
  },
]

export default function Facilities() {
  const [selected, setSelected] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const node = dialog.current
    if (selected === null) {
      node?.close()
      return
    }
    if (!node?.open) node?.showModal()
  }, [selected])

  function step(delta: number) {
    if (selected === null) return
    setSelected((selected + delta + facilities.length) % facilities.length)
  }

  const dismiss = () => dismissDialog(dialog.current, () => setSelected(null))

  return (
    <section
      className="section section-silver"
      id="instalaciones"
      aria-labelledby="facilities-title"
    >
      <div className="wrap">
        <div className="section-header">
          <h2 id="facilities-title">Aquí probamos el mañana.</h2>
          <p>Explora nuestro centro de pruebas.</p>
        </div>

        <div className="facilities-grid">
          {facilities.map((facility, i) => (
            <button
              type="button"
              key={facility.title}
              className={`facility-card facility-${i}`}
              onClick={() => setSelected(i)}
              aria-label={`Ampliar imagen: ${facility.title}`}
            >
              <img
                src={facility.image}
                srcSet={`${facility.small} 800w, ${facility.image} 1920w`}
                sizes={i === 0 ? "(max-width: 820px) 100vw, 60vw" : "(max-width: 820px) 100vw, 40vw"}
                alt={facility.alt}
                loading="lazy"
                width="1920"
                height="1080"
              />
              <span className="facility-scrim" aria-hidden="true" />
              <span className="facility-copy">
                <strong>{facility.title}</strong>
                <span>{facility.description}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="facility-caption">
          <span>Archivo visual · Capturas oficiales de Portal 2</span>
          <span>Imágenes © Valve</span>
        </div>

        <dialog
          ref={dialog}
          className="image-dialog"
          onCancel={(event) => {
            event.preventDefault()
            dismiss()
          }}
          onClose={() => setSelected(null)}
          onClick={(event) => {
            if (event.target === dialog.current) dismiss()
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
            event.preventDefault()
            step(event.key === "ArrowRight" ? 1 : -1)
          }}
          aria-labelledby="dialog-title"
        >
          {selected !== null && (
            <div className="dialog-content">
              <button
                type="button"
                className="dialog-close"
                onClick={dismiss}
                aria-label="Cerrar imagen"
              >
                ×
              </button>
              <img
                src={facilities[selected].image}
                alt={facilities[selected].alt}
              />
              <div className="dialog-caption">
                <h3 id="dialog-title">{facilities[selected].title}</h3>
                <p>{facilities[selected].description}</p>
              </div>
              <div className="dialog-nav">
                <button
                  type="button"
                  className="button button-dark-outline button-small"
                  onClick={() => step(-1)}
                >
                  ← Anterior
                </button>
                <span className="tabular" aria-hidden="true">
                  {selected + 1} / {facilities.length}
                </span>
                <button
                  type="button"
                  className="button button-dark-outline button-small"
                  onClick={() => step(1)}
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}
        </dialog>
      </div>
    </section>
  )
}
