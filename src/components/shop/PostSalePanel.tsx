import type { Order } from "../../store/commerce"
import { useShop, type SupportPanel } from "../../store/ShopContext"
import ShopDialog from "./ShopDialog"
import OrdersModal from "./OrdersModal"
import OrderTracker from "./OrderTracker"
import FacilityMap from "./FacilityMap"
import StorePolicies from "./StorePolicies"

type PortalTab = "tracking" | "orders" | "map" | "policies"

const portalTabs: { id: PortalTab; label: string }[] = [
  { id: "tracking", label: "Seguimiento" },
  { id: "orders", label: "Mis pedidos" },
  { id: "map", label: "Recolección y sede" },
  { id: "policies", label: "Políticas" },
]

function activeTabFor(panel: SupportPanel): PortalTab {
  return panel === "tickets" ? "tracking" : panel
}

export default function PostSalePanel({
  onReceipt,
}: {
  onReceipt: (order: Order) => void
}) {
  const { support, closeSupport, openSupport, state } = useShop()
  const activeTab: PortalTab = support ? activeTabFor(support.panel) : "tracking"

  return (
    <ShopDialog
      open={!!support}
      onClose={closeSupport}
      title="Portal de postventa"
      titleId="post-sale-title"
      wide
    >
      {support && (
        <div className="shop-content post-portal-modal">
          <div
            className="post-portal-tabs"
            role="tablist"
            aria-label="Secciones de postventa"
          >
            {portalTabs.map((tab) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className="post-portal-tab"
                  onClick={() => openSupport(tab.id)}
                >
                  <span>{tab.label}</span>
                  {tab.id === "orders" && state.orders.length > 0 && (
                    <span className="post-tab-count tabular">
                      {state.orders.length}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            key={activeTab}
            className="post-portal-stage"
            role="tabpanel"
            aria-label={
              portalTabs.find((tab) => tab.id === activeTab)?.label
            }
          >
            {activeTab === "tracking" && (
              <OrderTracker
                key={support.folio || "tracking"}
                orders={state.orders}
                initialFolio={support.folio}
              />
            )}

            {activeTab === "orders" && (
              <OrdersModal
                orders={state.orders}
                onReceipt={onReceipt}
                onTrack={(folio) => openSupport("tracking", folio)}
              />
            )}

            {activeTab === "map" && <FacilityMap />}

            {activeTab === "policies" && (
              <StorePolicies
                key={support.folio || "policies"}
                initialPolicy={support.folio}
              />
            )}
          </div>
        </div>
      )}
    </ShopDialog>
  )
}
