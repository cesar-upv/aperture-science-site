import React, { useMemo, useState } from "react"
import ReactDOM from "react-dom/client"
import { Brand, Arrow } from "./components/ui"
import LineIcon from "./components/LineIcon"
import SoundControl from "./components/SoundControl"
import ProductCard from "./components/ProductCard"
import ProductDialog from "./components/ProductDialog"
import CatalogOffers from "./components/CatalogOffers"
import FloatingChat from "./components/FloatingChat"
import { ShopProvider } from "./store/ShopProvider"
import { useShop } from "./store/ShopContext"
import ShopUI from "./components/shop/ShopUI"
import { CartButton } from "./components/shop/ShopButtons"
import StoreTrust from "./components/shop/StoreTrust"
import { matchesCatalogSearch } from "./data/catalog-search"
import chamberImg from "./assets/test-chamber.webp"
import {
  catalog,
  catalogGroups,
  contactEmail,
  type CatalogGroup,
} from "./data/catalog"
import "./index.css"
import "./styles/aperture.css"

type Filter = CatalogGroup | "todos"
type Sort = "destacados" | "menor" | "mayor"

function CatalogPage() {
  const { openSupport } = useShop()
  const [filter, setFilter] = useState<Filter>("todos")
  const [sort, setSort] = useState<Sort>("destacados")
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const visible = useMemo(() => {
    const items = catalog.filter(
      (item) =>
        (filter === "todos" || item.group === filter) &&
        matchesCatalogSearch(item, search),
    )
    if (sort === "menor") return [...items].sort((a, b) => a.price - b.price)
    if (sort === "mayor") return [...items].sort((a, b) => b.price - a.price)
    return items
  }, [filter, sort, search])

  const dialogItems = visible.some((item) => item.id === selected)
    ? visible
    : catalog

  const filters = [{ id: "todos" as Filter, label: "Todos" }, ...catalogGroups]
  const rem3 = (3 - (visible.length % 3)) % 3

  return (
    <>
      <a className="skip-link" href="#productos">
        Saltar al catálogo
      </a>

      <header className="site-header is-solid">
        <nav className="wrap nav-bar" aria-label="Navegación del catálogo">
          <a
            href="./index.html#inicio"
            className="brand-link"
            aria-label="Aperture Science, volver al inicio"
          >
            <Brand />
          </a>

          <div className="desktop-links">
            <a href="#ofertas">Ofertas</a>
            <a href="#productos">Catálogo</a>
            <button
              type="button"
              className="nav-action-link"
              onClick={() => openSupport("orders")}
            >
              Mis pedidos
            </button>
            <a href="./index.html#atencion">Atención</a>
            <a href="./index.html#inicio">← Volver al sitio</a>
          </div>

          <div className="nav-utilities">
            <SoundControl />
            <CartButton />
          </div>
        </nav>
      </header>

      <main id="catalogo">
        <section
          className="catalog-masthead"
          aria-labelledby="catalog-hero-title"
        >
          <div className="wrap catalog-masthead-row">
            <div>
              <h1 id="catalog-hero-title">El futuro está en catálogo.</h1>
              <p>
                Diez opciones entre dispositivos, compuestos, paquetes y
                servicios corporativos.
              </p>
            </div>
            <a className="button button-orange" href="#ofertas">
              Ver ofertas imperdibles <Arrow diagonal />
            </a>
          </div>
        </section>

        <CatalogOffers onOpen={setSelected} />

        <section
          className="catalog-section"
          id="productos"
          aria-labelledby="catalog-title"
        >
          <div className="wrap">
            <div className="section-header">
              <h2 id="catalog-title">Catálogo de productos y servicios</h2>
              <p>
                Consulta precio, cambios y entrega. Toca la imagen para ver la
                ficha completa.
              </p>
            </div>

            <div className="catalog-toolbar">
              <div
                className="segmented catalog-filters"
                role="group"
                aria-label="Filtrar por tipo"
              >
                {filters.map((option) => {
                  const count =
                    option.id === "todos"
                      ? catalog.length
                      : catalog.filter((item) => item.group === option.id)
                          .length
                  return (
                    <button
                      type="button"
                      key={option.id}
                      aria-pressed={filter === option.id}
                      onClick={() => setFilter(option.id)}
                    >
                      {option.label}
                      <span className="tabular">{count}</span>
                    </button>
                  )
                })}
              </div>

              <div className="catalog-controls-right">
                <label className="catalog-input-group" htmlFor="catalog-search">
                  <span>Buscar</span>
                  <input
                    id="catalog-search"
                    type="search"
                    value={search}
                    maxLength={120}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Nombre o categoría"
                  />
                </label>

                <label className="catalog-input-group" htmlFor="catalog-sort">
                  <span>Ordenar</span>
                  <select
                    id="catalog-sort"
                    value={sort}
                    onChange={(event) => setSort(event.target.value as Sort)}
                  >
                    <option value="destacados">Destacados</option>
                    <option value="menor">Precio: menor a mayor</option>
                    <option value="mayor">Precio: mayor a menor</option>
                  </select>
                </label>
              </div>
            </div>

            <p className="catalog-count" aria-live="polite">
              Mostrando {visible.length} de {catalog.length} opciones
            </p>

            {!visible.length && (
              <p className="shop-empty">
                No encontramos opciones con esa búsqueda y filtro.{" "}
                <button
                  type="button"
                  className="text-action"
                  onClick={() => {
                    setSearch("")
                    setFilter("todos")
                  }}
                >
                  Mostrar todo el catálogo
                </button>
              </p>
            )}

            <div className="catalog-grid">
              {visible.map((item) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  onOpen={() => setSelected(item.id)}
                />
              ))}

              {visible.length > 0 && (
                <aside
                  className="catalog-solutions-tile"
                  data-span={rem3 === 0 ? 3 : rem3}
                  aria-labelledby="custom-title"
                >
                  <div className="catalog-solutions-media">
                    <img
                      src={chamberImg}
                      alt="Instalaciones y cámaras de prueba de Aperture Science"
                      loading="lazy"
                    />
                  </div>
                  <div className="catalog-solutions-body">
                    <span className="catalog-solutions-eyebrow">
                      Proyectos especiales y volumen corporativo
                    </span>
                    <h3 id="custom-title">
                      ¿Necesitas una solución a la medida?
                    </h3>
                    <p>
                      Diseñamos paquetes para laboratorios, centros de
                      investigación y empresas con instalación en sitio,
                      capacitación técnica y precios preferenciales desde cinco
                      unidades.
                    </p>
                    <ul className="catalog-solutions-list">
                      <li>Instalación y calibración en sitio por especialistas</li>
                      <li>Capacitación certificada para equipos operativos</li>
                      <li>Cotización corporativa desde cinco unidades</li>
                    </ul>
                    <div className="catalog-solutions-actions">
                      <a
                        className="button button-orange"
                        href={`mailto:${contactEmail}?subject=${encodeURIComponent("Proyecto a la medida")}`}
                      >
                        Solicitar propuesta <Arrow diagonal />
                      </a>
                      <button
                        type="button"
                        className="button button-dark-outline"
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent("aperture:open-chat"),
                          )
                        }
                      >
                        Hablar con un asesor <LineIcon name="chat" size={16} />
                      </button>
                    </div>
                  </div>
                </aside>
              )}
            </div>

            <p className="catalog-note">
              Precios en pesos mexicanos (MXN), IVA incluido. Promociones
              válidas hasta agotar existencias. Imágenes ilustrativas.
            </p>
          </div>
        </section>

        <section
          className="catalog-contact"
          aria-labelledby="catalog-contact-title"
        >
          <div className="wrap catalog-contact-inner">
            <div>
              <h2 id="catalog-contact-title">Hablemos de tu proyecto.</h2>
              <p>
                Te ayudamos a elegir, cotizar y programar la entrega:{" "}
                <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
              </p>
            </div>
            <div className="catalog-contact-actions">
              <button
                type="button"
                className="button button-blue"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("aperture:open-chat"))
                }
              >
                Abrir chat de atención <LineIcon name="chat" size={18} />
              </button>
              <a className="text-action" href="./index.html#quejas">
                Quejas y sugerencias <Arrow diagonal />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <div className="footer-top">
            <a href="./index.html#inicio" aria-label="Aperture Science, inicio">
              <Brand inverted />
            </a>
            <a
              className="button button-dark-outline button-small"
              href="./index.html#inicio"
            >
              Volver al inicio ↑
            </a>
          </div>
          <StoreTrust />
          <div className="footer-bottom">
            <span>Aperture Science · Catálogo de productos y servicios</span>
            <span>La ciencia continúa.</span>
          </div>
        </div>
      </footer>

      <ProductDialog
        items={dialogItems}
        selectedId={selected}
        onSelect={setSelected}
        onClose={() => setSelected(null)}
      />
      <FloatingChat />
    </>
  )
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ShopProvider>
      <CatalogPage />
      <ShopUI />
    </ShopProvider>
  </React.StrictMode>,
)
