import { useState, useEffect, useRef } from "react"
import { Arrow, SectionLabel } from "./ui"
import { dismissDialog } from "../utils/dialog-motion"
import { canAnimate, imageTransfer } from "../utils/gallery-motion"
import { cardTilt } from "../utils/card-tilt"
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
    tag: "01 / EXPERIMENTACIÓN",
    description:
      "Cada superficie abre un nuevo recorrido.",
    alt: "Cámara de Portal 2 con paneles blancos, vegetación y señalización de salida",
  },
  {
    image: architecture,
    small: architectureSmall,
    title: "Ingeniería en movimiento",
    tag: "02 / INFRAESTRUCTURA",
    description:
      "Paneles y mecanismos transforman las cámaras de prueba.",
    alt: "Paneles mecánicos y pasarelas en las instalaciones de Portal 2",
  },
  {
    image: repulsion,
    small: repulsionSmall,
    title: "Ciencia aplicada",
    tag: "03 / INVESTIGACIÓN",
    description:
      "Materiales experimentales para nuevas pruebas.",
    alt: "Gel de repulsión azul en una cámara de pruebas de Portal 2",
  },
]
export default function Facilities() {
  const [selected, setSelected] = useState<number | null>(null)
  const thumbnail=useRef<HTMLImageElement|null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const direction = useRef(0)
  useEffect(() => {
    const node = dialog.current
    if (selected === null) { node?.close(); return }
    const image = node?.querySelector<HTMLElement>(".dialog-content > img") ?? null
    if (!node?.open) {
      node?.showModal()
      imageTransfer(image, thumbnail.current?.getBoundingClientRect())
    } else if (direction.current && canAnimate()) {
      // Already open: cross-fade to the next facility instead of closing and
      // reopening the dialog.
      image?.animate(
        [
          { opacity: 0, transform: `translateX(${direction.current * 24}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(.2,.75,.25,1)" },
      )
    }
    direction.current = 0
  }, [selected])
  function step(delta: number) {
    if (selected === null) return
    const next = (selected + delta + facilities.length) % facilities.length
    direction.current = delta
    // Retarget the closing flight at the card the reader actually ends on.
    thumbnail.current = document.querySelector<HTMLImageElement>(
      `.facility-card.facility-${next} img`,
    )
    setSelected(next)
  }
  const dismiss = () => {
    imageTransfer(
      dialog.current?.querySelector<HTMLElement>(".dialog-content > img") ?? null,
      thumbnail.current?.getBoundingClientRect(),
      true,
    )
    dismissDialog(dialog.current, () => setSelected(null))
  }
  return (
    <section
      className="facilities section-space"
      id="instalaciones"
      aria-labelledby="facilities-title"
    >
      <div className="wrap">
        <SectionLabel number="06">
          BIENVENIDO AL CENTRO DE ENRIQUECIMIENTO
        </SectionLabel>
        <div className="section-heading">
          <h2 id="facilities-title">
            Aquí probamos
            <br />
            <span className="muted-heading">el mañana.</span>
          </h2>
          <p>
            Explora nuestro centro de pruebas.
          </p>
        </div>
        <div className="facilities-grid">
          {facilities.map((facility, i) => (
            <button
              {...cardTilt}
              key={facility.title}
              className={`facility-card facility-${i}`}
              onClick={event => { thumbnail.current=event.currentTarget.querySelector("img");setSelected(i) }}
              aria-label={`Ampliar imagen: ${facility.title}`}
            >
              <img
                src={facility.image}
                srcSet={`${facility.small} 800w, ${facility.image} 1920w`}
                sizes={i === 0 ? "(max-width: 700px) 95vw, 66vw" : "(max-width: 700px) 90vw, 33vw"}
                alt={facility.alt}
                loading="lazy"
                width="1920"
                height="1080"
              />
              <span className="facility-top mono">
                {facility.tag}
                <span className="facility-expand">
                  <Arrow diagonal />
                </span>
              </span>
              <span className="facility-copy">
                <strong>{facility.title}</strong>
                <span>{facility.description}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="facility-caption mono">
          <span>ARCHIVO VISUAL / CAPTURAS OFICIALES DE PORTAL 2</span>
          <span>IMÁGENES © VALVE</span>
        </div>
        <dialog
          ref={dialog}
          className="image-dialog"
          onCancel={event => { event.preventDefault(); dismiss() }}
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
                <span className="mono">PORTAL 2 / © VALVE</span>
              </div>
              <div className="dialog-nav">
                <button type="button" onClick={() => step(-1)}>
                  ← Anterior
                </button>
                <span className="mono" aria-hidden="true">
                  0{selected + 1} / 0{facilities.length}
                </span>
                <button type="button" onClick={() => step(1)}>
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
