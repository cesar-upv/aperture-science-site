import { useShop } from "../../store/ShopContext"

export default function CareTools() {
  const { openSupport } = useShop()
  return <aside className="post-care-tools" aria-label="Consultas de postventa y recolección">
    <div className="post-actions"><button type="button" className="shop-secondary" onClick={() => openSupport("orders")}>Mis pedidos y rastreo</button><button type="button" className="shop-secondary" onClick={() => openSupport("tickets")}>Consultar folio de atención</button><button type="button" className="shop-secondary" onClick={() => openSupport("map")}>Ver punto de recolección</button></div>
    <p className="shop-help">Consultas simuladas y folios guardados en este navegador. Ubicación ficticia.</p>
  </aside>
}

export function CareLocalNotice() { return <p className="post-care-notice">Registro de seguimiento local y simulado. Usa datos ficticios. El folio y el mensaje se guardan en este navegador; el correo solo se prepara si eliges la acción opcional.</p> }
