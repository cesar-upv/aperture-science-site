import { useRef, useState } from "react"
import { Icon, SectionLabel } from "./ui"
import { playSound } from "../utils/sound"
import portalGun from "../assets/portal-gun-polished.webp"
import LabStage, { type StageProjection } from "./LabStage"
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
    className: "spot-emitter",
  },
  {
    label: "Carcasa",
    detail:
      "La carcasa blanca y el mecanismo expuesto distinguen al dispositivo.",
    className: "spot-shell",
  },
  {
    label: "Manipulación",
    detail:
      "Permite sostener y desplazar objetos cercanos durante las pruebas.",
    className: "spot-claw",
  },
]
const fallbackSpots = [[30, 35], [76, 23], [62, 57]] as const
export default function Product() {
  const [mode, setMode] = useState<"blue" | "orange">("blue")
  const [spot, setSpot] = useState(0)
  const view=useRef<HTMLDivElement>(null)
  const reading=useRef<HTMLOutputElement>(null)
  const line=useRef<SVGPathElement>(null)
  function calloutPath(x: number, y: number) {
    const dir = x > 68 ? -1 : 1
    return `M${x} ${y} l${dir * 8} -9 h${dir * 14} m${-dir * 2} -2 v4`
  }
  function paintProjection({ spots, az, el }: StageProjection) {
    if (!view.current) return
    // Quantise: sub-pixel jitter would rewrite the custom properties every
    // frame and the hotspot buttons would never settle enough to be clicked.
    const round = (value: number) => Math.round(value * 10) / 10
    const clamped = spots.map((point) => ({
      x: round(Math.min(91, Math.max(9, point.x))),
      y: round(Math.min(70, Math.max(15, point.y))),
    }))
    clamped.forEach((point, index) => {
      view.current!.style.setProperty(`--spot-${index}-x`, `${point.x}%`)
      view.current!.style.setProperty(`--spot-${index}-y`, `${point.y}%`)
    })
    const point = clamped[spot]
    if (point) line.current?.setAttribute("d", calloutPath(point.x, point.y))
    if (reading.current) reading.current.value = `AZ ${Math.round(az)}° / EL ${Math.round(el)}°`
  }
  const coords=fallbackSpots[spot]
  return (
    <section
      className="product section-space"
      id="portal-gun"
      aria-labelledby="product-title"
    >
      <div className="wrap">
        <SectionLabel number="01">
          TECNOLOGÍA QUE CAMBIA LAS REGLAS
        </SectionLabel>
        <div className="section-heading">
          <h2 id="product-title">
            Un dispositivo.
            <br />
            <span className="muted-heading">Infinitos caminos.</span>
          </h2>
          <p>
            El Dispositivo Portátil de Portales de Aperture Science, o <strong>Portal Gun.</strong>
          </p>
        </div>
        <div className="product-layout">
          <div ref={view} className={`product-view mode-${mode}`}>
            <div className="product-view-top">
              <span className="mono">ASHPD / EXPLORADOR DE PRODUCTO</span>
              <span className="mono">01—03</span>
            </div>
            <span className="product-watermark" aria-hidden="true">
              ASHPD
            </span>
            <div className="product-ring" />
            <LabStage kind="explorer" mode={mode} hotspot={spot} onProjection={paintProjection} />
            <span className="product-drag-hint" aria-hidden="true">
              Arrastra para girar
            </span>
            <div className="product-device">
              <i key={mode} className="volume-scan" aria-hidden="true" />
              <img
                src={portalGun}
                alt="Portal Gun; selecciona los puntos para explorar sus componentes"
                width="779"
                height="589"
                loading="lazy"
              />
            </div>
            <svg className="dimension-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path key={spot} ref={line} pathLength="1" d={calloutPath(coords[0], coords[1])} />
            </svg>
            {hotspots.map((item, i) => (
                <button
                  key={item.label}
                  className={`hotspot ${item.className} ${
                    spot === i ? "selected" : ""
                  }`}
                  style={{ left: `var(--spot-${i}-x, ${fallbackSpots[i][0]}%)`, top: `var(--spot-${i}-y, ${fallbackSpots[i][1]}%)` }}
                  onClick={() => {setSpot(i);playSound("chamber")}}
                  aria-label={`Explorar ${item.label}`}
                  aria-pressed={spot === i}
                >
                  +
                </button>
              ))}
            <div className="product-hotspot-info" aria-live="polite">
              <span className="mono">
                0{spot + 1} / {hotspots[spot].label.toUpperCase()}
              </span>
              <p>{hotspots[spot].detail}</p>
              <output ref={reading} className="orbit-reading mono" aria-hidden="true">AZ 0° / EL 0°</output>
            </div>
            <div className="mode-selector">
              <span className="mono">COLOR DEL PORTAL</span>
              <div role="group" aria-label="Color de iluminación">
                <button
                  aria-pressed={mode === "blue"}
                  onClick={() => setMode("blue")}
                >
                  <i className="swatch swatch-blue" />
                  Azul
                </button>
                <button
                  aria-pressed={mode === "orange"}
                  onClick={() => setMode("orange")}
                >
                  <i className="swatch swatch-orange" />
                  Naranja
                </button>
              </div>
            </div>
          </div>
          <div className="product-details">
            {productFeatures.map((feature, i) => (
              <article className="feature-row" key={feature.title}>
                <div className="feature-icon">
                  <Icon name={feature.icon} />
                </div>
                <div>
                  <span className="mono feature-index">
                    CAPACIDAD / 0{i + 1}
                  </span>
                  <h3>{feature.title}</h3>
                  <p>{feature.copy}</p>
                </div>
              </article>
            ))}
            <p className="product-note mono">
              TECNOLOGÍA DE PORTALES DE APERTURE SCIENCE.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
