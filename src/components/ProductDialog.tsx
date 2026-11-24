import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { flushSync } from "react-dom"
import { imageTransfer, flyProduct, canAnimate } from "../utils/gallery-motion"
import { playSound } from "../utils/sound"
import { cardTilt } from "../utils/card-tilt"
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

type Props = { origin: HTMLElement | null; items: CatalogItem[]; selectedId: string | null; onSelect: (id: string) => void; onClose: () => void }

export default function ProductDialog({ origin, items, selectedId, onSelect, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [fullView, setFullView] = useState(false)
  const [inspect, setInspect] = useState(false)
  const trigger=useRef<HTMLElement|null>(null)
  const opening=useRef<Animation|undefined>(undefined)
  const media=()=>dialog.current?.querySelector<HTMLElement>(".product-dialog-media") ?? null
  const dismiss = () => {
    const panel=dialog.current
    if(!panel || panel.dataset.exiting)return
    opening.current?.cancel()
    const closingTarget=selectedId ? document.getElementById(selectedId)?.querySelector<HTMLElement>(".catalog-image") ?? null : null
    const flight=flyProduct(closingTarget,media(),true)
    if(!flight){dismissDialog(panel,onClose);return}
    panel.dataset.exiting="true"
    flight.finished.then(onClose,onClose).finally(()=>delete panel.dataset.exiting)
  }
  function zoom(){
    const before=media()?.getBoundingClientRect()
    flushSync(()=>setFullView(!fullView))
    imageTransfer(media(),before)
  }
  const [quantity, setQuantity] = useState(1)
  const index = items.findIndex((item) => item.id === selectedId)
  const item = index >= 0 ? items[index] : null
  const open = item !== null

  useEffect(() => {
    if (open && !dialog.current?.open) {
      trigger.current=document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.current?.showModal()
      opening.current=flyProduct(origin,media())
      playSound("hydraulic")
      dialog.current?.querySelector<HTMLButtonElement>(".product-dialog-close")?.focus({ preventScroll: true })
    }
    if (!open) {
      if(dialog.current?.open){dialog.current.close();trigger.current?.focus({preventScroll:true})}
      setFullView(false)
    }
  }, [open])

  // A new product starts reading from the top of its details.
  useEffect(() => {
    setInspect(false)
    setQuantity(1)
    dialog.current?.querySelector(".product-dialog-info")?.scrollTo({ top: 0 })
  }, [selectedId])

  const go = (step: number) => {
    if(dialog.current?.dataset.exiting)return
    opening.current?.cancel()
    const next=items[(index + step + items.length) % items.length].id
    const figure=media()
    if(next===selectedId || !figure || !canAnimate()){onSelect(next);return}
    const old=figure.querySelector<HTMLElement>(":scope > img,:scope > .bundle-art,:scope > .inspection")?.cloneNode(true) as HTMLElement|undefined
    flushSync(()=>onSelect(next))
    const incoming=figure.querySelector<HTMLElement>(":scope > img,:scope > .bundle-art")
    incoming?.animate([{transform:`perspective(700px) translateX(${step*26}%) rotateY(${step*17}deg) scale(.85)`,opacity:.1},{transform:"none",opacity:1}],{duration:360})
    if(old){
      old.removeAttribute("id");old.querySelectorAll("[id]").forEach(el=>el.removeAttribute("id"))
      old.inert=true;old.setAttribute("aria-hidden","true");old.classList.add("departing-product")
      figure.append(old)
      const fx=old.animate([{transform:"none",opacity:1},{transform:`perspective(700px) translateX(${-step*32}%) scale(.74)`,opacity:0}],{duration:210})
      fx.onfinish=()=>old.remove()
    }
    if(figure) { const flash=figure.querySelector(".product-atmosphere");flash?.animate([{opacity:1},{opacity:.25}],{duration:400}) }
    dialog.current?.querySelectorAll(".product-dialog-info > *").forEach((node,index)=>node.animate([{opacity:.25,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:230,delay:Math.min(index,5)*24,fill:"backwards"}))
    playSound("portal")
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLElement && event.target.closest("input, select, textarea")) return
    if (items.length < 2) return
    if(event.key==="ArrowRight" || event.key==="ArrowLeft"){event.preventDefault();go(event.key==="ArrowRight" ? 1 : -1)}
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
          <figure {...cardTilt} data-item={item.id} data-group={item.group} className={`product-dialog-media ${item.imageFit === "contain" ? "is-contained" : ""}`}
            style={{ "--media": `url("${catalogImage(item)}")` } as CSSProperties}>
            {inspect ? <InspectionView key={item.id} item={item} /> : item.id === "paquete-desplazamiento-seguro"
              ? <BundleArt boots={catalogImage(item)} alt={item.imageDescription} />
              : <img src={catalogImage(item)} alt={item.imageDescription} />}
            <i className="product-atmosphere" aria-hidden="true" />
            {discountPercent(item) > 0 && <span className="catalog-offer">−{discountPercent(item)}%</span>}
            {fullView && inspectionPoints[item.id] && <button type="button" className="inspect-full-toggle" aria-pressed={inspect} onClick={() => setInspect(!inspect)}>Planos</button>}
            <button type="button" className="product-dialog-zoom" onClick={zoom} aria-pressed={fullView}>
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
            <div className="shop-product-purchase">
              <div className="quantity-field">
                <label htmlFor="product-quantity">Cantidad</label>
                <div className="quantity-stepper">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(current => Math.max(1, current - 1))}
                  >&minus;</button>
                  <input id="product-quantity" type="number" min="1" max="99" step="1" inputMode="numeric" value={quantity} onChange={event => setQuantity(Math.min(99, Math.max(1, Math.floor(Number(event.target.value) || 1))))} />
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    disabled={quantity >= 99}
                    onClick={() => setQuantity(current => Math.min(99, current + 1))}
                  >+</button>
                </div>
              </div>
              <AddToCartButton productId={item.id} quantity={quantity} />
            </div>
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
