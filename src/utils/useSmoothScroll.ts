import { useEffect } from "react"
import Lenis from "lenis"

export function useSmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (reduced.matches) return

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
      prevent: (node) =>
        Boolean(
          node.closest(
            "dialog[open], .care-chat-log, .chat-menu-sheet, .shop-content, .product-dialog-info",
          ),
        ),
    })

    document.documentElement.classList.add("lenis", "lenis-smooth")

    const progressBar = document.querySelector<HTMLElement>(".scroll-progress-bar")
    const updateProgress = (progress: number) => {
      if (progressBar) {
        progressBar.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`
      }
    }

    lenis.on("scroll", ({ progress }) => updateProgress(progress))

    let rafId = 0
    const raf = (time: number) => {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    const onAnchorClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        'a[href^="#"]',
      )
      if (!anchor) return
      const href = anchor.getAttribute("href")
      if (!href || href === "#") return
      const target = document.getElementById(decodeURIComponent(href.slice(1)))
      if (!target) return
      event.preventDefault()
      lenis.scrollTo(target, { offset: -96, duration: 1.0 })
      window.history.pushState(null, "", href)
    }

    document.addEventListener("click", onAnchorClick)

    const onMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) lenis.stop()
      else lenis.start()
    }
    reduced.addEventListener("change", onMotionChange)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener("click", onAnchorClick)
      reduced.removeEventListener("change", onMotionChange)
      document.documentElement.classList.remove("lenis", "lenis-smooth")
      if (progressBar) progressBar.style.transform = "scaleX(0)"
      lenis.destroy()
    }
  }, [])
}
