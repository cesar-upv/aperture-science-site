import { useEffect, useState } from "react"
import type { Order } from "../../store/commerce"
import { useShop } from "../../store/ShopContext"
import { playSound } from "../../utils/sound"
import LineIcon from "../LineIcon"

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const textarea = document.createElement("textarea")
  textarea.value = text
  textarea.setAttribute("readonly", "")
  textarea.style.position = "fixed"
  textarea.style.opacity = "0"
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand("copy")
  textarea.remove()
}

export default function OrderLaunchStage({ order }: { order: Order }) {
  const { notify } = useShop()
  const [copied, setCopied] = useState(false)
  const orbital =
    order.shippingMethod === "standard" || order.shippingMethod === "express"
  const pickup = order.shippingMethod === "pickup"

  const routeLabel = pickup
    ? "Recolección · Muelle 4"
    : orbital
      ? "Envío programado"
      : "Traslado · Sector C"

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  async function handleCopy() {
    try {
      await copyText(order.id)
      setCopied(true)
      playSound("valid")
      notify(`Folio ${order.id} copiado al portapapeles.`)
    } catch {
      notify("No se pudo copiar automáticamente. Selecciona el folio.")
    }
  }

  return (
    <div
      className="launch-stage"
      data-orbital={orbital}
      data-finished="true"
      data-method={order.shippingMethod}
    >
      <div className="launch-hud">
        <span>Despacho autorizado</span>
        <span>Confirmado</span>
      </div>
      <div className="launch-route-bar" aria-hidden="true">
        <div className="launch-route-fill" />
      </div>
      <div className="launch-final">
        <span className="launch-route-label">{routeLabel}</span>
        <button
          type="button"
          className={`launch-folio-copy${copied ? " is-copied" : ""}`}
          data-copied={copied ? "true" : undefined}
          onClick={handleCopy}
          aria-label={`Copiar folio ${order.id}`}
          title="Copiar folio"
        >
          <span className="launch-copy-icon" aria-hidden="true">
            <LineIcon name={copied ? "check" : "copy"} size={18} />
          </span>
          <strong>{order.id}</strong>
        </button>
      </div>
    </div>
  )
}
