import { serviceHours } from "./customer-care.ts"

export const facilityLocations = [
  { id: "recepcion", name: "Recepción y Entregas", short: "Muelle 4", hours: serviceHours, reference: "Centro de Enriquecimiento, Sector C · acceso norte · Muelle 4 (ubicación ficticia)", instructions: "Presenta el folio de tu pedido y confirma que tu artículo permite recolección. Usa el acceso de visitantes y espera la validación del equipo de recepción.", surface: [28, 64], floor: [28, 65] },
  { id: "despacho", name: "Centro de Despacho", short: "Despacho", hours: serviceHours, reference: "Centro de Enriquecimiento, Sector C · corredor logístico · detrás de Muelle 4 (ubicación ficticia)", instructions: "Área de preparación y transporte especializado. La entrega a visitantes se realiza en Recepción y Entregas, Muelle 4; no ingreses al área de carga.", surface: [66, 58], floor: [70, 66] },
  { id: "laboratorio", name: "Laboratorio de Pruebas", short: "Sector C", hours: "Lunes a viernes, 9:00 a 18:00 h · con cita", reference: "Centro de Enriquecimiento, Sector C · corredor de pruebas (ubicación ficticia)", instructions: "Para la certificación presencial, agenda mediante atención al cliente y presenta tu folio en recepción. El personal coordina el acceso al Sector C y el traslado regional incluido.", surface: [64, 26], floor: [64, 27] },
] as const

export function findFacilityLocation(id: string) { return facilityLocations.find(location => location.id === id) ?? null }
