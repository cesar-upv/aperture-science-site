import { useState } from "react"
import type { TrackingResult } from "../../data/order-tracking"

const nodes = [
  [52, 132],
  [168, 76],
  [294, 108],
  [416, 62],
  [536, 98],
] as const

const routePath =
  "M52 132 C92 132 118 76 168 76 C218 76 244 108 294 108 C344 108 366 62 416 62 C464 62 492 98 536 98"

const fullView = "0 0 588 192"

function focusedViewBox(x: number, y: number) {
  const w = 420
  const h = 138
  const vx = Math.max(0, Math.min(588 - w, x - w / 2))
  const vy = Math.max(0, Math.min(192 - h, y - h / 2))
  return `${vx.toFixed(1)} ${vy.toFixed(1)} ${w} ${h}`
}

export default function DeliveryFlightMap({
  result,
}: {
  result: TrackingResult
}) {
  const [inspected, setInspected] = useState<number | null>(null)
  const { currentStep, status, method } = result
  const active = inspected ?? currentStep
  const progress = Math.round(
    (currentStep / Math.max(1, result.steps.length - 1)) * 100,
  )
  const activeNode = nodes[Math.min(nodes.length - 1, active)]
  const viewBox =
    inspected === null ? fullView : focusedViewBox(activeNode[0], activeNode[1])
  const event = result.events.find(
    (item) => item.title === result.steps[active],
  )
  const accent =
    status === "delayed"
      ? "#ff8528"
      : status === "delivered"
        ? "#4ade80"
        : "#3898ff"

  return (
    <section
      className="delivery-flight"
      data-status={status}
      data-method={method}
      aria-label="Mapa de ruta del pedido"
    >
      <div className="flight-head">
        <strong className="tabular">
          Progreso: {progress}% · {result.steps[currentStep]}
        </strong>
        <div className="flight-head-actions">
          {inspected !== null && (
            <button
              type="button"
              className="flight-btn"
              onClick={() => setInspected(null)}
            >
              Volver a posición actual
            </button>
          )}
          <button
            type="button"
            className="flight-btn"
            onClick={() => setInspected(null)}
          >
            Centrar ruta
          </button>
        </div>
      </div>

      <svg
        className="flight-plot"
        viewBox={viewBox}
        data-flight="parked"
        data-inspected={String(inspected !== null)}
        aria-hidden="true"
      >
        <path
          d={routePath}
          fill="none"
          stroke="rgba(162, 179, 198, 0.25)"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
        <path
          d={`M${nodes[0][0]} ${nodes[0][1]} ${nodes
            .slice(1, currentStep + 1)
            .map(([x, y]) => `L${x} ${y}`)
            .join(" ")}`}
          fill="none"
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {nodes.map(([cx, cy], index) => {
          const done = index <= currentStep || status === "delivered"
          const isCurrent = index === active
          return (
            <g key={index}>
              {isCurrent && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="14"
                  fill="none"
                  stroke={accent}
                  strokeWidth="1.5"
                  opacity="0.6"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isCurrent ? 7 : 5}
                fill={done ? accent : "#1b2736"}
                stroke={done ? "#ffffff" : "#64748b"}
                strokeWidth="2"
              />
            </g>
          )
        })}
      </svg>

      <div className="flight-stations" role="group" aria-label="Estaciones de entrega">
        {result.steps.map((step, index) => (
          <button
            key={step}
            type="button"
            aria-pressed={active === index}
            onClick={() => setInspected(index === currentStep ? null : index)}
          >
            {index + 1}. {step}
          </button>
        ))}
      </div>

      <p className="flight-readout" aria-live="polite">
        {event
          ? `${event.title}: ${event.detail}`
          : `${result.steps[active]} · Etapa pendiente.`}
      </p>
    </section>
  )
}
