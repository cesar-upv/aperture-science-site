import * as T from "three"
import gsap from "gsap"
import { lightStage } from "./lighting"
import { playSound } from "../utils/sound"
import { buildChamber } from "./chamber"
import { buildShowroom } from "./showroom"
import { attachPortalViews, blue, orange } from "./portal"
import type { SceneKind, SceneSignals, StageProjection } from "../components/LabStage"

export function mountStage(
  host: HTMLElement,
  kind: SceneKind,
  signals: () => SceneSignals,
  onReady: () => void,
  onLost: () => void,
  onProjection?: (projection: StageProjection) => void,
) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  })
  renderer.localClippingEnabled = kind === "chamber"
  renderer.outputColorSpace = T.SRGBColorSpace
  const canvas = renderer.domElement
  host.appendChild(canvas)
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x162530, 0.067)
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 70)
  const coarse = matchMedia("(pointer: coarse), (max-width: 700px)").matches
  const lighting = lightStage(
    renderer,
    scene,
    camera,
    !coarse && renderer.capabilities.maxTextureSize >= 4096,
  )
  const isDemo = kind === "chamber"
  const lights = new T.HemisphereLight(0xf4faff, 0x576174, 1.26)
  const key = new T.DirectionalLight(0xe3f4ff, 1.95)
  key.position.set(1, 6, 4)
  const accent = new T.PointLight(blue, 18, 12, 2)
  accent.position.set(2, 2.6, 0.8)
  const amber = new T.PointLight(orange, 12, 10, 2)
  amber.position.set(-2.3, 1.3, 1)
  scene.add(lights, key, accent, amber)
  const floor = new T.Mesh(
    new T.BoxGeometry(24, 0.12, 18),
    new T.MeshStandardMaterial({
      color: 0x263746,
      metalness: 0.35,
      roughness: 0.54,
    }),
  )
  floor.position.y = -0.12
  scene.add(floor)
  const grid = new T.GridHelper(18, 28, 0x628293, 0x384d58)
  grid.position.y = -0.05
  scene.add(grid)
  const demo = isDemo ? buildChamber(scene) : null
  const portalViews = demo && !coarse ? attachPortalViews(renderer, scene, camera, demo.gates) : null
  let artLoaded = false,
    visible = false,
    frame = 0,
    last = 0,
    time = 0,
    slow = 0
  const focus = { x: 0, y: 0, z: 0 }
  const focusLookAt = { x: 0, y: 1.5, z: 0 }
  // Explorer only: azimuth/elevation the viewer drags, plus its damped spin.
  const orbit = { az: 0, el: 0.16 }
  const spin = { az: 0, el: 0 }
  const projection: StageProjection = { spots: [], az: 0, el: 0 }
  let activeHotspot = -1
  const display = isDemo
    ? null
    : buildShowroom(scene, kind, () => {
        artLoaded = true
      })
  let dpr = Math.min(
    devicePixelRatio,
    matchMedia("(pointer: coarse)").matches ? 1.1 : 1.6,
  )
  const resize = () => {
    const { width, height } = host.getBoundingClientRect()
    if (!width || !height) return
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    lighting.resize(width, height, dpr)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(host)
  resize()
  const pointer = new T.Vector2(),
    smoothed = new T.Vector2()
  const surface = host.parentElement!
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" && !event.buttons) return
    const rect = host.getBoundingClientRect()
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    )
  }
  let pointerInside = false
  const track = (event: PointerEvent) => {
    pointerInside = event.pointerType === "mouse"
    move(event)
  }
  const leave = () => {
    pointerInside = false
    pointer.set(0, 0)
  }
  let dragId = -1,
    dragX = 0,
    dragY = 0
  const grab = (event: PointerEvent) => {
    if (kind !== "explorer" || dragId !== -1) return
    // Hotspots and the colour switch keep their clicks.
    if ((event.target as Element | null)?.closest?.("button, a, select, input")) return
    dragId = event.pointerId
    dragX = event.clientX
    dragY = event.clientY
    spin.az = 0
    spin.el = 0
    gsap.killTweensOf(orbit)
    host.dataset.dragging = "true"
    surface.setPointerCapture?.(event.pointerId)
  }
  const drag = (event: PointerEvent) => {
    if (event.pointerId !== dragId) return
    const dx = event.clientX - dragX,
      dy = event.clientY - dragY
    dragX = event.clientX
    dragY = event.clientY
    orbit.az -= dx * 0.0062
    orbit.el = T.MathUtils.clamp(orbit.el + dy * 0.0042, -0.5, 0.52)
    // Exponential average so a flick carries momentum but jitter does not.
    spin.az += (-dx * 0.0062 - spin.az) * 0.45
    spin.el += (dy * 0.0042 - spin.el) * 0.45
  }
  const release = (event: PointerEvent) => {
    if (event.pointerId !== dragId) return
    dragId = -1
    // Release only a fraction of the last velocity: a flick glides, it never runs away.
    spin.az *= 0.45
    spin.el *= 0.45
    delete host.dataset.dragging
    surface.releasePointerCapture?.(event.pointerId)
  }
  const place = (event: MouseEvent) => {
    if (signals().phase !== "ready") return
    const rect = host.getBoundingClientRect()
    const hit = new T.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((event.clientY - rect.top) / rect.height) * 2,
    )
    camera.updateMatrixWorld()
    if (demo?.cast(hit, camera, true)) playSound("chamber")
  }
  let panelSide = -1,
    panelHeight = 0
  const keyboard = (event: KeyboardEvent) => {
    if (
      !demo ||
      signals().phase !== "ready" ||
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return
    event.preventDefault()
    if (event.key === "ArrowLeft" || event.key === "ArrowRight")
      panelSide = event.key === "ArrowLeft" ? -1 : 1
    else
      panelHeight = T.MathUtils.clamp(
        panelHeight + (event.key === "ArrowUp" ? 0.25 : -0.25),
        -1,
        1,
      )
    demo.place(panelSide * 0.55, panelHeight)
  }
  if (isDemo) surface.addEventListener("keydown", keyboard)
  surface.addEventListener("pointermove", track, { passive: true })
  surface.addEventListener("pointerleave", leave)
  if (isDemo) surface.addEventListener("click", place)
  if (kind === "explorer") {
    surface.addEventListener("pointerdown", grab)
    surface.addEventListener("pointermove", drag)
    surface.addEventListener("pointerup", release)
    surface.addEventListener("pointercancel", release)
  }
  let ready = false
  function draw(now: number) {
    const elapsed = last ? (now - last) / 1000 : 0
    last = now
    time += Math.min(0.05, elapsed)
    // Lower rendering cost on slower devices; never change simulation time or UI timing.
    slow = elapsed > 0.028 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 22) {
      if (lighting.dropBloom()) host.dataset.quality = "balanced"
      else if (dpr > 0.8) {
        dpr = Math.max(0.78, dpr * 0.8)
        resize()
        host.dataset.quality = "reduced"
      }
      slow = 0
    }
    const state = signals()
    const scroll = kind === "hero" ? state.scroll ?? 0 : 0
    if (kind === "explorer" && state.hotspot !== activeHotspot) {
      activeHotspot = state.hotspot ?? 0
      const targets = [
        { x: -.55, y: .12, z: -.48, az: -.34, el: .1 },
        { x: .62, y: .36, z: -.42, az: .62, el: .3 },
        { x: .18, y: -.24, z: -.5, az: -.08, el: -.22 },
      ]
      const { az, el, ...offset } = targets[activeHotspot]
      gsap.to(focus, { ...offset, duration: .8, ease: "power2.inOut" })
      if (dragId === -1) {
        spin.az = 0
        spin.el = 0
        gsap.to(orbit, { az, el, duration: .9, ease: "power2.inOut" })
      }
      const point = display?.getHotspotWorld(activeHotspot)
      // Bias lookAt slightly lower so the gun stays framed cleanly above the bottom hotspot readout.
      if (point) gsap.to(focusLookAt, { x: point.x * .5, y: Math.max(1.72, point.y - .1), z: point.z * .5, duration: .8, ease: "power2.inOut" })
    }
    smoothed.lerp(pointer, 0.095)
    const x = smoothed.x,
      y = smoothed.y
    const shake =
      demo?.update(
        state.phase,
        time,
        Math.max(0, (now - state.started) / 1000),
        state.subject ?? "cube",
      ) ?? 0
    display?.update(state.mode, time, x, y, scroll)
    lighting.setBloomStrength(scroll)
    accent.color.setHex(state.mode === "orange" ? orange : blue)
    const distance = isDemo
      ? Math.max(6.5, 5.85 / camera.aspect / 0.64)
      : Math.max(5.75, 4.98 / camera.aspect / 0.62)
    if (kind === "explorer") {
      if (dragId === -1 && (Math.abs(spin.az) > 1e-5 || Math.abs(spin.el) > 1e-5)) {
        orbit.az += spin.az
        orbit.el = T.MathUtils.clamp(orbit.el + spin.el, -0.5, 0.52)
        spin.az *= 0.9
        spin.el *= 0.9
      }
      const reach = distance * 0.8 * Math.cos(orbit.el)
      // focus only nudges the framing now; the orbit owns the camera placement.
      camera.position.set(
        focusLookAt.x + Math.sin(orbit.az) * reach + x * 0.14 + focus.x * 0.3,
        focusLookAt.y + Math.sin(orbit.el) * distance * 0.8 + y * 0.1 + focus.y * 0.3,
        focusLookAt.z + Math.cos(orbit.az) * reach + focus.z * 0.3,
      )
    } else
      camera.position.set(
        x * 0.48 + shake + focus.x + Math.sin(scroll * .157) * distance,
        (isDemo ? 2.85 : 2.2) + y * 0.23 + focus.y + scroll * .18,
        distance * Math.cos(scroll * .157) + focus.z,
      )
    camera.lookAt(kind === "explorer" ? focusLookAt.x : 0, kind === "explorer" ? focusLookAt.y : isDemo ? 1.25 : 1.55, kind === "explorer" ? focusLookAt.z : 0)
    camera.updateMatrixWorld()
    if (kind === "explorer" && onProjection && display) {
      projection.spots = display.projectHotspots(camera)
      const dx = camera.position.x - focusLookAt.x
      const dy = camera.position.y - focusLookAt.y
      const dz = camera.position.z - focusLookAt.z
      projection.az = Math.atan2(dx, dz) * 180 / Math.PI
      projection.el = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI
      onProjection(projection)
    }
    demo?.cast(pointerInside ? pointer : null, camera)
    if (state.phase === "ready" || state.phase === "moving") portalViews?.render()
    lighting.render()
    if (!ready && (isDemo || artLoaded)) {
      ready = true
      onReady()
    }
    frame = requestAnimationFrame(draw)
  }
  const sync = () => {
    cancelAnimationFrame(frame)
    last = 0
    if (visible && !document.hidden) frame = requestAnimationFrame(draw)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  observer.observe(host)
  document.addEventListener("visibilitychange", sync)
  const lost = (event: Event) => {
    event.preventDefault()
    onLost()
  }
  canvas.addEventListener("webglcontextlost", lost)
  return () => {
    observer.disconnect()
    sizeObserver.disconnect()
    document.removeEventListener("visibilitychange", sync)
    surface.removeEventListener("pointermove", track)
    surface.removeEventListener("pointerleave", leave)
    surface.removeEventListener("click", place)
    surface.removeEventListener("keydown", keyboard)
    surface.removeEventListener("pointerdown", grab)
    surface.removeEventListener("pointermove", drag)
    surface.removeEventListener("pointerup", release)
    surface.removeEventListener("pointercancel", release)
    cancelAnimationFrame(frame)
    canvas.removeEventListener("webglcontextlost", lost)
    display?.dispose()
    portalViews?.dispose()
    gsap.killTweensOf(focus)
    gsap.killTweensOf(focusLookAt)
    gsap.killTweensOf(orbit)
    const geometry = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>()
    scene.traverse((node) => {
      if (
        node instanceof T.Mesh ||
        node instanceof T.Points ||
        node instanceof T.LineSegments
      ) {
        if (node instanceof T.InstancedMesh) node.dispose()
        geometry.add(node.geometry)
        for (const mat of Array.isArray(node.material)
          ? node.material
          : [node.material])
          materials.add(mat)
      }
    })
    geometry.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    lighting.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
}
