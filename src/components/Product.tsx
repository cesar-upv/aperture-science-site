import { useState } from "react"
import { Arrow, Icon } from "./ui"
import { playSound } from "../utils/sound"
import portalGun from "../assets/portal-gun-polished.webp"

const productFeatures = [
  {
    title: "Dos puntos. Un mismo espacio.",
    copy: "Abre portales azul y naranja para conectar dos lugares en ambas direcciones.",
    icon: "portals" as const,
  },
  {
    title: "Piensa fuera del recorrido.",
    copy: "Convierte paredes en accesos y caídas en nuevas trayectorias.",
    icon: "arrow" as const,
  },
  {
    title: "Todo un laboratorio en tus manos.",
    copy: "Coloca portales en superficies compatibles y mueve objetos para resolver pruebas.",
    icon: "cube" as const,
  },
]

const hotspots = [
  {
    label: "Emisor",
    detail: "Proyecta el portal seleccionado sobre una superficie compatible.",
    x: 28,
    y: 44,
  },
  {
    label: "Carcasa",
    detail: "La carcasa blanca y el mecanismo expuesto distinguen al dispositivo.",
    x: 73,
    y: 28,
  },
  {
    label: "Manipulación",
    detail: "Permite sostener y desplazar objetos cercanos durante las pruebas.",
    x: 56,
    y: 72,
  },
]

export default function Product() {
  const [mode, setMode] = useState<"blue" | "orange">("blue")
  const [spot, setSpot] = useState(0)

  return (
    <section
      className="section section-white"
      id="portal-gun"
      aria-labelledby="product-title"
    >
      <div className="wrap">
        <div className="section-header">
          <h2 id="product-title">Un dispositivo. Infinitos caminos.</h2>
          <p>
            El Dispositivo Portátil de Portales de Aperture Science, o{" "}
            <strong>Portal Gun.</strong>
          </p>
        </div>

        <div className="product-grid">
          <div className={`product-stage mode-${mode}`}>
            <div className="product-canvas">
              <img
                src={portalGun}
                alt="Portal Gun; selecciona los puntos para explorar sus componentes"
                width="779"
                height="589"
                loading="lazy"
              />
              {hotspots.map((item, i) => (
                <button
                  key={item.label}
                  type="button"
                  className={`hotspot${spot === i ? " selected" : ""}`}
                  style={{ left: `${item.x}%`, top: `${item.y}%` }}
                  onClick={() => {
                    setSpot(i)
                    playSound("chamber")
                  }}
                  aria-label={`Explorar ${item.label}`}
                  aria-pressed={spot === i}
                >
                  +
                </button>
              ))}
            </div>

            <div className="product-stage-bar">
              <div className="product-hotspot-info" aria-live="polite">
                <span className="product-hotspot-title">
                  {hotspots[spot].label}
                </span>
                <p>{hotspots[spot].detail}</p>
              </div>

              <div
                className="segmented"
                role="group"
                aria-label="Color de iluminación"
              >
                <button
                  type="button"
                  aria-pressed={mode === "blue"}
                  onClick={() => {
                    setMode("blue")
                    playSound("portal")
                  }}
                >
                  <i className="swatch swatch-blue" aria-hidden="true" />
                  Azul
                </button>
                <button
                  type="button"
                  aria-pressed={mode === "orange"}
                  onClick={() => {
                    setMode("orange")
                    playSound("portal")
                  }}
                >
                  <i className="swatch swatch-orange" aria-hidden="true" />
                  Naranja
                </button>
              </div>
            </div>
          </div>

          <div className="product-features">
            {productFeatures.map((feature) => (
              <article className="feature-item" key={feature.title}>
                <div className="feature-icon">
                  <Icon name={feature.icon} />
                </div>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </div>
              </article>
            ))}

            <div className="product-cta-row">
              <a className="button button-blue" href="./catalogo.html#ashpd">
                Ver en el catálogo <Arrow diagonal />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
