import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import type { TrackingResult } from "../../data/order-tracking"
import { playSound } from "../../utils/sound"
import FlightShip from "./FlightShip"
import type { DeliveryOrbit } from "../../scene/delivery-orbit"

gsap.registerPlugin(MotionPathPlugin)
const nodes = [[49, 147], [148, 79], [282, 109], [408, 56], [539, 97]] as const
const segments = [
  "C78 147 91 79 148 79",
  "C205 79 220 110 243 110 C249 110 251 110 254 110 C264 110 272 109 282 109",
  "C332 99 353 51 408 56",
  "C469 60 505 102 539 97",
]
const route = "M49 147 " + segments.join(" ")
const fullView = "0 0 588 192"
const cruise = 7.6

function clampedViewBox(x: number, y: number, width = 430, height = 140) {
  const vx = Math.max(0, Math.min(588 - width, x - width / 2))
  const vy = Math.max(0, Math.min(192 - height, y - height / 2))
  return `${vx.toFixed(2)} ${vy.toFixed(2)} ${width} ${height}`
}
function fractionAtX(path: SVGPathElement, x: number) {
  let low = 0, high = path.getTotalLength()
  for (let i = 0; i < 18; i++) {
    const middle = (low + high) / 2
    if (path.getPointAtLength(middle).x < x) low = middle
    else high = middle
  }
  return (low + high) / 2 / path.getTotalLength()
}

export default function DeliveryFlightMap({ result }: { result: TrackingResult }) {
  const rail = useRef<SVGPathElement>(null)
  const trail = useRef<SVGPathElement>(null)
  const craft = useRef<SVGGElement>(null)
  const crossingBlue = useRef<SVGGElement>(null)
  const crossingOrange = useRef<SVGGElement>(null)
  const scene = useRef<SVGSVGElement>(null)
  const flash = useRef<SVGCircleElement>(null)
  const speed = useRef<HTMLOutputElement>(null)
  const distance = useRef<HTMLOutputElement>(null)
  const eta = useRef<HTMLTimeElement>(null)
  const terminal = useRef<HTMLParagraphElement>(null)
  const percent = useRef<HTMLElement>(null)
  const section = useRef<HTMLElement>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const inspectionTween = useRef<gsap.core.Tween | null>(null)
  const previousStep = useRef<number | null>(null)
  const visualStep = useRef<number>(0)
  const shownPercent = useRef(0)
  const [replay, setReplay] = useState(0)
  const [inspected, inspect] = useState<number | null>(null)
  const [view3d, setView3d] = useState(false)
  const orbitHost = useRef<HTMLDivElement>(null)
  const orbit = useRef<DeliveryOrbit | null>(null)
  // The orbital view needs a real GPU context and permission to animate.
  const [canOrbit] = useState(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false
    try {
      const probe = document.createElement("canvas")
      const gl = probe.getContext("webgl2") ?? probe.getContext("webgl")
      if (!gl) return false
      ;(gl as WebGLRenderingContext)
        .getExtension("WEBGL_lose_context")
        ?.loseContext()
      return true
    } catch {
      return false
    }
  })
  const grid = useId(), blueClip = useId(), orangeClip = useId()
  const { currentStep, status, method } = result
  const orbital = method !== "pickup" && method !== "onsite"
  const active = inspected ?? currentStep
  const stepCount = result.steps.length

  // Lazy 3D orbital view: the three.js chunk only downloads if the reader asks
  // for it, and it is torn down completely when they switch back.
  useEffect(() => {
    if (!view3d) return
    const node = orbitHost.current
    if (!node) return
    let cancelled = false
    let controller: DeliveryOrbit | null = null
    import("../../scene/delivery-orbit")
      .then(({ mountDeliveryOrbit }) => {
        if (cancelled || !node.isConnected) return
        controller = mountDeliveryOrbit(node, {
          steps: Array.from({ length: stepCount }, (_, i) => String(i)),
          currentStep,
          status,
          orbital,
        })
        orbit.current = controller
      })
      .catch(() => setView3d(false))
    return () => {
      cancelled = true
      orbit.current = null
      controller?.dispose()
    }
  }, [view3d, currentStep, status, orbital, stepCount])
  const event = result.events.find(item => item.title === result.steps[active])

  useEffect(() => {
    const target = Math.round(currentStep / Math.max(1, result.steps.length - 1) * 100)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shownPercent.current = target
      if (percent.current) percent.current.textContent = `${target}%`
      return
    }
    const start = performance.now(), from = shownPercent.current
    let frame = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 480)
      shownPercent.current = Math.round(from + (target - from) * (1 - (1 - p) ** 3))
      if (percent.current) percent.current.textContent = `${shownPercent.current}%`
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [currentStep, result.steps.length])

  useEffect(() => {
    const host = section.current
    if (!host) return
    let timer = 0
    const update = () => {
      const seconds = Math.max(0, Math.floor((Date.parse(result.estimatedAt) - Date.now()) / 1000))
      if (eta.current) eta.current.textContent = seconds ? `${Math.floor(seconds / 3600)} h ${Math.floor(seconds % 3600 / 60)} min` : "Etapa completada"
    }
    const observer = new IntersectionObserver(([item]) => {
      clearInterval(timer)
      if (item.isIntersecting) { update(); timer = window.setInterval(update, 1000) }
    })
    observer.observe(host)
    return () => { observer.disconnect(); clearInterval(timer) }
  }, [result.estimatedAt])

  useEffect(() => {
    if (status !== "delayed" || !terminal.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const host = section.current!, state = { value: 12 }
    const messages = ["RECALIBRANDO EMISOR", "ALINEANDO NÚCLEO", "VALIDANDO FRECUENCIA"]
    const tween = gsap.to(state, { value: 87, duration: 4, ease: "none", repeat: -1, repeatDelay: .35, onUpdate: () => {
      if (terminal.current) terminal.current.textContent = `${messages[Math.floor(state.value / 30) % messages.length]}… ${Math.round(state.value)}%`
    } })
    const observer = new IntersectionObserver(([item]) => item.isIntersecting ? tween.resume() : tween.pause())
    observer.observe(host)
    return () => { observer.disconnect(); tween.kill() }
  }, [status])

  useLayoutEffect(() => {
    if (inspected === null || !craft.current || !scene.current || !rail.current) return
    timeline.current?.pause()
    inspectionTween.current?.kill()
    gsap.killTweensOf(scene.current)
    const from = visualStep.current
    const target = inspected
    visualStep.current = target
    const plot = scene.current, ship = craft.current
    plot.dataset.inspected = "true"
    plot.dataset.flight = "parked"
    if (orbital) gsap.set([crossingBlue.current, crossingOrange.current], { opacity: 0 })
    gsap.set(ship, { opacity: 1 })
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === target) {
      gsap.set(ship, { x: nodes[target][0], y: nodes[target][1], rotation: 0 })
      plot.setAttribute("viewBox", clampedViewBox(nodes[target][0], nodes[target][1]))
      return
    }
    const lengths = Array.from(plot.querySelectorAll<SVGPathElement>(".flight-segment"), path => path.getTotalLength())
    const total = lengths.reduce((sum, value) => sum + value, 0)
    const fraction = (step: number) => lengths.slice(0, step).reduce((sum, value) => sum + value, 0) / total
    const tween = gsap.to(ship, {
      motionPath: { path: rail.current, start: fraction(from), end: fraction(target), autoRotate: true },
      duration: .75, ease: "power2.inOut",
      onUpdate: () => plot.setAttribute("viewBox", clampedViewBox(Number(gsap.getProperty(ship, "x")), Number(gsap.getProperty(ship, "y")))),
      onComplete: () => { gsap.set(ship, { rotation: 0 }) },
    })
    inspectionTween.current = tween
    return () => { tween.kill() }
  }, [inspected, currentStep, orbital])

  useLayoutEffect(() => {
    const ship = craft.current!, plot = scene.current!, routePath = rail.current!, progress = trail.current!
    const paths = Array.from(plot.querySelectorAll<SVGPathElement>(".flight-segment"))
    const lengths = paths.map(path => path.getTotalLength())
    const total = lengths.reduce((sum, value) => sum + value, 0)
    const lengthAt = (step: number) => lengths.slice(0, step).reduce((sum, value) => sum + value, 0)
    const from = replay ? 0 : Math.min(previousStep.current ?? 0, currentStep)
    const startDistance = lengthAt(from), targetDistance = lengthAt(currentStep)
    previousStep.current = currentStep
    inspectionTween.current?.kill()
    gsap.killTweensOf(plot)
    plot.setAttribute("viewBox", fullView)
    plot.dataset.inspected = "false"
    gsap.set(ship, { x: nodes[from][0], y: nodes[from][1], rotation: 0, opacity: 1 })
    if (orbital) gsap.set([crossingBlue.current, crossingOrange.current], { opacity: 0 })
    gsap.set(progress, { attr: { "stroke-dasharray": total, "stroke-dashoffset": total - startDistance } })
    const metrics = (traveled: number, velocity: number) => {
      if (distance.current) distance.current.value = `${Math.round((1 - traveled / total) * 1000)} km`
      if (speed.current) speed.current.value = `${velocity.toFixed(1)} km/s`
    }
    const parkedSpeed = status === "normal" && currentStep > 0 && currentStep < 4 ? cruise : 0
    plot.style.setProperty("--orbit-x", `${nodes[currentStep][0]}px`)
    plot.style.setProperty("--orbit-y", `${nodes[currentStep][1]}px`)
    metrics(startDistance, from === currentStep ? parkedSpeed : 0)
    const park = () => {
      visualStep.current = currentStep
      plot.dataset.stage = String(currentStep)
      plot.dataset.flight = "parked"
      gsap.set(ship, { x: nodes[currentStep][0] + (status === "delayed" ? 6 : 0), y: nodes[currentStep][1], rotation: 0, opacity: 1 })
      if (orbital) gsap.set([crossingBlue.current, crossingOrange.current], { opacity: 0 })
      metrics(targetDistance, parkedSpeed)
      gsap.to(plot, { attr: { viewBox: fullView }, duration: .55, ease: "power2.out" })
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || from === currentStep) {
      gsap.set(progress, { attr: { "stroke-dashoffset": total - targetDistance } })
      park()
      return
    }
    plot.dataset.stage = String(from)
    plot.dataset.flight = "flying"
    const traveled = { value: startDistance }
    const tl = gsap.timeline({ onComplete: park })
    timeline.current = tl
    for (let index = from; index < currentStep; index++) {
      const path = paths[index], duration = index === currentStep - 1 ? .84 : .48, at = tl.duration()
      const target = lengthAt(index + 1)
      if (orbital && index === 1) {
        const mid = fractionAtX(path, 249)
        tl.set(ship, { opacity: 0 }, at)
          .set([crossingBlue.current, crossingOrange.current], { x: nodes[1][0], y: nodes[1][1], opacity: 1 }, at)
          .to(crossingBlue.current, { motionPath: { path, autoRotate: true }, duration, ease: "none" }, at)
          .to(crossingOrange.current, { motionPath: { path, autoRotate: true }, duration, ease: "none" }, at)
          .fromTo(flash.current, { scale: 0, opacity: 1, svgOrigin: "249 110" }, { scale: 2, opacity: 0, duration: .2, svgOrigin: "249 110" }, at + duration * mid)
          .set(ship, { x: nodes[2][0], y: nodes[2][1], opacity: 1, rotation: 0 }, at + duration)
          .set([crossingBlue.current, crossingOrange.current], { opacity: 0 }, at + duration)
      } else tl.to(ship, { motionPath: { path, autoRotate: true }, duration, ease: "none" }, at)
      tl.to(traveled, { value: target, duration, ease: "none", onUpdate: () => {
        const activeShip = orbital && index === 1 ? crossingBlue.current! : ship
        progress.setAttribute("stroke-dashoffset", String(total - traveled.value))
        const p = (traveled.value - lengthAt(index)) / lengths[index]
        metrics(traveled.value, cruise * Math.sin(Math.PI * (.1 + .8 * p)))
        plot.setAttribute("viewBox", clampedViewBox(Number(gsap.getProperty(activeShip, "x")), Number(gsap.getProperty(activeShip, "y"))))
      } }, at)
      tl.call(() => { plot.dataset.stage = String(index + 1); if (replay) playSound("radar") }, [], at + duration)
    }
    return () => { tl.kill(); if (timeline.current === tl) timeline.current = null }
  }, [currentStep, replay, status, orbital])

  const returnToCurrent = () => {
    const plot = scene.current!, ship = craft.current!
    orbit.current?.inspect(null)
    inspectionTween.current?.kill()
    const start = visualStep.current
    visualStep.current = currentStep
    inspect(null)
    plot.dataset.inspected = "false"
    if (orbital) gsap.set([crossingBlue.current, crossingOrange.current], { opacity: 0 })
    gsap.set(ship, { opacity: 1 })
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || start === currentStep) {
      gsap.set(ship, { x: nodes[currentStep][0] + (status === "delayed" ? 6 : 0), y: nodes[currentStep][1], rotation: 0 })
      gsap.to(plot, { attr: { viewBox: fullView }, duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : .45 })
      return
    }
    const lengths = Array.from(plot.querySelectorAll<SVGPathElement>(".flight-segment"), path => path.getTotalLength())
    const total = lengths.reduce((sum, value) => sum + value, 0)
    const fraction = (step: number) => lengths.slice(0, step).reduce((sum, value) => sum + value, 0) / total
    inspectionTween.current = gsap.to(ship, {
      motionPath: { path: rail.current!, start: fraction(start), end: fraction(currentStep), autoRotate: true },
      duration: .7, ease: "power2.inOut",
      onUpdate: () => plot.setAttribute("viewBox", clampedViewBox(Number(gsap.getProperty(ship, "x")), Number(gsap.getProperty(ship, "y")))),
      onComplete: () => { gsap.set(ship, { x: nodes[currentStep][0] + (status === "delayed" ? 6 : 0), y: nodes[currentStep][1], rotation: 0 }); gsap.to(plot, { attr: { viewBox: fullView }, duration: .5 }) },
    })
  }
  const pointerParallax = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--star-x", `${((event.clientX - bounds.left) / bounds.width - .5) * 6}px`)
    event.currentTarget.style.setProperty("--star-y", `${((event.clientY - bounds.top) / bounds.height - .5) * 4}px`)
  }
  return <section ref={section} className="delivery-flight" data-status={status} data-orbital={orbital} aria-label="Visualización del recorrido simulado">
    <div className="flight-title"><div><span className="mono">● SEGUIMIENTO SIMULADO</span><h3>{orbital ? "Rastreador orbital" : "Recorrido en instalaciones"}</h3></div>
      <button type="button" className="flight-replay" onClick={() => {
        inspectionTween.current?.kill()
        gsap.killTweensOf(scene.current)
        scene.current?.setAttribute("viewBox", fullView)
        if (scene.current) scene.current.dataset.inspected = "false"
        visualStep.current = 0
        inspect(null); setReplay(count => count + 1); playSound("launch")
        orbit.current?.play()
      }}>↻ Reproducir vuelo</button>
      <button
        type="button"
        className="flight-mode"
        aria-pressed={view3d}
        disabled={!canOrbit}
        title={canOrbit ? undefined : "Requiere aceleración 3D y movimiento activado"}
        onClick={() => {
          setView3d(current => !current)
          playSound("press")
        }}
      >{view3d ? "Vista 2D" : "Vista 3D"}</button>
    </div>
    {view3d && <div ref={orbitHost} className="flight-stage-3d" aria-hidden="true" />}
    <svg ref={scene} className={`flight-plot${view3d ? " is-stowed" : ""}`} viewBox={fullView} onPointerMove={pointerParallax} aria-hidden="true">
      <defs>
        <pattern id={grid} width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#516e86" strokeWidth=".5" /></pattern>
        <clipPath id={blueClip} clipPathUnits="userSpaceOnUse"><rect x="-100" y="-60" width="343" height="300" /></clipPath>
        <clipPath id={orangeClip} clipPathUnits="userSpaceOnUse"><rect x="254" y="-60" width="434" height="300" /></clipPath>
      </defs>
      <rect width="588" height="192" fill={`url(#${grid})`} opacity=".35" />
      {orbital && <><g className="flight-stars" fill="#b9e9ff">{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 127 + 13) % 588} cy={(i * 71 + 17) % 190} r={i % 5 === 0 ? 1.3 : .62} opacity={((i % 5) + 2) / 9} />)}</g><g className="flight-stars middle" fill="#d5f2ff">{Array.from({ length: 20 }, (_, i) => <circle key={i} cx={(i * 97 + 33) % 588} cy={(i * 89 + 9) % 192} r=".8" />)}</g><g className="flight-stars near" fill="#fff">{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={(i * 151 + 63) % 588} cy={(i * 57 + 51) % 192} r="1.3" />)}</g></>}
      <g className="flight-origin"><circle cx="45" cy="154" r="32" fill="#172a3d" stroke="#536f87" /><path d="M12 153 73 131m-57 35 62-23" stroke="#32556e" /></g>
      <g className="flight-destination"><circle cx="541" cy="101" r="29" fill="#272b37" stroke="#886d63" /><ellipse cx="541" cy="101" rx="40" ry="10" transform="rotate(-24 541 101)" fill="none" stroke="#a8876d" strokeDasharray="5 4" /></g>
      <path ref={rail} className="flight-route" d={route} /><path ref={trail} className="flight-trail" d={route} />
      {segments.map((segment, i) => <path key={segment} className="flight-segment" d={`M${nodes[i].join(" ")} ${segment}`} fill="none" stroke="none" />)}
      {orbital && <g className="flight-mini-gate"><ellipse cx="243" cy="110" rx="7" ry="20" /><ellipse cx="254" cy="110" rx="7" ry="20" /><circle ref={flash} cx="249" cy="110" r="13" fill="#d4faff" opacity="0" /></g>}
      {nodes.map(([x, y], i) => <g key={i} className={`flight-node flight-node-${i}`} transform={`translate(${x} ${y})`}><circle className="flight-radar" r={i === currentStep ? 15 : 0} /><circle r="6" /><text y={i % 2 ? -14 : 24} textAnchor="middle">{String(i + 1).padStart(2, "0")}</text></g>)}
      <g className="flight-orbit"><g ref={craft}><g className="flight-craft"><FlightShip engines />
        {status === "delayed" && <><ellipse className="flight-recalibrate" rx="35" ry="22" /><circle className="flight-alert" cx="0" cy="-15" r="3" fill="#ffb55a" /></>}
        {status === "delivered" && <g className="flight-drop"><path d="M-11 7-23 43H10L3 7Z" fill="#72ecdf" opacity=".3" /><rect x="-11" y="16" width="12" height="8" rx="2" fill="#e1f8f6" /><g className="flight-confetti">{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={Math.cos(i * 2.4) * (10 + i)} cy={Math.sin(i * 2.4) * (8 + i)} r="1.3" fill={i % 2 ? "#ff9b58" : "#7de9ff"} />)}</g></g>}
      </g></g></g>
      {orbital && <><g clipPath={`url(#${blueClip})`}><g ref={crossingBlue} className="flight-crossing"><FlightShip /></g></g><g clipPath={`url(#${orangeClip})`}><g ref={crossingOrange} className="flight-crossing"><FlightShip /></g></g></>}
    </svg>
    <div className="flight-endpoints"><span>Centro de Enriquecimiento</span><span>{method === "pickup" ? "Muelle 4" : method === "onsite" ? "Sector C" : "Punto de entrega"}</span></div>
    <ol className="flight-stations">{result.steps.map((step, index) => <li key={step}><button type="button" disabled={index > currentStep} aria-pressed={active === index} onClick={() => { inspect(index); orbit.current?.inspect(index) }}><span>{index + 1}</span>{step}</button></li>)}</ol>
    {inspected !== null && <button type="button" className="flight-replay" onClick={returnToCurrent}>Volver a posición actual</button>}
    <p className="flight-telemetry"><strong ref={percent}>{Math.round(currentStep / (result.steps.length - 1) * 100)}%</strong><span>{status === "delayed" ? "Recalibración en curso" : status === "delivered" ? "Acoplamiento completado" : result.steps[currentStep]}</span></p>
    <div className="flight-live mono"><span>VELOCIDAD <output ref={speed}>{status === "normal" && currentStep > 0 && currentStep < 4 ? cruise : 0} km/s</output></span><span>DISTANCIA <output ref={distance}>Calculando…</output></span><span>ETA <time ref={eta} dateTime={result.estimatedAt}>Calculando…</time></span></div>
    {status === "delayed" && <p ref={terminal} className="flight-terminal mono">RECALIBRANDO EMISOR… 37%</p>}
    {event && <p aria-live="polite" className="flight-event">{event.detail}</p>}
  </section>
}
