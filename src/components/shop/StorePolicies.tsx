import { useState } from "react"
import { formatPrice } from "../../data/catalog"
import { FREE_SHIPPING_FROM, SHIPPING_RATES } from "../../store/commerce"

type PolicyId = "shipping" | "returns" | "privacy"

const corporatePolicies: { id: PolicyId; title: string; paragraphs: string[] }[] = [
  {
    id: "shipping",
    title: "Envíos",
    paragraphs: [
      `El envío estándar tiene una tarifa de ${formatPrice(SHIPPING_RATES.standard)} con un plazo estimado de 3 a 5 días hábiles; la modalidad Express cuesta ${formatPrice(SHIPPING_RATES.express)} y entrega en 1 a 2 días hábiles. El envío estándar es gratuito a partir de ${formatPrice(FREE_SHIPPING_FROM)} después de descuentos. El paquete Desplazamiento Seguro incluye envío premium asegurado sin costo.`,
      "Cada artículo conserva el transporte especializado señalado en su ficha técnica. La recolección en Muelle 4 del Centro de Enriquecimiento está disponible cuando todos los artículos físicos del pedido la admiten. Los servicios de certificación se realizan presencialmente en Sector C con traslado regional incluido.",
      "El seguimiento por folio muestra las etapas de preparación, calibración y despacho en días hábiles.",
    ],
  },
  {
    id: "returns",
    title: "Devoluciones",
    paragraphs: [
      "Las condiciones de cambio, garantía y devolución aplican de acuerdo con la ficha de cada producto: cambio de talla en calzado, garantía por defecto de fábrica en dispositivos, devoluciones con precinto intacto en compuestos químicos y términos específicos en fabricaciones a medida.",
      "Para iniciar una solicitud de cambio, garantía o aclaración, comunícate con nuestro equipo desde Atención al cliente o registra tu folio en el apartado de quejas y sugerencias.",
    ],
  },
  {
    id: "privacy",
    title: "Privacidad",
    paragraphs: [
      "Aperture Science resguarda los datos de contacto, entrega y facturación exclusivamente para gestionar pedidos, coordinar entregas especializadas y dar seguimiento a folios de atención al cliente.",
      "La información proporcionada en el formulario de quejas y sugerencias se emplea únicamente para analizar cada caso, proponer una solución y confirmar el cierre con el solicitante.",
      "Puedes consultar o solicitar la actualización de tus datos escribiendo a atencion@aperturescience.example en horario laboral de lunes a viernes, de 9:00 a 18:00 h.",
    ],
  },
]

export default function StorePolicies({
  initialPolicy = "shipping",
}: {
  initialPolicy?: string
}) {
  const validInitial = corporatePolicies.some((item) => item.id === initialPolicy)
    ? (initialPolicy as PolicyId)
    : "shipping"
  const [selected, setSelected] = useState<PolicyId>(validInitial)
  const policy = corporatePolicies.find((item) => item.id === selected)!

  return (
    <section
      className="store-policies store-policies-wide"
      aria-label="Políticas de Aperture Science"
    >
      <div
        className="policies-rail"
        role="tablist"
        aria-label="Elegir política"
      >
        {corporatePolicies.map((item) => (
          <button
            type="button"
            role="tab"
            key={item.id}
            className="policy-tab"
            aria-selected={selected === item.id}
            onClick={() => setSelected(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>

      <article key={policy.id} role="tabpanel" aria-live="polite">
        <h3 className="post-subtitle">{policy.title}</h3>
        {policy.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </article>
    </section>
  )
}
