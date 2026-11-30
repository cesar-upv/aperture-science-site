import { useEffect, useState } from "react"
import { catalogImage } from "../../data/catalog-images"
import { formatPrice } from "../../data/catalog"
import {
  calculateTotals,
  FREE_SHIPPING_FROM,
  MAX_QUANTITY,
  productById,
  SHIPPING_RATES,
  shippingMethods,
} from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import ShopDialog from "./ShopDialog"
import InstrumentNumber from "../InstrumentNumber"
import { canAnimate } from "../../utils/gallery-motion"
import OrderSummary from "./OrderSummary"

function CartQuantityInput({
  itemName,
  value,
  onChange,
}: {
  itemName: string
  value: number
  onChange: (next: number) => void
}) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const commit = (raw: string) => {
    const parsed = Number.parseInt(raw, 10)
    const clamped = Number.isNaN(parsed)
      ? 1
      : Math.min(MAX_QUANTITY, Math.max(1, parsed))
    setDraft(String(clamped))
    if (clamped !== value) onChange(clamped)
  }

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={draft}
      aria-label={`Cantidad de ${itemName}`}
      enterKeyHint="done"
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2)
        setDraft(digits)
        if (!digits) return
        const parsed = Number.parseInt(digits, 10)
        if (parsed >= 1) {
          const clamped = Math.min(MAX_QUANTITY, parsed)
          if (clamped !== value) onChange(clamped)
          if (parsed > MAX_QUANTITY) setDraft(String(MAX_QUANTITY))
        }
      }}
      onBlur={() => commit(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault()
          commit(draft)
          event.currentTarget.blur()
        } else if (event.key === "Escape") {
          event.preventDefault()
          setDraft(String(value))
          event.currentTarget.blur()
        } else if (event.key === "ArrowUp") {
          event.preventDefault()
          onChange(Math.min(MAX_QUANTITY, value + 1))
        } else if (event.key === "ArrowDown") {
          event.preventDefault()
          onChange(Math.max(1, value - 1))
        }
      }}
    />
  )
}

export default function CartDrawer({
  onCheckout,
  onReceipt,
}: {
  onCheckout: () => void
  onReceipt: () => void
}) {
  const { state, cartOpen, setCartOpen, quantity, clear, applyCoupon, storageError } =
    useShop()
  const [code, setCode] = useState("")
  const [couponFeedback, setCouponFeedback] = useState("")

  useEffect(() => {
    if (cartOpen) setCode(state.coupon)
  }, [cartOpen, state.coupon])

  useEffect(() => {
    setCouponFeedback("")
  }, [cartOpen])

  const totals = calculateTotals(
    state.cart,
    state.coupon,
    shippingMethods(state.cart)[0],
  )

  return (
    <ShopDialog
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Tu carrito"
      titleId="shop-cart-title"
      drawer
    >
      <div className="shop-content">
        {storageError && (
          <p className="shop-error" role="alert">
            {storageError}
          </p>
        )}

        {!state.cart.length ? (
          <div className="shop-empty">
            <h3>Tu próxima gran idea empieza aquí.</h3>
            <p>Agrega un dispositivo, paquete o servicio del catálogo.</p>
            <a
              className="button button-blue"
              href="./catalogo.html#productos"
              onClick={() => setCartOpen(false)}
            >
              Explorar catálogo
            </a>
          </div>
        ) : (
          <>
            <ul className="shop-lines">
              {state.cart.map((line) => {
                const item = productById(line.productId)!
                return (
                  <li key={item.id} className="shop-line">
                    <div
                      className={`shop-line-thumb${item.imageFit === "contain" ? " is-contained" : ""}`}
                    >
                      <img
                        src={catalogImage(item)}
                        alt={item.imageDescription}
                        width="84"
                        height="70"
                      />
                    </div>
                    <div className="shop-line-info">
                      <h3>{item.name}</h3>
                      <p>
                        {formatPrice(item.price)} {item.priceUnit}
                      </p>
                      <div className="shop-line-controls">
                        <div
                          className="shop-quantity"
                          role="group"
                          aria-label={`Cantidad de ${item.name}`}
                        >
                          <button
                            type="button"
                            disabled={line.quantity <= 1}
                            aria-label={`Disminuir cantidad de ${item.name}`}
                            onClick={() => quantity(item.id, line.quantity - 1)}
                          >
                            −
                          </button>
                          <CartQuantityInput
                            itemName={item.name}
                            value={line.quantity}
                            onChange={(next) => quantity(item.id, next)}
                          />
                          <button
                            type="button"
                            disabled={line.quantity >= MAX_QUANTITY}
                            aria-label={`Aumentar cantidad de ${item.name}`}
                            onClick={() => quantity(item.id, line.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="shop-text-button"
                          onClick={(event) => {
                            const row = event.currentTarget.closest("li")
                            if (!row || !canAnimate()) {
                              quantity(item.id, 0)
                              return
                            }
                            if (row.dataset.removing) return
                            row.dataset.removing = "true"
                            const fx = row.animate(
                              [
                                { height: row.offsetHeight + "px", opacity: 1, transform: "none" },
                                { height: "0px", opacity: 0, paddingBlock: "0px", transform: "translateX(12px)" },
                              ],
                              { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" },
                            )
                            fx.onfinish = () => {
                              delete row.dataset.removing
                              quantity(item.id, 0)
                            }
                          }}
                          aria-label={`Eliminar ${item.name}`}
                        >
                          Eliminar
                        </button>
                      </div>
                      <strong className="shop-line-total">
                        <InstrumentNumber value={item.price * line.quantity} />
                      </strong>
                    </div>
                  </li>
                )
              })}
            </ul>

            <button type="button" className="shop-text-button" onClick={clear}>
              Vaciar carrito
            </button>

            <form
              className="shop-coupon"
              onSubmit={(event) => {
                event.preventDefault()
                setCouponFeedback(
                  applyCoupon(code)
                    ? "Cupón aplicado."
                    : "Cupón no válido. Verifica el código e intenta nuevamente.",
                )
              }}
            >
              <label htmlFor="shop-coupon">Cupón promocional</label>
              <div>
                <input
                  id="shop-coupon"
                  name="coupon"
                  value={code}
                  maxLength={30}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="APERTURE10"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-describedby="shop-coupon-hint"
                />
                <button type="submit" className="shop-secondary">
                  Aplicar
                </button>
              </div>
              <small id="shop-coupon-hint">
                Prueba APERTURE10 (10%) o CAKE20 (20%). Un cupón por compra,
                sobre el precio vigente.
              </small>
              <p role="status">{couponFeedback}</p>
              {state.coupon && (
                <p>
                  {state.coupon} activo ·{" "}
                  <button
                    type="button"
                    className="shop-text-button"
                    onClick={() => {
                      if (applyCoupon("")) {
                        setCode("")
                        setCouponFeedback("Cupón eliminado.")
                      }
                    }}
                  >
                    Quitar
                  </button>
                </p>
              )}
            </form>

            {shippingMethods(state.cart).includes("standard") && (
              <div className="shipping-meter">
                {totals.subtotal - totals.discount >= FREE_SHIPPING_FROM ? (
                  <strong>Envío estándar gratis desbloqueado</strong>
                ) : (
                  <>
                    Faltan{" "}
                    <InstrumentNumber
                      value={
                        FREE_SHIPPING_FROM - totals.subtotal + totals.discount
                      }
                    />{" "}
                    para el envío estándar gratis.
                  </>
                )}
                <progress
                  aria-label="Progreso hacia el envío estándar gratis"
                  max={FREE_SHIPPING_FROM}
                  value={Math.min(
                    FREE_SHIPPING_FROM,
                    totals.subtotal - totals.discount,
                  )}
                />
              </div>
            )}

            <OrderSummary totals={totals} animated />

            <p className="shop-help">
              Envío estándar gratis desde {formatPrice(FREE_SHIPPING_FROM)}{" "}
              después de descuentos. En otro caso,{" "}
              {formatPrice(SHIPPING_RATES.standard)}; Express,{" "}
              {formatPrice(SHIPPING_RATES.express)}. El paquete Desplazamiento
              Seguro conserva su envío premium sin costo.
            </p>

            <button
              type="button"
              className="button button-blue shop-primary"
              onClick={onCheckout}
            >
              Continuar con la compra
            </button>
          </>
        )}

        {!!state.orders.length && (
          <button
            type="button"
            className="shop-text-button shop-last-receipt"
            onClick={onReceipt}
          >
            Ver comprobante de mi última compra
          </button>
        )}
      </div>
    </ShopDialog>
  )
}
