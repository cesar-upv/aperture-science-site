import { createFolio, requestTypes, validateRequest, type FeedbackRequest, type RequestType } from "./customer-care.ts"

export const CARE_STORAGE_KEY = "aperture.care.v1"
export type CareTicket = { folio: string; type: RequestType; createdAt: string; product: string; order: string; message: string }
export type CareStorage = { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void }
export const demoTickets = [
  { folio: "QJA-DEMO-001", label: "En revisión" },
  { folio: "SUG-DEMO-002", label: "Atendido" },
]
export const normalizeCareFolio = (value: string) => value.trim().toUpperCase()

export function parseCareTickets(raw: string | null): CareTicket[] {
  try {
    const data = JSON.parse(raw ?? "null")
    if (data?.version !== 1 || !Array.isArray(data.tickets)) return []
    const used = new Set<string>()
    return data.tickets.filter((ticket: CareTicket) => {
      if (!ticket || typeof ticket.folio !== "string" || !requestTypes.some(type => type.id === ticket.type && new RegExp(`^${type.prefix}-\\d{6}-\\d{4}$`).test(ticket.folio))
        || !Number.isFinite(Date.parse(ticket.createdAt)) || typeof ticket.createdAt !== "string"
        || ![ticket.product, ticket.order, ticket.message].every(value => typeof value === "string") || ticket.message.trim().length < 20 || used.has(ticket.folio)) return false
      used.add(ticket.folio)
      return true
    })
  } catch { return [] }
}

export function makeCareTicket(request: FeedbackRequest, existing: CareTicket[], now = new Date(), sequence = Math.floor(Math.random() * 10_000)): CareTicket {
  if (Object.keys(validateRequest(request)).length || !requestTypes.some(type => type.id === request.type)) throw new Error("Revisa los datos y la autorización de tu solicitud.")
  let folio = ""
  for (let attempt = 0; attempt < 10_000; attempt++) {
    const candidate = createFolio(request.type, now, sequence + attempt)
    if (!existing.some(ticket => ticket.folio === candidate)) { folio = candidate; break }
  }
  if (!folio) throw new Error("No hay folios disponibles para este tipo de solicitud hoy.")
  return { folio, type: request.type, createdAt: now.toISOString(), product: request.product.trim(), order: request.order.trim(), message: request.message.trim() }
}

// Persist only what is necessary for local follow-up; the email flow retains its existing data.
export function saveCareTicket(request: FeedbackRequest, storage: CareStorage, now = new Date(), sequence?: number) {
  const existing = parseCareTickets(storage.getItem(CARE_STORAGE_KEY))
  const ticket = makeCareTicket(request, existing, now, sequence)
  storage.setItem(CARE_STORAGE_KEY, JSON.stringify({ version: 1, tickets: [...existing, ticket] }))
  return ticket
}

export function ticketProgress(ticket: CareTicket, now = new Date()) {
  const age = Math.max(0, +now - Date.parse(ticket.createdAt)) / 86_400_000
  if (age >= 3) return { status: "Atendido", response: ticket.type === "sugerencia" ? "Registramos tu propuesta para la evaluación del equipo de desarrollo. Gracias por ayudarnos a mejorar." : "El equipo de atención revisó el caso. Consulta las condiciones del producto y usa el correo original con tu folio para solicitar la solución correspondiente." }
  if (age >= 1) return { status: "En revisión", response: "El equipo de atención está revisando los detalles del caso y las condiciones del producto. Conserva tu folio para la siguiente consulta." }
  return { status: "Recibido", response: "Tu solicitud quedó registrada en el sistema. Nuestro equipo de atención revisará el caso en las próximas 24 horas." }
}

export function findCareTicket(folio: string, tickets: CareTicket[], now = new Date()) {
  const normalized = normalizeCareFolio(folio)
  const ticket = tickets.find(item => item.folio === normalized)
  if (ticket) return { ...ticket, ...ticketProgress(ticket, now), source: "local" as const }
  const demo = demoTickets.find(item => item.folio === normalized)
  if (!demo) return null
  const suggestion = demo.folio.startsWith("SUG")
  const example: CareTicket = { folio: demo.folio, type: suggestion ? "sugerencia" : "queja", createdAt: new Date(+now - (suggestion ? 4 : 2) * 86_400_000).toISOString(), product: "Dispositivo Portátil de Portales (ASHPD v2.4)", order: "", message: suggestion ? "Proponemos un estuche de transporte con protección adicional para el dispositivo." : "Solicitamos revisar la calibración del emisor antes de la siguiente prueba." }
  return { ...example, ...ticketProgress(example, now), source: "demo" as const }
}
