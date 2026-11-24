import { useLayoutEffect, useRef } from "react"
import gsap from "gsap"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import FlightShip from "./FlightShip"

gsap.registerPlugin(MotionPathPlugin)
export default function FacilityFlight({ x, y }: { x: number; y: number }) {
  const path = useRef<SVGPathElement>(null)
  const drone = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const rail = path.current!,
        craft = drone.current!
      const length = rail.getTotalLength()
      const context = gsap.timeline()
      context.fromTo(
        rail,
        { attr: { "stroke-dasharray": length, "stroke-dashoffset": length } },
        { attr: { "stroke-dashoffset": 0 }, duration: 1.85, ease: "none" },
        0,
      )
      context.to(
        craft,
        {
          duration: 1.85,
          ease: "none",
          motionPath: { path: rail, autoRotate: true },
        },
        0,
      )
      return () => {
        context.kill()
      }
    })
    return () => media.revert()
  }, [x, y])
  return (
    <g aria-label="Ruta simulada desde el acceso de visitantes al punto seleccionado">
      <path
        ref={path}
        className="facility-flight-route"
        d={`M10 315 H83 Q100 315 100 298 V${y + 17} Q100 ${y} 117 ${y} H${x}`}
        fill="none"
      />
      <g ref={drone} className="facility-drone">
        <g transform="scale(.52)">
          <FlightShip />
        </g>
      </g>
    </g>
  )
}
