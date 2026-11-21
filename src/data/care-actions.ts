import { catalog, type CatalogItem } from "./catalog.ts"
import { couponRates } from "../store/commerce.ts"

export const careQuickActions = [
  { id: "tracking", label: "Rastrear mi pedido" },
  { id: "budget", label: "Recomiéndame algo económico" },
  { id: "map", label: "Punto de recolección" },
  { id: "glados", label: "Protocolo GLaDOS: ¿hay recompensa?" },
] as const

export type CareActionReply = { text: string; products?: CatalogItem[]; panel?: "tracking" | "map" }
export function cheapestProducts(items: CatalogItem[] = catalog, limit = 3) {
  return [...items].sort((a, b) => a.price - b.price || a.id.localeCompare(b.id)).slice(0, Math.max(0, Math.floor(limit)))
}

export function careActionReply(id: string): CareActionReply | null {
  if (id === "tracking") return { text: "Abrimos el rastreador. Introduce tu folio de compra o elige una guía de ejemplo.", panel: "tracking" }
  if (id === "map") return { text: "Abrimos el plano de instalaciones. La recolección se realiza en Muelle 4 para los artículos que la permiten.", panel: "map" }
  if (id === "budget") return { text: "Estas son las tres opciones de menor precio del catálogo. Consulta su ficha para conocer las condiciones y el costo de entrega.", products: cheapestProducts() }
  if (id === "glados") return { text: `Prueba superada. El pastel sigue en revisión, pero tu recompensa está lista: GLADOS15, ${couponRates.GLADOS15}% de descuento. Escríbelo en el carrito; se aplica un cupón por compra sobre el precio vigente.` }
  return null
}
