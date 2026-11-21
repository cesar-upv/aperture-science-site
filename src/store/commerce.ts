import { catalog } from "../data/catalog.ts"

export const STORAGE_KEY = "aperture.shop.v1"
export const MAX_QUANTITY = 99
export const FREE_SHIPPING_FROM = 100_000
export const SHIPPING_RATES = { standard: 399, express: 799 } as const
export const couponRates: Record<string, number> = { APERTURE10: 10, CAKE20: 20, GLADOS15: 15 }
export type CartLine = { productId: string; quantity: number }
export type ShippingMethod = "standard" | "express" | "pickup" | "onsite"
export type PaymentMethod = "test-card" | "transfer" | "corporate"
export type Customer = { name: string; email: string; address: string; city: string; postalCode: string }
export type Totals = { subtotal: number; discount: number; shipping: number; total: number; coupon: string }
export type OrderLine = CartLine & { name: string; price: number; conditions: string; delivery: string }
export type Order = { id: string; createdAt: string; customer: Customer; shippingMethod: ShippingMethod; paymentMethod: PaymentMethod; lines: OrderLine[]; totals: Totals }
export type ShopState = { version: 1; cart: CartLine[]; coupon: string; orders: Order[] }
export const shippingLabels: Record<ShippingMethod, string> = { standard: "Estándar · 3 a 5 días hábiles", express: "Express · 1 a 2 días hábiles", pickup: "Recoger en instalaciones", onsite: "Servicio presencial en Sector C" }
export const paymentLabels: Record<PaymentMethod, string> = { "test-card": "Tarjeta de prueba", transfer: "Transferencia de prueba", corporate: "Crédito Corporativo Aperture de prueba" }
export const emptyShop = (): ShopState => ({ version: 1, cart: [], coupon: "", orders: [] })
export const productById = (id: string) => catalog.find(item => item.id === id)
export const normalizeCoupon = (code: string) => code.trim().toUpperCase()
const hasOwn = (value: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key)
const cents = (amount: number) => Math.round(amount * 100)

export function sanitizeCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return []
  const quantities = new Map<string, number>()
  for (const line of value) {
    if (!line || typeof line.productId !== "string" || !productById(line.productId) || !Number.isSafeInteger(line.quantity) || line.quantity <= 0) continue
    quantities.set(line.productId, Math.min(MAX_QUANTITY, (quantities.get(line.productId) ?? 0) + line.quantity))
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }))
}

export function setQuantity(cart: CartLine[], productId: string, quantity: number): CartLine[] {
  if (!productById(productId) || !Number.isSafeInteger(quantity) || quantity < 0) return cart
  const rest = cart.filter(line => line.productId !== productId)
  return quantity === 0 ? rest : sanitizeCart([...cart.map(line => line.productId === productId ? { productId, quantity: Math.min(MAX_QUANTITY, quantity) } : line), ...(!cart.some(line => line.productId === productId) ? [{ productId, quantity }] : [])])
}

export function shippingMethods(cart: CartLine[]): ShippingMethod[] {
  const physical = sanitizeCart(cart).map(line => productById(line.productId)!).filter(item => item.group !== "servicios")
  if (!physical.length) return ["onsite"]
  return ["standard", "express", ...(physical.every(item => item.deliveryModes.includes("sucursal")) ? ["pickup" as const] : [])]
}

export function calculateTotals(cart: CartLine[], code = "", method: ShippingMethod = "standard"): Totals {
  const lines = sanitizeCart(cart)
  const subtotal = lines.reduce((sum, line) => sum + cents(productById(line.productId)!.price) * line.quantity, 0)
  const normalized = normalizeCoupon(code)
  const coupon = hasOwn(couponRates, normalized) ? normalized : ""
  const discount = Math.round(subtotal * (couponRates[coupon] ?? 0) / 100)
  const allowed = shippingMethods(lines)
  const selected = allowed.includes(method) ? method : allowed[0]
  const includesPremium = lines.some(line => line.productId === "paquete-desplazamiento-seguro")
  const shipping = !lines.length || selected === "pickup" || selected === "onsite" ? 0
    : selected === "express" ? (includesPremium ? 0 : cents(SHIPPING_RATES.express))
    : subtotal - discount >= cents(FREE_SHIPPING_FROM) || includesPremium ? 0 : cents(SHIPPING_RATES.standard)
  return { subtotal: subtotal / 100, discount: discount / 100, shipping: shipping / 100, total: (subtotal - discount + shipping) / 100, coupon }
}

export function validateCustomer(customer: Customer, method: ShippingMethod) {
  const errors: Partial<Record<keyof Customer, string>> = {}
  if (customer.name.trim().length < 2) errors.name = "Escribe un nombre de al menos 2 caracteres."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) errors.email = "Escribe un correo válido."
  if (method === "standard" || method === "express") {
    if (customer.address.trim().length < 5) errors.address = "Escribe calle y número (al menos 5 caracteres)."
    if (customer.city.trim().length < 2) errors.city = "Escribe la ciudad."
    if (!/^\d{5}$/.test(customer.postalCode)) errors.postalCode = "El código postal debe tener 5 dígitos."
  }
  return errors
}

export function createOrder(cart: CartLine[], coupon: string, customer: Customer, shippingMethod: ShippingMethod, paymentMethod: PaymentMethod, id: string, now = new Date()): Order {
  const clean = sanitizeCart(cart)
  if (!clean.length) throw new Error("Tu carrito está vacío.")
  if (!shippingMethods(clean).includes(shippingMethod)) throw new Error("Revisa el método de entrega disponible para tu carrito.")
  if (!hasOwn(paymentLabels, paymentMethod)) throw new Error("Selecciona un método de pago de prueba.")
  if (Object.keys(validateCustomer(customer, shippingMethod)).length) throw new Error("Revisa tus datos antes de confirmar.")
  return {
    id, createdAt: now.toISOString(), customer: Object.fromEntries(Object.entries(customer).map(([key, value]) => [key, value.trim()])) as Customer,
    shippingMethod, paymentMethod, totals: calculateTotals(clean, coupon, shippingMethod),
    lines: clean.map(line => { const item = productById(line.productId)!; return { ...line, name: item.name, price: item.price, conditions: item.conditions, delivery: item.delivery } }),
  }
}

function isOrder(value: unknown): value is Order {
  if (!value || typeof value !== "object") return false
  const order = value as Order
  return typeof order.id === "string" && /^AP-\d{4}-[A-Z0-9-]+$/.test(order.id)
    && typeof order.createdAt === "string" && Number.isFinite(Date.parse(order.createdAt))
    && !!order.customer && ["name", "email", "address", "city", "postalCode"].every(key => typeof order.customer[key as keyof Customer] === "string")
    && hasOwn(shippingLabels, order.shippingMethod) && hasOwn(paymentLabels, order.paymentMethod)
    && Array.isArray(order.lines) && order.lines.length > 0 && order.lines.every(line => line && typeof line.productId === "string" && typeof line.name === "string" && typeof line.conditions === "string" && typeof line.delivery === "string" && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= MAX_QUANTITY && Number.isFinite(line.price) && line.price > 0)
    && !!order.totals && typeof order.totals.coupon === "string" && ["subtotal", "discount", "shipping", "total"].every(key => Number.isFinite(order.totals[key as keyof Totals]) && Number(order.totals[key as keyof Totals]) >= 0)
}

export function parseShop(raw: string | null): ShopState {
  try {
    const value = JSON.parse(raw ?? "null")
    if (!value || value.version !== 1) return emptyShop()
    const coupon = typeof value.coupon === "string" ? normalizeCoupon(value.coupon) : ""
    return { version: 1, cart: sanitizeCart(value.cart), coupon: hasOwn(couponRates, coupon) ? coupon : "", orders: Array.isArray(value.orders) ? value.orders.filter(isOrder) : [] }
  } catch { return emptyShop() }
}

