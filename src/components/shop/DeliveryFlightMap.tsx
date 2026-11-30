import {
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import type { TrackingResult } from "../../data/order-tracking"
import LineIcon from "../LineIcon"
import FlightShip from "./FlightShip"

type Point = [number, number]

const DEFAULT_NODES: Point[] = [
  [58, 130],
  [172, 68],
  [294, 114],
  [416, 62],
  [530, 102],
]

const FULL_W = 588
const FULL_H = 192
const FULL_VIEW = `0 0 ${FULL_W} ${FULL_H}`

// Background constellation stars (deterministic positions & sizes)
const BG_STARS: { x: number; y: number; r: number; o: number }[] = [
  { x: 24, y: 28, r: 1.1, o: 0.55 },
  { x: 76, y: 46, r: 0.9, o: 0.45 },
  { x: 118, y: 22, r: 1.4, o: 0.7 },
  { x: 146, y: 152, r: 1.0, o: 0.5 },
  { x: 204, y: 168, r: 1.2, o: 0.6 },
  { x: 242, y: 30, r: 1.5, o: 0.75 },
  { x: 274, y: 54, r: 0.9, o: 0.45 },
  { x: 332, y: 26, r: 1.1, o: 0.55 },
  { x: 368, y: 158, r: 1.3, o: 0.65 },
  { x: 454, y: 150, r: 1.0, o: 0.5 },
  { x: 486, y: 28, r: 1.4, o: 0.72 },
  { x: 548, y: 42, r: 1.1, o: 0.58 },
  { x: 564, y: 156, r: 1.2, o: 0.6 },
  { x: 36, y: 168, r: 0.8, o: 0.4 },
  { x: 314, y: 170, r: 0.9, o: 0.45 },
  { x: 404, y: 24, r: 0.8, o: 0.42 },
  { x: 506, y: 170, r: 0.9, o: 0.48 },
]

// Faint background constellation links between stars
const CONSTELLATION_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [5, 6],
  [6, 7],
  [8, 9],
  [10, 11],
]

// Smooth cubic Bezier path passing cleanly through all 5 planets
function buildRoutePath(pts: Point[]): string {
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const dx = (x1 - x0) * 0.45
    d += ` C ${(x0 + dx).toFixed(1)} ${y0.toFixed(1)}, ${(x1 - dx).toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`
  }
  return d
}

function buildPartialPath(pts: Point[], upto: number): string {
  if (upto <= 0) return ""
  return buildRoutePath(pts.slice(0, upto + 1))
}

function computeViewBox(
  inspected: number | null,
  nodes: Point[],
  pan: { x: number; y: number },
): string {
  if (inspected === null && pan.x === 0 && pan.y === 0) {
    return FULL_VIEW
  }
  if (inspected !== null) {
    const w = 420
    const h = 138
    const [tx, ty] = nodes[Math.min(nodes.length - 1, inspected)]
    const vx = Math.max(-40, Math.min(FULL_W - w + 40, tx - w / 2 + pan.x))
    const vy = Math.max(-24, Math.min(FULL_H - h + 24, ty - h / 2 + pan.y))
    return `${vx.toFixed(1)} ${vy.toFixed(1)} ${w} ${h}`
  }
  const vx = Math.max(-72, Math.min(72, pan.x))
  const vy = Math.max(-36, Math.min(36, pan.y))
  return `${vx.toFixed(1)} ${vy.toFixed(1)} ${FULL_W} ${FULL_H}`
}

function PlanetBody({
  index,
  uid,
  done,
  isCurrent,
  accent,
}: {
  index: number
  uid: string
  done: boolean
  isCurrent: boolean
  accent: string
}) {
  const dim = done || isCurrent ? 1 : 0.62

  if (index === 0) {
    // 1. Ice Moon / Aperture Origin Station
    return (
      <g opacity={dim}>
        <circle r="13.5" fill={`url(#${uid}-ice)`} />
        <ellipse
          cx="-4.2"
          cy="-3.2"
          rx="2.6"
          ry="2"
          fill="rgba(12, 24, 44, 0.28)"
        />
        <circle cx="3.8" cy="3.6" r="2.2" fill="rgba(12, 24, 44, 0.24)" />
        <circle cx="-2.2" cy="5.2" r="1.3" fill="rgba(12, 24, 44, 0.2)" />
        <circle
          r="13.5"
          fill="none"
          stroke={isCurrent ? "#ffffff" : "rgba(186, 230, 253, 0.55)"}
          strokeWidth={isCurrent ? 1.5 : 0.9}
        />
      </g>
    )
  }

  if (index === 1) {
    // 2. Ringed Gas Giant (Saturn-style 3D occluded rings)
    return (
      <g opacity={dim}>
        {/* Back half of ring */}
        <path
          d="M -22 3 A 22 7 -18 0 1 22 -3"
          fill="none"
          stroke={`url(#${uid}-ring)`}
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        <circle r="12.5" fill={`url(#${uid}-gas)`} />
        {/* Atmospheric bands */}
        <path
          d="M -11 -2 Q 0 -5 11 -2"
          fill="none"
          stroke="rgba(255, 244, 214, 0.28)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M -10 3.5 Q 0 1 10 3.5"
          fill="none"
          stroke="rgba(120, 53, 15, 0.28)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Front half of ring occluding the planet */}
        <path
          d="M -22 3 A 22 7 -18 0 0 22 -3"
          fill="none"
          stroke={`url(#${uid}-ring)`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (index === 2) {
    // 3. Aperture Pulsar Star (radiant star + diffraction spikes + constellation ring)
    return (
      <g opacity={dim}>
        <circle
          r="16.5"
          fill="none"
          stroke={accent}
          strokeWidth="1"
          strokeDasharray="2.5 3.5"
          opacity="0.65"
        />
        <circle r="13" fill={`url(#${uid}-pulsar-glow)`} />
        {/* 4-point diffraction star */}
        <path
          d="M 0 -17 L 2.8 -3.2 L 17 0 L 2.8 3.2 L 0 17 L -2.8 3.2 L -17 0 L -2.8 -3.2 Z"
          fill={`url(#${uid}-star)`}
        />
        <circle r="4.8" fill="#ffffff" />
      </g>
    )
  }

  if (index === 3) {
    // 4. Oceanic Exoplanet with orbiting satellite moon
    return (
      <g opacity={dim}>
        <circle r="13.5" fill={`url(#${uid}-ocean)`} />
        <path
          d="M -8 -4 C -3 -7, 3 -2, 8 -5 C 10 -2, 6 3, 1 2 C -4 1, -10 0, -8 -4 Z"
          fill="rgba(52, 211, 153, 0.42)"
        />
        <path
          d="M -5 5 C -1 3, 4 5, 7 8 C 2 11, -4 10, -5 5 Z"
          fill="rgba(52, 211, 153, 0.36)"
        />
        <circle
          r="13.5"
          fill="none"
          stroke="rgba(125, 211, 252, 0.65)"
          strokeWidth="1"
        />
        <g className="planet-moon-orbit">
          <circle cx="19" cy="-6" r="3" fill={`url(#${uid}-ice)`} />
        </g>
      </g>
    )
  }

  // 5. Destination Beacon Planet (Emerald-Gold Halo)
  return (
    <g opacity={dim}>
      <circle
        r="18"
        fill="none"
        stroke="rgba(74, 222, 128, 0.4)"
        strokeWidth="1.2"
      />
      <circle r="13.5" fill={`url(#${uid}-dest)`} />
      <path
        d="M -4.2 0.2 L -1.2 3.4 L 4.8 -3.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={done ? 0.95 : 0.45}
      />
    </g>
  )
}

export default function DeliveryFlightMap({
  result,
  baseStep,
  onSelectStep,
  onResetStep,
}: {
  result: TrackingResult
  baseStep?: number
  onSelectStep?: (step: number) => void
  onResetStep?: () => void
}) {
  const uid = useId().replace(/:/g, "")
  const svgRef = useRef<SVGSVGElement>(null)
  const [inspected, setInspected] = useState<number | null>(null)
  const [nodes, setNodes] = useState<Point[]>(() =>
    DEFAULT_NODES.map(([x, y]) => [x, y]),
  )
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState<"pan" | number | null>(null)

  const dragRef = useRef<{
    kind: "pan" | number
    pointerId: number
    startClientX: number
    startClientY: number
    originX: number
    originY: number
    moved: boolean
  } | null>(null)

  const { currentStep, status, method } = result
  const originalStep = baseStep ?? currentStep
  const active = inspected ?? currentStep
  const progress = Math.round(
    (currentStep / Math.max(1, result.steps.length - 1)) * 100,
  )
  const viewBox = computeViewBox(inspected, nodes, pan)
  const event = result.events.find(
    (item) => item.title === result.steps[active],
  )
  const accent =
    status === "delayed"
      ? "#ff8528"
      : status === "delivered"
        ? "#4ade80"
        : "#3898ff"

  const isMoved =
    inspected !== null ||
    pan.x !== 0 ||
    pan.y !== 0 ||
    nodes.some(
      ([x, y], i) => x !== DEFAULT_NODES[i][0] || y !== DEFAULT_NODES[i][1],
    )

  const selectStation = (index: number) => {
    setPan({ x: 0, y: 0 })
    setInspected(index)
    onSelectStep?.(index)
  }

  const returnToOriginal = () => {
    setInspected(null)
    setPan({ x: 0, y: 0 })
    onResetStep?.()
  }

  const centerRoute = () => {
    setInspected(null)
    setPan({ x: 0, y: 0 })
    setNodes(DEFAULT_NODES.map(([x, y]) => [x, y]))
  }

  const clientToSvgScale = () => {
    const svg = svgRef.current
    if (!svg) return { sx: 1, sy: 1 }
    const rect = svg.getBoundingClientRect()
    const [, , vw, vh] = viewBox.split(" ").map(Number)
    return {
      sx: vw / Math.max(1, rect.width),
      sy: vh / Math.max(1, rect.height),
    }
  }

  const startPan = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      kind: "pan",
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    }
    setDragging("pan")
  }

  const startPlanetDrag = (
    index: number,
    e: ReactPointerEvent<SVGGElement>,
  ) => {
    if (e.button !== 0) return
    e.stopPropagation()
    svgRef.current?.setPointerCapture(e.pointerId)
    dragRef.current = {
      kind: index,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: nodes[index][0],
      originY: nodes[index][1],
      moved: false,
    }
    setDragging(index)
  }

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    const dxPx = e.clientX - d.startClientX
    const dyPx = e.clientY - d.startClientY
    if (!d.moved && Math.hypot(dxPx, dyPx) > 4) {
      d.moved = true
    }
    if (!d.moved) return

    const { sx, sy } = clientToSvgScale()
    if (d.kind === "pan") {
      setPan({
        x: Math.max(-72, Math.min(72, d.originX - dxPx * sx)),
        y: Math.max(-36, Math.min(36, d.originY - dyPx * sy)),
      })
    } else {
      const idx = d.kind
      const nextX = Math.max(28, Math.min(FULL_W - 28, d.originX + dxPx * sx))
      const nextY = Math.max(28, Math.min(FULL_H - 28, d.originY + dyPx * sy))
      setNodes((prev) =>
        prev.map((pt, i) => (i === idx ? [nextX, nextY] : pt)),
      )
    }
  }

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = dragRef.current
    if (!d || d.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (typeof d.kind === "number" && !d.moved) {
      selectStation(d.kind)
    }
    dragRef.current = null
    setDragging(null)
  }

  const routePath = buildRoutePath(nodes)
  const completedPath = buildPartialPath(
    nodes,
    status === "delivered" ? nodes.length - 1 : currentStep,
  )
  const shipPos = nodes[Math.min(nodes.length - 1, currentStep)]
  const canReturn = inspected !== null || currentStep !== originalStep

  return (
    <section
      className="delivery-flight"
      data-status={status}
      data-method={method}
      aria-label="Mapa de ruta del pedido"
    >
      <div className="flight-head">
        <div className="flight-head-copy">
          <strong className="tabular">Avance de ruta · {progress}%</strong>
          <span className="flight-hint">
            Arrastra el mapa o cualquier planeta
          </span>
        </div>
        <div className="flight-head-actions">
          {canReturn && (
            <button
              type="button"
              className="flight-btn flight-btn-icon"
              onClick={returnToOriginal}
              aria-label="Volver a posición actual"
              title="Volver a posición actual"
            >
              <LineIcon name="close" size={14} />
            </button>
          )}
          <button
            type="button"
            className="flight-btn"
            onClick={centerRoute}
            data-dirty={isMoved ? "true" : undefined}
          >
            Centrar ruta
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        className={`flight-plot${dragging !== null ? " is-dragging" : ""}`}
        viewBox={viewBox}
        data-flight="parked"
        data-inspected={String(inspected !== null)}
        aria-hidden="true"
        onPointerDown={startPan}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <defs>
          <radialGradient id={`${uid}-space`} cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#122238" />
            <stop offset="55%" stopColor="#0a1322" />
            <stop offset="100%" stopColor="#060b14" />
          </radialGradient>

          <radialGradient id={`${uid}-nebula-a`} cx="30%" cy="35%" r="45%">
            <stop offset="0%" stopColor="#3898ff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#3898ff" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${uid}-nebula-b`} cx="78%" cy="62%" r="42%">
            <stop offset="0%" stopColor="#ff7a1a" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ff7a1a" stopOpacity="0" />
          </radialGradient>

          {/* 3D planet shading gradients (top-left key light + rim) */}
          <radialGradient id={`${uid}-ice`} cx="34%" cy="30%" r="68%">
            <stop offset="0%" stopColor="#f8fbff" />
            <stop offset="38%" stopColor="#93c5fd" />
            <stop offset="78%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#0f1d3a" />
          </radialGradient>

          <radialGradient id={`${uid}-gas`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="35%" stopColor="#fb923c" />
            <stop offset="76%" stopColor="#c2410c" />
            <stop offset="100%" stopColor="#3b150c" />
          </radialGradient>

          <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#fed7aa" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#fb923c" stopOpacity="0.3" />
          </linearGradient>

          <radialGradient id={`${uid}-pulsar-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#0284c7" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`${uid}-star`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#7dd3fc" />
            <stop offset="100%" stopColor="#2563eb" />
          </radialGradient>

          <radialGradient id={`${uid}-ocean`} cx="34%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="42%" stopColor="#0284c7" />
            <stop offset="80%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#0b1533" />
          </radialGradient>

          <radialGradient id={`${uid}-dest`} cx="34%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#dcfce7" />
            <stop offset="40%" stopColor="#4ade80" />
            <stop offset="80%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#062826" />
          </radialGradient>

          <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Deep space backdrop */}
        <rect
          x="-120"
          y="-80"
          width={FULL_W + 240}
          height={FULL_H + 160}
          fill={`url(#${uid}-space)`}
        />
        <rect
          x="-120"
          y="-80"
          width={FULL_W + 240}
          height={FULL_H + 160}
          fill={`url(#${uid}-nebula-a)`}
        />
        <rect
          x="-120"
          y="-80"
          width={FULL_W + 240}
          height={FULL_H + 160}
          fill={`url(#${uid}-nebula-b)`}
        />

        {/* Parallax starfield & faint constellations */}
        <g transform={`translate(${(pan.x * 0.45).toFixed(1)} ${(pan.y * 0.45).toFixed(1)})`}>
          {CONSTELLATION_EDGES.map(([a, b], i) => (
            <line
              key={i}
              x1={BG_STARS[a].x}
              y1={BG_STARS[a].y}
              x2={BG_STARS[b].x}
              y2={BG_STARS[b].y}
              stroke="rgba(148, 184, 224, 0.16)"
              strokeWidth="0.75"
            />
          ))}
          {BG_STARS.map((star, i) => (
            <circle
              key={i}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill="#e2efff"
              opacity={star.o}
              className={i % 3 === 0 ? "flight-star-twinkle" : undefined}
            />
          ))}
        </g>

        {/* Orbital dashed constellation trajectory */}
        <path
          d={routePath}
          fill="none"
          stroke="rgba(162, 186, 214, 0.28)"
          strokeWidth="2.2"
          strokeDasharray="5 6"
          strokeLinecap="round"
        />

        {/* Glowing active orbital progress beam */}
        {completedPath && (
          <path
            d={completedPath}
            fill="none"
            stroke={accent}
            strokeWidth="2.8"
            strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
        )}

        {/* 5 interactive 3D-shaded planetary / star waypoints */}
        {nodes.map(([cx, cy], index) => {
          const done = index <= currentStep || status === "delivered"
          const isCurrent = index === active
          const isBeingDragged = dragging === index
          return (
            <g
              key={index}
              transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`}
              className={`flight-planet-node${isCurrent ? " is-active" : ""}${isBeingDragged ? " is-grabbed" : ""}`}
              onPointerDown={(e) => startPlanetDrag(index, e)}
            >
              {/* Generous invisible hit area for effortless grab/click */}
              <circle r="24" fill="transparent" />

              {/* Active target orbital reticle */}
              {isCurrent && (
                <circle
                  r="20.5"
                  fill="none"
                  stroke={accent}
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                  opacity="0.85"
                  className="flight-active-ring"
                />
              )}

              <g
                className="flight-planet-float"
                style={{ animationDelay: `${index * -0.9}s` }}
              >
                <PlanetBody
                  index={index}
                  uid={uid}
                  done={done}
                  isCurrent={isCurrent}
                  accent={accent}
                />
              </g>

              {/* Subtle station number tag */}
              <text
                y="26"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="600"
                fill={isCurrent ? "#ffffff" : "rgba(186, 206, 228, 0.65)"}
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                0{index + 1}
              </text>
            </g>
          )
        })}

        {/* Aperture delivery shuttle smoothly glides to the selected stage */}
        <g
          className={`flight-ship-group${dragging !== null ? " is-dragging" : ""}`}
          style={{
            transform: `translate(${(shipPos[0] + 18).toFixed(1)}px, ${(shipPos[1] - 20).toFixed(1)}px)`,
            color: accent,
          }}
        >
          <g transform="scale(0.42)">
            <FlightShip engines={status !== "delivered"} />
          </g>
        </g>
      </svg>

      <div
        className="flight-stations"
        role="group"
        aria-label="Estaciones de entrega"
      >
        {result.steps.map((step, index) => (
          <button
            key={step}
            type="button"
            aria-pressed={active === index}
            onClick={() => selectStation(index)}
          >
            {index + 1}. {step}
          </button>
        ))}
      </div>

      <p className="flight-readout" aria-live="polite">
        {event
          ? `${event.title}: ${event.detail}`
          : `${result.steps[active]} · Etapa pendiente.`}
      </p>
    </section>
  )
}
