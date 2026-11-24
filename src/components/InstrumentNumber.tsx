import { useLayoutEffect, useRef } from "react"
import { formatPrice } from "../data/catalog"
import { canAnimate } from "../utils/gallery-motion"

export default function InstrumentNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null),
    shown = useRef(value)
  useLayoutEffect(() => {
    const node = ref.current!,
      from = shown.current,
      start = performance.now()
    if (!canAnimate() || from === value) {
      shown.current = value
      node.textContent = formatPrice(value)
      return
    }
    let frame = 0
    function tick(now: number) {
      const p = Math.min(1, (now - start) / 270)
      shown.current = value + (from - value) * (1 - p) ** 3
      node.textContent = formatPrice(shown.current)
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return (
    <>
      <span aria-hidden="true" ref={ref}>
        {formatPrice(value)}
      </span>
      <span className="sr-only">{formatPrice(value)}</span>
    </>
  )
}
