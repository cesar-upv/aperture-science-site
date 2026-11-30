import type { TrackingResult } from "../data/order-tracking"
import type { Order } from "./commerce"

export const TRACKING_STEPS_KEY = "aperture.tracking.steps.v1"

const stageDetailsByMethod: Record<Order["shippingMethod"], string[]> = {
  standard: [
    "Pedido confirmado y registrado en el sistema.",
    "Validación final del emisor y sellado de transporte en Laboratorio Central.",
    "Transporte especializado salió del Centro de Despacho.",
    "Unidad asignada en ruta hacia el domicilio registrado.",
    "Entrega completada y confirmada en destino.",
  ],
  express: [
    "Pedido prioritario confirmado y asignado a despacho rápido.",
    "Calibración acelerada y empaque presurizado concluidos.",
    "Envío aéreo prioritario en tránsito hacia tu ciudad.",
    "Mensajería prioritaria en ruta final de entrega.",
    "Entrega Express completada y firmada.",
  ],
  pickup: [
    "Pedido confirmado para recolección en Muelle 4.",
    "Calibración de unidad y verificación de accesorios completada.",
    "Paquete sellado y transferido al área de recepción.",
    "Disponible para recolección en Muelle 4 con folio.",
    "Entrega presencial completada en Muelle 4.",
  ],
  onsite: [
    "Servicio corporativo confirmado en agenda del Sector C.",
    "Equipo técnico y protocolos de cámara asignados.",
    "Traslado regional coordinado y en tránsito.",
    "Instalación y pruebas activas en Sector C.",
    "Certificación y servicio presencial concluidos.",
  ],
}

export function parseStepOverrides(raw: string | null): Record<string, number> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {}
    const clean: Record<string, number> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (
        typeof key === "string" &&
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 4
      ) {
        clean[key] = value
      }
    }
    return clean
  } catch {
    return {}
  }
}

export function readStepOverrides(): Record<string, number> {
  try {
    return parseStepOverrides(localStorage.getItem(TRACKING_STEPS_KEY))
  } catch {
    return {}
  }
}

export function writeStepOverrides(next: Record<string, number>) {
  try {
    localStorage.setItem(TRACKING_STEPS_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors for optional demo overrides
  }
}

export function applyTrackingStepOverride(
  base: TrackingResult,
  overrideStep: number | undefined,
): TrackingResult {
  if (overrideStep === undefined || overrideStep === base.currentStep) {
    return base
  }
  const clamped = Math.max(0, Math.min(base.steps.length - 1, overrideStep))
  const lastIndex = base.steps.length - 1
  const status: TrackingResult["status"] =
    clamped >= lastIndex ? "delivered" : "normal"
  const details = stageDetailsByMethod[base.method]
  const lastRealTime = new Date(
    base.events[base.events.length - 1]?.at ?? base.estimatedAt,
  ).getTime()
  let extraOffset = 0

  const events = base.steps.slice(0, clamped + 1).map((title, idx) => {
    const existing = base.events.find((item) => item.title === title)
    if (existing) return existing
    extraOffset += 1
    return {
      title,
      detail: details[idx] ?? `${title} completado en seguimiento.`,
      at: new Date(lastRealTime + extraOffset * 18 * 3600_000).toISOString(),
    }
  })

  return {
    ...base,
    currentStep: clamped,
    status,
    events,
  }
}
