import type { Order } from "../../store/commerce"

export default function OrderLaunchStage({ order }: { order: Order }) {
  const orbital =
    order.shippingMethod === "standard" || order.shippingMethod === "express"
  const pickup = order.shippingMethod === "pickup"

  const routeLabel = pickup
    ? "Recolección · Muelle 4"
    : orbital
      ? "Envío programado"
      : "Traslado · Sector C"

  return (
    <div
      className="launch-stage"
      data-orbital={orbital}
      data-finished="true"
      data-method={order.shippingMethod}
    >
      <div className="launch-hud">
        <span>Despacho autorizado</span>
        <span>Confirmado</span>
      </div>
      <div className="launch-route-bar" aria-hidden="true">
        <div className="launch-route-fill" />
      </div>
      <div className="launch-final">
        <span>{routeLabel}</span>
        <strong>{order.id}</strong>
      </div>
    </div>
  )
}
