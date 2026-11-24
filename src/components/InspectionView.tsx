import { useEffect, useRef, useState, type CSSProperties } from "react"
import { catalogImage } from "../data/catalog-images"
import { inspectionPoints } from "../data/inspection"
import type { CatalogItem } from "../data/catalog"
import BundleArt from "./BundleArt"

const limit = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

export default function InspectionView({ item }: { item: CatalogItem }) {
  const [selected, select] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const field = useRef<HTMLDivElement>(null)
  const drag = useRef<{
    x: number
    y: number
    left: number
    top: number
  } | null>(null)
  const points = inspectionPoints[item.id]
  const point = points[selected]
  const magnify = (delta: number) => {
    setZoom((current) => limit(current + delta, 1, 2.4))
    setOffset({ x: 0, y: 0 })
  }
  useEffect(() => {
    const node = field.current!
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return
      event.preventDefault()
      magnify(event.deltaY < 0 ? 0.16 : -0.16)
    }
    node.addEventListener("wheel", wheel, { passive: false })
    return () => node.removeEventListener("wheel", wheel)
  }, [])
  return (
    <div className="inspection">
      <div
        className="inspection-field"
        ref={field}
        data-zoomed={zoom > 1}
        onPointerDown={(event) => {
          if (zoom === 1 || (event.target as Element).closest("button")) return
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = {
            x: event.clientX,
            y: event.clientY,
            left: offset.x,
            top: offset.y,
          }
        }}
        onPointerMove={(event) => {
          if (!drag.current) return
          const { x, y, left, top } = drag.current
          const bound = (zoom - 1) * 110
          setOffset({
            x: limit(left + event.clientX - x, -bound, bound),
            y: limit(top + event.clientY - y, -bound, bound),
          })
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
      >
        <div
          className="inspection-plate"
          style={
            {
              "--ratio": item.id === "ashpd" ? 1442 / 1091 : 1.5,
              transform: `translate(${offset.x}px,${offset.y}px) scale(${zoom})`,
              transformOrigin: `${point[0]}% ${point[1]}%`,
            } as CSSProperties
          }
        >
          {item.id === "paquete-desplazamiento-seguro" ? (
            <BundleArt boots={catalogImage(item)} alt={item.imageDescription} />
          ) : (
            <img
              src={catalogImage(item)}
              alt={item.imageDescription}
              draggable={false}
            />
          )}
          <div className="inspection-grid" aria-hidden="true" />
          <svg
            className="inspection-leader"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              key={selected}
              pathLength="1"
              d={`M${point[0]} ${point[1]} l0 7 L12 95 V100`}
            />
          </svg>
          <i
            className="target-lock"
            aria-hidden="true"
            style={{ left: point[0] + "%", top: point[1] + "%" }}
          />
          {points.map(([x, y, name], index) => (
            <button
              key={name}
              className="inspection-pin"
              type="button"
              style={{ left: x + "%", top: y + "%" }}
              aria-label={`Inspeccionar ${name}`}
              aria-pressed={selected === index}
              aria-controls="inspection-reading"
              onClick={() => {
                select(index)
                setOffset({ x: 0, y: 0 })
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
      <div
        className="inspection-controls"
        role="group"
        aria-label="Zoom de inspección"
      >
        <button
          type="button"
          disabled={zoom === 1}
          onClick={() => magnify(-0.25)}
          aria-label="Alejar imagen"
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          disabled={zoom >= 2.4}
          onClick={() => magnify(0.25)}
          aria-label="Acercar imagen"
        >
          +
        </button>
      </div>
      <div className="inspection-reading" id="inspection-reading" role="status">
        <span className="mono">
          {String(selected + 1).padStart(2, "0")} /{" "}
          {String(points.length).padStart(2, "0")}
        </span>
        <div key={point[2]} className="terminal-reading">
          <strong>{point[2]}</strong>
          <p>{point[3]}</p>
        </div>
      </div>
    </div>
  )
}
