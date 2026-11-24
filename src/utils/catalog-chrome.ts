import { useLayoutEffect, useRef } from "react"

// Publishes the sticky header's real height so the filter bar can park right
// underneath it without hard-coding a magic number.
export function useStickyHeaderHeight(selector = ".catalog-header") {
  useLayoutEffect(() => {
    const header = document.querySelector<HTMLElement>(selector)
    if (!header) return
    const paint = () =>
      document.documentElement.style.setProperty(
        "--catalog-header-h",
        `${header.offsetHeight}px`,
      )
    paint()
    const observer = new ResizeObserver(paint)
    observer.observe(header)
    return () => observer.disconnect()
  }, [selector])
}

// Measures the pressed button and exposes its box as custom properties, so the
// sliding indicator is a single transform instead of a layout animation.
export function useFilterIndicator<T extends HTMLElement>(active: string) {
  const bar = useRef<T>(null)
  useLayoutEffect(() => {
    const node = bar.current
    if (!node) return
    const paint = () => {
      const current = node.querySelector<HTMLElement>('button[aria-pressed="true"]')
      if (!current) {
        delete node.dataset.indicator
        return
      }
      node.style.setProperty("--indicator-x", `${current.offsetLeft}px`)
      node.style.setProperty(
        "--indicator-y",
        `${current.offsetTop + current.offsetHeight}px`,
      )
      node.style.setProperty("--indicator-w", `${current.offsetWidth}px`)
      node.dataset.indicator = "on"
    }
    paint()
    // The bar wraps, so a width change can move the active button to a new row.
    const observer = new ResizeObserver(paint)
    observer.observe(node)
    for (const child of Array.from(node.children)) observer.observe(child)
    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) paint()
    })
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [active])
  return bar
}
