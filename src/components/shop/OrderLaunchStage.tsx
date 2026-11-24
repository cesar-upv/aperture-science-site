import { useEffect, useId, useRef, useState } from "react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import type { Order } from "../../store/commerce"
import { playSound } from "../../utils/sound"
import FlightShip from "./FlightShip"

gsap.registerPlugin(MotionPathPlugin)
type Particle = { x: number; y: number; vx: number; vy: number; life: number; warm: boolean }
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

export default function OrderLaunchStage({ order }: { order: Order }) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const entry = useRef<SVGGElement>(null)
  const exit = useRef<SVGGElement>(null)
  const route = useRef<SVGPathElement>(null)
  const folio = useRef<HTMLElement>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const clipBlue = useId()
  const clipOrange = useId()
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  const [finished, setFinished] = useState(reduced)
  const [countdown, setCountdown] = useState("T-3")
  const orbital = order.shippingMethod === "standard" || order.shippingMethod === "express"
  const pickup = order.shippingMethod === "pickup"

  useEffect(() => {
    const host = root.current!
    const q = gsap.utils.selector(host)
    if (reduced) {
      if (orbital) {
        gsap.set(q(".launch-portal"), { scale: 1, svgOrigin: "343 79" })
        gsap.set(q(".launch-portal.orange"), { scale: 1, svgOrigin: "449 66" })
        gsap.set(entry.current, { opacity: 0 })
        gsap.set(exit.current, { x: 492, y: 58, scale: 1.35, opacity: 1, svgOrigin: "0 0" })
      } else if (pickup) {
        gsap.set(q(".launch-cargo"), { opacity: 0 })
        gsap.set(q(".launch-platform"), { y: 19 })
        gsap.set(q(".launch-hatch"), { scaleY: 1, svgOrigin: "305 147" })
        gsap.set(q(".launch-ready"), { opacity: 1 })
      } else {
        gsap.set(entry.current, { x: 480, y: 48, opacity: 1, svgOrigin: "0 0" })
        gsap.set(q(".launch-ready"), { opacity: 1 })
      }
      gsap.set(q(".launch-stamp, .launch-final"), { autoAlpha: 1 })
      return
    }
    const surface = canvas.current!
    const context = surface.getContext("2d")
    const particles: Particle[] = []
    let raf = 0
    let phase: "off" | "entry" | "exit" = "off"
    const draw = () => {
      if (!context) return
      context.clearRect(0, 0, 580, 176)
      context.globalCompositeOperation = "lighter"
      const active = phase === "entry" ? entry.current : phase === "exit" ? exit.current : null
      if (active) {
        // GSAP owns the SVG transform; both values are in the 580 × 176 viewBox.
        const x = Number(gsap.getProperty(active, "x"))
        const y = Number(gsap.getProperty(active, "y"))
        const scale = Number(gsap.getProperty(active, "scale")) || 1
        const nozzleX = x - 24 * scale
        const insideBounds = phase === "entry" ? nozzleX < 342 : nozzleX > 448 && nozzleX < 576
        if (insideBounds) {
          const warm = order.shippingMethod === "express" || phase === "exit"
          for (let i = 0; i < 5 && particles.length < 180; i++)
            particles.push({
              x: nozzleX,
              y: y + (Math.random() - .5) * 6 * scale,
              vx: (-2 - Math.random() * 3.2) * Math.max(.45, scale / 1.5),
              vy: (Math.random() - .5) * 1.8,
              life: 22 + Math.random() * 20,
              warm,
            })
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.x += p.vx; p.y += p.vy; p.life--
        const alpha = Math.min(1, p.life / 26)
        context.fillStyle = p.warm ? `rgba(255,150,64,${alpha})` : `rgba(103,218,255,${alpha})`
        context.beginPath()
        context.arc(p.x, p.y, Math.max(.5, p.life / 15), 0, Math.PI * 2)
        context.fill()
        if (p.life <= 0) particles.splice(i, 1)
      }
      if (phase !== "off" || particles.length) raf = requestAnimationFrame(draw)
    }
    gsap.set(q(".launch-stamp, .launch-final"), { autoAlpha: 0 })
    gsap.set(q(".launch-scan"), { opacity: 0 })
    gsap.set(q(".launch-cargo"), { opacity: 1, x: 0, y: 0 })
    gsap.set(q(".launch-platform"), { y: 0 })
    gsap.set(q(".launch-hatch"), { scaleY: 0, svgOrigin: "305 147" })
    gsap.set(q(".launch-ready"), { opacity: 0 })
    if (orbital) {
      gsap.set(entry.current, { x: 134, y: 112, scale: 1.75, opacity: 1, svgOrigin: "0 0" })
      gsap.set(exit.current, { x: 406, y: 66, scale: 1.75, opacity: 0, svgOrigin: "0 0" })
      gsap.set(q(".launch-portal.blue"), { scale: 0, svgOrigin: "343 79" })
      gsap.set(q(".launch-portal.orange"), { scale: 0, svgOrigin: "449 66" })
      gsap.set(q(".launch-flash"), { scale: 0, opacity: 0, svgOrigin: "449 66" })
    } else if (!pickup) {
      gsap.set(entry.current, { x: 145, y: 112, opacity: 1, svgOrigin: "0 0" })
    }
    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, onComplete: () => { phase = "off"; setFinished(true); if (folio.current) folio.current.textContent = order.id } })
    timeline.current = tl
    tl.to({}, { duration: .35, onStart: () => setCountdown("T-3") })
      .fromTo(q(".launch-scan"), { y: -16, opacity: 0 }, { y: 12, opacity: 1, duration: .3 }, 0)
      .to({}, { duration: .35, onStart: () => setCountdown("T-2") })
      .to(q(".launch-scan"), { y: -8, duration: .25 }, .36)
      .to({}, { duration: .35, onStart: () => setCountdown("T-1") })
      .to(q(".launch-scan"), { y: 12, opacity: 0, duration: .25 }, .73)
    if (orbital) {
      tl.to(q(".launch-cargo"), { x: 72, y: -15, duration: .5 }, 1.05)
        .to(q(".launch-cargo"), { opacity: 0, duration: .15 }, 1.5)
        .call(() => { playSound("launch"); phase = "entry"; cancelAnimationFrame(raf); draw() }, [], 1.6)
        .to(entry.current, { x: 472, y: 74, duration: 1.55, ease: "power2.in" }, 1.6)
        .to(entry.current, { opacity: 0, duration: .08 }, 3.1)
        .fromTo(q(".launch-stage-art"), { x: -1 }, { x: 1, repeat: 7, yoyo: true, duration: .045 }, 1.65)
        .to(q(".launch-portal.blue"), { scale: 1, duration: .4, ease: "back.out(1.8)" }, 2.08)
        .to(q(".launch-portal.orange"), { scale: 1, duration: .38, ease: "back.out(1.8)" }, 2.55)
        .to(exit.current, { opacity: 1, duration: .01 }, 2.72)
        .call(() => { phase = "exit" }, [], 2.78)
        .to(exit.current, { x: 490, y: 61, duration: .52, ease: "power2.out" }, 2.72)
        .fromTo(q(".launch-flash"), { scale: 0, opacity: .95 }, { scale: 2.7, opacity: 0, duration: .38, svgOrigin: "449 66" }, 2.75)
        .to(exit.current, { x: 562, y: 42, scale: .22, opacity: 0, duration: .64, ease: "power2.in" }, 3.24)
        .to(q(".launch-portal.blue"), { scale: .75, opacity: .45, duration: .35 }, 3.55)
        .to(q(".launch-portal.orange"), { scale: .75, opacity: .45, duration: .35 }, 3.62)
        .call(() => { phase = "off" }, [], 3.65)
    } else if (pickup) {
      // Cargo slides onto the elevated platform (y=124), descends cleanly inside Muelle 4 to y=143, then the hatch seals.
      tl.to(q(".launch-cargo"), { x: 218, y: -16, duration: .75 }, 1.05)
        .to(q(".launch-cargo"), { y: 3, duration: .55, ease: "power1.inOut" }, 1.82)
        .to(q(".launch-platform"), { y: 19, duration: .55, ease: "power1.inOut" }, 1.82)
        .to(q(".launch-hatch"), { scaleY: 1, duration: .42 }, 2.4)
        .to(q(".launch-cargo"), { opacity: 0, duration: .16 }, 2.5)
        .to(q(".launch-ready"), { opacity: 1, duration: .25 }, 2.84)
    } else {
      const line = route.current!
      const length = line.getTotalLength()
      gsap.set(line, { attr: { "stroke-dasharray": length, "stroke-dashoffset": length } })
      tl.to(line, { attr: { "stroke-dashoffset": 0 }, duration: 1.8, ease: "none" }, 1.05)
        .to(entry.current, { motionPath: { path: line, autoRotate: true }, duration: 1.8, ease: "none" }, 1.05)
        .to(q(".launch-ready"), { opacity: 1, duration: .25 }, 2.9)
    }
    const end = orbital ? 3.94 : 3.16
    tl.to(q(".launch-stamp"), { autoAlpha: 1, scale: 1, duration: .34, ease: "back.out(2)" }, end)
      .to(q(".launch-final"), { autoAlpha: 1, duration: .28 }, end + .2)
    const reveal = { count: 0 }
    tl.to(reveal, { count: order.id.length, duration: .5, ease: "none", onUpdate: () => {
      const visible = Math.floor(reveal.count)
      if (folio.current) folio.current.textContent = order.id.slice(0, visible) + Array.from({ length: order.id.length - visible }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")
    } }, end + .01)
    tl.timeScale(order.shippingMethod === "express" ? 1 / .7 : 1)
    return () => { tl.kill(); phase = "off"; cancelAnimationFrame(raf); context?.clearRect(0, 0, 580, 176) }
  }, [order.id, order.shippingMethod, orbital, pickup, reduced])

  const skip = () => { timeline.current?.progress(1); setFinished(true) }
  return <div ref={root} className="launch-stage" data-orbital={orbital} data-finished={finished} data-method={order.shippingMethod}>
    <div className="launch-hud mono">{finished ? "DESPACHO AUTORIZADO" : countdown}</div>
    {!finished && <button className="launch-skip shop-text-button" type="button" onClick={skip}>Saltar animación</button>}
    <div className="launch-stage-art">
      <canvas ref={canvas} width="580" height="176" aria-hidden="true" />
      <svg viewBox="0 0 580 176" aria-hidden="true">
        <defs>
          <clipPath id={clipBlue} clipPathUnits="userSpaceOnUse"><rect x="-100" y="-60" width="443" height="300" /></clipPath>
          <clipPath id={clipOrange} clipPathUnits="userSpaceOnUse"><rect x="449" y="-60" width="250" height="300" /></clipPath>
        </defs>
        <path className="launch-guide" d="M24 139H555M24 146H325M61 96H219M320 32H547M519 25V149" />
        {orbital && <><path className="launch-route" d="M145 112H320L481 66" /><g className="launch-portal blue"><ellipse cx="343" cy="79" rx="17" ry="32" /></g><g className="launch-portal orange"><ellipse cx="449" cy="66" rx="16" ry="31" /></g><circle className="launch-flash" cx="449" cy="66" r="13" fill="#ffdf9b" /><g clipPath={`url(#${clipBlue})`}><g ref={entry} className="launch-unit launch-entry"><FlightShip marked /></g></g><g clipPath={`url(#${clipOrange})`}><g ref={exit} className="launch-unit launch-exit"><FlightShip marked /></g></g><g className="launch-cargo"><rect x="50" y="125" width="23" height="15" rx="2" fill="#c0d7e4" /><path d="M55 126v13m12-13v13" stroke="#ffab63" strokeWidth="2" /></g></>}
        {pickup && <><path className="launch-elevator" d="M244 105v48h71v-48M244 148h71" /><path className="launch-platform" d="M251 124h58" /><g className="launch-cargo"><rect x="50" y="125" width="23" height="15" rx="2" fill="#c0d7e4" /><path d="M55 126v13m12-13v13" stroke="#ffab63" strokeWidth="2" /></g><rect className="launch-hatch" x="305" y="107" width="9" height="40" fill="#839ca9" /><text x="327" y="146" fill="#afeaff" fontSize="10">MUELLE 4</text><text className="launch-ready" x="327" y="127" fill="#8dffe2" fontSize="9">● LISTO EN MUELLE 4</text></>}
        {!orbital && !pickup && <><path ref={route} className="launch-route" d="M145 112Q260 30 480 48" /><g ref={entry} className="launch-unit launch-drone"><path d="M-22-6H18L25 0 18 6H-22L-29 0Z" fill="#a9d7e5" stroke="#59cde9" /><circle cx="-8" cy="0" r="4" fill="#78ecff" /><path d="M-17-12v6M13-12v6M-17 6v6M13 6v6" stroke="#e2faff" strokeWidth="2" /></g><text x="472" y="66" fill="#afeaff" fontSize="10">SECTOR C</text><text className="launch-ready" x="410" y="97" fill="#8dffe2" fontSize="9">● TRASLADO LISTO</text></>}
        <path className="launch-scan" d="M32 133h60" />
      </svg>
    </div>
    <div className="launch-stamp mono"><span>●</span> AUTORIZADO</div>
    <div className="launch-final mono"><span>{pickup ? "RECOLECCIÓN / MUELLE 4" : orbital ? "RUTA ORBITAL CONFIRMADA" : "TRASLADO / SECTOR C"}</span><strong ref={folio}>{order.id}</strong></div>
  </div>
}
