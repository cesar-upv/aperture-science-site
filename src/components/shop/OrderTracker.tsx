import { useEffect, useMemo, useState, type FormEvent } from "react"
import DeliveryFlightMap from "./DeliveryFlightMap"
import { findTracking, type TrackingResult } from "../../data/order-tracking"
import { findCareTicket } from "../../data/care-tickets"
import { requestTypes } from "../../data/customer-care"
import { useCareTickets } from "../../store/useCareTickets"
import { shippingLabels, type Order } from "../../store/commerce"

const stageDetailsByMethod: Record<Order["shippingMethod"], string[]> = {
  standard: [
    "Pedido confirmado y registrado en el sistema.",
    "Validación final del emisor y sellado de transporte en Laboratorio Central.",
    "Transporte especializado salió del Centro de Despacho.",
    "Unidad asignada en ruta hacia el domicilio registrado.",
    "Entrega completada y confirmada en destino.",
  ],
  express: [
    "Pedido prioritario confirmado y asignado a despacho rápido.",
    "Calibración acelerada y empaque presurizado concluidos.",
    "Envío aéreo prioritario en tránsito hacia tu ciudad.",
    "Mensajería prioritaria en ruta final de entrega.",
    "Entrega Express completada y firmada.",
  ],
  pickup: [
    "Pedido confirmado para recolección en Muelle 4.",
    "Calibración de unidad y verificación de accesorios completada.",
    "Paquete sellado y transferido al área de recepción.",
    "Disponible para recolección en Muelle 4 con folio.",
    "Entrega presencial completada en Muelle 4.",
  ],
  onsite: [
    "Servicio corporativo confirmado en agenda del Sector C.",
    "Equipo técnico y protocolos de cámara asignados.",
    "Traslado regional coordinado y en tránsito.",
    "Instalación y pruebas activas en Sector C.",
    "Certificación y servicio presencial concluidos.",
  ],
}

function applyDemoStep(
  base: TrackingResult,
  overrideStep: number | undefined,
): TrackingResult {
  if (overrideStep === undefined || overrideStep === base.currentStep) {
    return base
  }
  const clamped = Math.max(0, Math.min(base.steps.length - 1, overrideStep))
  const lastIndex = base.steps.length - 1
  const status: TrackingResult["status"] =
    clamped >= lastIndex ? "delivered" : "normal"
  const details = stageDetailsByMethod[base.method]
  const lastRealTime = new Date(
    base.events[base.events.length - 1]?.at ?? base.estimatedAt,
  ).getTime()
  let extraOffset = 0

  const events = base.steps.slice(0, clamped + 1).map((title, idx) => {
    const existing = base.events.find((item) => item.title === title)
    if (existing) return existing
    extraOffset += 1
    return {
      title,
      detail: details[idx] ?? `${title} completado en seguimiento.`,
      at: new Date(lastRealTime + extraOffset * 18 * 3600_000).toISOString(),
    }
  })

  return {
    ...base,
    currentStep: clamped,
    status,
    events,
  }
}

const formatDate = (value: string) =>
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
  const { tickets } = useCareTickets()
  const [input, setInput] = useState(initialFolio)
  const [searched, setSearched] = useState(initialFolio)
  const [attempted, setAttempted] = useState(!!initialFolio)
  const [now, setNow] = useState(() => new Date())
  const [stepOverrides, setStepOverrides] = useState<Record<string, number>>({})

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const baseOrderResult = searched ? findTracking(searched, orders, now) : null
  const orderResult = useMemo(
    () =>
      baseOrderResult
        ? applyDemoStep(baseOrderResult, stepOverrides[baseOrderResult.folio])
        : null,
    [baseOrderResult, stepOverrides],
  )
  const ticketResult =
    !orderResult && searched ? findCareTicket(searched, tickets, now) : null

  const recentFolios = [
    ...[...orders].reverse().slice(0, 3).map((order) => ({
      folio: order.id,
      kind: "Pedido",
    })),
    ...[...tickets].reverse().slice(0, 3).map((ticket) => ({
      folio: ticket.folio,
      kind:
        requestTypes.find((type) => type.id === ticket.type)?.label ??
        "Atención",
    })),
  ].slice(0, 4)

  function lookup(folio: string) {
    const clean = folio.trim().toUpperCase()
    setInput(clean)
    setSearched(clean)
    setAttempted(true)
    setNow(new Date())
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    lookup(input)
  }

  const orderStatusLabel = orderResult
    ? orderResult.status === "delayed"
      ? "Retraso por calibración"
      : orderResult.steps[orderResult.currentStep]
    : ""

  const liveSummary = attempted
    ? orderResult
      ? `${orderResult.folio}: ${orderStatusLabel}`
      : ticketResult
        ? `${ticketResult.folio}: ${ticketResult.status}`
        : "No encontramos un registro con ese folio."
    : ""

  return (
    <section className="post-tracker" aria-label="Seguimiento por folio">
      <search>
        <form className="post-lookup post-lookup-unified" onSubmit={submit}>
          <label htmlFor="order-tracking-folio">
            Folio de pedido o atención
          </label>
          <div>
            <input
              id="order-tracking-folio"
              name="folio"
              required
              maxLength={80}
              placeholder="Ingresa tu folio (AP-…, QJA-…, REC-… o SUG-…)"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            <button type="submit" className="button button-blue button-small">
              Consultar
            </button>
          </div>
        </form>
      </search>

      {recentFolios.length > 0 && (
        <div className="post-recent-bar">
          <span className="post-recent-label">Tus folios recientes</span>
          <div className="post-recent-chips" role="group" aria-label="Folios recientes">
            {recentFolios.map((item) => {
              const active =
                orderResult?.folio === item.folio ||
                ticketResult?.folio === item.folio
              return (
                <button
                  key={item.folio}
                  type="button"
                  className="post-chip"
                  aria-pressed={active}
                  onClick={() => lookup(item.folio)}
                >
                  <span>{item.folio}</span>
                  <small>{item.kind}</small>
                </button>
              )
            })}
          </div>
        </div>
      )}

      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveSummary}
      </span>

      {attempted && !orderResult && !ticketResult && (
        <p className="post-lookup-empty" role="alert">
          No encontramos un registro con ese folio. Verifica el código e
          inténtalo nuevamente.
        </p>
      )}

      {!attempted && recentFolios.length === 0 && (
        <div className="post-lookup-hint">
          <p>
            Escribe el código de tu comprobante de compra o solicitud de
            atención para ver su estado, fechas estimadas y bitácora.
          </p>
        </div>
      )}

      {orderResult && (
        <div className="post-tracking-result post-tracking-grid">
          <div className="post-tracking-main">
            <div className="post-tracking-head-row">
              <p className="post-folio">{orderResult.folio}</p>
              <span className={`post-state is-${orderResult.status}`}>
                {orderStatusLabel}
              </span>
            </div>

            {orderResult.status === "delayed" && (
              <p className="post-delay">
                Calibración adicional en curso. La salida se reprogramó para
                validar el emisor; consulta la nueva fecha estimada.
              </p>
            )}

            <DeliveryFlightMap
              key={orderResult.folio}
              result={orderResult}
              baseStep={baseOrderResult?.currentStep ?? orderResult.currentStep}
              onSelectStep={(nextStep) => {
                const folio = orderResult.folio
                setStepOverrides((prev) => ({ ...prev, [folio]: nextStep }))
              }}
              onResetStep={() => {
                const folio = orderResult.folio
                setStepOverrides((prev) => {
                  const next = { ...prev }
                  delete next[folio]
                  return next
                })
              }}
            />

            <div className="tracking-progress" aria-hidden="true">
              <i
                key={orderResult.folio}
                style={{
                  transform: `scaleX(${orderResult.currentStep / (orderResult.steps.length - 1)})`,
                }}
              />
            </div>

            <dl className="post-tracking-meta">
              <div>
                <dt>
                  {orderResult.status === "delivered"
                    ? "Finalización registrada"
                    : orderResult.method === "pickup"
                      ? "Recolección estimada"
                      : orderResult.method === "onsite"
                        ? "Servicio estimado"
                        : "Entrega estimada"}
                </dt>
                <dd>{formatDate(orderResult.estimatedAt)}</dd>
              </div>
              <div>
                <dt>Modalidad</dt>
                <dd>{shippingLabels[orderResult.method]}</dd>
              </div>
            </dl>
          </div>

          <div className="post-tracking-side">
            <h3 className="post-subtitle">Etapas del pedido</h3>
            <ol className="post-timeline" aria-label="Etapas del pedido">
              {orderResult.steps.map((step, index) => (
                <li
                  key={step}
                  data-state={
                    index < orderResult.currentStep ||
                    orderResult.status === "delivered"
                      ? "complete"
                      : index === orderResult.currentStep
                        ? "current"
                        : "pending"
                  }
                  aria-current={
                    index === orderResult.currentStep ? "step" : undefined
                  }
                >
                  <span className="post-step-marker" aria-hidden="true">
                    {index < orderResult.currentStep ||
                    orderResult.status === "delivered"
                      ? "✓"
                      : index + 1}
                  </span>
                  <span>
                    {step}
                    <small>
                      {index < orderResult.currentStep ||
                      orderResult.status === "delivered"
                        ? "Completado"
                        : index === orderResult.currentStep
                          ? "Etapa actual"
                          : "Pendiente"}
                    </small>
                  </span>
                </li>
              ))}
            </ol>

            <h3 className="post-subtitle">Bitácora de movimientos</h3>
            <ol className="post-event-log">
              {orderResult.events.map((event, index) => (
                <li key={`${event.at}-${index}`}>
                  <time dateTime={event.at}>{formatDate(event.at)}</time>
                  <strong>{event.title}</strong>
                  <p>{event.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {ticketResult && (
        <article className="post-ticket-result">
          <div className="post-tracking-head-row">
            <p className="post-folio">{ticketResult.folio}</p>
            <span className="post-state">{ticketResult.status}</span>
          </div>
          <p className="post-ticket-meta">
            {requestTypes.find((type) => type.id === ticketResult.type)!.label}{" "}
            · {ticketResult.product || "Atención general"} · Registro:{" "}
            <time dateTime={ticketResult.createdAt}>
              {formatDate(ticketResult.createdAt)}
            </time>
          </p>
          {ticketResult.order && (
            <p className="post-ticket-order">
              Pedido relacionado: <strong>{ticketResult.order}</strong>
            </p>
          )}
          <blockquote>{ticketResult.message}</blockquote>
          <div className="post-ticket-reply">
            <h4>Respuesta del equipo</h4>
            <p>{ticketResult.response}</p>
          </div>
        </article>
      )}
    </section>
  )
}
