import { useState } from "react"
import { playSound } from "../utils/sound"
import { Arrow } from "./ui"
import portalGun from "../assets/portal-gun-polished.webp"
import chamber from "../assets/test-chamber.webp"

export default function Hero() {
  const [portal, setPortal] = useState<"blue" | "orange">("blue")

  function selectSpectrum(color: "blue" | "orange") {
    setPortal(color)
    playSound("portal")
  }

  return (
    <section
      className={`hero portal-state-${portal}`}
      id="inicio"
      aria-labelledby="hero-title"
    >
      <div className="hero-grid" aria-hidden="true" />
      <div className="wrap hero-inner">
        <div className="hero-stage">
          <h1 id="hero-title" className="hero-title">
            La realidad.{" "}
            <span className="hero-title-accent">Sin límites.</span>
          </h1>

          <div className="hero-visual">
            <div className="hero-portal-aperture" aria-hidden="true">
              <img src={chamber} alt="" />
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
          <div className="hero-lead-group">
            <p className="hero-lead">
              El espacio deja de ser una barrera. Conecta dos puntos y descubre
              el otro lado con la Portal Gun de Aperture Science.
            </p>
            <a className="button button-blue" href="#portal-gun">
              Explorar Portal Gun <Arrow diagonal />
            </a>
          </div>

          <div className="hero-spectrum">
            <span className="hero-spectrum-label" aria-live="polite">
              Espectro {portal === "blue" ? "azul" : "naranja"}
            </span>
            <div
              className="segmented"
              role="group"
              aria-label="Iluminación del portal principal"
            >
              <button
                type="button"
                aria-label="Portal azul"
                aria-pressed={portal === "blue"}
                onClick={() => selectSpectrum("blue")}
              >
                <i className="swatch swatch-blue" aria-hidden="true" />
                Azul
              </button>
              <button
                type="button"
                aria-label="Portal naranja"
                aria-pressed={portal === "orange"}
                onClick={() => selectSpectrum("orange")}
              >
                <i className="swatch swatch-orange" aria-hidden="true" />
                Naranja
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
