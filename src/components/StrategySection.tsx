import { philosophy, swot, webContent } from "../data/strategy"
import chamber from "../assets/test-chamber.webp"
import architecture from "../assets/architecture.webp"
import architectureSmall from "../assets/architecture-small.webp"
import repulsion from "../assets/repulsion.webp"
import portalGun from "../assets/portal-gun-polished.webp"
import atlas from "../assets/atlas.webp"
import { ScienceMark } from "./ScienceVisuals"
import { cardTilt } from "../utils/card-tilt"

const chapters = [
  ["filosofia", "Filosofía"], ["panorama", "Panorama"], ["objetivos", "Objetivos"],
  ["estrategias", "Estrategias"], ["accion", "Acción"],
]
const strategyImages = [chamber, repulsion, architecture]
const valueMarks = ["spark", "calibrate", "portal", "orbit", "shield"] as const

export default function StrategySection() {
  return (
    <section className="company-section strategy-story company-dark" id="estrategia" aria-labelledby="strategy-title">
      <header className="strategy-cover">
        <div className="strategy-cover-image" aria-hidden="true"><img src={chamber} alt="" loading="lazy" /></div>
        <div className="wrap strategy-cover-layout">
          <div className="company-heading">
            <span className="mono">01 / VISIÓN DE FUTURO</span>
            <h2 id="strategy-title">Nuestra estrategia</h2>
            <p>Convertimos cada descubrimiento en el siguiente avance.</p>
            <a className="story-explore" href="#filosofia">Explora nuestro siguiente paso <span aria-hidden="true">↓</span></a>
          </div>
          <div className="cover-coordinate" aria-hidden="true"><ScienceMark kind="portal" /><span className="mono">APERTURE SCIENCE<br />EL FUTURO ESTÁ CONECTADO.</span></div>
        </div>
        <nav className="wrap strategy-chapters" aria-label="Apartados de nuestra estrategia">
          {chapters.map(([id, label], i) => <a href={`#${id}`} key={id}><span className="mono">0{i + 1}</span>{label}<span aria-hidden="true">↗</span></a>)}
        </nav>
      </header>

      <section className="story-panel company-light" id="filosofia" aria-labelledby="philosophy-title">
        <div className="wrap philosophy-layout">
          <div className="story-split philosophy-intro">
            <div className="story-side">
              <span className="chapter-label mono">01 / EL PUNTO DE PARTIDA</span>
              <h3 id="philosophy-title">Nuestra filosofía</h3>
              <div className="philosophy-art" aria-hidden="true"><ScienceMark kind="portal" /><span className="mono">DOS PUNTOS.<br />INFINITAS POSIBILIDADES.</span></div>
            </div>
            <div className="story-content philosophy-statements">
              <article className="philosophy-statement philosophy-mission">
                <div className="statement-top"><span className="mono">01 / MISIÓN</span><ScienceMark kind="spark" /></div>
                <div className="statement-body"><span className="mono">LO QUE HACEMOS HOY</span><h4>Ampliar lo posible.</h4><p>{philosophy.mission}</p></div>
              </article>
              <article className="philosophy-statement philosophy-vision">
                <div className="statement-top"><span className="mono">02 / VISIÓN</span><ScienceMark kind="portal" /></div>
                <div className="statement-body"><span className="mono">HACIA DONDE VAMOS</span><h4>Conectar el futuro.</h4><p>{philosophy.vision}</p></div>
              </article>
            </div>
          </div>
          <div className="philosophy-values-heading"><div><span className="mono">NUESTROS VALORES / 05</span><h4>Lo que nos mueve.</h4></div><p className="philosophy-hover-hint">Pasa el cursor sobre una tarjeta para descubrir más.</p><p className="philosophy-touch-hint">Cinco ideas que guían cada avance.</p></div>
          <div className="philosophy-flashcards">{philosophy.values.map((value, i) => <article
            className="philosophy-flashcard"
            key={value.title}
            {...cardTilt}
            tabIndex={0}
            aria-label={`${value.title}. ${webContent.values[i]} ${value.description}`}
          >
            <div className="flashcard-inner" aria-hidden="true">
              <div className="flashcard-face flashcard-front">
                <div className="flashcard-top"><span className="mono">VALOR / 0{i + 1}</span><ScienceMark kind={valueMarks[i]} /></div>
                <strong>{value.title}</strong>
                <span className="flashcard-copy">{webContent.values[i]}</span>
                <span className="flashcard-touch-detail">{value.description}</span>
                <span className="flashcard-action mono">DESCUBRIR <span>↗</span></span>
              </div>
              <div className="flashcard-face flashcard-back">
                <span className="flashcard-back-label mono">APERTURE / 0{i + 1}</span>
                <strong>{value.title}</strong>
                <span className="flashcard-copy">{value.description}</span>
                <span className="flashcard-action mono">NUESTROS VALORES <span>✦</span></span>
              </div>
            </div>
          </article>)}</div>
        </div>
      </section>

      <section className="story-panel panorama-panel company-dark" id="panorama" aria-labelledby="panorama-title">
        <div className="wrap story-split">
          <div className="story-side">
            <span className="chapter-label mono">02 / LEER EL ENTORNO</span><h3 id="panorama-title">Nuestro panorama</h3>
            <p>Fortalezas, retos y oportunidades del entorno.</p>
            <figure className="panorama-window"><img src={architecture} srcSet={`${architectureSmall} 800w, ${architecture} 1920w`} sizes="(max-width: 700px) 90vw, 50vw" alt="Estructuras e instalaciones de investigación de Aperture Science" loading="lazy" /><figcaption className="mono">UNA NUEVA PERSPECTIVA ↗</figcaption></figure>
          </div>
          <div className="company-grid two panorama-grid">{swot.map((group, i) => <article className={`company-card panorama-${group.id}`} key={group.id}><div className="panorama-card-top"><span className="mono">{group.context}</span><ScienceMark kind={i === 0 ? "spark" : i === 1 ? "orbit" : i === 2 ? "calibrate" : "shield"} /></div><h4>{group.title}</h4><ul>{group.items.map(item => <li key={item.title}>{item.title}</li>)}</ul></article>)}</div>
        </div>
      </section>

      <section className="story-panel objectives-panel company-light" id="objetivos" aria-labelledby="goals-title">
        <div className="wrap story-split">
          <div className="story-side">
            <span className="chapter-label mono">03 / EL SIGUIENTE SALTO</span><h3 id="goals-title">Hacia dónde vamos</h3><p>Metas medidas desde el punto de partida.</p>
            <div className="device-study" aria-hidden="true"><div className="device-study-ring" /><img src={portalGun} alt="" loading="lazy" /><span className="mono">ASHPD / DESARROLLO CONTINUO</span></div>
          </div>
          <div className="goal-rows">{webContent.goals.map((goal, i) => <article className="company-card goal-row" key={goal.title}><div className="goal-row-heading"><span className="mono">META / 0{i + 1}</span><h4>{goal.title}</h4></div><div className="goal-row-metric"><strong className="company-metric">{goal.metric}</strong><p>{goal.unit}</p></div><span className="company-tag">{goal.deadline}</span></article>)}</div>
        </div>
      </section>

      <section className="story-panel strategies-panel company-dark" id="estrategias" aria-labelledby="strategies-title">
        <div className="wrap">
          <div className="story-section-heading"><span className="chapter-label mono">04 / CONECTAR LAS IDEAS</span><h3 id="strategies-title">Nuestras estrategias</h3><ScienceMark kind="orbit" /></div>
          <div className="company-grid three strategy-editorial-cards">{webContent.goals.map((goal, i) => <article className="company-card" key={goal.title}><div className="strategy-card-photo"><img src={strategyImages[i]} alt="" loading="lazy" /><span className="mono">0{i + 1}</span></div><div className="strategy-card-body"><span className="mono">{goal.title}</span><h4>{goal.strategy}</h4><p>{goal.description}</p><p className="company-note">{goal.connection}</p></div></article>)}</div>
        </div>
      </section>

      <section className="story-panel action-panel company-light" id="accion" aria-labelledby="action-title">
        <div className="wrap">
          <div className="action-heading"><div className="story-section-heading"><span className="chapter-label mono">05 / HACER QUE SUCEDA</span><h3 id="action-title">De la estrategia a la acción</h3></div><div className="action-bot" aria-hidden="true"><img src={atlas} alt="" loading="lazy" /><span className="mono">LISTOS PARA<br />EL SIGUIENTE PASO.</span></div></div>
          <div className="company-grid three action-cards">{webContent.goals.map((goal, i) => <article className="company-card" key={goal.title}><div className="action-card-top"><span className="action-number" aria-hidden="true">0{i + 1}</span><span className="company-tag">{goal.deadline}</span></div><h4>{goal.strategy}</h4><ol>{goal.actions.map(action => <li key={action}>{action}</li>)}</ol><dl><dt>Responsable</dt><dd>{goal.owner}</dd><dt>Recursos</dt><dd>{goal.resources}</dd></dl></article>)}</div>
        </div>
      </section>
    </section>
  )
}
