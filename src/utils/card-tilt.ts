import type { PointerEvent } from "react"

const tiltable = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
const frames = new WeakMap<HTMLElement, number>()

function cancelFrame(card: HTMLElement) {
  const frame = frames.get(card)
  if (frame !== undefined) cancelAnimationFrame(frame)
  frames.delete(card)
}

function move(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !matchMedia(tiltable).matches) return
  const { currentTarget: card, clientX, clientY } = event
  cancelFrame(card)
  frames.set(card, requestAnimationFrame(() => {
    const rect = card.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    card.style.setProperty("--pitch", (0.5 - y) * 4 + "deg")
    card.style.setProperty("--yaw", (x - 0.5) * 5 + "deg")
    card.style.setProperty("--glint-x", x * rect.width + "px")
    card.style.setProperty("--glint-y", y * rect.height + "px")
    card.dataset.tilt = "active"
    frames.delete(card)
  }))
}

function reset(event: PointerEvent<HTMLElement>) {
  cancelFrame(event.currentTarget)
  delete event.currentTarget.dataset.tilt
}

export const cardTilt = { onPointerMove: move, onPointerLeave: reset, onPointerCancel: reset }
