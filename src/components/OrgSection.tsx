import { orgStructure, webContent } from "../data/strategy"
import { CooperativeVisual } from "./ScienceVisuals"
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
                    {departments.map((dept) => (
                      <li className="org-branch-item" key={dept.id}>
                        <a className="org-dept-node" href={`#department-${dept.id}`}>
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
            <h3 id="areas-title" className="org-block-title">
              Nuestras áreas
            </h3>
            <div className="areas-grid">
              {departments.map((dept) => (
                <article
                  className="area-panel"
                  key={dept.id}
                  id={`department-${dept.id}`}
                >
                  <h4>{dept.title.replace("Dpto. de ", "")}</h4>
                  <p>{dept.description}</p>
                  {dept.subareas.length > 0 && (
                    <div className="area-subareas">
                      <span className="area-subareas-label">
                        Unidades especializadas
                      </span>
                      <dl>
                        {dept.subareas.map((sub) => (
                          <div key={sub.id}>
                            <dt>{sub.title}</dt>
                            <dd>{sub.description}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </article>
              ))}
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
                    <div>
                      <h4 className="team-name">{role.name}</h4>
                      <span className="team-role">{role.title}</span>
                    </div>
                    <p>{role.function}</p>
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

          <div className="culture-list">
            {webContent.culture.map((item, i) => (
              <section
                className="culture-item"
                id={`cultura-${i + 1}`}
                key={item.title}
              >
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                <span className="culture-pillars-inline">
                  {item.tags.join(" · ")}
                </span>
              </section>
            ))}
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
                  <strong className="commit-metric">{item.metric}</strong>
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
