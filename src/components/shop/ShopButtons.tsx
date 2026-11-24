import { useEffect, useState } from "react"
import { useShop } from "../../store/ShopContext"
import { catalogImage } from "../../data/catalog-images"
import { teleportToCart } from "../../utils/gallery-motion"
import { productById } from "../../store/commerce"

export function CartButton() {
  const { count, setCartOpen } = useShop()
  return <button type="button" className="shop-cart-button" aria-label={`Abrir carrito, ${count} ${count === 1 ? "artículo" : "artículos"}`} onClick={() => setCartOpen(true)}>
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 3h3l3 13h11l3-9H6M9 21h.01M18 21h.01" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <span className="shop-cart-label">Carrito</span><span key={count} className="shop-badge">{count}</span>
  </button>
}

export function AddToCartButton({ productId, quantity = 1 }: { productId: string; quantity?: number }) {
  const { add, storageError } = useShop()
  const [added, setAdded] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setAdded(false); setFailed(false) }, [productId])
  useEffect(() => { if (!added) return; const timer = window.setTimeout(() => setAdded(false), 2000); return () => clearTimeout(timer) }, [added])
  return <div className="shop-add-control"><button type="button" className={`shop-add${productId === "ashpd" ? " shop-add-featured" : ""}`} onClick={event => { const ok = add(productId, quantity); const item = productById(productId); if (ok && item) teleportToCart(event.currentTarget, catalogImage(item)); setAdded(ok); setFailed(!ok) }} aria-label={`Agregar al carrito: ${productById(productId)?.name}`}>
    {added ? "✓ Agregado" : "Agregar al carrito"}
  </button><span className="sr-only" role="status">{added ? "Producto agregado al carrito" : ""}</span>{failed && <p className="shop-error" role="alert">{storageError}</p>}</div>
}
