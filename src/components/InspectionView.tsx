import { useState, type CSSProperties } from "react"
import { catalogImage } from "../data/catalog-images"
import { inspectionPoints } from "../data/inspection"
import type { CatalogItem } from "../data/catalog"
import BundleArt from "./BundleArt"

export default function InspectionView({ item }: { item: CatalogItem }) {
  const [selected, select] = useState(0)
  const points = inspectionPoints[item.id]
  const point = points[selected]
  return <div className="inspection">
    <div className="inspection-field">
      <div className="inspection-plate" style={{ "--ratio": item.id === "ashpd" ? 1442 / 1091 : 1.5 } as CSSProperties}>
        {item.id === "paquete-desplazamiento-seguro" ? <BundleArt boots={catalogImage(item)} alt={item.imageDescription} /> : <img src={catalogImage(item)} alt={item.imageDescription} />}
        <div className="inspection-grid" aria-hidden="true" />
        {points.map(([x, y, name], index) => <button key={name} className="inspection-pin" type="button" style={{ left: x + "%", top: y + "%" }} aria-label={`Inspeccionar ${name}`} aria-pressed={selected === index} aria-controls="inspection-reading" onClick={() => select(index)}>{String(index + 1).padStart(2, "0")}</button>)}
      </div>
    </div>
    <div className="inspection-reading" id="inspection-reading" role="status">
      <span className="mono">{String(selected + 1).padStart(2, "0")} / {String(points.length).padStart(2, "0")}</span>
      <div><strong>{point[2]}</strong><p>{point[3]}</p></div>
    </div>
  </div>
}
