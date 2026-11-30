import atlas from "../assets/atlas.webp"
import pbody from "../assets/p-body.webp"

export function CooperativeVisual() {
  return (
    <figure
      className="cooperative-visual-open"
      aria-label="Atlas y P-body, robots de pruebas cooperativas de Aperture Science"
    >
      <img src={atlas} alt="Atlas" loading="lazy" />
      <img src={pbody} alt="P-body" loading="lazy" />
    </figure>
  )
}

export function DeptGlyph({ index, large = false }: { index: number; large?: boolean }) {
  const size = large ? 32 : 22
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {index === 0 && (
        <>
          <path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z" />
          <path d="M4 7.5 12 12l8-4.5M12 12v9" />
        </>
      )}
      {index === 1 && (
        <>
          <circle cx="12" cy="12" r="3" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(30 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)" />
        </>
      )}
      {index === 2 && (
        <>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3.5 19c.8-3 3-4.8 5.5-4.8s4.7 1.8 5.5 4.8" />
          <circle cx="17" cy="9.5" r="2.3" />
          <path d="M16 14.5c2 0 3.7 1.2 4.5 3.5" />
        </>
      )}
      {index >= 3 && (
        <>
          <path d="M12 3 5 6v5.5c0 4.5 3 7.8 7 9.5 4-1.7 7-5 7-9.5V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}
    </svg>
  )
}

export function CultureGlyph({ index, large = false }: { index: number; large?: boolean }) {
  const size = large ? 32 : 20
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {index === 0 && (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4v16M4 12h16" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
        </>
      )}
      {index === 1 && (
        <>
          <path d="M4 18h16M6 14l4-4 3 3 5-6" />
          <path d="M15 7h3v3" />
        </>
      )}
      {index === 2 && (
        <>
          <path d="M5 12a7 7 0 0 1 14 0" />
          <path d="M8 12a4 4 0 0 1 8 0" />
          <circle cx="12" cy="15" r="2" />
          <path d="M12 17v3" />
        </>
      )}
      {index === 3 && (
        <>
          <path d="M12 3v4M5.6 5.6l2.8 2.8M18.4 5.6l-2.8 2.8" />
          <path d="M8 14a4 4 0 1 1 8 0c0 1.5-.8 2.6-1.5 3.5h-5C8.8 16.6 8 15.5 8 14Z" />
          <path d="M9.5 20.5h5" />
        </>
      )}
      {index >= 4 && (
        <>
          <circle cx="8" cy="12" r="4.5" />
          <circle cx="16" cy="12" r="4.5" />
        </>
      )}
    </svg>
  )
}
