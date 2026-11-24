import { useEffect, useRef, useState } from "react"
import gsap from "gsap"
import { playSound } from "../utils/sound"

export default function LabInterface() {
  const cursor = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const [calibrate] = useState(() => {
    try {
      return (
        !sessionStorage.getItem("aperture.calibrated") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !location.hash &&
        !location.search
      )
    } catch {
      return false
    }
  })
  const [arriving] = useState(() => {
    try {
      return (
        sessionStorage.getItem("aperture.portal.destination") === location.href
      )
    } catch {
      return false
    }
  })
  const [intro, setIntro] = useState(calibrate)
  useEffect(() => {
    if (arriving) {
      try {
        sessionStorage.removeItem("aperture.portal.destination")
      } catch {
        /* Optional transition memory. */
      }
    }
  }, [arriving])
  useEffect(() => {
    if (!calibrate) return
    try {
      sessionStorage.setItem("aperture.calibrated", "1")
    } catch {
      /* Storage is optional. */
    }
    const timer = setTimeout(() => setIntro(false), 760)
    return () => clearTimeout(timer)
  }, [calibrate])
  useEffect(() => {
    const fine = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    )
    const reticle = cursor.current!,
      curtain = veil.current!
    const moveX=gsap.quickTo(reticle,"x",{duration:.22,ease:"power3.out"})
    const moveY=gsap.quickTo(reticle,"y",{duration:.22,ease:"power3.out"})
    const scaleX=gsap.quickTo(reticle,"scaleX",{duration:.26,ease:"back.out(1.45)"})
    const scaleY=gsap.quickTo(reticle,"scaleY",{duration:.26,ease:"back.out(1.45)"})
    const magnify=(value:number)=>{scaleX(value);scaleY(value)}
    let magnet: HTMLElement | null = null,
      travel = 0,
      frame = 0
    function reset() {
      magnet?.style.removeProperty("translate")
      magnet = null
      if(reticle.matches(":popover-open"))reticle.hidePopover()
      reticle.hidden = true
      cancelAnimationFrame(frame)
    }
    function point(event: PointerEvent) {
      const target = event.target
      if (
        !fine.matches ||
        event.pointerType !== "mouse" ||
        !(target instanceof Element) ||
        target.closest("input,select,textarea,[contenteditable]")
      ) {
        reset()
        return
      }
      const button = target.closest<HTMLElement>(
        "button,a,summary,.catalog-card,.test-stage",
      )
      const next = target.closest<HTMLElement>(
        ".hero-actions .button,.catalog-hero-actions .button",
      )
      if (magnet !== next) {
        magnet?.style.removeProperty("translate")
        magnet = next
      }
      const { clientX: x, clientY: y } = event
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if(reticle.hidden)gsap.set(reticle,{x,y})
        reticle.hidden = false
        if(typeof reticle.showPopover==="function" && !reticle.matches(":popover-open"))reticle.showPopover()
        moveX(x);moveY(y);magnify(button ? 1.12 : 1)
        reticle.dataset.active = String(!!button)
        reticle.dataset.label = button?.closest(
          ".hero-portal-selector,.test-stage",
        )
          ? "DISPARAR PORTAL"
          : button?.closest(".catalog-image,.offer-flash,.offer-tile")
            ? "VER FICHA"
            : button?.closest(".hotspot,.facility-card,.inspection-pin,.inspection-toggle")
              ? "INSPECCIONAR"
              : ""
        if (magnet) {
          const r = magnet.getBoundingClientRect()
          magnet.style.translate = `${(x - r.left - r.width / 2) * 0.055}px ${(y - r.top - r.height / 2) * 0.085}px`
        }
      })
    }
    function nav(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const a =
        event.target instanceof Element ? event.target.closest("a[href]") : null
      if (
        !(a instanceof HTMLAnchorElement) ||
        a.download ||
        (a.target && a.target !== "_self")
      )
        return
      const dest = new URL(a.href)
      const current = new URL(location.href)
      const page = (path: string) => path.split("/").pop() || "index.html"
      if (
        dest.origin !== current.origin ||
        !["index.html", "catalogo.html"].includes(page(dest.pathname)) ||
        page(dest.pathname) === page(current.pathname)
      )
        return
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
      event.preventDefault()
      if (travel) return
      playSound("portal")
      curtain.dataset.warm = String(page(dest.pathname) === "catalogo.html")
      curtain.dataset.cover = "true"
      try {
        sessionStorage.setItem("aperture.portal.destination", dest.href)
      } catch {
        /* Navigation still works. */
      }
      travel = window.setTimeout(() => location.assign(dest.href), 300)
    }
    function restore() {
      clearTimeout(travel)
      travel = 0
      delete curtain.dataset.cover
      reset()
    }
    document.addEventListener("pointermove", point, { passive: true })
    document.addEventListener("pointerleave", reset)
    document.addEventListener("click", nav)
    window.addEventListener("pageshow", restore)
    window.addEventListener("blur", reset)
    fine.addEventListener("change", reset)
    return () => {
      restore()
      gsap.killTweensOf(reticle)
      document.removeEventListener("pointermove", point)
      document.removeEventListener("pointerleave", reset)
      document.removeEventListener("click", nav)
      window.removeEventListener("pageshow", restore)
      window.removeEventListener("blur", reset)
      fine.removeEventListener("change", reset)
    }
  }, [])
  return (
    <>
      <div className="optic-cursor" ref={cursor} popover="manual" hidden aria-hidden="true" />
      <div
        className="portal-curtain"
        data-arriving={arriving || undefined}
        ref={veil}
        aria-hidden="true"
      />
      {intro && (
        <div className="lab-calibration" aria-hidden="true">
          <i />
          <span>Calibrando cámara</span>
        </div>
      )}
    </>
  )
}
