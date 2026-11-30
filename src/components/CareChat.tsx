import { useEffect, useRef, useState } from "react"
import atlasAvatar from "../assets/atlas-avatar.webp"
import LineIcon from "./LineIcon"
import { chatGreeting, chatTopics, type CareLink } from "../data/customer-care"
import { careActionReply, careQuickActions } from "../data/care-actions"
import { formatPrice, type CatalogItem } from "../data/catalog"
import { useShop } from "../store/ShopContext"

type Message = {
  id: number
  from: "asistente" | "cliente"
  text: string
  link?: CareLink
  products?: CatalogItem[]
}

const greeting: Message = { id: 0, from: "asistente", text: chatGreeting }

export default function CareChat({ onClose }: { onClose?: () => void }) {
  const { openSupport } = useShop()
  const [quickOpen, setQuickOpen] = useState(false)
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
    }, 280)
  }

  const ask = (topicId: string) => {
    const topic = chatTopics.find((item) => item.id === topicId)!
    exchange(topic.question, { text: topic.answer, link: topic.link })
  }

  const quickAsk = (actionId: string) => {
    const action = careQuickActions.find((item) => item.id === actionId)
    const reply = careActionReply(actionId)
    if (!action || !reply) return
    setQuickOpen(false)
    exchange(action.label, { text: reply.text, products: reply.products })
    if (reply.panel) {
      onClose?.()
      openSupport(reply.panel)
    }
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
            <p>Asistente ATLAS · Respuesta inmediata</p>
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
          <div className="care-bubble from-asistente">
            <span>Preparando respuesta…</span>
          </div>
        )}
      </div>

      <div
        className="care-chat-topics"
        role="group"
        aria-label="Temas frecuentes"
      >
        {chatTopics.map((topic) => (
          <button
            type="button"
            key={topic.id}
            disabled={!!pending}
            onClick={() => ask(topic.id)}
          >
            {topic.question}
          </button>
        ))}
      </div>

      <details
        className="care-store-actions"
        open={quickOpen}
        onToggle={(event) => setQuickOpen(event.currentTarget.open)}
      >
        <summary>Acciones rápidas de tienda</summary>
        <div role="group" aria-label="Acciones rápidas de tienda">
          {careQuickActions.map((action) => (
            <button
              type="button"
              key={action.id}
              disabled={!!pending}
              onClick={() => quickAsk(action.id)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </details>
    </section>
  )
}
