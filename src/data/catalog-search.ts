import type { CatalogItem } from "./catalog"

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim()
export function matchesCatalogSearch(item: CatalogItem, query: string) {
  const haystack = normalize(`${item.name} ${item.category} ${item.id}`)
  return normalize(query).split(/\s+/).every(word => haystack.includes(word))
}
