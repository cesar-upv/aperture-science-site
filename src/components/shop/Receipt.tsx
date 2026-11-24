import { createPortal } from "react-dom"
import { formatPrice } from "../../data/catalog"
import { paymentLabels, shippingLabels, type Order } from "../../store/commerce"
import ShopDialog from "./ShopDialog"
import TrackingQR from "./TrackingQR"
import OrderSummary from "./OrderSummary"

function ReceiptContent({ order }: { order: Order }) {
  return <article className="shop-receipt"><header className="receipt-header"><div><p className="mono">APERTURE SCIENCE</p><h3>Comprobante de compra simulada</h3></div><span className="receipt-stamp mono" aria-hidden="true">APROBADO</span></header><p><strong>{order.id}</strong><br />{new Date(order.createdAt).toLocaleString("es-MX")}</p>
    <p>{order.customer.name}<br />{order.customer.email}</p>{order.customer.address && <p>{order.customer.address}<br />{order.customer.city}, C. P. {order.customer.postalCode}</p>}
    <div className="shop-receipt-table"><table><caption>Artículos del pedido</caption><thead><tr><th scope="col">Producto o servicio</th><th scope="col">Cantidad</th><th scope="col">Precio unitario</th><th scope="col">Importe</th></tr></thead><tbody>{order.lines.map(line => <tr key={line.productId}><td>{line.name}</td><td>{line.quantity}</td><td>{formatPrice(line.price)}</td><td>{formatPrice(line.price * line.quantity)}</td></tr>)}</tbody></table></div>
    <OrderSummary totals={order.totals} /><p><strong>Entrega:</strong> {shippingLabels[order.shippingMethod]}<br /><strong>Pago:</strong> {paymentLabels[order.paymentMethod]}</p>
    {order.shippingMethod === "pickup" && <p>Recolección en Muelle 4 del Centro de Enriquecimiento, lunes a viernes, 9:00 a 18:00. Presenta tu folio. Ubicación ficticia.</p>}
    <div className="shop-receipt-conditions"><h4>Condiciones de compra y entrega</h4>{order.lines.map(line => <p key={line.productId}><strong>{line.name}:</strong> {line.conditions} {line.delivery}</p>)}</div>
    <TrackingQR folio={order.id} />
    <p className="shop-notice">Simulación guardada en este navegador. Sin cobro ni envío real. Este documento no es una factura fiscal.</p>
  </article>
}

export default function Receipt({ order, onClose }: { order: Order; onClose: () => void }) {
  return <><ShopDialog open onClose={onClose} title="Tu comprobante" titleId="shop-receipt-title"><div className="shop-content receipt-unroll"><ReceiptContent order={order} /><button type="button" className="button button-blue shop-primary shop-print-button" onClick={() => window.print()}>Imprimir o guardar en PDF</button></div></ShopDialog>{createPortal(<div className="shop-print-root"><ReceiptContent order={order} /></div>, document.body)}</>
}
