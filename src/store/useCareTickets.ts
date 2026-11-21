import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import { CARE_STORAGE_KEY, parseCareTickets, saveCareTicket } from "../data/care-tickets"
import type { FeedbackRequest } from "../data/customer-care"

const changed = "aperture:care-updated"
function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === CARE_STORAGE_KEY || event.key === null) listener() }
  window.addEventListener("storage", onStorage)
  window.addEventListener(changed, listener)
  return () => { window.removeEventListener("storage", onStorage); window.removeEventListener(changed, listener) }
}
function snapshot() { try { return localStorage.getItem(CARE_STORAGE_KEY) } catch { return "unavailable" } }

export function useCareTickets() {
  const raw = useSyncExternalStore(subscribe, snapshot)
  const tickets = useMemo(() => parseCareTickets(raw), [raw])
  const [error, setError] = useState("")
  const save = useCallback((request: FeedbackRequest) => {
    try {
      const ticket = saveCareTicket(request, localStorage)
      window.dispatchEvent(new Event(changed))
      setError("")
      return ticket
    } catch {
      setError("No pudimos guardar el folio. Habilita el almacenamiento local o libera espacio y vuelve a intentar; tu formulario sigue aquí.")
      return null
    }
  }, [])
  return { tickets, save, error: error || (raw === "unavailable" ? "El almacenamiento local no está disponible en este navegador." : "") }
}
