import { useRef, useState, type FormEvent } from "react"
import { formatPrice } from "../../data/catalog"
import { catalogImage } from "../../data/catalog-images"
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
import LineIcon, { type IconName } from "../LineIcon"
import ShopDialog from "./ShopDialog"
import OrderSummary from "./OrderSummary"

const paymentOptions: {
  id: PaymentMethod
  label: string
  hint: string
  icon: IconName
}[] = [
  {
    id: "test-card",
    label: "Tarjeta de crédito o débito",
    hint: "Confirmación inmediata",
    icon: "card",
  },
  {
    id: "transfer",
    label: "Transferencia bancaria",
    hint: "SPEI y banca empresarial",
    icon: "swap",
  },
  {
    id: "corporate",
    label: "Crédito Corporativo Aperture",
    hint: "Línea autorizada de cuenta",
    icon: "building",
  },
]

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
      form.current
        ?.querySelector<HTMLInputElement>('input[name="accepted"]')
        ?.focus()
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
    options: {
      type?: string
      maxLength?: number
      inputMode?: "numeric" | "email"
      autoComplete: string
      enterKeyHint?: "next" | "done"
      noCorrection?: boolean
      wide?: boolean
      placeholder?: string
    },
  ) => (
    <label
      className={`shop-field${options.wide ? " shop-field-wide" : ""}`}
      key={key}
      htmlFor={`checkout-${key}`}
    >
      <span>{label}</span>
      <input
        id={`checkout-${key}`}
        name={key}
        value={customer[key]}
        required
        maxLength={options.maxLength ?? 120}
        type={options.type ?? "text"}
        inputMode={options.inputMode}
        enterKeyHint={options.enterKeyHint ?? "next"}
        placeholder={options.placeholder}
        autoComplete={options.autoComplete}
        autoCorrect={options.noCorrection ? "off" : undefined}
        autoCapitalize={options.noCorrection ? "none" : undefined}
        spellCheck={options.noCorrection ? false : undefined}
        aria-invalid={!!errors[key]}
        aria-describedby={errors[key] ? `checkout-${key}-error` : undefined}
        onChange={(event) => {
          setCustomer((previous) => ({
            ...previous,
            [key]: event.target.value,
          }))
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
      wide
    >
      <form
        className="shop-content shop-checkout-wide"
        onSubmit={submit}
        noValidate
        ref={form}
      >
        {!state.cart.length ? (
          <div className="shop-empty">
            <p role="status">
              El carrito está vacío. Cierra esta ventana para explorar el
              catálogo.
            </p>
            <button
              type="button"
              className="shop-text-button"
              onClick={onClose}
            >
              Volver al carrito
            </button>
          </div>
        ) : (
          <div className="checkout-layout">
            <div className="checkout-main">
              <section className="checkout-section">
                <header className="checkout-section-head">
                  <span className="checkout-step-num tabular">01</span>
                  <h3>Datos de contacto</h3>
                </header>
                <div className="shop-fields">
                  {field("name", "Nombre", {
                    autoComplete: "name",
                    placeholder: "Nombre y apellido",
                  })}
                  {field("email", "Correo electrónico", {
                    type: "email",
                    inputMode: "email",
                    autoComplete: "email",
                    noCorrection: true,
                    maxLength: 180,
                    placeholder: "nombre@empresa.com",
                  })}
                </div>
              </section>

              <section className="checkout-section">
                <header className="checkout-section-head">
                  <span className="checkout-step-num tabular">02</span>
                  <h3>Envío y entrega</h3>
                </header>

                <label className="shop-field" htmlFor="checkout-shipping">
                  <span>Método de entrega</span>
                  <select
                    id="checkout-shipping"
                    name="shipping"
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
                    {field("address", "Calle y número", {
                      autoComplete: "street-address",
                      maxLength: 220,
                      wide: true,
                      placeholder: "Calle, número exterior e interior",
                    })}
                    {field("city", "Ciudad", {
                      autoComplete: "address-level2",
                      placeholder: "Ciudad o municipio",
                    })}
                    {field("postalCode", "Código postal", {
                      autoComplete: "postal-code",
                      maxLength: 5,
                      inputMode: "numeric",
                      enterKeyHint: "done",
                      placeholder: "00000",
                    })}
                  </div>
                ) : (
                  <p className="checkout-info-banner">
                    {shipping === "pickup"
                      ? "Recolección en Muelle 4, Centro de Enriquecimiento. Lunes a viernes, 9:00 a 18:00. Presenta tu folio al llegar."
                      : "Servicio presencial en el Centro de Enriquecimiento, Sector C. Lunes a viernes, 9:00 a 18:00; traslado regional incluido."}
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
                      La certificación se realiza presencialmente en Sector C;
                      el envío corresponde a los artículos físicos.
                    </p>
                  )}
              </section>

              <section className="checkout-section">
                <header className="checkout-section-head">
                  <span className="checkout-step-num tabular">03</span>
                  <h3>Método de pago</h3>
                </header>
                <fieldset className="checkout-payment-fieldset">
                  <legend className="sr-only">Método de pago</legend>
                  <div className="checkout-payment-grid">
                    {paymentOptions.map((option) => (
                      <label
                        className={`checkout-payment-card${payment === option.id ? " is-selected" : ""}`}
                        key={option.id}
                      >
                        <input
                          type="radio"
                          name="payment"
                          value={option.id}
                          checked={payment === option.id}
                          onChange={() => setPayment(option.id)}
                        />
                        <span className="checkout-payment-icon" aria-hidden="true">
                          <LineIcon name={option.icon} size={18} />
                        </span>
                        <span className="checkout-payment-copy">
                          <strong>{option.label}</strong>
                          <small>{option.hint}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              </section>
            </div>

            <aside className="checkout-sidebar" aria-label="Resumen de tu pedido">
              <div className="checkout-sidebar-card">
                <h3 className="checkout-sidebar-title">Resumen del pedido</h3>

                <ul className="checkout-mini-lines">
                  {state.cart.map((line) => {
                    const product = productById(line.productId)!
                    return (
                      <li key={line.productId}>
                        <div
                          className={`checkout-mini-thumb${product.imageFit === "contain" ? " is-contained" : ""}`}
                        >
                          <img src={catalogImage(product)} alt="" />
                        </div>
                        <div className="checkout-mini-info">
                          <strong>{product.name}</strong>
                          <span>Cantidad: {line.quantity}</span>
                        </div>
                        <span className="checkout-mini-price tabular">
                          {formatPrice(product.price * line.quantity)}
                        </span>
                      </li>
                    )
                  })}
                </ul>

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

                <label className="shop-radio checkout-consent">
                  <input
                    type="checkbox"
                    name="accepted"
                    checked={accepted}
                    aria-invalid={!accepted && !!formError}
                    onChange={(event) => {
                      setAccepted(event.target.checked)
                      if (event.target.checked) setFormError("")
                    }}
                  />
                  <span>
                    He revisado las condiciones de compra y entrega de los
                    artículos.
                  </span>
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

                <button
                  type="button"
                  className="shop-text-button checkout-back-link"
                  onClick={onClose}
                >
                  ← Volver al carrito
                </button>
              </div>
            </aside>
          </div>
        )}
      </form>
    </ShopDialog>
  )
}
