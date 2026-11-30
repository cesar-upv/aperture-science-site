import { useEffect, useState } from "react"
import { useShop } from "../../store/ShopContext"
import { productById } from "../../store/commerce"

export function CartButton() {
  const { count, setCartOpen } = useShop()
  return (
    <button
      type="button"
      className="shop-cart-button"
      aria-label={`Abrir carrito, ${count} ${count === 1 ? "artículo" : "artículos"}`}
      onClick={() => setCartOpen(true)}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path
          d="M2 3h3l3 13h11l3-9H6M9 21h.01M18 21h.01"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="shop-cart-label">Carrito</span>
      <span key={count} className="shop-badge">
        {count}
      </span>
    </button>
  )
}

export function AddToCartButton({
  productId,
  quantity = 1,
}: {
  productId: string
  quantity?: number
}) {
  const { add, storageError } = useShop()
  const [added, setAdded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setAdded(false)
    setFailed(false)
  }, [productId])

  useEffect(() => {
    if (!added) return
    const timer = window.setTimeout(() => setAdded(false), 1800)
    return () => clearTimeout(timer)
  }, [added])

  return (
    <div className="shop-add-control">
      <button
        type="button"
        className={`shop-add${productId === "ashpd" ? " shop-add-featured" : ""}`}
        data-added={added ? "true" : undefined}
        onClick={() => {
          const ok = add(productId, quantity)
          setAdded(ok)
          setFailed(!ok)
        }}
        aria-label={`Agregar al carrito: ${productById(productId)?.name}`}
      >
        <span key={added ? "added" : "idle"} className="shop-add-label">
          {added ? "✓ Agregado" : "Agregar al carrito"}
        </span>
      </button>
      <span className="sr-only" role="status">
        {added ? "Producto agregado al carrito" : ""}
      </span>
      {failed && (
        <p className="shop-error" role="alert">
          {storageError}
        </p>
      )}
    </div>
  )
}
