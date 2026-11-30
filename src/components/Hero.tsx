import { useEffect, useState } from "react"
import { Arrow } from "./ui"
import portalGun from "../assets/portal-gun-polished.webp"
import chamber from "../assets/test-chamber.webp"

export default function Hero() {
  const [portal, setPortal] = useState<"blue" | "orange">("blue")

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (reduced.matches) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setPortal((current) => (current === "blue" ? "orange" : "blue"))
    }, 4800)
    return () => clearInterval(timer)
  }, [])

  return (
    <section
      className={`hero portal-state-${portal}`}
      id="inicio"
      aria-labelledby="hero-title"
    >
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-ambient" aria-hidden="true" />
      <div className="wrap hero-inner">
        <div className="hero-stage">
          <h1 id="hero-title" className="hero-title">
            La realidad.{" "}
            <span className="hero-title-accent">Sin límites.</span>
          </h1>

          <div className="hero-visual">
            <div className="hero-portal-orbit" aria-hidden="true" />
            <div className="hero-portal-aperture" aria-hidden="true">
              <img
                src={chamber}
                alt=""
                fetchPriority="low"
                decoding="async"
              />
              <span className="hero-portal-sheen" />
            </div>

            <div className="hero-gun-wrap">
              <img
                className="hero-gun"
                src={portalGun}
                alt="Portal Gun de Aperture Science: carcasa blanca, núcleo negro y tres pinzas mecánicas"
                width="1442"
                height="1091"
                fetchPriority="high"
              />
            </div>
          </div>
        </div>

        <div className="hero-horizon">
          <p className="hero-lead">
            El espacio deja de ser una barrera. Conecta dos puntos y descubre el
            otro lado con la Portal Gun de Aperture Science.
          </p>
          <div className="hero-horizon-actions">
            <a className="button button-blue" href="#portal-gun">
              Explorar Portal Gun <Arrow diagonal />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
