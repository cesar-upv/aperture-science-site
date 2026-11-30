import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { playSound } from "../utils/sound"
import { Arrow } from "./ui"
import LineIcon from "./LineIcon"
import { DeliveryModes, PriceTag, policyIcons } from "./ProductCard"
import { catalogImage } from "../data/catalog-images"
import BundleArt from "./BundleArt"
import { AddToCartButton } from "./shop/ShopButtons"
import InspectionView from "./InspectionView"
import { inspectionPoints } from "../data/inspection"
import ShopToast from "./shop/ShopToast"
import { inquiryHref, policyLabels, type CatalogItem } from "../data/catalog"

type Props = {
  items: CatalogItem[]
  selectedId: string | null
  onSelect: (id: string) => void
  onClose: () => void
}

export default function ProductDialog({
  items,
  selectedId,
  onSelect,
  onClose,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const [fullView, setFullView] = useState(false)
  const [inspect, setInspect] = useState(false)
  const [quantity, setQuantity] = useState(1)

  const index = items.findIndex((item) => item.id === selectedId)
  const item = index >= 0 ? items[index] : null
  const open = item !== null

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) {
      trigger.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      node.showModal()
      playSound("hydraulic")
      node
        .querySelector<HTMLButtonElement>(".product-dialog-close")
        ?.focus({ preventScroll: true })
    }
    if (!open) {
      if (node.open) {
        node.close()
        trigger.current?.focus({ preventScroll: true })
      }
      setFullView(false)
    }
  }, [open])

  useEffect(() => {
    setInspect(false)
    setQuantity(1)
    dialog.current?.querySelector(".product-dialog-info")?.scrollTo({ top: 0 })
  }, [selectedId])

  const go = (step: number) => {
    if (items.length < 2) return
    const next = items[(index + step + items.length) % items.length].id
    onSelect(next)
    playSound("portal")
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("input, select, textarea")
    ) {
      return
    }
    if (items.length < 2) return
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault()
      go(event.key === "ArrowRight" ? 1 : -1)
    }
  }

  return (
    <dialog
      ref={dialog}
      className={`product-dialog${fullView ? " is-full" : ""}`}
      aria-labelledby="product-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      {item && (
        <div className="product-dialog-layout">
          <figure
            className={`product-dialog-media${item.imageFit === "contain" ? " is-contained" : ""}`}
          >
            {inspect ? (
              <InspectionView key={item.id} item={item} />
            ) : item.id === "paquete-desplazamiento-seguro" ? (
              <BundleArt
                boots={catalogImage(item)}
                alt={item.imageDescription}
              />
            ) : (
              <img src={catalogImage(item)} alt={item.imageDescription} />
            )}

            <button
              type="button"
              className="product-dialog-zoom"
              onClick={() => setFullView(!fullView)}
              aria-pressed={fullView}
            >
              <LineIcon name={fullView ? "shrink" : "expand"} size={16} />
              {fullView ? "Ver ficha" : "Pantalla completa"}
            </button>

            {!inspect && (
              <figcaption>
                {index + 1} / {items.length} · Imagen ilustrativa
              </figcaption>
            )}
          </figure>

          <div className="product-dialog-info">
            <span className="catalog-category">{item.category}</span>
            <h2 id="product-dialog-title">{item.name}</h2>
            <p className="product-dialog-description">{item.description}</p>

            {inspectionPoints[item.id] && (
              <button
                className="inspection-toggle"
                type="button"
                aria-pressed={inspect}
                onClick={() => setInspect(!inspect)}
              >
                {inspect ? "Ocultar inspección técnica" : "Inspección técnica"}
              </button>
            )}

            <PriceTag item={item} />

            <section
              className="product-dialog-block"
              aria-label="Condiciones de compra"
            >
              <h3>
                <LineIcon name="swap" size={16} />
                Condiciones de compra
              </h3>
              <p className={`catalog-policy policy-${item.returns.status}`}>
                <LineIcon name={policyIcons[item.returns.status]} size={16} />
                <span>
                  <strong>
                    Cambios y devoluciones:{" "}
                    {policyLabels[item.returns.status].toLowerCase()}.
                  </strong>{" "}
                  {item.returns.label}.
                </span>
              </p>
              <p>{item.conditions}</p>
            </section>

            <section
              className="product-dialog-block"
              aria-label="Opciones de entrega"
            >
              <h3>
                <LineIcon name="truck" size={16} />
                Entrega
              </h3>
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
                    onClick={() => setQuantity((c) => Math.max(1, c - 1))}
                  >
                    −
                  </button>
                  <input
                    id="product-quantity"
                    type="number"
                    min="1"
                    max="99"
                    step="1"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(
                        Math.min(
                          99,
                          Math.max(1, Math.floor(Number(event.target.value) || 1)),
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    disabled={quantity >= 99}
                    onClick={() => setQuantity((c) => Math.min(99, c + 1))}
                  >
                    +
                  </button>
                </div>
              </div>
              <AddToCartButton productId={item.id} quantity={quantity} />
            </div>

            <a className="button button-outline" href={inquiryHref(item)}>
              Solicitar cotización <Arrow diagonal />
            </a>
          </div>

          <div className="product-dialog-nav">
            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Producto anterior"
                >
                  <LineIcon name="prev" size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Producto siguiente"
                >
                  <LineIcon name="next" size={18} />
                </button>
              </>
            )}
            <button
              type="button"
              className="product-dialog-close"
              onClick={onClose}
              aria-label="Cerrar ficha"
            >
              <LineIcon name="close" size={18} />
            </button>
          </div>
        </div>
      )}
      {open && <ShopToast modal />}
    </dialog>
  )
}
