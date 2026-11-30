import { useShop } from "../../store/ShopContext"
import LineIcon from "../LineIcon"

export default function ShopToast({ modal = false }: { modal?: boolean }) {
  const {
    toast,
    modalOpen,
    dismissToast,
    setToastPaused,
    setCartOpen,
    closeSupport,
  } = useShop()

  // Avoid showing a duplicate blurred toast behind an open <dialog>.
  if (!modal && modalOpen) return null

  return (
    <div
      className={`shop-toast-region ${modal ? "shop-toast-dialog" : "shop-toast-page"}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {toast && (
        <div
          key={toast.id}
          className="shop-toast is-visible"
          onMouseEnter={() => setToastPaused(true)}
          onMouseLeave={() => setToastPaused(false)}
        >
          <span className="shop-toast-icon" aria-hidden="true">
            <LineIcon name="check" size={14} />
          </span>
          <span className="shop-toast-text">{toast.text}</span>
          {toast.action === "cart" && !modal && (
            <button
              type="button"
              className="shop-toast-action"
              onClick={() => {
                dismissToast()
                closeSupport()
                setCartOpen(true)
              }}
            >
              Ver carrito
            </button>
          )}
          <button
            type="button"
            className="shop-toast-close"
            aria-label="Cerrar notificación"
            onClick={dismissToast}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
