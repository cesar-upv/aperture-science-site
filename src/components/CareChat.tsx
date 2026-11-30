import { useEffect, useRef, useState, type FormEvent } from "react"
import atlasAvatar from "../assets/atlas-avatar.webp"
import LineIcon from "./LineIcon"
import { chatGreeting, chatTopics, type CareLink } from "../data/customer-care"
import { careActionReply, careQuickActions } from "../data/care-actions"
import { formatPrice, type CatalogItem } from "../data/catalog"
import { useShop, type SupportPanel } from "../store/ShopContext"

type PanelAction = {
  panel: SupportPanel
  label: string
}

type Message = {
  id: number
  from: "asistente" | "cliente"
  text: string
  link?: CareLink
  panelAction?: PanelAction
  products?: CatalogItem[]
}

const greeting: Message = { id: 0, from: "asistente", text: chatGreeting }

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

export default function CareChat({ onClose }: { onClose?: () => void }) {
  const { openSupport } = useShop()
  const [menuOpen, setMenuOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [messages, setMessages] = useState<Message[]>([greeting])
  const [pending, setPending] = useState<Message | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const log = useRef<HTMLDivElement>(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [messages, pending])

  function exchange(question: string, answer: Omit<Message, "id" | "from">) {
    if (timer.current !== undefined) return
    setMessages((current) => [
      ...current,
      { id: current.length, from: "cliente", text: question },
    ])
    const response = {
      ...answer,
      from: "asistente" as const,
      id: messages.length + 1,
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMessages((current) => [...current, response])
      return
    }
    setPending(response)
    timer.current = window.setTimeout(() => {
      setMessages((current) => [...current, response])
      setPending(null)
      timer.current = undefined
    }, 260)
  }

  const ask = (topicId: string) => {
    const topic = chatTopics.find((item) => item.id === topicId)!
    setMenuOpen(false)
    exchange(topic.question, { text: topic.answer, link: topic.link })
  }

  const quickAsk = (actionId: string) => {
    const action = careQuickActions.find((item) => item.id === actionId)
    const reply = careActionReply(actionId)
    if (!action || !reply) return
    setMenuOpen(false)
    const isTracking = reply.panel === "tracking"
    exchange(action.label, {
      text: isTracking
        ? "Puedes consultar el estado de tu pedido o solicitud ingresando tu folio en el portal de postventa."
        : reply.text,
      products: reply.products,
      panelAction: isTracking
        ? { panel: "tracking", label: "Abrir seguimiento de pedidos" }
        : undefined,
    })
  }

  const submitDraft = (event: FormEvent) => {
    event.preventDefault()
    const clean = draft.trim()
    if (!clean || pending) return
    setDraft("")
    setMenuOpen(false)
    const norm = normalizeText(clean)

    if (/rastrea|folio|guia|pedido|donde va/.test(norm)) {
      exchange(clean, {
        text: "Puedes consultar el estado de tu pedido o solicitud ingresando tu folio en el portal de postventa.",
        panelAction: {
          panel: "tracking",
          label: "Abrir seguimiento de pedidos",
        },
      })
      return
    }
    if (/econom|barat|accesibl|presupuesto/.test(norm)) {
      const reply = careActionReply("budget")!
      exchange(clean, { text: reply.text, products: reply.products })
      return
    }
    if (/muelle|recolecc|sucursal|ubicacion|mapa|donde/.test(norm)) {
      const reply = careActionReply("map")!
      exchange(clean, { text: reply.text })
      return
    }
    if (/glados|cupon|recompensa|pastel|cake/.test(norm)) {
      const reply = careActionReply("glados")!
      exchange(clean, { text: reply.text })
      return
    }

    const keywordMap: [RegExp, string][] = [
      [/compr|cotiz|catalogo|product|precio/, "comprar"],
      [/entreg|envio|paqueter|tiempo/, "entregas"],
      [/devolu|cambio|garantia|defecto/, "devoluciones"],
      [/pago|tarjeta|meses|transferencia|credito/, "pagos"],
      [/queja|sugeren|reclam|problema|falla/, "queja"],
      [/asesor|correo|contact|humano|ayuda/, "asesor"],
    ]
    const matched = keywordMap.find(([pattern]) => pattern.test(norm))
    if (matched) {
      const topic = chatTopics.find((item) => item.id === matched[1])!
      exchange(clean, { text: topic.answer, link: topic.link })
      return
    }

    exchange(clean, {
      text: "Puedo orientarte sobre compras, entregas, devoluciones, pagos, rastreo de pedidos o atención a quejas. También puedes elegir un tema desde el botón +.",
    })
  }

  return (
    <section
      className="care-chat"
      id="chat-atencion"
      aria-labelledby="chat-title"
    >
      <header className="care-chat-head">
        <div className="care-chat-head-main">
          <img src={atlasAvatar} alt="" className="care-chat-avatar-img" />
          <div>
            <h3 id="chat-title">Soporte Aperture</h3>
            <p>Asistente ATLAS · En línea</p>
          </div>
        </div>
        <div className="care-chat-head-actions">
          {messages.length > 1 && (
            <button
              type="button"
              className="care-chat-reset"
              onClick={() => {
                clearTimeout(timer.current)
                timer.current = undefined
                setPending(null)
                setMessages([greeting])
              }}
            >
              Reiniciar
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="care-chat-close"
              aria-label="Cerrar chat"
              onClick={onClose}
            >
              <LineIcon name="close" size={16} />
            </button>
          )}
        </div>
      </header>

      <div
        className="care-chat-log"
        ref={log}
        role="log"
        aria-live="polite"
        aria-label="Conversación"
        tabIndex={0}
      >
        {messages.map((message) => (
          <div key={message.id} className={`care-bubble from-${message.from}`}>
            <span className="sr-only">
              {message.from === "cliente" ? "Tú: " : "Aperture Science: "}
            </span>
            <p>{message.text}</p>
            {message.link && (
              <a href={message.link.href} onClick={() => onClose?.()}>
                {message.link.label} →
              </a>
            )}
            {message.panelAction && (
              <button
                type="button"
                className="care-bubble-action"
                onClick={() => {
                  onClose?.()
                  openSupport(message.panelAction!.panel)
                }}
              >
                {message.panelAction.label} →
              </button>
            )}
            {message.products && (
              <ul className="care-chat-recommendations">
                {message.products.map((product) => (
                  <li key={product.id}>
                    <a
                      href={`./catalogo.html#${product.id}`}
                      onClick={() => onClose?.()}
                    >
                      {product.name}
                    </a>
                    <span>
                      {formatPrice(product.price)}
                      {product.priceUnit ? ` · ${product.priceUnit}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {pending && (
          <div className="care-bubble from-asistente chat-typing">
            <span>ATLAS está escribiendo…</span>
          </div>
        )}
      </div>

      {menuOpen && (
        <div
          id="chat-quick-menu"
          className="chat-menu-sheet"
          role="region"
          aria-label="Opciones rápidas de soporte"
        >
          <div className="chat-menu-group">
            <span className="chat-menu-heading">Temas frecuentes</span>
            <div className="chat-menu-list">
              {chatTopics.map((topic) => (
                <button
                  type="button"
                  key={topic.id}
                  disabled={!!pending}
                  onClick={() => ask(topic.id)}
                >
                  <span>{topic.question}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </div>
          <div className="chat-menu-group">
            <span className="chat-menu-heading">Acciones de tienda</span>
            <div className="chat-menu-list">
              {careQuickActions
                .filter((action) => action.id !== "map")
                .map((action) => (
                  <button
                    type="button"
                    key={action.id}
                    disabled={!!pending}
                    onClick={() => quickAsk(action.id)}
                  >
                    <span>{action.label}</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      <form className="chat-composer" onSubmit={submitDraft}>
        <button
          type="button"
          className={`chat-menu-toggle${menuOpen ? " is-active" : ""}`}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? "chat-quick-menu" : undefined}
          aria-label="Ver temas y acciones rápidas"
          title="Temas y acciones rápidas"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "×" : "+"}
        </button>
        <label className="sr-only" htmlFor="care-chat-input">
          Escribe tu consulta
        </label>
        <input
          id="care-chat-input"
          name="message"
          type="text"
          value={draft}
          maxLength={240}
          enterKeyHint="send"
          placeholder="Escribe tu consulta…"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (event.nativeEvent.isComposing || event.keyCode === 229)
            ) {
              event.preventDefault()
            }
          }}
        />
        <button
          type="submit"
          className="chat-send-btn"
          aria-label="Enviar mensaje"
          disabled={!draft.trim() || !!pending}
        >
          <LineIcon name="send" size={16} />
        </button>
      </form>
    </section>
  )
}
