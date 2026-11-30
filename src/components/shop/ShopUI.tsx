import { useState } from "react"
import { useShop } from "../../store/ShopContext"
import type { Order } from "../../store/commerce"
import OrderLaunchStage from "./OrderLaunchStage"
import CartDrawer from "./CartDrawer"
import CheckoutModal from "./CheckoutModal"
import Receipt from "./Receipt"
import ShopDialog from "./ShopDialog"
import PostSalePanel from "./PostSalePanel"
import ShopToast from "./ShopToast"
import "../../styles/shop-redesign.css"

export default function ShopUI() {
  const { state, setCartOpen, openSupport, closeSupport } = useShop()
  const [view, setView] = useState<"checkout" | "success" | "receipt" | null>(
    null,
  )
  const [completed, setCompleted] = useState<Order | null>(null)
  const [receiptFromOrders, setReceiptFromOrders] = useState(false)
  const order = completed ?? state.orders[state.orders.length - 1]

  return (
    <>
      <CartDrawer
        onCheckout={() => {
          setCartOpen(false)
          setView("checkout")
        }}
        onReceipt={() => {
          setCartOpen(false)
          setReceiptFromOrders(false)
          setCompleted(null)
          setView("receipt")
        }}
      />

      {view === "checkout" && (
        <CheckoutModal
          onClose={() => {
            setView(null)
            setCartOpen(true)
          }}
          onSuccess={(next) => {
            setCompleted(next)
            setView("success")
          }}
        />
      )}

      <ShopDialog
        open={view === "success" && !!order}
        onClose={() => setView(null)}
        title="Pedido confirmado"
        titleId="shop-success-title"
      >
        {order && (
          <div className="shop-content shop-success">
            <OrderLaunchStage key={order.id} order={order} />
            <h3>Tu próxima gran idea ya tiene folio.</h3>
            <p>
              Guardamos tu pedido y vaciamos el carrito. Puedes recuperar el
              último comprobante desde el carrito, incluso después de recargar.
            </p>
            <p className="shop-notice">
              Compra simulada. No se realizaron cobros ni se programaron envíos.
            </p>
            <button
              type="button"
              className="button button-blue shop-primary shop-track"
              onClick={() => {
                setView(null)
                openSupport("tracking", order.id)
              }}
              aria-label={`Rastrear ${order.id}`}
            >
              Rastrear pedido
            </button>
            <button
              type="button"
              className="button button-outline shop-primary"
              onClick={() => {
                setReceiptFromOrders(false)
                setView("receipt")
              }}
            >
              Ver e imprimir comprobante
            </button>
            <button
              type="button"
              className="shop-text-button"
              onClick={() => setView(null)}
            >
              Seguir explorando
            </button>
          </div>
        )}
      </ShopDialog>

      {view === "receipt" && order && (
        <Receipt
          order={order}
          onClose={() => {
            setView(null)
            if (receiptFromOrders) openSupport("orders")
          }}
        />
      )}

      <PostSalePanel
        onReceipt={(saved) => {
          closeSupport()
          setCompleted(saved)
          setReceiptFromOrders(true)
          setView("receipt")
        }}
      />
      <ShopToast />
    </>
  )
}
