import { Arrow } from "./ui"
import LineIcon from "./LineIcon"
import FeedbackForm from "./FeedbackForm"
import CareTools from "./shop/CareTools"
import { channels, followUpSteps } from "../data/customer-care"

export default function CustomerCare() {
  const openFloatingChat = () => {
    window.dispatchEvent(new CustomEvent("aperture:open-chat"))
  }

  return (
    <section
      className="section section-silver"
      id="atencion"
      aria-labelledby="care-title"
    >
      <div className="wrap">
        <div className="care-top">
          <div>
            <h2 id="care-title">Estamos para ayudarte.</h2>
            <p>
              ¿Dudas sobre productos, compras o entregas? Escríbenos o abre el
              asistente en línea: te ayudamos a elegir.
            </p>
          </div>
          <a className="button button-blue" href="./catalogo.html">
            Ver productos y servicios <Arrow diagonal />
          </a>
        </div>

        <ul className="care-channels-grid" aria-label="Medios de contacto">
          {channels.map((channel) => (
            <li className="care-channel-card" key={channel.id}>
              <span className="care-channel-icon">
                <LineIcon name={channel.icon} size={24} />
              </span>
              <h3>{channel.title}</h3>
              {channel.id === "correo" ? (
                <p>
                  {channel.detail.split("@")[0]}@<wbr />
                  {channel.detail.split("@")[1]}
                </p>
              ) : (
                <p>{channel.detail}</p>
              )}
              <span className="care-channel-meta">
                <LineIcon name="clock" size={14} />
                {channel.meta}
              </span>
              {channel.id === "chat" ? (
                <button
                  type="button"
                  className="care-channel-action"
                  onClick={openFloatingChat}
                >
                  Abrir chat <Arrow diagonal />
                </button>
              ) : (
                channel.action && (
                  <a className="care-channel-action" href={channel.action.href}>
                    {channel.action.label} <Arrow diagonal />
                  </a>
                )
              )}
            </li>
          ))}
        </ul>

        <CareTools />

        <div
          className="care-feedback"
          id="quejas"
          aria-labelledby="feedback-title"
        >
          <div className="care-feedback-copy">
            <h3 id="feedback-title">Atención a quejas y sugerencias.</h3>
            <p>
              ¿Tuviste un inconveniente o tienes una sugerencia? Envíala por el
              formulario. Revisaremos tu caso y te contactaremos con una
              solución.
            </p>
            <ol className="care-steps" aria-label="Seguimiento de tu solicitud">
              {followUpSteps.map((step, i) => (
                <li key={step.title}>
                  <span className="care-step-number">{i + 1}.</span>
                  <div>
                    <strong>{step.title}</strong>
                    <span>{step.detail}</span>
                  </div>
                  <span className="care-step-time">{step.time}</span>
                </li>
              ))}
            </ol>
          </div>
          <FeedbackForm />
        </div>
      </div>
    </section>
  )
}
