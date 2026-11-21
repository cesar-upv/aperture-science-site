import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { Arrow } from "./ui"
import LineIcon from "./LineIcon"
import { DeliveryModes, PriceTag, policyIcons } from "./ProductCard"
import { catalogImage } from "../data/catalog-images"
import BundleArt from "./BundleArt"
import { AddToCartButton } from "./shop/ShopButtons"
import { dismissDialog } from "../utils/dialog-motion"
import InspectionView from "./InspectionView"
import { inspectionPoints } from "../data/inspection"
import ShopToast from "./shop/ShopToast"
import { discountPercent, inquiryHref, policyLabels, type CatalogItem } from "../data/catalog"

type Props = { items: CatalogItem[]; selectedId: string | null; onSelect: (id: string) => void; onClose: () => void }

export default function ProductDialog({ items, selectedId, onSelect, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [fullView, setFullView] = useState(false)
  const [inspect, setInspect] = useState(false)
  const dismiss = () => dismissDialog(dialog.current, onClose)
  const [quantity, setQuantity] = useState(1)
  const index = items.findIndex((item) => item.id === selectedId)
  const item = index >= 0 ? items[index] : null
  const open = item !== null

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal()
      dialog.current?.querySelector<HTMLButtonElement>(".product-dialog-close")?.focus({ preventScroll: true })
    }
    if (!open) {
      dialog.current?.close()
      setFullView(false)
    }
  }, [open])

  // A new product starts reading from the top of its details.
  useEffect(() => {
    setInspect(false)
    setQuantity(1)
    dialog.current?.querySelector(".product-dialog-info")?.scrollTo({ top: 0 })
  }, [selectedId])

  const go = (step: number) => onSelect(items[(index + step + items.length) % items.length].id)
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea")) return
    if (items.length < 2) return
    if (event.key === "ArrowRight") go(1)
    if (event.key === "ArrowLeft") go(-1)
  }

  return (
    <dialog
      ref={dialog}
      className={`product-dialog ${fullView ? "is-full" : ""}`}
      aria-labelledby="product-dialog-title"
      onCancel={event => { event.preventDefault(); dismiss() }}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(event) => { if (event.target === dialog.current) dismiss() }}
    >
      {item && (
        <div className="product-dialog-layout">
          <figure className={`product-dialog-media ${item.imageFit === "contain" ? "is-contained" : ""}`}
            style={{ "--media": `url("${catalogImage(item)}")` } as CSSProperties}>
            {inspect ? <InspectionView key={item.id} item={item} /> : item.id === "paquete-desplazamiento-seguro"
              ? <BundleArt boots={catalogImage(item)} alt={item.imageDescription} />
              : <img src={catalogImage(item)} alt={item.imageDescription} />}
            {discountPercent(item) > 0 && <span className="catalog-offer">−{discountPercent(item)}%</span>}
            {fullView && inspectionPoints[item.id] && <button type="button" className="inspect-full-toggle" aria-pressed={inspect} onClick={() => setInspect(!inspect)}>Planos</button>}
            <button type="button" className="product-dialog-zoom" onClick={() => setFullView(!fullView)} aria-pressed={fullView}>
              <LineIcon name={fullView ? "shrink" : "expand"} size={18} />
              {fullView ? "Ver ficha" : "Pantalla completa"}
            </button>
            <figcaption className="mono">{String(index + 1).padStart(2, "0")} / {items.length}<span className="product-dialog-note"> · Imagen ilustrativa</span></figcaption>
          </figure>
          <div className="product-dialog-info">
            <span className="mono catalog-category">{item.category}</span>
            <h2 id="product-dialog-title">{item.name}</h2>
            <p className="product-dialog-description">{item.description}</p>
            {inspectionPoints[item.id] && <button className="inspection-toggle" type="button" aria-pressed={inspect} onClick={() => setInspect(!inspect)}>
              <span className="inspection-switch" aria-hidden="true" />Inspección técnica
            </button>}
            <PriceTag item={item} />
            <section className="product-dialog-block" aria-label="Condiciones de compra">
              <h3><LineIcon name="swap" size={18} />Condiciones de compra</h3>
              <p className={`catalog-policy policy-${item.returns.status}`}>
                <LineIcon name={policyIcons[item.returns.status]} size={18} />
                <span><strong>Cambios y devoluciones: {policyLabels[item.returns.status].toLowerCase()}.</strong> {item.returns.label}.</span>
              </p>
              <p>{item.conditions}</p>
            </section>
            <section className="product-dialog-block" aria-label="Opciones de entrega">
              <h3><LineIcon name="truck" size={18} />Entrega</h3>
              <DeliveryModes item={item} />
              <p>{item.delivery}</p>
            </section>
            <div className="shop-product-purchase"><label htmlFor="product-quantity">Cantidad<input id="product-quantity" type="number" min="1" max="99" step="1" value={quantity} onChange={event => setQuantity(Math.min(99, Math.max(1, Math.floor(Number(event.target.value) || 1))))} /></label><AddToCartButton productId={item.id} quantity={quantity} /></div>
            <a className="button button-blue product-dialog-cta" href={inquiryHref(item)}>Solicitar cotización <Arrow diagonal /></a>
          </div>
          <div className="product-dialog-nav">
            {items.length > 1 && <>
              <button type="button" onClick={() => go(-1)} aria-label="Producto anterior"><LineIcon name="prev" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Producto siguiente"><LineIcon name="next" /></button>
            </>}
            <button type="button" className="product-dialog-close" onClick={dismiss} aria-label="Cerrar ficha"><LineIcon name="close" /></button>
          </div>
        </div>
      )}
      {open && <ShopToast modal />}
    </dialog>
  )
}
