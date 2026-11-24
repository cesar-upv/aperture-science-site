import * as T from "three"
import { lightStage, emissiveLayer } from "./lighting"
import { addDust, blue, makePortal, orange } from "./portal"

export type OrbitStatus = "normal" | "delayed" | "delivered"
export type OrbitOptions = {
  steps: string[]
  currentStep: number
  status: OrbitStatus
  orbital: boolean
}
export type DeliveryOrbit = {
  play(): void
  inspect(step: number | null): void
  dispose(): void
}

// Five waypoints matching result.steps, laid out left to right with a dip
// through the portal pair in the middle segment.
const WAYPOINTS: [number, number, number][] = [
  [-7.6, -0.9, 0.4],
  [-3.6, 1.1, -1.1],
  [0.2, -0.2, 0.9],
  [4.1, 1.5, -0.8],
  [7.7, 0.1, 0.2],
]

function apertureShip(keep: (item: T.BufferGeometry | T.Material) => void) {
  const group = new T.Group()
  const hull = new T.MeshPhysicalMaterial({
    color: 0xf1f5f7,
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
  })
  const stripe = new T.MeshStandardMaterial({
    color: 0xef7a1c,
    roughness: 0.4,
    metalness: 0.2,
  })
  const trim = new T.MeshStandardMaterial({
    color: 0x27323c,
    roughness: 0.38,
    metalness: 0.7,
  })
  keep(hull)
  keep(stripe)
  keep(trim)

  const fuselageGeometry = new T.CapsuleGeometry(0.3, 1.1, 8, 20)
  keep(fuselageGeometry)
  const fuselage = new T.Mesh(fuselageGeometry, hull)
  fuselage.rotation.x = Math.PI / 2
  group.add(fuselage)

  const noseGeometry = new T.ConeGeometry(0.3, 0.6, 20)
  keep(noseGeometry)
  const nose = new T.Mesh(noseGeometry, hull)
  nose.rotation.x = Math.PI / 2
  nose.position.z = 1.1
  group.add(nose)

  const bandGeometry = new T.TorusGeometry(0.305, 0.035, 8, 26)
  keep(bandGeometry)
  for (const z of [0.42, -0.1]) {
    const band = new T.Mesh(bandGeometry, stripe)
    band.position.z = z
    group.add(band)
  }

  const cockpitGeometry = new T.SphereGeometry(0.18, 18, 14)
  keep(cockpitGeometry)
  const cockpitMaterial = new T.MeshBasicMaterial({
    color: new T.Color(0x6fe6ff).multiplyScalar(1.9),
  })
  keep(cockpitMaterial)
  const cockpit = new T.Mesh(cockpitGeometry, cockpitMaterial)
  cockpit.position.set(0, 0.17, 0.72)
  cockpit.scale.set(1, 0.72, 1.3)
  cockpit.layers.enable(emissiveLayer)
  group.add(cockpit)

  const wingGeometry = new T.BoxGeometry(1.5, 0.06, 0.46)
  keep(wingGeometry)
  const wing = new T.Mesh(wingGeometry, hull)
  wing.position.z = -0.2
  group.add(wing)

  const finGeometry = new T.BoxGeometry(0.06, 0.52, 0.4)
  keep(finGeometry)
  const fin = new T.Mesh(finGeometry, stripe)
  fin.position.set(0, 0.28, -0.5)
  group.add(fin)

  const nacelleGeometry = new T.CylinderGeometry(0.13, 0.16, 0.5, 14)
  keep(nacelleGeometry)
  const glowGeometry = new T.CircleGeometry(0.13, 16)
  keep(glowGeometry)
  const glowMaterial = new T.MeshBasicMaterial({
    color: new T.Color(0x8fe9ff).multiplyScalar(2.2),
    side: T.DoubleSide,
  })
  keep(glowMaterial)
  const engines: T.Object3D[] = []
  for (const x of [-0.62, 0.62]) {
    const nacelle = new T.Mesh(nacelleGeometry, trim)
    nacelle.rotation.x = Math.PI / 2
    nacelle.position.set(x, 0, -0.42)
    group.add(nacelle)
    const glow = new T.Mesh(glowGeometry, glowMaterial)
    glow.position.set(x, 0, -0.68)
    glow.rotation.y = Math.PI
    glow.layers.enable(emissiveLayer)
    group.add(glow)
    const anchor = new T.Object3D()
    anchor.position.set(x, 0, -0.72)
    group.add(anchor)
    engines.push(anchor)
  }
  return { group, engines }
}

export function mountDeliveryOrbit(
  host: HTMLElement,
  options: OrbitOptions,
): DeliveryOrbit {
  const geometries: T.BufferGeometry[] = []
  const materials: T.Material[] = []
  const keep = (item: T.BufferGeometry | T.Material) => {
    if (item instanceof T.BufferGeometry) geometries.push(item)
    else materials.push(item)
  }

  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.outputColorSpace = T.SRGBColorSpace
  host.appendChild(renderer.domElement)
  const scene = new T.Scene()
  scene.fog = new T.FogExp2(0x070f18, 0.022)
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 120)
  const coarse = matchMedia("(pointer: coarse), (max-width: 700px)").matches
  const lighting = lightStage(
    renderer,
    scene,
    camera,
    !coarse && renderer.capabilities.maxTextureSize >= 4096,
  )

  scene.add(new T.HemisphereLight(0xdcefff, 0x1b2b3a, 1.1))
  const key = new T.DirectionalLight(0xe7f6ff, 2.1)
  key.position.set(3, 7, 6)
  scene.add(key)
  const rim = new T.PointLight(blue, 16, 22, 2)
  rim.position.set(-6, 2, 3)
  scene.add(rim)

  // Starfield
  const starCount = coarse ? 160 : 320
  const starPositions = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    // Golden-angle scatter keeps the field even without a RNG.
    const a = i * 2.39996
    const radius = 14 + ((i * 19) % 17)
    starPositions.set(
      [Math.cos(a) * radius, Math.sin(a) * radius * 0.6, -9 - ((i * 13) % 24)],
      i * 3,
    )
  }
  const starGeometry = new T.BufferGeometry()
  starGeometry.setAttribute("position", new T.BufferAttribute(starPositions, 3))
  keep(starGeometry)
  const starMaterial = new T.PointsMaterial({
    color: 0xcfeaff,
    size: 0.09,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
  })
  keep(starMaterial)
  scene.add(new T.Points(starGeometry, starMaterial))

  const curve = new T.CatmullRomCurve3(
    WAYPOINTS.map((point) => new T.Vector3(...point)),
  )

  // Route ribbon
  const routeGeometry = new T.TubeGeometry(curve, 140, 0.022, 6, false)
  keep(routeGeometry)
  const routeMaterial = new T.MeshBasicMaterial({
    color: 0x4f87a8,
    transparent: true,
    opacity: 0.55,
  })
  keep(routeMaterial)
  scene.add(new T.Mesh(routeGeometry, routeMaterial))

  // Five beacons, one per tracking step.
  const beaconGeometry = new T.SphereGeometry(0.12, 16, 12)
  keep(beaconGeometry)
  const ringGeometry = new T.TorusGeometry(0.34, 0.016, 8, 36)
  keep(ringGeometry)
  const beacons = WAYPOINTS.map((point, index) => {
    const group = new T.Group()
    group.position.set(...point)
    const material = new T.MeshBasicMaterial({
      color: new T.Color(index <= options.currentStep ? 0x8fe9ff : 0x47637a),
    })
    keep(material)
    const bulb = new T.Mesh(beaconGeometry, material)
    bulb.layers.enable(emissiveLayer)
    const halo = new T.Mesh(ringGeometry, material)
    halo.rotation.x = Math.PI / 2
    halo.layers.enable(emissiveLayer)
    group.add(bulb, halo)
    scene.add(group)
    return { group, halo, material }
  })

  // Origin station
  const station = new T.Group()
  station.position.set(WAYPOINTS[0][0] - 1.1, WAYPOINTS[0][1], WAYPOINTS[0][2])
  const stationCore = new T.CylinderGeometry(0.42, 0.42, 0.9, 20)
  keep(stationCore)
  const stationSkin = new T.MeshStandardMaterial({
    color: 0xc9d6de,
    metalness: 0.62,
    roughness: 0.38,
  })
  keep(stationSkin)
  station.add(new T.Mesh(stationCore, stationSkin))
  const stationRingGeometry = new T.TorusGeometry(1.15, 0.08, 10, 44)
  keep(stationRingGeometry)
  const stationRing = new T.Mesh(stationRingGeometry, stationSkin)
  stationRing.rotation.x = Math.PI / 2.4
  station.add(stationRing)
  scene.add(station)

  // Destination planet with inclined rings
  const planet = new T.Group()
  planet.position.set(WAYPOINTS[4][0] + 1.4, WAYPOINTS[4][1] - 0.3, WAYPOINTS[4][2] - 0.6)
  const planetGeometry = new T.SphereGeometry(1.35, 36, 26)
  keep(planetGeometry)
  const planetMaterial = new T.MeshStandardMaterial({
    color: 0x9a6f52,
    roughness: 0.86,
    metalness: 0.05,
  })
  keep(planetMaterial)
  planet.add(new T.Mesh(planetGeometry, planetMaterial))
  const haloGeometry = new T.TorusGeometry(2.1, 0.05, 8, 70)
  keep(haloGeometry)
  const haloMaterial = new T.MeshBasicMaterial({
    color: 0xd7ab86,
    transparent: true,
    opacity: 0.55,
  })
  keep(haloMaterial)
  for (const [tilt, scale] of [
    [1.1, 1],
    [1.32, 1.18],
  ] as const) {
    const ring = new T.Mesh(haloGeometry, haloMaterial)
    ring.rotation.set(tilt, 0.3, 0.4)
    ring.scale.setScalar(scale)
    planet.add(ring)
  }
  scene.add(planet)

  // Portal pair on the middle segment, reusing the real portal shader.
  const gates = options.orbital ? [makePortal(blue), makePortal(orange)] : []
  const gateDust = gates.map((gate, i) => addDust(gate.group, i ? orange : blue, 40))
  gates.forEach((gate, i) => {
    const where = i ? 0.6 : 0.4
    const at = curve.getPointAt(where)
    const tangent = curve.getTangentAt(where)
    gate.group.position.copy(at)
    gate.group.lookAt(at.clone().add(tangent))
    gate.group.scale.set(0.3, 0.48, 0.48)
    scene.add(gate.group)
  })

  const ship = apertureShip(keep)
  ship.group.scale.setScalar(1.3)
  scene.add(ship.group)

  // Additive thruster particles recycled through a fixed pool.
  const TRAIL = coarse ? 70 : 140
  const trailPositions = new Float32Array(TRAIL * 3)
  const trailLife = new Float32Array(TRAIL)
  const trailGeometry = new T.BufferGeometry()
  trailGeometry.setAttribute("position", new T.BufferAttribute(trailPositions, 3))
  keep(trailGeometry)
  const trailMaterial = new T.PointsMaterial({
    color: 0x8fe4ff,
    size: 0.14,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  keep(trailMaterial)
  const trail = new T.Points(trailGeometry, trailMaterial)
  trail.frustumCulled = false
  trail.layers.enable(emissiveLayer)
  scene.add(trail)
  let trailCursor = 0

  // Amber scanner shown while a shipment is being recalibrated.
  const scannerGeometry = new T.TorusGeometry(1.05, 0.03, 8, 48)
  keep(scannerGeometry)
  const scannerMaterial = new T.MeshBasicMaterial({
    color: new T.Color(0xffb55a).multiplyScalar(1.8),
    transparent: true,
    opacity: 0.85,
  })
  keep(scannerMaterial)
  const scanner = new T.Mesh(scannerGeometry, scannerMaterial)
  scanner.layers.enable(emissiveLayer)
  scanner.visible = false
  scene.add(scanner)

  // Tractor beam and capsule for the delivered state.
  const beamGeometry = new T.CylinderGeometry(0.14, 0.86, 2.5, 20, 1, true)
  keep(beamGeometry)
  const beamMaterial = new T.MeshBasicMaterial({
    color: 0x7de9ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  keep(beamMaterial)
  const tractor = new T.Mesh(beamGeometry, beamMaterial)
  tractor.layers.enable(emissiveLayer)
  tractor.visible = false
  scene.add(tractor)
  const capsuleGeometry = new T.BoxGeometry(0.34, 0.28, 0.34)
  keep(capsuleGeometry)
  const capsuleMaterial = new T.MeshStandardMaterial({
    color: 0xe6f3f7,
    roughness: 0.4,
    metalness: 0.2,
  })
  keep(capsuleMaterial)
  const capsule = new T.Mesh(capsuleGeometry, capsuleMaterial)
  capsule.visible = false
  scene.add(capsule)

  const state = options
  const stepFraction = (step: number) =>
    Math.min(1, Math.max(0, step / Math.max(1, state.steps.length - 1)))
  let shown = stepFraction(state.currentStep)
  let target = shown
  let inspecting: number | null = null

  // Pointer orbit, damped the same way the product explorer does it.
  const view = { az: 0, el: 0.08 }
  const wanted = { az: 0, el: 0.08 }
  let dragging = -1
  let lastX = 0
  let lastY = 0
  const down = (event: PointerEvent) => {
    dragging = event.pointerId
    lastX = event.clientX
    lastY = event.clientY
    host.setPointerCapture?.(event.pointerId)
    host.dataset.dragging = "true"
  }
  const move = (event: PointerEvent) => {
    if (event.pointerId !== dragging) return
    wanted.az = T.MathUtils.clamp(
      wanted.az - (event.clientX - lastX) * 0.0042,
      -0.62,
      0.62,
    )
    wanted.el = T.MathUtils.clamp(
      wanted.el + (event.clientY - lastY) * 0.003,
      -0.25,
      0.5,
    )
    lastX = event.clientX
    lastY = event.clientY
  }
  const up = (event: PointerEvent) => {
    if (event.pointerId !== dragging) return
    dragging = -1
    delete host.dataset.dragging
    host.releasePointerCapture?.(event.pointerId)
  }
  host.addEventListener("pointerdown", down)
  host.addEventListener("pointermove", move)
  host.addEventListener("pointerup", up)
  host.addEventListener("pointercancel", up)

  const resize = () => {
    const { width, height } = host.getBoundingClientRect()
    if (!width || !height) return
    const dpr = Math.min(devicePixelRatio, coarse ? 1.1 : 1.6)
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    lighting.resize(width, height, dpr)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(host)
  resize()

  const position = new T.Vector3()
  const hover = new T.Vector3()
  const tangent = new T.Vector3()
  const lookTarget = new T.Vector3()
  const focus = new T.Vector3()
  let frame = 0
  let last = 0
  let clock = 0
  let visible = true

  function draw(now: number) {
    const elapsed = last ? Math.min(0.05, (now - last) / 1000) : 0
    last = now
    clock += elapsed

    const delayed = state.status === "delayed" && inspecting === null
    const delivered = state.status === "delivered" && inspecting === null
    // Ease the ship along the route; a replay simply resets `shown` to zero.
    shown += (target - shown) * Math.min(1, elapsed * 1.6)
    const at = Math.min(0.999, Math.max(0.001, shown))
    curve.getPointAt(at, position)
    curve.getTangentAt(at, tangent)

    // Delayed shipments hold a stationary orbit instead of advancing.
    if (delayed)
      hover.set(
        Math.cos(clock * 0.9) * 0.34,
        Math.sin(clock * 1.3) * 0.22,
        Math.sin(clock * 0.7) * 0.2,
      )
    else hover.set(0, Math.sin(clock * 1.1) * 0.08, 0)
    ship.group.position.copy(position).add(hover)
    if (delivered && Math.abs(target - shown) < 0.01) {
      ship.group.position.y += 1.9
      ship.group.position.z += 0.6
    }
    lookTarget.copy(ship.group.position).add(tangent)
    ship.group.lookAt(lookTarget)
    ship.group.rotateZ(Math.sin(clock * 0.8) * 0.12)

    // Thrusters: emit from both nacelles while the ship is actually moving.
    const thrusting = Math.abs(target - shown) > 0.002 || delayed
    if (thrusting) {
      for (const anchor of ship.engines) {
        anchor.getWorldPosition(focus)
        trailPositions.set([focus.x, focus.y, focus.z], trailCursor * 3)
        trailLife[trailCursor] = 1
        trailCursor = (trailCursor + 1) % TRAIL
      }
    }
    for (let i = 0; i < TRAIL; i++) {
      if (trailLife[i] <= 0) continue
      trailLife[i] -= elapsed * 1.5
      trailPositions[i * 3 + 1] += elapsed * 0.12
      if (trailLife[i] <= 0) trailPositions.set([0, -999, 0], i * 3)
    }
    trailGeometry.attributes.position.needsUpdate = true

    scanner.visible = delayed
    if (delayed) {
      scanner.position.copy(position)
      scanner.rotation.set(clock * 0.9, clock * 1.4, clock * 0.5)
    }

    tractor.visible = delivered
    capsule.visible = delivered
    if (delivered) {
      tractor.position.copy(ship.group.position)
      tractor.position.y -= 1.25
      const fall = (clock % 3) / 3
      capsule.position.copy(ship.group.position)
      capsule.position.y -= 0.4 + fall * 2
      capsule.rotation.set(clock * 0.6, clock * 0.9, 0)
      ;(tractor.material as T.MeshBasicMaterial).opacity =
        0.26 + 0.14 * Math.sin(clock * 5)
    }

    for (const [index, beacon] of beacons.entries()) {
      const reached = index <= state.currentStep
      beacon.material.color.setHex(reached ? 0x8fe9ff : 0x47637a)
      beacon.halo.rotation.z = clock * (reached ? 0.7 : 0.2)
      beacon.halo.scale.setScalar(
        reached ? 1 + 0.08 * Math.sin(clock * 2.4 + index) : 0.85,
      )
    }

    station.rotation.y = clock * 0.22
    stationRing.rotation.z = clock * 0.5
    planet.rotation.y = clock * 0.08
    for (const [i, gate] of gates.entries()) {
      gate.field.uniforms.time.value = clock
      gate.field.uniforms.burst.value = Math.max(
        0,
        1 - Math.abs(at - (i ? 0.6 : 0.4)) * 22,
      )
      gateDust[i].rotation.z = clock * (i ? -0.5 : 0.5)
    }

    // Camera trails the ship, with the viewer's drag layered on top.
    view.az += (wanted.az - view.az) * 0.08
    view.el += (wanted.el - view.el) * 0.08
    const reach = 11.5 * Math.cos(view.el)
    camera.position.set(
      ship.group.position.x * 0.45 + Math.sin(view.az) * reach,
      2.2 + Math.sin(view.el) * 11.5,
      Math.cos(view.az) * reach,
    )
    camera.lookAt(ship.group.position.x * 0.5, ship.group.position.y * 0.4, 0)
    camera.updateMatrixWorld()

    lighting.render()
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
  sync()

  return {
    play() {
      inspecting = null
      shown = 0
      target = stepFraction(state.currentStep)
    },
    inspect(step: number | null) {
      inspecting = step
      target = stepFraction(step ?? state.currentStep)
    },
    dispose() {
      observer.disconnect()
      sizeObserver.disconnect()
      document.removeEventListener("visibilitychange", sync)
      host.removeEventListener("pointerdown", down)
      host.removeEventListener("pointermove", move)
      host.removeEventListener("pointerup", up)
      host.removeEventListener("pointercancel", up)
      cancelAnimationFrame(frame)
      for (const gate of gates) {
        gate.field.dispose()
        gate.disc.geometry.dispose()
      }
      scene.traverse((node) => {
        if (
          node instanceof T.Mesh ||
          node instanceof T.Points ||
          node instanceof T.LineSegments
        ) {
          node.geometry.dispose()
          for (const material of Array.isArray(node.material)
            ? node.material
            : [node.material])
            material.dispose()
        }
      })
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      lighting.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
