import { useState } from "react"
import TrackingQR from "./TrackingQR"
import { formatPrice } from "../../data/catalog"
import { trackingForOrder } from "../../data/order-tracking"
import type { Order } from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import { applyTrackingStepOverride } from "../../store/tracking-overrides"
import LineIcon from "../LineIcon"
import FlightShip from "./FlightShip"

const orbitStops = [24, 117, 210, 303, 396] as const

function OrderProgressTrack({
  method,
  step,
  status,
}: {
  method: Order["shippingMethod"]
  step: number
  status: "normal" | "delayed" | "delivered"
}) {
  const x = orbitStops[Math.min(4, Math.max(0, step))]
  const color =
    status === "delayed"
      ? "#ff9f5d"
      : status === "delivered"
        ? "#1d9c8e"
        : "#1586c4"
  return (
    <svg
      className="order-orbit"
      data-method={method}
      data-status={status}
      viewBox="0 0 420 34"
      aria-hidden="true"
    >
      <path
        d="M24 17H396"
        stroke="#a6beca"
        strokeWidth="1.6"
        strokeDasharray="4 4"
        fill="none"
      />
      <path d={`M24 17H${x}`} stroke={color} strokeWidth="2.6" fill="none" />
      {orbitStops.map((cx, index) => (
        <circle
          key={cx}
          cx={cx}
          cy={17}
          r={index === step ? 5 : 3.2}
          fill={index <= step ? color : "#eef4f7"}
          stroke={index <= step ? color : "#7d9aaa"}
          strokeWidth="1.4"
        />
      ))}
      <g transform={`translate(${x} 17)`}>
        {method === "pickup" ? (
          <g transform="translate(-8 -6)">
            <rect
              width="16"
              height="12"
              rx="2"
              fill="#234358"
              stroke="#7fd8f5"
              strokeWidth="1.1"
            />
            <path d="M4 1v10m8-10v10" stroke="#ffab63" strokeWidth="1.5" />
          </g>
        ) : method === "onsite" ? (
          <g transform="scale(.62)">
            <path
              d="M-16-5H14L20 0 14 5H-16L-22 0Z"
              fill="#234358"
              stroke="#6dd8ff"
              strokeWidth="1.4"
            />
            <circle cx="-4" cy="0" r="3" fill="#82eeff" />
          </g>
        ) : (
          <g transform="scale(.46)" style={{ color }}>
            <FlightShip engines={step < 4} />
          </g>
        )}
      </g>
    </svg>
  )
}

export default function OrdersModal({
  orders,
  onReceipt,
  onTrack,
}: {
  orders: Order[]
  onReceipt: (order: Order) => void
  onTrack: (folio: string) => void
}) {
  const { notify, stepOverrides } = useShop()
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function copyFolio(folio: string) {
    try {
      await navigator.clipboard.writeText(folio)
      setCopiedId(folio)
      notify(`Folio ${folio} copiado al portapapeles.`)
      window.setTimeout(
        () => setCopiedId((prev) => (prev === folio ? null : prev)),
        2000,
      )
    } catch {
      notify("No se pudo copiar automáticamente.")
    }
  }

  return (
    <section aria-label="Historial de pedidos" className="post-orders">
      {!orders.length ? (
        <div className="shop-empty">
          <h3>Aún no tienes pedidos registrados.</h3>
          <p>
            Explora el catálogo para realizar tu primera compra o consulta un
            folio directamente desde Seguimiento.
          </p>
        </div>
      ) : (
        <ul className="post-order-list">
          {[...orders].reverse().map((order, idx) => {
            const tracking = applyTrackingStepOverride(
              trackingForOrder(order),
              stepOverrides[order.id],
            )
            return (
              <li
                key={order.id}
                className="post-order-card"
                style={{ animationDelay: `${Math.min(6, idx) * 45}ms` }}
              >
                <div className="post-order-main">
                  <div className="post-order-head">
                    <div className="post-order-id-group">
                      <button
                        type="button"
                        className={`folio-copy-btn${copiedId === order.id ? " is-copied" : ""}`}
                        onClick={() => copyFolio(order.id)}
                        aria-label={`Copiar folio ${order.id}`}
                        title="Copiar folio"
                      >
                        <strong className="mono post-folio">{order.id}</strong>
                        <LineIcon
                          name={copiedId === order.id ? "check" : "copy"}
                          size={14}
                        />
                      </button>
                      <time dateTime={order.createdAt}>
                        {new Date(order.createdAt).toLocaleDateString("es-MX")}
                      </time>
                    </div>
                    <span className={`post-state is-${tracking.status}`}>
                      {tracking.steps[tracking.currentStep]}
                    </span>
                  </div>

                  <p className="post-order-items">
                    {order.lines
                      .map((line) => `${line.quantity} × ${line.name}`)
                      .join(" · ")}
                  </p>

                  <strong className="post-order-total">
                    {formatPrice(order.totals.total)}
                  </strong>

                  <OrderProgressTrack
                    method={order.shippingMethod}
                    step={tracking.currentStep}
                    status={tracking.status}
                  />

                  <div className="post-actions">
                    <button
                      type="button"
                      className="shop-secondary"
                      aria-label={`Ver comprobante de ${order.id}`}
                      onClick={() => onReceipt(order)}
                    >
                      Ver / imprimir comprobante
                    </button>
                    <button
                      type="button"
                      className="shop-text-button"
                      aria-label={`Rastrear ${order.id}`}
                      onClick={() => onTrack(order.id)}
                    >
                      Rastrear pedido
                    </button>
                  </div>
                </div>

                <div className="post-order-qr">
                  <TrackingQR folio={order.id} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
