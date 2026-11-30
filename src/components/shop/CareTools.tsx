import { useState, type FormEvent } from "react"
import { useShop } from "../../store/ShopContext"
import LineIcon from "../LineIcon"

export default function CareTools() {
  const { openSupport, state } = useShop()
  const [folio, setFolio] = useState("")

  const handleLookup = (event: FormEvent) => {
    event.preventDefault()
    const clean = folio.trim().toUpperCase()
    if (!clean) {
      openSupport("tracking")
      return
    }
    const isTicket = /^(QJA|REC|SUG)-/.test(clean)
    openSupport(isTicket ? "tickets" : "tracking", clean)
  }

  return (
    <aside
      className="post-portal-card"
      aria-label="Centro de seguimiento y postventa"
    >
      <div className="post-portal-main">
        <div className="post-portal-copy">
          <span className="post-portal-eyebrow">Portal de postventa</span>
          <h3>Da seguimiento a tu pedido o folio de atención.</h3>
          <p>
            Ingresa tu código para consultar el estado en tiempo real o accede
            directamente a tus compras y puntos de recolección.
          </p>
        </div>

        <form className="post-portal-form" onSubmit={handleLookup}>
          <label className="sr-only" htmlFor="portal-folio-input">
            Folio de pedido o atención
          </label>
          <input
            id="portal-folio-input"
            type="text"
            maxLength={80}
            value={folio}
            onChange={(event) => setFolio(event.target.value)}
            placeholder="Ej. AP-2026-… o QJA-…"
            autoCapitalize="characters"
          />
          <button type="submit" className="button button-blue button-small">
            Consultar folio
          </button>
        </form>
      </div>

      <nav className="post-portal-links" aria-label="Accesos rápidos de postventa">
        <button
          type="button"
          className="post-portal-link"
          onClick={() => openSupport("orders")}
        >
          <LineIcon name="tag" size={16} />
          <span>Mis pedidos</span>
          {state.orders.length > 0 && (
            <span className="post-portal-badge tabular">{state.orders.length}</span>
          )}
        </button>
        <button
          type="button"
          className="post-portal-link"
          onClick={() => openSupport("tracking")}
        >
          <LineIcon name="truck" size={16} />
          <span>Seguimiento por folio</span>
        </button>
        <button
          type="button"
          className="post-portal-link"
          onClick={() => openSupport("map")}
        >
          <LineIcon name="pin" size={16} />
          <span>Punto de recolección</span>
        </button>
        <button
          type="button"
          className="post-portal-link"
          onClick={() => openSupport("policies")}
        >
          <LineIcon name="check" size={16} />
          <span>Políticas y garantías</span>
        </button>
      </nav>
    </aside>
  )
}

export function CareLocalNotice() {
  return (
    <p className="post-care-notice">
      Tu folio queda registrado para consulta inmediata en nuestro portal de
      seguimiento; el envío por correo electrónico es opcional.
    </p>
  )
}
