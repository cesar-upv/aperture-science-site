import type { Order, ShippingMethod } from "../store/commerce.ts"

export const deliverySteps = ["Pedido confirmado", "Calibración y empaque", "En tránsito", "En ruta de entrega", "Entregado"]
export const demoGuides = [
  { folio: "AP-DEMO-TRN01", label: "En tránsito" },
  { folio: "AP-DEMO-CAL02", label: "Retraso por calibración" },
  { folio: "AP-DEMO-ENT03", label: "Entregado" },
]
export type TrackingEvent = { at: string; title: string; detail: string }
export type TrackingResult = { folio: string; source: "local" | "demo"; method: ShippingMethod; steps: string[]; currentStep: number; status: "normal" | "delayed" | "delivered"; estimatedAt: string; events: TrackingEvent[]; notice: string }
export const normalizeTrackingFolio = (value: string) => value.trim().toUpperCase()
const hour = 3_600_000

export function addBusinessDays(date: Date, days: number) {
  const result = new Date(date)
  for (let count = 0; count < days;) {
    result.setDate(result.getDate() + 1)
    if (result.getDay() !== 0 && result.getDay() !== 6) count++
  }
  return result
}

function stepsFor(method: ShippingMethod) {
  if (method === "pickup") return ["Pedido confirmado", "Calibración y empaque", "Listo para recolección", "Entrega en Muelle 4", "Entregado"]
  if (method === "onsite") return ["Reserva confirmada", "Preparación de cámaras", "Traslado regional", "Recepción en Sector C", "Servicio completado"]
  return [...deliverySteps]
}

export function trackingForOrder(order: Order, now = new Date()): TrackingResult {
  const start = new Date(order.createdAt)
  const steps = stepsFor(order.shippingMethod)
  const expedited = order.shippingMethod === "express"
  const times = [start, expedited ? new Date(+start + hour) : addBusinessDays(start, 1), expedited ? new Date(+start + 2 * hour) : addBusinessDays(start, 2), addBusinessDays(start, expedited ? 1 : 3), addBusinessDays(start, expedited ? 2 : 4)]
  const currentStep = Math.max(0, times.filter(time => +time <= +now).length - 1)
  const details = order.shippingMethod === "pickup"
    ? ["Pedido confirmado y registrado en el sistema.", "Verificación técnica y empaque del equipo.", "Equipo disponible en Muelle 4. Presenta tu folio de pedido.", "Validación del folio en el punto de recolección.", "Entrega al visitante confirmada en recepción."]
    : order.shippingMethod === "onsite"
    ? ["Reserva confirmada y registrada en el sistema.", "Preparación del servicio de certificación.", "Coordinación del traslado regional incluido.", "Recepción de participantes en Sector C.", "Servicio finalizado y documentado."]
    : ["Pedido confirmado y registrado en el sistema.", "Validación del emisor y empaque especializado.", "Salida del Centro de Despacho con el transporte indicado en la ficha.", "La unidad de entrega está en el recorrido final.", "Entrega confirmada en destino."]
  return {
    folio: order.id, source: "local", method: order.shippingMethod, steps, currentStep, status: currentStep === 4 ? "delivered" : "normal", estimatedAt: times[4].toISOString(),
    events: times.slice(0, currentStep + 1).map((time, index) => ({ at: time.toISOString(), title: steps[index], detail: details[index] })),
    notice: "Seguimiento simulado según la fecha de compra; no representa movimientos reales ni confirma una entrega efectiva.",
  }
}

export function findTracking(folio: string, orders: Order[], now = new Date()): TrackingResult | null {
  const normalized = normalizeTrackingFolio(folio)
  const order = orders.find(item => item.id.toUpperCase() === normalized)
  if (order) return trackingForOrder(order, now)
  const demo = demoGuides.find(item => item.folio === normalized)
  if (!demo) return null
  const delayed = normalized === "AP-DEMO-CAL02"
  const delivered = normalized === "AP-DEMO-ENT03"
  const currentStep = delayed ? 1 : delivered ? 4 : 2
  const start = new Date(+now - 5 * 24 * hour)
  const events = deliverySteps.slice(0, currentStep + 1).map((title, index) => ({ at: new Date(+start + index * 24 * hour).toISOString(), title, detail: ["Pedido confirmado en el sistema.", "Emisor revisado por el equipo técnico.", "Transporte especializado salió del Centro de Despacho.", "Unidad en el recorrido final.", "Recepción del equipo registrada."][index] }))
  if (delayed) events.push({ at: new Date(+now - hour).toISOString(), title: "Calibración adicional", detail: "Se detectó una desviación menor en una cámara de pruebas. El emisor se recalibra antes de autorizar la salida; nueva fecha estimada disponible." })
  return { folio: normalized, source: "demo", method: "standard", steps: [...deliverySteps], currentStep, status: delayed ? "delayed" : delivered ? "delivered" : "normal", estimatedAt: delivered ? events[4].at : addBusinessDays(now, delayed ? 3 : 1).toISOString(), events, notice: "Guía de ejemplo. Todos los movimientos, fechas y entregas son simulados." }
}
