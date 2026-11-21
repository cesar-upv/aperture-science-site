import { useState, useEffect } from "react"
import { demoTickets, findCareTicket } from "../../data/care-tickets"
import { requestTypes } from "../../data/customer-care"
import { useCareTickets } from "../../store/useCareTickets"

export default function TicketTracker({ initialFolio = "" }: { initialFolio?: string }) {
  const { tickets, error } = useCareTickets()
  const [input, setInput] = useState(initialFolio)
  const [searched, setSearched] = useState(initialFolio)
  const [attempted, setAttempted] = useState(!!initialFolio)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(timer) }, [])
  const result = findCareTicket(searched, tickets, now)
  function lookup(folio: string) { setInput(folio); setSearched(folio); setAttempted(true); setNow(new Date()) }
  return <section className="post-ticket-tracker" aria-label="Seguimiento de atención">
    <p className="shop-notice">Seguimiento simulado guardado solo en este navegador. Los estados y respuestas avanzan según la fecha de registro; no confirman atención de un equipo real ni el envío del correo.</p>
    {error && <p className="shop-error" role="alert">{error}</p>}
    <form className="post-lookup" onSubmit={event => { event.preventDefault(); lookup(input) }}><label htmlFor="care-tracking-folio">Folio de atención</label><div><input id="care-tracking-folio" required maxLength={80} placeholder="QJA-, REC- o SUG-…" value={input} onChange={event => setInput(event.target.value)} autoCapitalize="characters" /><button type="submit" className="shop-secondary">Consultar</button></div></form>
    <div className="post-demos" role="group" aria-label="Folios de atención de ejemplo">{demoTickets.map(ticket => <button key={ticket.folio} type="button" className="post-chip" onClick={() => lookup(ticket.folio)}>{ticket.label}<small>{ticket.folio}</small></button>)}</div>
    <p className="post-result-status" role="status" aria-live="polite">{attempted ? result ? `${result.folio}: ${result.status}` : "No encontramos ese folio en este navegador. Revisa el código o consulta un ejemplo." : ""}</p>
    {result && <article className="post-ticket-result"><span className="post-state">{result.status}{result.source === "demo" ? " · Ejemplo" : " · Local"}</span><h3 className="post-subtitle">{result.folio}</h3><p>{requestTypes.find(type => type.id === result.type)!.label} · {result.product || "Atención general"}</p><p className="shop-help">Registro: <time dateTime={result.createdAt}>{new Date(result.createdAt).toLocaleString("es-MX")}</time></p>{result.order && <p>Pedido relacionado: {result.order}</p>}<blockquote>{result.message}</blockquote><h4>Respuesta del equipo · simulada</h4><p>{result.response}</p></article>}
    {!!tickets.length && <details className="post-saved-tickets"><summary>Mis folios guardados ({tickets.length})</summary><ul>{[...tickets].reverse().map(ticket => <li key={ticket.folio}><button type="button" className="shop-text-button" onClick={() => lookup(ticket.folio)}>{ticket.folio}</button><span>{requestTypes.find(type => type.id === ticket.type)!.label}</span></li>)}</ul></details>}
  </section>
}
