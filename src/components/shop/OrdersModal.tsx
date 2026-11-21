import TrackingQR from "./TrackingQR"
import { formatPrice } from "../../data/catalog"
import { trackingForOrder } from "../../data/order-tracking"
import type { Order } from "../../store/commerce"

export default function OrdersModal({ orders, onReceipt, onTrack }: { orders: Order[]; onReceipt: (order: Order) => void; onTrack: (folio: string) => void }) {
  return <section aria-label="Historial de pedidos" className="post-orders">
    <p className="shop-notice">Pedidos de prueba guardados en este navegador. No se realizaron cobros ni envíos reales.</p>
    {!orders.length ? <div className="shop-empty"><h3>Aún no tienes pedidos guardados.</h3><p>Completa una compra de prueba desde el catálogo o explora las guías de ejemplo del rastreador.</p></div> : <ul className="post-order-list">{[...orders].reverse().map(order => {
      const tracking = trackingForOrder(order)
      return <li key={order.id}><div className="post-order-head"><strong className="mono post-folio">{order.id}</strong><time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleDateString("es-MX")}</time></div><p>{order.lines.map(line => `${line.quantity} × ${line.name}`).join(" · ")}</p><div className="post-order-head"><strong>{formatPrice(order.totals.total)}</strong><span className="post-state">{tracking.steps[tracking.currentStep]}</span></div><div className="post-actions"><button type="button" className="shop-secondary" aria-label={`Ver comprobante de ${order.id}`} onClick={() => onReceipt(order)}>Ver / imprimir comprobante</button><button type="button" className="shop-text-button" aria-label={`Rastrear ${order.id}`} onClick={() => onTrack(order.id)}>Rastrear pedido</button></div><details className="order-qr-details"><summary>Código QR de rastreo</summary><TrackingQR folio={order.id} /></details></li>
    })}</ul>}
    <button type="button" className="shop-text-button" onClick={() => onTrack("")}>Abrir rastreador y guías de ejemplo</button>
  </section>
}
