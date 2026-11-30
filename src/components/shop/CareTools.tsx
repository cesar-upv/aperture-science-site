import { useShop } from "../../store/ShopContext"

export default function CareTools() {
  const { openSupport } = useShop()
  return (
    <aside
      className="post-care-tools post-care-tools-inline"
      aria-label="Consultas de postventa y recolección"
    >
      <div className="post-care-tools-copy">
        <span className="post-care-tools-title">Accesos de postventa</span>
        <p className="shop-help">
          Consulta el estado de tus pedidos, folios de atención o puntos de
          entrega en el Centro de Enriquecimiento.
        </p>
      </div>
      <div className="post-actions">
        <button
          type="button"
          className="shop-secondary"
          onClick={() => openSupport("orders")}
        >
          Mis pedidos y rastreo
        </button>
        <button
          type="button"
          className="shop-secondary"
          onClick={() => openSupport("tickets")}
        >
          Consultar folio de atención
        </button>
        <button
          type="button"
          className="shop-secondary"
          onClick={() => openSupport("map")}
        >
          Ver punto de recolección
        </button>
      </div>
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
