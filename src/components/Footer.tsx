import { Brand } from "./ui"
import { navLinks } from "../data/navigation"
import StoreTrust from "./shop/StoreTrust"

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <a href="#inicio" aria-label="Volver al inicio">
            <Brand inverted />
          </a>
          <p className="footer-tagline">
            La ciencia continúa. <span>La curiosidad, también.</span>
          </p>
          <a className="button button-dark-outline button-small" href="#inicio">
            Volver arriba ↑
          </a>
        </div>

        <nav className="footer-links" aria-label="Navegación de pie de página">
          {[
            ...navLinks,
            { label: "Preguntas frecuentes", id: "preguntas" },
          ].map((link) => (
            <a href={`#${link.id}`} key={link.id}>
              {link.label}
            </a>
          ))}
          <a href="./catalogo.html">Catálogo de productos</a>
        </nav>

        <StoreTrust />

        <div className="footer-bottom">
          <p>
            Aperture Science · Investigación, desarrollo y tecnologías experimentales.
          </p>
          <span>La ciencia continúa.</span>
        </div>
      </div>
    </footer>
  )
}
