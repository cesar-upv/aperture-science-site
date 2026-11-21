import { useState } from "react"
import { findStorePolicy, storePolicies } from "../../data/store-policies"

export default function StorePolicies({ initialPolicy = "shipping" }: { initialPolicy?: string }) {
  const [selected, setSelected] = useState(findStorePolicy(initialPolicy)?.id ?? "shipping")
  const policy = findStorePolicy(selected)!
  return <section className="store-policies" aria-label="Políticas ficticias de tienda">
    <p className="shop-notice">Políticas de una tienda ficticia. Compras, pagos y envíos de prueba, guardados en este navegador.</p>
    <div className="post-demos" role="group" aria-label="Elegir política">{storePolicies.map(item => <button type="button" key={item.id} className="post-chip" aria-pressed={selected === item.id} onClick={() => setSelected(item.id)}>{item.title}</button>)}</div>
    <article key={policy.id} aria-live="polite"><h3 className="post-subtitle">{policy.title}</h3>{policy.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</article>
  </section>
}
