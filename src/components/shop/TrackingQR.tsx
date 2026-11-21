import { useMemo } from "react"
import { qrDrawing, trackingUrl } from "../../utils/tracking-url"

export default function TrackingQR({ folio }: { folio: string }) {
  const url = trackingUrl(window.location.href, folio)
  const drawing = useMemo(() => qrDrawing(url), [url])
  return <a className="tracking-qr" href={url} aria-label={`Abrir rastreo del pedido ${folio}`}>
    <svg viewBox={`0 0 ${drawing.size} ${drawing.size}`} width="104" height="104" shapeRendering="crispEdges" aria-hidden="true">
      <rect width={drawing.size} height={drawing.size} fill="white" /><path d={drawing.path} fill="black" />
    </svg><span>Escanea para rastrear</span>
  </a>
}
