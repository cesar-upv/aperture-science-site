import LineIcon from "../LineIcon"
import { useShop } from "../../store/ShopContext"
import { storePolicies } from "../../data/store-policies"

export default function StoreTrust() {
  const { openSupport } = useShop()
  return (
    <div className="store-trust">
      <ul className="store-trust-signals" aria-label="Condiciones de tienda">
        <li>
          <LineIcon name="truck" size={19} />
          <span>
            Envío protegido
            <small>Transporte especializado según cada ficha</small>
          </span>
        </li>
        <li>
          <LineIcon name="check" size={19} />
          <span>
            Garantía Aperture
            <small>Cobertura y condiciones por producto</small>
          </span>
        </li>
        <li>
          <LineIcon name="card" size={19} />
          <span>
            Métodos de pago
            <small>Tarjeta · Transferencia · Crédito corporativo</small>
          </span>
        </li>
      </ul>
      <div
        className="store-policy-links"
        role="group"
        aria-label="Políticas de tienda"
      >
        {storePolicies.map((policy) => (
          <button
            type="button"
            key={policy.id}
            onClick={() => openSupport("policies", policy.id)}
          >
            {policy.title}
          </button>
        ))}
      </div>
    </div>
  )
}
