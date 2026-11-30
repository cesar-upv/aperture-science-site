import { useEffect, useRef, useState } from "react"

export default function AnimatedMetric({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const [display, setDisplay] = useState(value)
  const animated = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const match = value.match(/\d+/)
    if (!match) return
    const target = Number(match[0])
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      setDisplay(value)
      return
    }

    let frame = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || animated.current) return
        animated.current = true
        observer.disconnect()
        const start = performance.now()
        const duration = 780
        const step = (now: number) => {
          const progress = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - progress, 3)
          const current = Math.round(target * eased)
          setDisplay(value.replace(match[0], String(current)))
          if (progress < 1) {
            frame = requestAnimationFrame(step)
          } else {
            setDisplay(value)
          }
        }
        frame = requestAnimationFrame(step)
      },
      { threshold: 0.3 },
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value])

  return (
    <strong ref={ref} className={className} aria-label={value}>
      {display}
    </strong>
  )
}
