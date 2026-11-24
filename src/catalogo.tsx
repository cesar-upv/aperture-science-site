import React, { useMemo, useState } from "react"
import ReactDOM from "react-dom/client"
import { Brand, Arrow } from "./components/ui"
import LineIcon from "./components/LineIcon"
import { useGridFlip } from "./utils/useGridFlip"
import LabStage from "./components/LabStage"
import LabInterface from "./components/LabInterface"
import SoundControl from "./components/SoundControl"
import ProductCard from "./components/ProductCard"
import ProductDialog from "./components/ProductDialog"
import CatalogOffers from "./components/CatalogOffers"
import { ShopProvider } from "./store/ShopProvider"
import ShopUI from "./components/shop/ShopUI"
import { CartButton } from "./components/shop/ShopButtons"
import StoreTrust from "./components/shop/StoreTrust"
import { matchesCatalogSearch } from "./data/catalog-search"
import portalGun from "./assets/portal-gun-polished.webp"
import { catalog, catalogGroups, contactEmail, interestFreeMonths, type CatalogGroup } from "./data/catalog"
import "./index.css"
import "./styles/catalog-page.css"
import { useLabMotion } from "./utils/useLabMotion"
import { useFilterIndicator, useStickyHeaderHeight } from "./utils/catalog-chrome"

type Filter = CatalogGroup | "todos"
type Sort = "destacados" | "menor" | "mayor"

const offersCount = catalog.filter((item) => item.prior).length

function CatalogPage() {
  useLabMotion()
  useStickyHeaderHeight()
  const {grid,change}=useGridFlip()
  const origin=React.useRef<HTMLElement|null>(null)
  function openProduct(id:string){
    const trigger=document.activeElement?.closest("article") || document.getElementById(id)
    origin.current=trigger?.querySelector<HTMLElement>(".catalog-image,.offer-flash-media,.bundle-art,img") ?? null
    setSelected(id)
  }
  const [filter, setFilter] = useState<Filter>("todos")
  const [sort, setSort] = useState<Sort>("destacados")
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const filterBar = useFilterIndicator<HTMLDivElement>(filter)

  function list(category: Filter, order: Sort, term: string) {
    const items = catalog.filter((item) => (category === "todos" || item.group === category) && matchesCatalogSearch(item, term))
    if (order === "menor") return [...items].sort((a, b) => a.price - b.price)
    if (order === "mayor") return [...items].sort((a, b) => b.price - a.price)
    return items
  }
  const visible = useMemo(() => list(filter,sort,query), [filter, sort, query])
  function updateList(category: Filter, order: Sort, term: string, update: () => void) {
    const next=list(category,order,term)
    if (next.length !== visible.length || next.some((item,index)=>item.id!==visible[index].id)) change(update)
    else update()
  }
  React.useEffect(()=>{
    if (search === query) return
    const timer=window.setTimeout(()=>updateList(filter,sort,search,()=>setQuery(search)),140)
    return ()=>clearTimeout(timer)
  },[search,query,filter,sort])
  // Browse within the visible results when possible; offers can open items hidden by the filter.
  const dialogItems = visible.some((item) => item.id === selected) ? visible : catalog
  const filters = [{ id: "todos" as Filter, label: "Todos" }, ...catalogGroups]

  return (
    <>
      <LabInterface />
      <a className="skip-link" href="#productos">Saltar al catálogo</a>
      <header className="catalog-header">
        <i className="reading-progress" aria-hidden="true" />
        <nav className="wrap catalog-nav" aria-label="Navegación del catálogo">
          <a href="./index.html#inicio" aria-label="Aperture Science, volver al inicio"><Brand /></a>
          <div className="catalog-nav-links">
            <a href="#ofertas">Ofertas</a>
            <a href="#productos">Catálogo</a>
            <a href="./index.html#atencion">Atención</a>
          </div>
          <a className="catalog-back" href="./index.html#inicio">← Volver al sitio</a>
          <SoundControl />
          <CartButton />
        </nav>
      </header>
      <main id="catalogo">
        <section className="catalog-hero" aria-labelledby="catalog-hero-title">
          <div className="wrap">
            <div className="catalog-hero-art" aria-hidden="true">
              <span className="hero-ring ring-orange" />
              <span className="hero-ring ring-blue" />
              <span className="art-model mono">ASHPD / v2.4</span>
              <img src={portalGun} alt="" />
              <LabStage kind="showroom" />
            </div>
            <span className="mono catalog-eyebrow">APERTURE SCIENCE / NUESTROS PRODUCTOS Y SERVICIOS</span>
            <h1 id="catalog-hero-title">El futuro<br /><span>está en catálogo.</span></h1>
            <div className="catalog-intro">
              <div>
                <p>Diez opciones entre dispositivos, compuestos, paquetes y servicios corporativos.</p>
                <div className="catalog-hero-actions">
                  <a className="button button-orange" href="#ofertas">Ver ofertas imperdibles <Arrow diagonal /></a>
                  <a className="catalog-text-link" href="#productos">Explorar catálogo <Arrow /></a>
                </div>
              </div>
              <dl className="catalog-hero-facts">
                <div><dt>Opciones de compra</dt><dd>{catalog.length}</dd></div>
                <div><dt>Ofertas activas</dt><dd>{offersCount}</dd></div>
                <div><dt>Meses sin intereses</dt><dd>{interestFreeMonths}</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <CatalogOffers onOpen={openProduct} />

        <section className="catalog-section wrap" id="productos" aria-labelledby="catalog-title">
          <div className="catalog-section-head">
            <div><span className="mono">CATÁLOGO DE PRODUCTOS Y SERVICIOS</span><h2 id="catalog-title">Elige tu próxima<br />gran idea.</h2></div>
            <p>Consulta precio, cambios y entrega. Toca la imagen para ver la ficha completa.</p>
          </div>
          <div className="catalog-toolbar">
            <div ref={filterBar} className="catalog-filters" role="group" aria-label="Filtrar por tipo">
              <span className="catalog-filter-indicator" aria-hidden="true" />
              {filters.map((option) => {
                const count = option.id === "todos" ? catalog.length : catalog.filter((item) => item.group === option.id).length
                return (
                  <button type="button" key={option.id} aria-pressed={filter === option.id} onClick={() => updateList(option.id,sort,query,()=>setFilter(option.id))}>
                    {option.label}<span className="mono">{count}</span>
                  </button>
                )
              })}
            </div>
            <label className="shop-search" htmlFor="catalog-search"><span className="mono">Buscar</span><input id="catalog-search" type="search" value={search} maxLength={120} onChange={event => setSearch(event.target.value)} placeholder="Nombre o categoría" /></label>
            <label className="catalog-sort">
              <span className="mono">Ordenar</span>
              <select value={sort} onChange={event => updateList(filter,event.target.value as Sort,query,()=>setSort(event.target.value as Sort))}>
                <option value="destacados">Destacados</option>
                <option value="menor">Precio: menor a mayor</option>
                <option value="mayor">Precio: mayor a menor</option>
              </select>
            </label>
          </div>
          <p className="catalog-count mono" aria-live="polite">Mostrando {visible.length} de {catalog.length} opciones</p>
          {!visible.length && <p className="shop-search-empty">No encontramos opciones con esa búsqueda y filtro. <button type="button" className="shop-text-button" onClick={() => { updateList("todos",sort,"",()=>{setSearch("");setQuery("");setFilter("todos")}) }}>Mostrar todo el catálogo</button></p>}
          <div ref={grid} className="catalog-grid">
            {visible.map((item) => (
              <ProductCard key={item.id} item={item} position={catalog.indexOf(item) + 1} total={catalog.length} onOpen={() => openProduct(item.id)} />
            ))}
            {/* Fills the free cells of the last row; CSS reads the remainder for 3 and 2 columns. */}
            <aside className="catalog-custom" data-rem3={(3 - (visible.length % 3)) % 3} data-rem2={visible.length % 2} aria-labelledby="custom-title">
              <span className="mono">PROYECTOS ESPECIALES</span>
              <h3 id="custom-title">¿Necesitas una solución a la medida?</h3>
              <p>Paquetes para laboratorios y empresas, con instalación y capacitación.</p>
              <div className="catalog-custom-actions">
                <a className="button button-orange" href={`mailto:${contactEmail}?subject=${encodeURIComponent("Proyecto a la medida")}`}>Solicitar propuesta <Arrow diagonal /></a>
                <a className="catalog-custom-link" href="./index.html#chat-atencion">Hablar con un asesor <Arrow /></a>
              </div>
            </aside>
          </div>
          <p className="catalog-note">Precios en pesos mexicanos (MXN), IVA incluido. Promociones válidas hasta agotar existencias. Imágenes ilustrativas.</p>
        </section>

        <section className="catalog-contact" aria-labelledby="catalog-contact-title">
          <div className="wrap">
            <div>
              <span className="mono">¿NECESITAS ORIENTACIÓN?</span>
              <h2 id="catalog-contact-title">Hablemos de tu proyecto.</h2>
              <p>Te ayudamos a elegir, cotizar y programar la entrega: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>
            </div>
            <div className="catalog-contact-actions">
              <a className="button button-orange" href="./index.html#chat-atencion">Abrir chat de atención <LineIcon name="chat" /></a>
              <a className="button catalog-contact-ghost" href="./index.html#quejas">Quejas y sugerencias <Arrow diagonal /></a>
            </div>
          </div>
        </section>
      </main>
      <footer className="catalog-footer"><div className="wrap"><span>APERTURE SCIENCE / CATÁLOGO DE PRODUCTOS Y SERVICIOS</span><a href="./index.html#inicio">Volver al inicio ↑</a></div><div className="wrap"><StoreTrust /></div></footer>
      <ProductDialog origin={origin.current} items={dialogItems} selectedId={selected} onSelect={setSelected} onClose={() => setSelected(null)} />
    </>
  )
}

ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><ShopProvider><CatalogPage /><ShopUI /></ShopProvider></React.StrictMode>)
