import { useEffect, useState, type FormEvent } from "react"
import DeliveryFlightMap from "./DeliveryFlightMap"
import { demoGuides, findTracking } from "../../data/order-tracking"
import { shippingLabels, type Order } from "../../store/commerce"

const date = (value: string) =>
  new Date(value).toLocaleString("es-MX", {
    dateStyle: "medium",
    timeStyle: "short",
  })

export default function OrderTracker({
  orders,
  initialFolio = "",
}: {
  orders: Order[]
  initialFolio?: string
}) {
  const [input, setInput] = useState(initialFolio)
  const [searched, setSearched] = useState(initialFolio)
  const [attempted, setAttempted] = useState(!!initialFolio)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const result = findTracking(searched, orders, now)

  function lookup(folio: string) {
    setInput(folio)
    setSearched(folio)
    setAttempted(true)
    setNow(new Date())
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    lookup(input)
  }

  return (
    <section className="post-tracker" aria-label="Rastreador de pedidos">
      <div className="post-tracker-toolbar">
        <form className="post-lookup" onSubmit={submit}>
          <label htmlFor="order-tracking-folio">Folio de pedido o guía</label>
          <div>
            <input
              id="order-tracking-folio"
              required
              maxLength={80}
              placeholder="AP-…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              autoCapitalize="characters"
            />
            <button type="submit" className="button button-blue button-small">
              Rastrear
            </button>
          </div>
        </form>

        <div className="post-demos-wrap">
          <span className="post-demos-label">Guías de referencia</span>
          <div className="post-demos" role="group" aria-label="Guías de ejemplo">
            {demoGuides.map((guide) => (
              <button
                key={guide.folio}
                type="button"
                className="post-chip"
                aria-pressed={result?.folio === guide.folio}
                onClick={() => lookup(guide.folio)}
              >
                {guide.label}
                <small>{guide.folio}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="post-result-status"
      >
        {attempted
          ? result
            ? `${result.folio}: ${result.status === "delayed" ? "Retraso por calibración" : result.steps[result.currentStep]}`
            : "No encontramos ese folio. Verifica el código ingresado o prueba una guía de referencia."
          : ""}
      </div>

      {result && (
        <div className="post-tracking-result post-tracking-grid">
          <div className="post-tracking-main">
            <div className="post-tracking-head-row">
              <p className="post-folio">{result.folio}</p>
              <span className="post-state">
                {result.status === "delayed"
                  ? "Retraso por calibración"
                  : result.steps[result.currentStep]}
              </span>
            </div>

            {result.status === "delayed" && (
              <p className="post-delay">
                Calibración adicional en curso. La salida se reprogramó para
                validar el emisor; consulta la nueva fecha estimada.
              </p>
            )}

            <DeliveryFlightMap key={result.folio} result={result} />

            <div className="tracking-progress" aria-hidden="true">
              <i
                key={result.folio}
                style={{
                  transform: `scaleX(${result.currentStep / (result.steps.length - 1)})`,
                }}
              />
            </div>

            <dl className="post-tracking-meta">
              <div>
                <dt>
                  {result.status === "delivered"
                    ? "Finalización registrada"
                    : result.method === "pickup"
                      ? "Recolección estimada"
                      : result.method === "onsite"
                        ? "Servicio estimado"
                        : "Entrega estimada"}
                </dt>
                <dd>{date(result.estimatedAt)}</dd>
              </div>
              <div>
                <dt>Modalidad</dt>
                <dd>{shippingLabels[result.method]}</dd>
              </div>
            </dl>
          </div>

          <div className="post-tracking-side">
            <h3 className="post-subtitle">Etapas del pedido</h3>
            <ol className="post-timeline" aria-label="Etapas del pedido">
              {result.steps.map((step, index) => (
                <li
                  key={step}
                  data-state={
                    index < result.currentStep || result.status === "delivered"
                      ? "complete"
                      : index === result.currentStep
                        ? "current"
                        : "pending"
                  }
                  aria-current={index === result.currentStep ? "step" : undefined}
                >
                  <span className="post-step-marker" aria-hidden="true">
                    {index < result.currentStep || result.status === "delivered"
                      ? "✓"
                      : index + 1}
                  </span>
                  <span>
                    {step}
                    <small>
                      {index < result.currentStep || result.status === "delivered"
                        ? "Completado"
                        : index === result.currentStep
                          ? "Etapa actual"
                          : "Pendiente"}
                    </small>
                  </span>
                </li>
              ))}
            </ol>

            <h3 className="post-subtitle">Bitácora de movimientos</h3>
            <ol className="post-event-log">
              {result.events.map((event, index) => (
                <li key={`${event.at}-${index}`}>
                  <time dateTime={event.at}>{date(event.at)}</time>
                  <strong>{event.title}</strong>
                  <p>{event.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  )
}
