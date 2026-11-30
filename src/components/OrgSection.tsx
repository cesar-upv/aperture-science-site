import { useState } from "react"
import { orgStructure, webContent } from "../data/strategy"
import AnimatedMetric from "./AnimatedMetric"
import { CooperativeVisual, DeptGlyph, CultureGlyph } from "./ScienceVisuals"
import chamber from "../assets/test-chamber.webp"
import chamberSmall from "../assets/test-chamber-small.webp"
import cesarPortrait from "../assets/cesar-aperture.webp"
import jesusPortrait from "../assets/jesus-aperture.webp"
import donPolloPortrait from "../assets/don-pollo-aperture.webp"
import eliasPortrait from "../assets/elias-aperture.webp"
import israelPortrait from "../assets/israel-aperture.webp"

const teamPortraits: Record<string, string> = {
  César: cesarPortrait,
  Elías: eliasPortrait,
  Jesús: jesusPortrait,
  Israel: israelPortrait,
  "Don Pollo": donPolloPortrait,
}

export default function OrgSection() {
  const { ceo, departments } = orgStructure
  const [activeDept, setActiveDept] = useState(0)
  const [activeCulture, setActiveCulture] = useState(0)

  const currentDept = departments[activeDept]
  const currentCulture = webContent.culture[activeCulture]

  return (
    <>
      <section
        className="section section-white"
        id="estructura"
        aria-labelledby="org-title"
      >
        <div className="wrap">
          <div className="section-header">
            <h2 id="org-title">Nuestra organización</h2>
            <p>Cuatro áreas convierten ideas en dispositivos, materiales y pruebas.</p>
          </div>

          <section className="org-block" id="organigrama" aria-labelledby="organigrama-title">
            <h3 id="organigrama-title" className="org-block-title">
              Nuestra estructura
            </h3>
            <div className="org-diagram">
              <ul className="org-tree" aria-label="Jerarquía de Aperture Science">
                <li>
                  <div className="org-ceo-node">
                    <span className="org-ceo-role">Dirección</span>
                    <h4>{ceo.title}</h4>
                  </div>
                </li>
                <li style={{ width: "100%" }}>
                  <ul className="org-branches">
                    {departments.map((dept, index) => (
                      <li className="org-branch-item" key={dept.id}>
                        <a
                          className="org-dept-node"
                          href="#areas"
                          onClick={() => setActiveDept(index)}
                        >
                          <span>{dept.title.replace("Dpto. de ", "")}</span>
                          <span aria-hidden="true">↓</span>
                        </a>
                        {dept.subareas.length > 0 && (
                          <ul className="org-leaves">
                            {dept.subareas.map((sub) => (
                              <li key={sub.id}>{sub.title}</li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              </ul>
              <p className="org-caption">
                Dirección General → Departamentos → Unidades especializadas
              </p>
            </div>
          </section>

          <section className="org-block" id="areas" aria-labelledby="areas-title">
            <div className="org-block-head">
              <div>
                <h3 id="areas-title" className="org-block-title">
                  Nuestras áreas
                </h3>
                <p className="org-block-lead">
                  Explora cada departamento y las unidades especializadas que lo integran.
                </p>
              </div>
              <div className="carousel-arrows" role="group" aria-label="Navegar áreas">
                <button
                  type="button"
                  className="carousel-btn"
                  aria-label="Área anterior"
                  onClick={() =>
                    setActiveDept((i) => (i - 1 + departments.length) % departments.length)
                  }
                >
                  ←
                </button>
                <span className="carousel-counter tabular">
                  {activeDept + 1} / {departments.length}
                </span>
                <button
                  type="button"
                  className="carousel-btn"
                  aria-label="Siguiente área"
                  onClick={() => setActiveDept((i) => (i + 1) % departments.length)}
                >
                  →
                </button>
              </div>
            </div>

            <div className="interactive-deck">
              <div className="deck-rail" role="tablist" aria-label="Departamentos de Aperture Science">
                {departments.map((dept, index) => (
                  <button
                    key={dept.id}
                    type="button"
                    role="tab"
                    id={`department-${dept.id}`}
                    aria-selected={activeDept === index}
                    className="deck-tab"
                    onClick={() => setActiveDept(index)}
                  >
                    <span className="deck-tab-icon" aria-hidden="true">
                      <DeptGlyph index={index} />
                    </span>
                    <span className="deck-tab-copy">
                      <strong>{dept.title.replace("Dpto. de ", "")}</strong>
                      <span>
                        {dept.subareas.length > 0
                          ? `${dept.subareas.length} ${dept.subareas.length === 1 ? "unidad especializada" : "unidades especializadas"}`
                          : "Gestión directa"}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <article
                className="deck-panel deck-panel-fixed"
                role="tabpanel"
                aria-labelledby={`department-${currentDept.id}`}
              >
                <div className="deck-panel-body" key={currentDept.id}>
                  <div className="deck-panel-intro">
                    <h4>{currentDept.title.replace("Dpto. de ", "")}</h4>
                    <p>{currentDept.description}</p>
                  </div>

                  {currentDept.subareas.length > 0 ? (
                    <div className="area-subareas">
                      <span className="area-subareas-label">
                        Unidades especializadas
                      </span>
                      <dl className="deck-subareas-grid">
                        {currentDept.subareas.map((sub) => (
                          <div className="deck-subarea-item" key={sub.id}>
                            <dt>{sub.title}</dt>
                            <dd>{sub.description}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ) : (
                    <div className="area-subareas">
                      <span className="area-subareas-label">Operación</span>
                      <p className="deck-direct-note">
                        Opera de forma directa con la Dirección General y coordina el ingreso informado de cada participante.
                      </p>
                    </div>
                  )}
                </div>
              </article>
            </div>
          </section>

          <section className="org-block" id="equipo" aria-labelledby="equipo-title">
            <h3 id="equipo-title" className="org-block-title">
              Nuestro equipo
            </h3>
            <p className="org-block-lead">
              Cada integrante tiene una función clara, de la idea a la verificación.
            </p>
            <div className="team-grid">
              {webContent.roles.map((role) => {
                const portrait = teamPortraits[role.name]
                return (
                  <article className="team-member" key={role.name}>
                    <div className="team-portrait">
                      {portrait && (
                        <img
                          src={portrait}
                          alt={`Retrato de ${role.name}, ${role.title}`}
                          width={820}
                          height={820}
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                    </div>
                    <div className="team-identity">
                      <h4 className="team-name">{role.name}</h4>
                      <span className="team-role">{role.title}</span>
                    </div>
                    <p className="team-function">{role.function}</p>
                    <dl className="team-resp">
                      <dt>Responsabilidades</dt>
                      <dd>{role.responsibility}</dd>
                    </dl>
                  </article>
                )
              })}
            </div>
          </section>
        </div>
      </section>

      <section
        className="section section-chamber"
        id="forma-de-trabajar"
        aria-labelledby="culture-title"
      >
        <div className="wrap">
          <div className="culture-top">
            <div>
              <h2 id="culture-title">Nuestra forma de trabajar</h2>
              <p>Coordinamos cada avance entre áreas.</p>
            </div>
            <CooperativeVisual />
          </div>

          <div className="culture-showcase">
            <div
              className="culture-tabs"
              role="tablist"
              aria-label="Principios de nuestra forma de trabajar"
            >
              {webContent.culture.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  role="tab"
                  id={`cultura-${i + 1}`}
                  aria-selected={activeCulture === i}
                  className="culture-tab-btn"
                  onClick={() => setActiveCulture(i)}
                >
                  <span className="culture-tab-icon" aria-hidden="true">
                    <CultureGlyph index={i} />
                  </span>
                  <span className="culture-tab-label">{item.title}</span>
                </button>
              ))}
            </div>

            <article
              className="culture-stage"
              role="tabpanel"
              aria-labelledby={`cultura-${activeCulture + 1}`}
            >
              <div className="culture-stage-main">
                <div className="culture-stage-top">
                  <span className="culture-stage-step tabular">
                    Principio {activeCulture + 1} de {webContent.culture.length}
                  </span>
                  <div className="carousel-arrows" role="group" aria-label="Navegar forma de trabajar">
                    <button
                      type="button"
                      className="carousel-btn carousel-btn-dark"
                      aria-label="Principio anterior"
                      onClick={() =>
                        setActiveCulture(
                          (i) => (i - 1 + webContent.culture.length) % webContent.culture.length,
                        )
                      }
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      className="carousel-btn carousel-btn-dark"
                      aria-label="Siguiente principio"
                      onClick={() =>
                        setActiveCulture((i) => (i + 1) % webContent.culture.length)
                      }
                    >
                      →
                    </button>
                  </div>
                </div>

                <div className="culture-stage-copy" key={currentCulture.title}>
                  <h3>{currentCulture.title}</h3>
                  <p className="culture-panel-text">{currentCulture.text}</p>
                </div>
              </div>

              <aside className="culture-stage-pillars" aria-label="Claves del principio">
                <span className="culture-pillars-caption">Claves operativas</span>
                <ul key={currentCulture.title} className="culture-pillars-list">
                  {currentCulture.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </aside>
            </article>
          </div>
        </div>
      </section>

      <section
        className="section section-white"
        id="compromiso"
        aria-labelledby="commitments-title"
      >
        <div className="wrap">
          <div className="commitment-top">
            <div>
              <h2 id="commitments-title">Nuestro compromiso</h2>
              <p>Criterios claros, resultados verificables y mejora continua.</p>
            </div>
            <div className="commitment-photo">
              <img
                src={chamber}
                srcSet={`${chamberSmall} 800w, ${chamber} 1920w`}
                sizes="(max-width: 820px) 100vw, 50vw"
                alt="Cámara de pruebas de Aperture Science"
                loading="lazy"
              />
            </div>
          </div>

          <section className="commit-block" id="estandares" aria-labelledby="estandares-title">
            <h3 id="estandares-title">Nuestros estándares</h3>
            <div className="three-col-hairline">
              {webContent.standards.map((item) => (
                <article key={item.title}>
                  <h4>{item.title}</h4>
                  <p>{item.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="commit-block" id="resultados" aria-labelledby="resultados-title">
            <h3 id="resultados-title">Medimos nuestros resultados</h3>
            <p className="commit-intro">
              Metas por alcanzar; aún no son resultados obtenidos.
            </p>
            <div className="three-col-hairline">
              {webContent.standards.map((item) => (
                <article key={item.title}>
                  <h4>{item.title}</h4>
                  <AnimatedMetric value={item.metric} className="commit-metric" />
                  <p>{item.unit}</p>
                </article>
              ))}
            </div>
            <p className="commit-note">
              Fiabilidad: el umbral de fallas inferior al 5% complementa la meta de reducir la tasa inicial en un 15%.
            </p>
          </section>

          <section className="commit-block" id="mejora" aria-labelledby="mejora-title">
            <h3 id="mejora-title">Seguimiento y mejora</h3>
            <div className="three-col-hairline">
              {webContent.standards.map((item) => (
                <article key={item.title}>
                  <h4>{item.owner}</h4>
                  <p>{item.review}</p>
                </article>
              ))}
            </div>
            <ol className="improvement-cycle">
              <li>
                <strong>1. Revisar</strong>
                <span>Comparar registros con las metas.</span>
              </li>
              <li>
                <strong>2. Corregir</strong>
                <span>Identificar causas y asignar acciones, responsable y plazo.</span>
              </li>
              <li>
                <strong>3. Verificar</strong>
                <span>Comprobar el efecto y actualizar los procedimientos.</span>
              </li>
            </ol>
          </section>
        </div>
      </section>
    </>
  )
}
