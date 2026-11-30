import { useState } from "react"
import FacilityFlight from "./FacilityFlight"
import { facilityLocations } from "../../data/facility-locations"
import { useShop } from "../../store/ShopContext"

const cleanReference = (value: string) =>
  value.replace(/\s*\(ubicación ficticia\)/i, "")

export default function FacilityMap() {
  const { notify } = useShop()
  const [selected, setSelected] = useState<string>("recepcion")
  const [view, setView] = useState<"surface" | "floor">("surface")
  const [route, setRoute] = useState(false)
  const [copyStatus, setCopyStatus] = useState("")
  const location = facilityLocations.find((item) => item.id === selected)!
  const point = location[view]
  const referenceText = cleanReference(location.reference)

  function select(id: string) {
    setSelected(id)
    setCopyStatus("")
  }

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(referenceText)
      setCopyStatus("Referencia copiada.")
      notify("Referencia de ubicación copiada.")
    } catch {
      setCopyStatus(
        "No se pudo copiar automáticamente. Puedes seleccionar la referencia y copiarla.",
      )
    }
  }

  return (
    <section className="post-map" aria-label="Mapa del Centro de Enriquecimiento">
      <div className="post-map-switch" role="group" aria-label="Vista del mapa">
        <button
          type="button"
          className="post-chip"
          aria-pressed={view === "surface"}
          onClick={() => setView("surface")}
        >
          Superficie / Cómo llegar
        </button>
        <button
          type="button"
          className="post-chip"
          aria-pressed={view === "floor"}
          onClick={() => setView("floor")}
        >
          Plano / Recolección
        </button>
      </div>
      <svg
        className="post-map-svg"
        viewBox="0 0 600 350"
        role="group"
        aria-label={
          view === "surface"
            ? "Vista de superficie: acceso norte y edificios"
            : "Plano de instalaciones: recepción, despacho y laboratorio"
        }
      >
        <defs>
          <pattern
            id="post-map-grid"
            width="25"
            height="25"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M25 0H0V25"
              fill="none"
              stroke="#c9d8dc"
              strokeWidth=".6"
            />
          </pattern>
        </defs>
        <rect width="600" height="350" fill="#eaf0f3" />
        <rect width="600" height="350" fill="url(#post-map-grid)" />
        {view === "surface" ? (
          <g aria-hidden="true">
            <path
              d="M0 290H600M100 350V180H510"
              fill="none"
              stroke="#d0dcdf"
              strokeWidth="35"
            />
            <path
              d="M0 290H600M100 350V180H510"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeDasharray="8 8"
            />
            <rect
              x="105"
              y="195"
              width="130"
              height="85"
              fill="#f7f8f5"
              stroke="#83999f"
            />
            <rect
              x="300"
              y="174"
              width="180"
              height="94"
              fill="#d6e1e8"
              stroke="#83999f"
            />
            <rect
              x="290"
              y="42"
              width="200"
              height="100"
              fill="#d6e1e8"
              stroke="#83999f"
            />
            <path
              d="M40 70q40-60 80 0q40-60 80 0"
              fill="none"
              stroke="#a2b9ad"
              strokeWidth="18"
            />
            <text x="24" y="326">
              ACCESO NORTE
            </text>
            <text x="25" y="130">
              CENTRO DE ENRIQUECIMIENTO
            </text>
          </g>
        ) : (
          <g aria-hidden="true">
            <rect
              x="68"
              y="37"
              width="465"
              height="250"
              fill="#f7f8f5"
              stroke="#83999f"
              strokeWidth="2"
            />
            <path
              d="M68 160H533M270 160V287M310 37V160"
              stroke="#83999f"
              strokeWidth="2"
            />
            <path
              d="M0 315H169V260M169 175H420M385 175V100"
              stroke="#c6d8df"
              strokeWidth="24"
              fill="none"
            />
            <text x="92" y="100">
              CONTROL DE ACCESO
            </text>
            <text x="330" y="118">
              CÁMARAS DE PRUEBA
            </text>
            <text x="87" y="326">
              ACCESO DE VISITANTES
            </text>
          </g>
        )}
        {route && <FacilityFlight x={point[0] * 6} y={point[1] * 3.5} />}
        {facilityLocations.map((item) => {
          const [x, y] = item[view]
          const active = item.id === selected
          return (
            <g
              key={item.id}
              className="post-map-pin"
              transform={`translate(${x * 6},${y * 3.5})`}
              role="button"
              tabIndex={0}
              aria-label={`Ver ${item.name}`}
              aria-pressed={active}
              onClick={() => select(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  select(item.id)
                }
              }}
            >
              <title>{item.name}</title>
              {active && (
                <circle
                  className="map-radar"
                  r="22"
                  fill="none"
                  stroke="var(--orange)"
                  strokeWidth="2"
                  aria-hidden="true"
                />
              )}
              <circle
                r="22"
                fill={active ? "var(--orange)" : "var(--blue)"}
                stroke="white"
                strokeWidth="3"
              />
              <path
                d="M0 9s-8-7-8-12a8 8 0 0 1 16 0c0 5-8 12-8 12Z"
                fill="none"
                stroke="white"
                strokeWidth="2"
              />
              <circle cy="-3" r="2" fill="white" />
              <text textAnchor="middle" y="43">
                {item.short}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="post-map-points" role="group" aria-label="Puntos de atención">
        {facilityLocations.map((item) => (
          <button
            type="button"
            className="post-chip"
            key={item.id}
            aria-pressed={item.id === selected}
            onClick={() => select(item.id)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <article key={selected} className="post-location-card" aria-live="polite">
        <h3 className="post-subtitle">{location.name}</h3>
        <dl>
          <div>
            <dt>Horario</dt>
            <dd>{location.hours}</dd>
          </div>
          <div>
            <dt>Referencia de dirección</dt>
            <dd>{referenceText}</dd>
          </div>
          <div>
            <dt>Instrucciones</dt>
            <dd>{location.instructions}</dd>
          </div>
        </dl>
      </article>
      <div className="post-actions">
        <button
          type="button"
          className="shop-secondary"
          onClick={copyReference}
        >
          Copiar referencia
        </button>
        <button
          type="button"
          className="shop-text-button"
          aria-pressed={route}
          onClick={() => setRoute((previous) => !previous)}
        >
          {route ? "Ocultar ruta de acceso" : "Ver ruta de acceso"}
        </button>
      </div>
      {copyStatus && (
        <p role="status" className="shop-help">
          {copyStatus}
        </p>
      )}
    </section>
  )
}
