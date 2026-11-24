import InstrumentNumber from "../InstrumentNumber"
import { formatPrice } from "../../data/catalog"
import type { Totals } from "../../store/commerce"

export default function OrderSummary({ totals, animated = false }: { totals: Totals; animated?: boolean }) {
  return <dl className="shop-totals">
    <div><dt>Subtotal · IVA incluido</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
    {totals.discount > 0 && <div><dt>Descuento {totals.coupon}</dt><dd>−{formatPrice(totals.discount)}</dd></div>}
    <div><dt>Entrega</dt><dd>{totals.shipping === 0 ? "Sin costo" : formatPrice(totals.shipping)}</dd></div>
    <div className="shop-total"><dt>Total</dt><dd>{animated ? <InstrumentNumber value={totals.total} /> : formatPrice(totals.total)}</dd></div>
  </dl>
}
