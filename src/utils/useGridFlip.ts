import { useEffect, useRef } from "react"
import { flushSync } from "react-dom"
import gsap from "gsap"
import { Flip } from "gsap/Flip"
import { canAnimate } from "./gallery-motion"

gsap.registerPlugin(Flip)
export function useGridFlip() {
  const grid = useRef<HTMLDivElement>(null)
  const cleanup = useRef<() => void>(() => {})
  useEffect(() => () => cleanup.current(), [])
  function change(update: () => void) {
    cleanup.current()
    if (!grid.current || !canAnimate()) {
      update()
      return
    }
    const current = Array.from(
      grid.current.querySelectorAll<HTMLElement>(
        ".catalog-card,.catalog-custom",
      ),
    )
    const state = Flip.getState(current)
    const previous = new Map(
      current.map((node) => [node, node.getBoundingClientRect()]),
    )
    flushSync(update)
    const targets = Array.from(
      grid.current.querySelectorAll<HTMLElement>(
        ".catalog-card,.catalog-custom",
      ),
    )
    const ghosts: HTMLElement[] = []
    const animations: Animation[] = []
    for (const [node, rect] of previous) {
      if (node.isConnected || rect.bottom < 0 || rect.top > innerHeight)
        continue
      const ghost = node.cloneNode(true) as HTMLElement
      ghost.removeAttribute("id")
      ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
      ghost.inert = true
      ghost.setAttribute("aria-hidden", "true")
      Object.assign(ghost.style, {
        position: "fixed",
        margin: "0",
        left: rect.left + "px",
        top: rect.top + "px",
        width: rect.width + "px",
        height: rect.height + "px",
        zIndex: "4",
        pointerEvents: "none",
      })
      document.body.append(ghost)
      ghosts.push(ghost)
      const fx = ghost.animate(
        [
          { opacity: 0.85, transform: "none" },
          { opacity: 0, transform: "scale(.94)" },
        ],
        { duration: 160 },
      )
      fx.onfinish = () => ghost.remove()
      animations.push(fx)
    }
    const timeline = Flip.from(state, {
      targets,
      duration: 0.48,
      ease: "back.out(1.05)",
      scale: true,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { scale: 0.96, opacity: 0.22 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.29,
            clearProps: "transform,opacity",
          },
        ),
    })
    cleanup.current = () => {
      timeline.progress(1).kill()
      ghosts.forEach((node) => node.remove())
      animations.forEach((fx) => fx.cancel())
    }
  }
  return { grid, change }
}
