import type { Order } from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import ShopDialog from "./ShopDialog"
import OrdersModal from "./OrdersModal"
import OrderTracker from "./OrderTracker"
import TicketTracker from "./TicketTracker"
import FacilityMap from "./FacilityMap"
import StorePolicies from "./StorePolicies"

const titles = {
  orders: "Mis pedidos",
  tracking: "Rastrear pedido",
  tickets: "Consultar folio de atención",
  map: "Ubicación y recolección",
  policies: "Políticas de tienda",
}

export default function PostSalePanel({
  onReceipt,
}: {
  onReceipt: (order: Order) => void
}) {
  const { support, closeSupport, openSupport, state, setCartOpen } = useShop()
  const isWide =
    support?.panel === "tracking" ||
    support?.panel === "orders" ||
    support?.panel === "map" ||
    support?.panel === "policies"

  return (
    <ShopDialog
      open={!!support}
      onClose={closeSupport}
      title={support ? titles[support.panel] : "Servicio al cliente"}
      titleId="post-sale-title"
      wide={isWide}
    >
      {support && (
        <div className="shop-content">
          {support.panel === "orders" && (
            <OrdersModal
              orders={state.orders}
              onReceipt={onReceipt}
              onTrack={(folio) => openSupport("tracking", folio)}
            />
          )}
          {support.panel === "tracking" && (
            <>
              <OrderTracker
                key={support.folio}
                orders={state.orders}
                initialFolio={support.folio}
              />
              <button
                type="button"
                className="shop-text-button"
                onClick={() => openSupport("orders")}
              >
                Ver mis pedidos guardados
              </button>
            </>
          )}
          {support.panel === "tickets" && (
            <TicketTracker key={support.folio} initialFolio={support.folio} />
          )}
          {support.panel === "map" && <FacilityMap />}
          {support.panel === "policies" && (
            <StorePolicies
              key={support.folio}
              initialPolicy={support.folio}
            />
          )}
          {support.panel === "orders" && (
            <button
              type="button"
              className="shop-text-button"
              onClick={() => {
                closeSupport()
                setCartOpen(true)
              }}
            >
              Volver al carrito
            </button>
          )}
        </div>
      )}
    </ShopDialog>
  )
}
