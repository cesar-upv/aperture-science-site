import { Arrow } from "./ui"
import LineIcon, { type IconName } from "./LineIcon"
import { catalogImage } from "../data/catalog-images"
import BundleArt from "./BundleArt"
import {
  catalog,
  discountPercent,
  flashDealId,
  formatPrice,
  interestFreeMinimum,
  interestFreeMonths,
  savings,
  type CatalogItem,
} from "../data/catalog"

const flashDeal = catalog.find((item) => item.id === flashDealId)!
const bundles = catalog.filter((item) => item.group === "paquetes" && item.prior)
const bestBundleDiscount = Math.max(...bundles.map(discountPercent))

const perks: { icon: IconName; title: string; detail: string }[] = [
  {
    icon: "card",
    title: `Hasta ${interestFreeMonths} meses sin intereses`,
    detail: `Desde ${formatPrice(interestFreeMinimum)} con tarjetas participantes.`,
  },
  {
    icon: "tag",
    title: `Ahorra hasta ${bestBundleDiscount}% en paquetes`,
    detail: "Equipo, seguridad y compuestos en una compra.",
  },
  {
    icon: "building",
    title: "Precio corporativo por volumen",
    detail: "Desde cinco unidades; solicita cotización.",
  },
]

function OfferPrice({ item }: { item: CatalogItem }) {
  return (
    <p className="offer-price">
      <span className="catalog-prior">
        <span className="sr-only">Antes: </span>
        {formatPrice(item.prior!)}
      </span>
      <strong>{formatPrice(item.price)}</strong>
    </p>
  )
}

export default function CatalogOffers({ onOpen }: { onOpen: (id: string) => void }) {
  return (
    <section
      className="catalog-offers"
      id="ofertas"
      aria-labelledby="offers-title"
    >
      <div className="wrap">
        <div className="offers-head">
          <h2 id="offers-title">Ofertas imperdibles</h2>
          <p className="offers-validity">
            <LineIcon name="clock" size={16} />
            Válidas hasta agotar existencias.
          </p>
        </div>

        <article className="offer-flash" aria-labelledby="offer-flash-title">
          <div className="offer-flash-media">
            <img
              src={catalogImage(flashDeal)}
              alt=""
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>
          <div className="offer-flash-copy">
            <span className="offer-type-label">
              Oferta relámpago · −{discountPercent(flashDeal)}%
            </span>
            <h3 id="offer-flash-title">{flashDeal.name}</h3>
            <p>{flashDeal.description}</p>
            <OfferPrice item={flashDeal} />
            <span className="offer-saving">
              Ahorras {formatPrice(savings(flashDeal))}
            </span>
            <button
              type="button"
              className="button button-orange"
              onClick={() => onOpen(flashDeal.id)}
            >
              Ver oferta <Arrow diagonal />
            </button>
          </div>
        </article>

        <div className="offers-bundles">
          {bundles.map((item) => (
            <article
              className="offer-tile"
              key={item.id}
              aria-labelledby={`offer-${item.id}`}
            >
              <div className="offer-tile-media">
                {item.id === "paquete-desplazamiento-seguro" ? (
                  <BundleArt boots={catalogImage(item)} alt="" />
                ) : (
                  <img src={catalogImage(item)} alt="" loading="lazy" />
                )}
              </div>
              <div className="offer-tile-copy">
                <span className="offer-tile-cat">{item.category}</span>
                <h3 id={`offer-${item.id}`}>{item.name}</h3>
                <OfferPrice item={item} />
                <div className="offer-tile-foot">
                  <span className="offer-saving">
                    −{discountPercent(item)}% · Ahorras{" "}
                    {formatPrice(savings(item))}
                  </span>
                  <button
                    type="button"
                    className="text-action"
                    onClick={() => onOpen(item.id)}
                    aria-label={`Ver paquete: ${item.name}`}
                  >
                    Ver paquete <Arrow />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <ul className="offers-perks">
          {perks.map((perk) => (
            <li key={perk.title}>
              <LineIcon name={perk.icon} size={24} />
              <div>
                <strong>{perk.title}</strong>
                <span>{perk.detail}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
