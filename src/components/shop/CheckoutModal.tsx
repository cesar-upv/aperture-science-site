import { useRef, useState, type FormEvent } from "react"
import {
  calculateTotals,
  productById,
  shippingLabels,
  shippingMethods,
  validateCustomer,
  type Customer,
  type Order,
  type PaymentMethod,
  type ShippingMethod,
} from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import { playSound } from "../../utils/sound"
import ShopDialog from "./ShopDialog"
import OrderSummary from "./OrderSummary"

const displayPaymentLabels: Record<PaymentMethod, string> = {
  "test-card": "Tarjeta de crédito o débito",
  transfer: "Transferencia bancaria",
  corporate: "Crédito Corporativo Aperture",
}

const initialCustomer: Customer = {
  name: "",
  email: "",
  address: "",
  city: "",
  postalCode: "",
}

export default function CheckoutModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: (order: Order) => void
}) {
  const { state, checkout, storageError } = useShop()
  const methods = shippingMethods(state.cart)
  const [selectedShipping, setShipping] = useState<ShippingMethod>(methods[0])
  const shipping = methods.includes(selectedShipping)
    ? selectedShipping
    : methods[0]
  const [payment, setPayment] = useState<PaymentMethod>("test-card")
  const [customer, setCustomer] = useState(initialCustomer)
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>(
    {},
  )
  const [accepted, setAccepted] = useState(false)
  const [formError, setFormError] = useState("")
  const submitting = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const needsAddress = shipping === "standard" || shipping === "express"
  const total = calculateTotals(state.cart, state.coupon, shipping)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current) return
    const nextErrors = validateCustomer(customer, shipping)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      playSound("error")
      setFormError("Revisa los campos señalados.")
      requestAnimationFrame(() =>
        form.current
          ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
          ?.focus(),
      )
      return
    }
    if (!accepted) {
      playSound("error")
      setFormError("Confirma que revisaste las condiciones de compra.")
      return
    }
    submitting.current = true
    const order = checkout(
      needsAddress
        ? customer
        : { ...customer, address: "", city: "", postalCode: "" },
      shipping,
      payment,
    )
    if (order) onSuccess(order)
    else {
      submitting.current = false
      setFormError(
        "No se completó el pedido. Verifica tus datos e inténtalo nuevamente.",
      )
    }
  }

  const field = (
    key: keyof Customer,
    label: string,
    options: { type?: string; maxLength?: number; inputMode?: "numeric" } = {},
  ) => (
    <label className="shop-field" key={key} htmlFor={`checkout-${key}`}>
      <span>{label}</span>
      <input
        id={`checkout-${key}`}
        name={key}
        value={customer[key]}
        required
        maxLength={options.maxLength ?? 120}
        type={options.type ?? "text"}
        inputMode={options.inputMode}
        autoComplete="off"
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `checkout-${key}-error` : undefined}
        onChange={(event) => {
          setCustomer((previous) => ({ ...previous, [key]: event.target.value }))
          setErrors((previous) => ({ ...previous, [key]: undefined }))
        }}
      />
      {errors[key] && (
        <small id={`checkout-${key}-error`} className="shop-error">
          {errors[key]}
        </small>
      )}
    </label>
  )

  return (
    <ShopDialog
      open
      onClose={onClose}
      title="Completar compra"
      titleId="shop-checkout-title"
    >
      <form
        className="shop-content shop-checkout"
        onSubmit={submit}
        noValidate
        ref={form}
      >
        {!state.cart.length ? (
          <p role="status">
            El carrito está vacío. Cierra esta ventana para explorar el
            catálogo.
          </p>
        ) : (
          <>
            <fieldset>
              <legend>Datos de contacto</legend>
              <div className="shop-fields">
                {field("name", "Nombre")}
                {field("email", "Correo electrónico", {
                  type: "email",
                  maxLength: 180,
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend>Entrega</legend>
              <label className="shop-field" htmlFor="checkout-shipping">
                <span>Método de entrega</span>
                <select
                  id="checkout-shipping"
                  value={shipping}
                  onChange={(event) => {
                    setShipping(event.target.value as ShippingMethod)
                    setErrors({})
                  }}
                >
                  {methods.map((method) => (
                    <option key={method} value={method}>
                      {shippingLabels[method]}
                    </option>
                  ))}
                </select>
              </label>

              {needsAddress ? (
                <div className="shop-fields">
                  {field("address", "Calle y número", { maxLength: 220 })}
                  {field("city", "Ciudad")}
                  {field("postalCode", "Código postal", {
                    maxLength: 5,
                    inputMode: "numeric",
                  })}
                </div>
              ) : (
                <p className="shop-help">
                  {shipping === "pickup"
                    ? "Recolección: Muelle 4, Centro de Enriquecimiento. Lunes a viernes, 9:00 a 18:00. Presenta tu folio."
                    : "Servicio presencial en el Centro de Enriquecimiento, Sector C. Lunes a viernes, 9:00 a 18:00; agenda mediante atención al cliente. Traslado regional incluido."}
                </p>
              )}

              {needsAddress && (
                <p className="shop-help">
                  Se conservan el transporte especializado y las condiciones
                  indicadas en la ficha de cada producto.
                </p>
              )}

              {state.cart.some(
                (line) => line.productId === "certificacion-camaras",
              ) &&
                needsAddress && (
                  <p className="shop-help">
                    La certificación se realiza presencialmente en Sector C; el
                    envío corresponde a los artículos físicos.
                  </p>
                )}
            </fieldset>

            <fieldset>
              <legend>Método de pago</legend>
              {(Object.keys(displayPaymentLabels) as PaymentMethod[]).map(
                (method) => (
                  <label className="shop-radio" key={method}>
                    <input
                      type="radio"
                      name="payment"
                      value={method}
                      checked={payment === method}
                      onChange={() => setPayment(method)}
                    />
                    {displayPaymentLabels[method]}
                  </label>
                ),
              )}
            </fieldset>

            <OrderSummary totals={total} />

            <details className="shop-conditions">
              <summary>Consultar condiciones de los artículos</summary>
              {state.cart.map((line) => {
                const product = productById(line.productId)!
                return (
                  <div key={line.productId}>
                    <strong>{product.name}</strong>
                    <p>
                      {product.conditions} {product.delivery}
                    </p>
                  </div>
                )
              })}
            </details>

            <label className="shop-radio">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
              />
              He revisado las condiciones de compra y entrega de los artículos.
            </label>

            {(formError || storageError) && (
              <p className="shop-error" role="alert">
                {storageError || formError}
              </p>
            )}

            <button
              type="submit"
              className="button button-blue shop-primary"
            >
              Confirmar pedido
            </button>
          </>
        )}

        <button
          type="button"
          className="shop-text-button"
          onClick={onClose}
        >
          Volver al carrito
        </button>
      </form>
    </ShopDialog>
  )
}
