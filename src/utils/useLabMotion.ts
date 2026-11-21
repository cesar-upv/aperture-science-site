import { useEffect } from "react"

const reveal = [
  "main > section > .wrap > .section-label", "main h2", ".section-heading > p",
  ".hero-facts > div", ".catalog-hero-facts > div", ".catalog-card", ".offer-flash", ".offer-tile",
  ".philosophy-statement", ".company-grid > article", ".strategy-chapters", ".feature-row",
  ".science-strip", ".catalog-intro", ".care-heading", ".strategy-cover-layout", ".care-channel", ".care-feedback-copy", ".facility-card", ".org-section article",
].join(", ")

export function useLabMotion() {
  useEffect(() => {
    if (!window.IntersectionObserver) return
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const active = new Set<Animation>()
    const observer = new IntersectionObserver(entries => {
      let sequence = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        if (reduced.matches || !entry.target.animate) continue
        const effect = entry.target.animate([
          { opacity: .18, transform: "translateY(12px)" },
          { opacity: 1, transform: "translateY(0)" },
        ], { duration: 360, delay: Math.min(sequence++, 3) * 48, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" })
        active.add(effect)
        effect.onfinish = effect.oncancel = () => active.delete(effect)
      }
    }, { threshold: 0.015 })
    document.querySelectorAll(reveal).forEach(node => observer.observe(node))
    // Filtering reuses some cards and inserts others after the first render.
    const grid = document.querySelector(".catalog-grid")
    const changes = new MutationObserver(records => {
      for (const record of records) {
        record.removedNodes.forEach(node => { if (node instanceof Element) observer.unobserve(node) })
        record.addedNodes.forEach(node => { if (node instanceof Element && node.matches(reveal)) observer.observe(node) })
      }
    })
    if (grid) changes.observe(grid, { childList: true })
    const stopAnimations = () => { for (const effect of active) effect.cancel() }
    reduced.addEventListener("change", stopAnimations)
    return () => { stopAnimations(); observer.disconnect(); changes.disconnect(); reduced.removeEventListener("change", stopAnimations) }
  }, [])
}
