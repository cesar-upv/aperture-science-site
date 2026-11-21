import { contactEmail, formatPrice } from "./catalog.ts"
import { FREE_SHIPPING_FROM, SHIPPING_RATES } from "../store/commerce.ts"

export const storePolicies = [
  { id: "shipping", title: "Envíos", paragraphs: [
    `En esta simulación, el envío estándar cuesta ${formatPrice(SHIPPING_RATES.standard)} y tarda de 3 a 5 días hábiles; Express cuesta ${formatPrice(SHIPPING_RATES.express)} y tarda de 1 a 2 días hábiles. El estándar es gratuito desde ${formatPrice(FREE_SHIPPING_FROM)} después de descuentos. El paquete Desplazamiento Seguro conserva el envío premium sin costo.`,
    "El transporte especializado indicado en cada ficha se mantiene. La recolección en Muelle 4 solo está disponible cuando todos los artículos físicos del carrito la permiten. Los servicios de certificación se realizan presencialmente en Sector C y conservan el traslado regional incluido.",
    "Las fechas del rastreador y los movimientos son simulados. Ningún pedido de prueba produce un envío real.",
  ] },
  { id: "returns", title: "Devoluciones", paragraphs: [
    "La garantía Aperture y las posibilidades de cambio o devolución se consultan en la ficha de cada producto; no existe una devolución general que sustituya esas condiciones. Se respetan los precintos, plazos y restricciones indicados en el catálogo.",
    "Los pedidos conservan una copia de sus condiciones en el comprobante. La certificación mantiene el reembolso del 80% con 15 días de aviso, según su ficha.",
    `Para una consulta, registra un folio en atención al cliente o prepara de forma opcional un correo a ${contactEmail}. Estas políticas son ficticias y las compras de prueba no generan cobros ni reembolsos reales.`,
  ] },
  { id: "privacy", title: "Privacidad", paragraphs: [
    "El carrito, el cupón y los pedidos de prueba se guardan en aperture.shop.v1 dentro de este navegador. Los pedidos incluyen los datos ficticios capturados en el checkout. Los folios, mensajes y referencias de atención se guardan en aperture.care.v1; ese registro no conserva el nombre ni el correo del formulario.",
    "El formulario registra el folio localmente sin abrir aplicaciones externas. Si eliges la acción opcional de correo, tu aplicación de correo recibirá el borrador con los datos del formulario; tú decides si lo envías. Usa únicamente datos ficticios durante la prueba.",
    "No hay un servidor de pedidos, cobros reales ni una cuenta de cliente. Los registros no se transfieren a otro dispositivo y pueden desaparecer al borrar los datos del sitio o usar un modo de navegación que no los conserve. Puedes eliminarlos desde la configuración de almacenamiento de tu navegador.",
  ] },
] as const

export function findStorePolicy(id: string) { return storePolicies.find(policy => policy.id === id) ?? null }
