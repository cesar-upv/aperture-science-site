import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { createOrder, emptyShop, MAX_QUANTITY, normalizeCoupon, parseShop, productById, setQuantity, STORAGE_KEY, couponRates, type Customer, type Order, type PaymentMethod, type ShippingMethod, type ShopState } from "./commerce"

import { folioFromSearch } from "../utils/tracking-url"
import { playSound } from "../utils/sound"
import { ShopContext, type SupportView } from "./ShopContext"

export function ShopProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ShopState>(() => { try { return parseShop(localStorage.getItem(STORAGE_KEY)) } catch { return emptyShop() } })
  const [cartOpen, setCartOpen] = useState(false)
  const [support, setSupport] = useState<SupportView>(() => {
    const folio = folioFromSearch(window.location.search)
    return folio ? { panel: "tracking", folio } : null
  })
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const toastSequence = useRef(0)
  const notify = useCallback((text: string) => setToast({ id: ++toastSequence.current, text }), [])
  const [storageError, setStorageError] = useState("")
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === STORAGE_KEY || event.key === null)) setState(parseShop(event.key === null ? null : event.newValue))
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timeout)
  }, [toast])

  // Save before updating the UI: a failed write must never clear a cart or confirm an order.
  function update(change: (latest: ShopState) => ShopState) {
    try {
      const next = change(parseShop(localStorage.getItem(STORAGE_KEY)))
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setState(next)
      setStorageError("")
      return true
    } catch (error) {
      setStorageError(error instanceof DOMException ? "No pudimos guardar en este navegador. Habilita el almacenamiento local o libera espacio para continuar." : error instanceof Error ? error.message : "No se pudo guardar la compra.")
      return false
    }
  }
  function add(id: string, amount = 1) {
    if (!productById(id) || !Number.isInteger(amount) || amount < 1) return false
    const ok = update(latest => {
      const previous = latest.cart.find(line => line.productId === id)?.quantity ?? 0
      if (previous + amount > MAX_QUANTITY) throw new Error(`El máximo por opción es ${MAX_QUANTITY} unidades.`)
      return { ...latest, cart: setQuantity(latest.cart, id, previous + amount) }
    })
    playSound(ok ? "teleport" : "error")
    if (ok) notify(`${productById(id)!.name} agregado al carrito.`)
    return ok
  }
  function applyCoupon(code: string) {
    const normalized = normalizeCoupon(code)
    if (normalized && !Object.prototype.hasOwnProperty.call(couponRates, normalized)) { playSound("error"); return false }
    const ok = update(latest => ({ ...latest, coupon: normalized }))
    playSound(ok ? (normalized ? "valid" : "press") : "error")
    if (ok) notify(normalized ? `Cupón ${normalized} aplicado: ${couponRates[normalized]}% de descuento.` : "Cupón eliminado.")
    return ok
  }
  function checkout(customer: Customer, shipping: ShippingMethod, payment: PaymentMethod) {
    let order: Order | null = null
    const ok = update(latest => {
      const now = new Date()
      const id = `AP-${now.getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
      order = createOrder(latest.cart, latest.coupon, customer, shipping, payment, id, now)
      return { ...latest, orders: [...latest.orders, order], cart: [], coupon: "" }
    })
    playSound(ok ? "valid" : "error")
    return ok ? order : null
  }
  return <ShopContext.Provider value={{ state, count: state.cart.reduce((sum, line) => sum + line.quantity, 0), cartOpen, setCartOpen, toast, notify, storageError, add, applyCoupon, checkout,
    support, openSupport: (panel, folio = "") => { setCartOpen(false); setSupport({ panel, folio }) }, closeSupport: () => setSupport(null),
    quantity: (id, amount) => { update(latest => ({ ...latest, cart: setQuantity(latest.cart, id, amount) })) },
    clear: () => { update(latest => ({ ...latest, cart: [], coupon: "" })) },
  }}>{children}</ShopContext.Provider>
}

