import atlas from "../assets/atlas.webp"
import pbody from "../assets/p-body.webp"

export function CooperativeVisual() {
  return (
    <figure
      className="cooperative-visual"
      aria-label="Atlas y P-body, robots de pruebas cooperativas de Aperture Science"
    >
      <img src={atlas} alt="Atlas" loading="lazy" />
      <img src={pbody} alt="P-body" loading="lazy" />
    </figure>
  )
}
