import LineIcon from "../LineIcon"
import { useShop } from "../../store/ShopContext"
import { storePolicies } from "../../data/store-policies"

export default function StoreTrust() {
  const { openSupport } = useShop()
  return <div className="store-trust">
    <ul className="store-trust-signals" aria-label="Condiciones de tienda">
      <li><LineIcon name="truck" size={19} /><span>Envío protegido<small>Transporte según cada ficha</small></span></li>
      <li><LineIcon name="check" size={19} /><span>Garantía Aperture<small>Condiciones por producto</small></span></li>
      <li><LineIcon name="card" size={19} /><span>Pagos de prueba<small>Tarjeta · Transferencia · Crédito corporativo</small></span></li>
    </ul>
    <div className="store-policy-links" role="group" aria-label="Políticas de tienda">{storePolicies.map(policy => <button type="button" key={policy.id} onClick={() => openSupport("policies", policy.id)}>{policy.title}</button>)}<span>Simulación local · Sin cobros reales</span></div>
  </div>
}
