import type { PointerEvent } from "react"

const finePointer =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)"
type Tilt = {
  pitch: number
  yaw: number
  dx: number
  dy: number
  aimPitch: number
  aimYaw: number
  frame: number
  leaving: boolean
}
const tilts = new WeakMap<HTMLElement, Tilt>()

function update(card: HTMLElement, state: Tilt) {
  if (state.frame) return
  function tick() {
    if (!card.isConnected) {
      tilts.delete(card)
      return
    }
    state.dx = (state.dx + (state.aimPitch - state.pitch) * 0.17) * 0.67
    state.dy = (state.dy + (state.aimYaw - state.yaw) * 0.17) * 0.67
    state.pitch += state.dx
    state.yaw += state.dy
    card.style.setProperty("--pitch", state.pitch + "deg")
    card.style.setProperty("--yaw", state.yaw + "deg")
    if (
      Math.abs(state.dx) +
        Math.abs(state.dy) +
        Math.abs(state.pitch - state.aimPitch) +
        Math.abs(state.yaw - state.aimYaw) >
      0.026
    ) {
      state.frame = requestAnimationFrame(tick)
      return
    }
    state.frame = 0
    if (state.leaving) {
      delete card.dataset.tilt
      tilts.delete(card)
    }
  }
  state.frame = requestAnimationFrame(tick)
}

function move(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse" || !matchMedia(finePointer).matches) return
  const card = event.currentTarget
  const rect = card.getBoundingClientRect()
  const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
  const state = tilts.get(card) ?? {
    pitch: 0,
    yaw: 0,
    dx: 0,
    dy: 0,
    aimPitch: 0,
    aimYaw: 0,
    frame: 0,
    leaving: false,
  }
  tilts.set(card, state)
  state.leaving = false
  state.aimPitch = (0.5 - y) * 8
  state.aimYaw = (x - 0.5) * 10
  card.style.setProperty("--glint-x", x * rect.width + "px")
  card.style.setProperty("--glint-y", y * rect.height + "px")
  card.dataset.tilt = "active"
  update(card, state)
}

function reset(event: PointerEvent<HTMLElement>) {
  const state = tilts.get(event.currentTarget)
  if (!state) return
  state.aimPitch = 0
  state.aimYaw = 0
  state.leaving = true
  update(event.currentTarget, state)
}

export const cardTilt = {
  onPointerMove: move,
  onPointerLeave: reset,
  onPointerCancel: reset,
}
