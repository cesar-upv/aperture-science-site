import { useEffect, useRef, useState } from "react"
import { playSound } from "../utils/sound"
import { Arrow } from "./ui"
import companionCube from "../assets/companion-cube.webp"
import sentryTurret from "../assets/catalog/sentry-turret.webp"

type DemoSubject = "cube" | "gel" | "turret"

const subjects: readonly { id: DemoSubject; label: string; noun: string }[] = [
  { id: "cube", label: "Cubo de Compañía", noun: "El cubo" },
  { id: "gel", label: "Esfera de Gel Azul", noun: "La esfera de gel" },
  { id: "turret", label: "Torreta Centinela", noun: "La torreta" },
]

const steps = [
  ["1", "Elige la superficie.", "Identifica una superficie compatible en la cámara."],
  ["2", "Conecta dos puntos.", "Coloca los portales azul y naranja donde quieras conectar."],
  ["3", "Cambia de perspectiva.", "Atraviesa cualquiera de los dos."],
] as const

function SubjectVisual({ subject }: { subject: DemoSubject }) {
  if (subject === "gel") {
    return <span className="demo-gel-sphere" aria-hidden="true" />
  }
  if (subject === "turret") {
    return <img src={sentryTurret} alt="" loading="lazy" />
  }
  return <img src={companionCube} alt="" loading="lazy" />
}

export default function PortalDemo() {
  const [phase, setPhase] = useState<"idle" | "ready" | "moving" | "arrived">("idle")
  const [subject, setSubject] = useState<DemoSubject>("cube")
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const currentSubject = subjects.find((item) => item.id === subject)!

  function reset() {
    if (timer.current) clearTimeout(timer.current)
    setPhase("idle")
  }

  function advance() {
    playSound(phase === "ready" ? "teleport" : "portal")
    if (phase === "idle") {
      setPhase("ready")
    } else if (phase === "ready") {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      if (reduced) {
        setPhase("arrived")
        return
      }
      setPhase("moving")
      timer.current = setTimeout(() => setPhase("arrived"), 1380)
    } else if (phase === "arrived") {
      setPhase("ready")
    }
  }

  const messages = {
    idle: "Cámara en espera. Activa los portales cuando quieras iniciar la prueba.",
    ready: `Conexión establecida. ${currentSubject.noun} está listo para atravesar.`,
    moving: "Transferencia en curso…",
    arrived: `Prueba completada. ${currentSubject.noun} ha llegado al otro lado.`,
  }

  const stateLabel =
    phase === "idle"
      ? "En espera"
      : phase === "moving"
        ? "En tránsito"
        : "Conexión estable"

  return (
    <section
      className="section section-chamber"
      id="tecnologia"
      aria-labelledby="technology-title"
    >
      <div className="wrap">
        <div className="section-header">
          <h2 id="technology-title">Entenderlo es bueno. Atravesarlo, mejor.</h2>
          <p>Activa los portales voluntariamente y envía el sujeto al otro lado.</p>
        </div>

        <div className={`demo-shell demo-${phase}`}>
          <div className="demo-bar">
            <div
              className="segmented segmented-dark"
              role="group"
              aria-label="Sujeto de prueba"
            >
              {subjects.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={subject === item.id}
                  onClick={() => {
                    setSubject(item.id)
                    playSound("press")
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="demo-state-label">{stateLabel}</span>
          </div>

          <div
            className="demo-stage"
            role="img"
            aria-label={`Demostración esquemática de portales conectados. ${messages[phase]}`}
          >
            <div className="demo-chamber-grid" aria-hidden="true" />
            <div className="demo-chamber-floor" aria-hidden="true" />
            <div className="demo-beam" aria-hidden="true" />
            <div className="demo-portal demo-portal-blue" aria-hidden="true" />
            <div className="demo-portal demo-portal-orange" aria-hidden="true" />

            <span className="demo-portal-caption demo-portal-caption-blue" aria-hidden="true">
              Portal azul
            </span>
            <span className="demo-portal-caption demo-portal-caption-orange" aria-hidden="true">
              Portal naranja
            </span>

            <div className="demo-subject-token demo-token-start" aria-hidden="true">
              <SubjectVisual subject={subject} />
            </div>
            <div className="demo-subject-token demo-token-end" aria-hidden="true">
              <SubjectVisual subject={subject} />
            </div>
          </div>

          <div className="demo-footer-bar">
            <div className="demo-status">
              <p aria-live="polite" role="status">
                {messages[phase]}
              </p>
            </div>
            <div className="demo-buttons">
              <button
                type="button"
                className="button button-dark-outline button-small"
                onClick={reset}
                disabled={phase === "idle"}
                aria-label="Reiniciar demostración"
              >
                Reiniciar
              </button>
              <button
                type="button"
                className="button button-orange button-small"
                onClick={advance}
                disabled={phase === "moving"}
              >
                {phase === "idle"
                  ? "Activar portales"
                  : phase === "ready"
                    ? "Enviar cubo"
                    : phase === "moving"
                      ? "Atravesando…"
                      : "Repetir prueba"}
                <Arrow />
              </button>
            </div>
          </div>
        </div>

        <div className="demo-steps">
          {steps.map(([num, title, copy]) => (
            <article className="demo-step" key={num}>
              <span className="demo-step-num" aria-hidden="true">
                {num}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="demo-footnote">
          El cubo no ha presentado quejas. Consideramos que es una buena señal.
        </p>
      </div>
    </section>
  )
}
