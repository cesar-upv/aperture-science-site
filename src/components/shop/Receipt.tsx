import { createPortal } from "react-dom"
import { formatPrice } from "../../data/catalog"
import { trackingForOrder } from "../../data/order-tracking"
import {
  shippingLabels,
  type Order,
  type PaymentMethod,
} from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import { applyTrackingStepOverride } from "../../store/tracking-overrides"
import ShopDialog from "./ShopDialog"
import TrackingQR from "./TrackingQR"
import OrderSummary from "./OrderSummary"

const displayPaymentLabels: Record<PaymentMethod, string> = {
  "test-card": "Tarjeta de crédito o débito",
  transfer: "Transferencia bancaria",
  corporate: "Crédito Corporativo Aperture",
}

function ReceiptContent({
  order,
  overrideStep,
}: {
  order: Order
  overrideStep?: number
}) {
  const tracking = applyTrackingStepOverride(
    trackingForOrder(order),
    overrideStep,
  )
  const statusLabel = tracking.steps[tracking.currentStep]
  const stampLabel = tracking.status === "delivered" ? "ENTREGADO" : "APROBADO"

  return (
    <article className="shop-receipt">
      <header className="receipt-header">
        <div>
          <p className="mono receipt-brand">APERTURE SCIENCE</p>
          <h3>Comprobante de pedido</h3>
        </div>
        <span className="receipt-stamp mono" aria-hidden="true">
          {stampLabel}
        </span>
      </header>
      <p>
        <strong>{order.id}</strong>
        <br />
        {new Date(order.createdAt).toLocaleString("es-MX")}
      </p>
      <p>
        {order.customer.name}
        <br />
        {order.customer.email}
      </p>
      {order.customer.address && (
        <p>
          {order.customer.address}
          <br />
          {order.customer.city}, C. P. {order.customer.postalCode}
        </p>
      )}
      <div className="shop-receipt-table">
        <table>
          <caption>Artículos del pedido</caption>
          <thead>
            <tr>
              <th scope="col">Producto o servicio</th>
              <th scope="col">Cantidad</th>
              <th scope="col">Precio unitario</th>
              <th scope="col">Importe</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line) => (
              <tr key={line.productId}>
                <td>{line.name}</td>
                <td>{line.quantity}</td>
                <td>{formatPrice(line.price)}</td>
                <td>{formatPrice(line.price * line.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <OrderSummary totals={order.totals} />
      <p>
        <strong>Estado actual:</strong> {statusLabel}
        <br />
        <strong>Entrega:</strong> {shippingLabels[order.shippingMethod]}
        <br />
        <strong>Pago:</strong> {displayPaymentLabels[order.paymentMethod]}
      </p>
      {order.shippingMethod === "pickup" && (
        <p>
          Recolección en Muelle 4 del Centro de Enriquecimiento, lunes a
          viernes, 9:00 a 18:00. Presenta tu folio.
        </p>
      )}
      <div className="shop-receipt-conditions">
        <h4>Condiciones de compra y entrega</h4>
        {order.lines.map((line) => (
          <p key={line.productId}>
            <strong>{line.name}:</strong> {line.conditions} {line.delivery}
          </p>
        ))}
      </div>
      <TrackingQR folio={order.id} />
      <p className="shop-help">
        Conserva este comprobante y tu folio para seguimiento, garantía o
        recolección.
      </p>
    </article>
  )
}

export default function Receipt({
  order,
  onClose,
}: {
  order: Order
  onClose: () => void
}) {
  const { stepOverrides } = useShop()
  const overrideStep = stepOverrides[order.id]

  return (
    <>
      <ShopDialog
        open
        onClose={onClose}
        title="Tu comprobante"
        titleId="shop-receipt-title"
      >
        <div className="shop-content receipt-unroll">
          <ReceiptContent order={order} overrideStep={overrideStep} />
          <button
            type="button"
            className="button button-blue shop-primary shop-print-button"
            onClick={() => window.print()}
          >
            Imprimir o guardar en PDF
          </button>
        </div>
      </ShopDialog>
      {createPortal(
        <div className="shop-print-root">
          <ReceiptContent order={order} overrideStep={overrideStep} />
        </div>,
        document.body,
      )}
    </>
  )
}
