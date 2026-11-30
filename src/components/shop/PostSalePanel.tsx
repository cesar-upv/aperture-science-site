import { useRef, type KeyboardEvent } from "react"
import type { Order } from "../../store/commerce"
import { useShop, type SupportPanel } from "../../store/ShopContext"
import ShopDialog from "./ShopDialog"
import OrdersModal from "./OrdersModal"
import OrderTracker from "./OrderTracker"
import StorePolicies from "./StorePolicies"

type PortalTab = "tracking" | "orders" | "policies"

const portalTabs: { id: PortalTab; label: string }[] = [
  { id: "tracking", label: "Seguimiento" },
  { id: "orders", label: "Mis pedidos" },
  { id: "policies", label: "Políticas" },
]

function activeTabFor(panel: SupportPanel): PortalTab {
  if (panel === "orders") return "orders"
  if (panel === "policies" || panel === "map") return "policies"
  return "tracking"
}

export default function PostSalePanel({
  onReceipt,
}: {
  onReceipt: (order: Order) => void
}) {
  const { support, closeSupport, openSupport, state } = useShop()
  const activeTab: PortalTab = support ? activeTabFor(support.panel) : "tracking"
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1
    if (event.key === "ArrowRight") nextIndex = (index + 1) % portalTabs.length
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + portalTabs.length) % portalTabs.length
    else if (event.key === "Home") nextIndex = 0
    else if (event.key === "End") nextIndex = portalTabs.length - 1
    if (nextIndex === -1) return
    event.preventDefault()
    openSupport(portalTabs[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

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
            {portalTabs.map((tab, index) => {
              const selected = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[index] = node
                  }}
                  id={`post-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  tabIndex={selected ? 0 : -1}
                  aria-selected={selected}
                  aria-controls={`post-panel-${tab.id}`}
                  className="post-portal-tab"
                  onClick={() => openSupport(tab.id)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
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
            id={`post-panel-${activeTab}`}
            className="post-portal-stage"
            role="tabpanel"
            aria-labelledby={`post-tab-${activeTab}`}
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

            {activeTab === "policies" && (
              <StorePolicies
                key={support.folio || "policies"}
                initialPolicy={support.panel === "map" ? "shipping" : support.folio}
              />
            )}
          </div>
        </div>
      )}
    </ShopDialog>
  )
}
