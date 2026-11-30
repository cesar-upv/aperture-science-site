import { philosophy, swot, webContent } from "../data/strategy"
import AnimatedMetric from "./AnimatedMetric"
import { ValueGlyph } from "./ScienceVisuals"
import chamber from "../assets/test-chamber.webp"
import architecture from "../assets/architecture.webp"
import architectureSmall from "../assets/architecture-small.webp"
import repulsion from "../assets/repulsion.webp"

const chapters = [
  ["filosofia", "Nuestra filosofía"],
  ["panorama", "Nuestro panorama"],
  ["objetivos", "Hacia dónde vamos"],
  ["estrategias", "Nuestras estrategias"],
  ["accion", "De la estrategia a la acción"],
] as const

const strategyImages = [chamber, repulsion, architecture]

function compactDeadline(deadline: string) {
  return deadline.includes("9 meses") ? "9 meses" : deadline
}

export default function StrategySection() {
  return (
    <section id="estrategia" aria-labelledby="strategy-title">
      <header className="chapter-band">
        <div className="wrap">
          <div className="section-header" style={{ marginBottom: 0 }}>
            <h2 id="strategy-title">Nuestra estrategia</h2>
            <p>Convertimos cada descubrimiento en el siguiente avance.</p>
          </div>
          <nav className="chapter-index" aria-label="Apartados de nuestra estrategia">
            {chapters.map(([id, label]) => (
              <a href={`#${id}`} key={id}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <section
        className="section section-silver"
        id="filosofia"
        aria-labelledby="philosophy-title"
      >
        <div className="wrap">
          <div className="section-header-stack">
            <h2 id="philosophy-title">Nuestra filosofía</h2>
          </div>

          <div className="philosophy-statements">
            <article className="statement-panel">
              <span className="statement-role">Misión</span>
              <h4>Ampliar lo posible.</h4>
              <p>{philosophy.mission}</p>
            </article>

            <article className="statement-panel statement-vision">
              <span className="statement-role">Visión</span>
              <h4>Conectar el futuro.</h4>
              <p>{philosophy.vision}</p>
            </article>
          </div>

          <div className="values-head">
            <h3>Nuestros valores</h3>
            <p>Cinco ideas que guían cada avance.</p>
          </div>

          <div className="values-grid">
            {philosophy.values.map((value, i) => (
              <article
                className={`value-card${i === 2 || i === 4 ? " is-orange" : ""}`}
                key={value.title}
              >
                <div className="value-card-top">
                  <span className="value-icon" aria-hidden="true">
                    <ValueGlyph index={i} />
                  </span>
                  <span className="value-index tabular" aria-hidden="true">
                    0{i + 1}
                  </span>
                </div>
                <h4>{value.title}</h4>
                <span className="value-lead">{webContent.values[i]}</span>
                <p>{value.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section-chamber"
        id="panorama"
        aria-labelledby="panorama-title"
      >
        <div className="wrap">
          <div className="foda-intro">
            <div>
              <h2 id="panorama-title">Nuestro panorama</h2>
              <p>Fortalezas, retos y oportunidades del entorno.</p>
            </div>
            <figure className="foda-photo">
              <img
                src={architecture}
                srcSet={`${architectureSmall} 800w, ${architecture} 1920w`}
                sizes="(max-width: 820px) 100vw, 50vw"
                alt="Estructuras e instalaciones de investigación de Aperture Science"
                loading="lazy"
              />
            </figure>
          </div>

          <div className="foda-matrix" role="group" aria-label="Análisis FODA de Aperture Science">
            {swot.map((group) => (
              <article
                className={`foda-quadrant foda-${group.id}`}
                key={group.id}
              >
                <div className="foda-quadrant-head">
                  <h4>{group.title}</h4>
                  <span>{group.context}</span>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.title}>{item.title}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section-silver"
        id="objetivos"
        aria-labelledby="goals-title"
      >
        <div className="wrap">
          <div className="section-header">
            <h2 id="goals-title">Hacia dónde vamos</h2>
            <p>Metas medidas desde el punto de partida.</p>
          </div>

          <div className="goals-list">
            {webContent.goals.map((goal) => (
              <article className="goal-band" key={goal.title}>
                <AnimatedMetric value={goal.metric} className="goal-metric" />
                <div className="goal-main">
                  <h4>{goal.title}</h4>
                  <p>{goal.unit}</p>
                </div>
                <span className="goal-deadline">
                  {compactDeadline(goal.deadline)}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section-white"
        id="estrategias"
        aria-labelledby="strategies-title"
      >
        <div className="wrap">
          <div className="section-header-stack">
            <h2 id="strategies-title">Nuestras estrategias</h2>
          </div>

          <div className="strategy-grid">
            {webContent.goals.map((goal, i) => (
              <article className="strategy-col" key={goal.title}>
                <div className="strategy-media">
                  <img src={strategyImages[i]} alt="" loading="lazy" />
                </div>
                <span className="strategy-goal-ref">{goal.title}</span>
                <h4>{goal.strategy}</h4>
                <p>{goal.description}</p>
                <p className="strategy-connection">{goal.connection}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section-silver"
        id="accion"
        aria-labelledby="action-title"
      >
        <div className="wrap">
          <div className="section-header-stack">
            <h2 id="action-title">De la estrategia a la acción</h2>
          </div>

          <div className="action-grid">
            {webContent.goals.map((goal) => (
              <article className="action-col" key={goal.title}>
                <div className="action-col-head">
                  <h4>{goal.strategy}</h4>
                  <span>{compactDeadline(goal.deadline)}</span>
                </div>
                <ol className="action-steps">
                  {goal.actions.map((action, index) => (
                    <li key={action}>
                      <span className="action-step-bullet" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ol>
                <dl className="action-meta">
                  <div>
                    <dt>Responsable</dt>
                    <dd>{goal.owner}</dd>
                  </div>
                  <div>
                    <dt>Recursos</dt>
                    <dd>{goal.resources}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>
    </section>
  )
}
