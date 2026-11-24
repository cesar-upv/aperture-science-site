import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
export type SceneKind = "hero" | "showroom" | "chamber" | "explorer"
// Mirrors ChamberSubject in src/scene/chamber.ts; declared here so the React
// layer never has to import the three.js chunk, not even for a type.
export type TestSubject = "cube" | "gel" | "turret"
export type SceneSignals = { mode: string; phase: string; started: number; hotspot?: number; scroll?: number; subject?: TestSubject }
export type StageProjection = { spots: { x: number; y: number }[]; az: number; el: number }

export default function LabStage({
  kind,
  mode = "blue",
  phase = "idle",
  hotspot = 0,
  subject = "cube",
  scroll,
  onProjection,
  onAvailability,
}: {
  kind: SceneKind
  mode?: string
  phase?: string
  hotspot?: number
  subject?: TestSubject
  scroll?: RefObject<number>
  onProjection?: (projection: StageProjection) => void
  onAvailability?: (ready: boolean) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const state = useRef<SceneSignals>({ mode, phase, started: 0 })
  const projection = useRef(onProjection)
  projection.current = onProjection
  const [ready, setReady] = useState(false)
  useEffect(() => {
    onAvailability?.(ready)
  }, [ready, onAvailability])
  useLayoutEffect(() => {
    state.current = {
      mode,
      phase,
      hotspot,
      subject,
      started:
        state.current.phase === phase
          ? state.current.started
          : performance.now(),
    }
  }, [mode, phase, hotspot, subject])
  useEffect(() => {
    const node = host.current!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    let dispose: (() => void) | undefined,
      generation = 0,
      near = false,
      attempted = false
    function stop() {
      generation++
      dispose?.()
      dispose = undefined
      attempted = false
      setReady(false)
    }
    async function load() {
      if (reduced.matches) {
        stop()
        return
      }
      if (!near || attempted) return
      attempted = true
      const token = ++generation
      try {
        const { mountStage } = await import("../scene/stage")
        if (token !== generation) return
        dispose = mountStage(
          node,
          kind,
          () => ({ ...state.current, scroll: scroll?.current ?? 0 }),
          () => setReady(true),
          () => {
            stop()
            attempted = true
          },
          result => projection.current?.(result),
        )
      } catch {
        setReady(false)
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting
        if (near) void load()
      },
      { rootMargin: "160px" },
    )
    observer.observe(node)
    reduced.addEventListener("change", load)
    return () => {
      observer.disconnect()
      reduced.removeEventListener("change", load)
      stop()
    }
  }, [kind])
  return (
    <div
      className={`lab-stage stage-${kind}`}
      data-ready={ready}
      ref={host}
      aria-hidden="true"
    />
  )
}
