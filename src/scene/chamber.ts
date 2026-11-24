import * as T from "three"
import { emissiveLayer } from "./lighting"
import { blue, orange, makePortal, addDust } from "./portal"

function companionCube() {
  const cube = new T.Group()
  const shell = new T.MeshStandardMaterial({
    color: 0x9aaab9,
    metalness: 0.62,
    roughness: 0.33,
  })
  const pad = new T.MeshStandardMaterial({
    color: 0xe6ebf1,
    metalness: 0.36,
    roughness: 0.35,
  })
  cube.add(new T.Mesh(new T.BoxGeometry(0.56, 0.56, 0.56), shell))
  const corner = new T.BoxGeometry(0.17, 0.17, 0.17)
  for (const x of [-0.245, 0.245])
    for (const y of [-0.245, 0.245])
      for (const z of [-0.245, 0.245]) {
        const foot = new T.Mesh(corner, pad)
        foot.position.set(x, y, z)
        cube.add(foot)
      }
  const heart = new T.Shape()
  heart.moveTo(0, -0.12)
  heart.bezierCurveTo(-0.25, 0.04, -0.09, 0.18, 0, 0.083)
  heart.bezierCurveTo(0.09, 0.18, 0.25, 0.04, 0, -0.12)
  const badge = new T.Group()
  badge.add(
    new T.Mesh(
      new T.CylinderGeometry(0.19, 0.19, 0.031, 32).rotateX(Math.PI / 2),
      pad,
    ),
  )
  const icon = new T.Mesh(
    new T.ShapeGeometry(heart),
    new T.MeshBasicMaterial({ color: 0xfe86bc }),
  )
  icon.position.z = 0.017
  badge.add(icon)
  for (const axis of [
    new T.Vector3(0, 0, 1),
    new T.Vector3(0, 0, -1),
    new T.Vector3(1, 0, 0),
    new T.Vector3(-1, 0, 0),
    new T.Vector3(0, 1, 0),
    new T.Vector3(0, -1, 0),
  ]) {
    const face = badge.clone()
    face.position.copy(axis).multiplyScalar(0.29)
    face.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis)
    cube.add(face)
  }
  return cube
}

// High-restitution blue gel: a glossy sphere with a lit core so it still reads
// against the dark chamber while it is bouncing.
function gelSphere() {
  const group = new T.Group()
  const skin = new T.Mesh(
    new T.SphereGeometry(0.29, 32, 24),
    new T.MeshPhysicalMaterial({
      color: 0x2b8ede,
      roughness: 0.1,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      transparent: true,
      opacity: 0.88,
    }),
  )
  const glow = new T.Mesh(
    new T.SphereGeometry(0.17, 20, 14),
    new T.MeshBasicMaterial({ color: new T.Color(0x3fb8ff).multiplyScalar(1.9) }),
  )
  glow.layers.enable(emissiveLayer)
  group.add(skin, glow)
  return group
}

// Sentry turret: white ceramic ovoid on three legs with a red optical eye.
function sentryTurret() {
  const group = new T.Group()
  const plastic = new T.MeshStandardMaterial({
    color: 0xeef3f6,
    metalness: 0.18,
    roughness: 0.38,
  })
  const profile: T.Vector2[] = []
  for (let i = 0; i <= 14; i++) {
    const p = i / 14
    profile.push(
      new T.Vector2(Math.max(0.02, 0.25 * Math.sin(p * Math.PI) + 0.06), -0.34 + p * 0.8),
    )
  }
  const shell = new T.Mesh(new T.LatheGeometry(profile, 28), plastic)
  group.add(shell)
  const legGeometry = new T.CylinderGeometry(0.024, 0.016, 0.42, 8)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    const leg = new T.Mesh(legGeometry, plastic)
    leg.position.set(Math.cos(a) * 0.17, -0.46, Math.sin(a) * 0.17)
    leg.rotation.z = -Math.cos(a) * 0.42
    leg.rotation.x = Math.sin(a) * 0.42
    group.add(leg)
  }
  const eye = new T.Mesh(
    new T.SphereGeometry(0.07, 16, 12),
    new T.MeshBasicMaterial({ color: new T.Color(0xff2f3c).multiplyScalar(2.4) }),
  )
  eye.position.set(0, 0.12, 0.22)
  eye.layers.enable(emissiveLayer)
  eye.name = "eye"
  group.add(eye)
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.006, 0.03, 1, 8, 1, true),
    new T.MeshBasicMaterial({
      color: new T.Color(0xff3a44).multiplyScalar(1.6),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  beam.layers.enable(emissiveLayer)
  beam.rotation.x = Math.PI / 2
  beam.position.set(0, 0.12, 0.22 + 0.5)
  beam.name = "scan"
  beam.visible = false
  group.add(beam)
  return group
}

export const chamberSubjects = ["cube", "gel", "turret"] as const
export type ChamberSubject = (typeof chamberSubjects)[number]

// Rest height above the floor, restitution and how many bounces each subject
// survives before it settles.
const PHYSICS: Record<ChamberSubject, { rest: number; bounce: number; hops: number }> = {
  cube: { rest: 0.35, bounce: 0.34, hops: 1 },
  gel: { rest: 0.3, bounce: 0.74, hops: 3 },
  turret: { rest: 0.47, bounce: 0.12, hops: 1 },
}

export function buildChamber(scene: T.Scene) {
  const gates = [makePortal(blue), makePortal(orange)]
  const normals = [
    new T.Vector3(0.86, 0, 0.51).normalize(),
    new T.Vector3(-0.86, 0, 0.51).normalize(),
  ]
  const dust = gates.map((gate, i) => {
    gate.group.position.set(i ? 2.8 : -2.8, 1.45, -0.65)
    gate.group.rotation.y = Math.atan2(normals[i].x, normals[i].z)
    scene.add(gate.group)
    return addDust(gate.group, i ? orange : blue)
  })
  const wallMat = new T.MeshStandardMaterial({
    color: 0x506270,
    roughness: 0.6,
    metalness: 0.35,
  })
  const ripple = { value: 0 }
  // Warp the mounts in world space as the two optical fields unfold.
  wallMat.onBeforeCompile = (shader) => {
    shader.uniforms.rippleAge = ripple
    shader.uniforms.gateA = { value: gates[0].group.position }
    shader.uniforms.gateB = { value: gates[1].group.position }
    shader.vertexShader =
      "uniform float rippleAge; uniform vec3 gateA,gateB;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `vec4 pointOnWall=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         pointOnWall=instanceMatrix*pointOnWall;
       #endif
       vec3 where=(modelMatrix*pointOnWall).xyz;
       float radius=min(distance(where,gateA),distance(where,gateB));
       float wave=radius-rippleAge*3.8;
       transformed+=normal*(sin(wave*8.)*exp(-wave*wave*3.)*.09);
       #include <project_vertex>`,
      )
  }
  const panel = new T.BoxGeometry(1.45, 1.22, 0.16)
  const walls: T.InstancedMesh[] = []
  for (const side of [-1, 1]) {
    const wall = new T.Group()
    wall.rotation.y =
      side === -1 ? gates[0].group.rotation.y : gates[1].group.rotation.y
    wall.position.set(side * 2.83, 1.44, -0.73)
    const tiles = new T.InstancedMesh(panel, wallMat, 20)
    const matrix = new T.Matrix4()
    let index = 0
    for (let col = -2; col <= 2; col++)
      for (let row = -1; row <= 2; row++) {
        tiles.setMatrixAt(
          index++,
          matrix.makeTranslation(col * 1.49, row * 1.26, -0.1),
        )
      }
    wall.add(tiles)
    walls.push(tiles)
    const fixture = new T.Mesh(new T.BoxGeometry(5.7, 0.12, 0.14), wallMat)
    fixture.position.set(0, 1.5, 0.01)
    const lamp = new T.Mesh(
      new T.BoxGeometry(5.45, 0.043, 0.035),
      new T.MeshBasicMaterial({
        color: new T.Color(0xd9f4ff).multiplyScalar(2.1),
      }),
    )
    lamp.layers.enable(emissiveLayer)
    lamp.position.z = 0.09
    fixture.add(lamp)
    wall.add(fixture)
    scene.add(wall)
  }
  // Recessed bulkhead and segmented guidance strips give the chamber a scale reference.
  const back = new T.Mesh(new T.BoxGeometry(10, 6, 0.25), wallMat)
  back.position.set(0, 2.6, -3.8)
  scene.add(back)
  const well = new T.Mesh(
    new T.BoxGeometry(1.85, 2.48, 0.23),
    new T.MeshStandardMaterial({
      color: 0x182934,
      metalness: 0.64,
      roughness: 0.44,
    }),
  )
  well.position.set(0, 1.16, -3.5)
  scene.add(well)
  const door = new T.Mesh(
    new T.BoxGeometry(0.79, 2.06, 0.09),
    new T.MeshStandardMaterial({
      color: 0x859aa4,
      metalness: 0.56,
      roughness: 0.43,
    }),
  )
  door.position.set(-0.408, -0.1, 0.16)
  well.add(door)
  const right = door.clone()
  right.position.x = 0.408
  well.add(right)
  const lintel = new T.Mesh(
    new T.BoxGeometry(1.55, 0.048, 0.05),
    new T.MeshBasicMaterial({ color: 0x84efff }),
  )
  lintel.position.set(0, 1.085, 0.17)
  well.add(lintel)
  const marks = new T.InstancedMesh(
    new T.BoxGeometry(0.037, 0.01, 0.22),
    new T.MeshBasicMaterial({ color: 0xc7ad75 }),
    24,
  )
  for (let i = 0; i < 24; i++)
    marks.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        i % 2 ? 0.91 : -0.91,
        -0.051,
        Math.floor(i / 2) * 0.46 - 2.95,
      ),
    )
  scene.add(marks)
  const planes = gates.map((_, i) => new T.Plane(normals[i], 0))
  const builders = { cube: companionCube, gel: gelSphere, turret: sentryTurret }
  // Every subject keeps its own entry/exit pair so the portal clip still slices
  // the body in half at the aperture.
  const pairs = {} as Record<ChamberSubject, [T.Group, T.Group]>
  for (const name of chamberSubjects) {
    const entry = builders[name]()
    const exit = entry.clone()
    for (const [i, body] of [entry, exit].entries()) {
      const clones = new Map<T.Material, T.Material>()
      body.traverse((object) => {
        if (!(object instanceof T.Mesh)) return
        const original = object.material as T.Material
        if (!clones.has(original)) {
          const mat = i ? original.clone() : original
          mat.clippingPlanes = [planes[i]]
          clones.set(original, mat)
        }
        object.material = clones.get(original)!
      })
      body.visible = false
      scene.add(body)
    }
    pairs[name] = [entry, exit]
  }
  let cube = pairs.cube[0],
    twin = pairs.cube[1]

  // Gel impact splash: an additive ring that blooms outward on each contact.
  const splash = new T.Mesh(
    new T.RingGeometry(0.1, 0.52, 36),
    new T.MeshBasicMaterial({
      color: new T.Color(0x47c4ff).multiplyScalar(1.8),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    }),
  )
  splash.rotation.x = -Math.PI / 2
  splash.layers.enable(emissiveLayer)
  splash.visible = false
  scene.add(splash)
  const tractor = new T.Mesh(
    new T.CylinderGeometry(0.18, 0.32, 2.4, 24, 1, true),
    new T.MeshBasicMaterial({
      color: blue,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(tractor)
  const shadows = [0, 1].map(() => {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.35, 1.35),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: 0.47 } },
        vertexShader: `varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform float strength;void main(){gl_FragColor=vec4(.015,.025,.04,strength*exp(-dot(v,v)*23.)*(1.-smoothstep(.32,.5,length(v))));}`,
      }),
    )
    shadow.rotation.x = -Math.PI / 2
    scene.add(shadow)
    return shadow
  })
  const sparks = addDust(scene, orange, 26)
  let phase = "idle",
    since = 0
  const landing = new T.Vector3()
  function update(
    state: string,
    t: number,
    phaseAge: number,
    subject: ChamberSubject = "cube",
  ) {
    if (state !== phase) {
      phase = state
      since = t
    }
    // Swap the active pair and park the others out of sight.
    const pair = pairs[subject] ?? pairs.cube
    if (pair[0] !== cube) {
      cube.visible = false
      twin.visible = false
      cube = pair[0]
      twin = pair[1]
    }
    for (const name of chamberSubjects) {
      if (pairs[name][0] === cube) continue
      pairs[name][0].visible = false
      pairs[name][1].visible = false
    }
    const physics = PHYSICS[subject] ?? PHYSICS.cube
    const age = phaseAge
    const moving = phase === "moving",
      done = phase === "arrived"
    const bluePos = gates[0].group.position,
      amberPos = gates[1].group.position
    ripple.value = phase === "idle" ? 10 : t - since
    gates.forEach((gate, i) => {
      gate.group.visible = phase !== "idle"
      const open = phase === "ready" ? Math.min(1, 0.06 + (t - since) * 4) : 1
      gate.group.scale.set(0.72 * open, open, open)
      gate.field.uniforms.time.value = t
      gate.field.uniforms.burst.value = Math.max(0, 1 - (t - since) * 1.6)
      dust[i].rotation.z = t * (i ? -0.7 : 0.7)
      planes[i].setFromNormalAndCoplanarPoint(normals[i], gate.group.position)
    })
    // Signed distance and speed are continuous across the two clipping planes.
    // Both copies are drawn during crossing to keep partial geometry on each side.
    const speed = 2.7,
      launch = 0.48,
      distance = 1.25
    const crossing = launch + distance / speed
    const traveled = moving ? Math.max(0, age - launch) * speed : 0
    cube.position.copy(bluePos).addScaledVector(normals[0], distance - traveled)
    const lift = Math.min(1, age / launch)
    cube.position.y = moving
      ? physics.rest + (bluePos.y - physics.rest) * lift * lift * (3 - 2 * lift)
      : physics.rest
    cube.visible = !done && (!moving || age < crossing + 0.19)
    cube.rotation.set(0.16 * traveled, 0.32 + traveled, 0.13 * traveled)
    const flight = done ? 1.9 - crossing : Math.max(0, age - crossing)
    const exitDistance = moving ? traveled - distance : flight * speed
    twin.position.copy(amberPos).addScaledVector(normals[1], exitDistance)
    // Ballistic descent, then a restitution chain: gel keeps three hops, the
    // cube one, the turret effectively thuds down.
    const g = 13,
      drop = Math.max(0, amberPos.y - physics.rest),
      hit = Math.sqrt((2 * g * drop)) / g
    const bounce = flight - hit
    let height = 0,
      sinceContact = bounce
    if (bounce < 0) height = drop - 0.5 * g * flight * flight
    else {
      let remaining = bounce,
        speedUp = Math.sqrt(2 * g * drop) * physics.bounce
      for (let hop = 0; hop < physics.hops; hop++) {
        const span = (2 * speedUp) / g
        if (remaining < span) {
          height = Math.max(0, speedUp * remaining - 0.5 * g * remaining * remaining)
          sinceContact = remaining
          break
        }
        remaining -= span
        speedUp *= physics.bounce
        sinceContact = remaining
      }
    }
    twin.position.y = physics.rest + Math.max(0, height)
    twin.visible = done || (moving && age > crossing - 0.19)
    if (subject === "turret") {
      // The turret rights itself once it is down, then sweeps the chamber.
      const upright = Math.min(1, Math.max(0, bounce) / 0.45)
      const tumble = 1 - upright
      twin.rotation.set(
        (0.16 * distance + flight * 1.4) * tumble,
        0.32 + distance + flight * 3 * tumble,
        0.13 * distance * tumble,
      )
      const scan = twin.getObjectByName("scan")
      const landed = bounce > 0.3
      if (scan) {
        scan.visible = landed
        scan.scale.y = 2.6
      }
      if (landed) twin.rotation.y = Math.sin((t - since) * 1.6) * 0.95
    } else
      twin.rotation.set(
        0.16 * distance + flight * 1.4,
        0.32 + distance + flight * 3,
        0.13 * distance,
      )
    const impact = subject === "gel" && bounce > 0 ? sinceContact : -1
    splash.visible = impact >= 0 && impact < 0.42
    if (splash.visible) {
      splash.position.set(twin.position.x, 0.03, twin.position.z)
      splash.scale.setScalar(0.35 + impact * 3.4)
      ;(splash.material as T.MeshBasicMaterial).opacity = Math.max(
        0,
        0.75 - impact * 1.9,
      )
    }
    tractor.visible = moving && age < launch
    tractor.position.copy(cube.position)
    tractor.position.y += 1.15
    for (const [index, body] of [cube, twin].entries()) {
      const shadow = shadows[index]
      shadow.visible = body.visible
      shadow.position.set(body.position.x, -0.035, body.position.z)
      shadow.scale.setScalar(0.8 + body.position.y * 0.38)
      shadow.material.uniforms.strength.value =
        0.6 / (0.7 + body.position.y * 1.5)
    }
    sparks.visible =
      subject !== "gel" && moving && bounce >= 0 && bounce < 0.35
    landing.copy(amberPos).addScaledVector(normals[1], speed * hit)
    landing.y = 0.04
    sparks.position.copy(landing)
    sparks.rotation.x = -Math.PI / 2
    sparks.scale.setScalar(0.08 + Math.max(0, bounce) * 1.8)
    return moving && bounce > 0
      ? Math.sin(bounce * 72) * Math.exp(-bounce * 15) * 0.047
      : 0
  }
  function place(x: number, y: number) {
    if (phase !== "ready") return
    const gate = gates[x < 0 ? 0 : 1].group
    // Constrain placement to the panel, keeping the complete aperture above ground.
    gate.position.y = T.MathUtils.clamp(1.55 + y * 0.52, 1.13, 2.13)
    const along = new T.Vector3(
      Math.cos(gate.rotation.y),
      0,
      -Math.sin(gate.rotation.y),
    )
    gate.position
      .set(x < 0 ? -2.8 : 2.8, gate.position.y, -0.65)
      .addScaledVector(along, (Math.abs(x) - 0.55) * 1.5)
  }
  const ghost = new T.Mesh(
    new T.RingGeometry(0.71, 0.75, 60),
    new T.MeshBasicMaterial({
      color: blue,
      transparent: true,
      opacity: 0.55,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  ghost.scale.set(0.72, 1, 1)
  ghost.visible = false
  scene.add(ghost)
  const ray = new T.Raycaster(),
    projected = new T.Vector3()
  function cast(pointer: T.Vector2 | null, camera: T.Camera, commit = false) {
    ghost.visible = false
    if (!pointer || phase !== "ready") return false
    ray.setFromCamera(pointer, camera)
    const hit = ray.intersectObjects(walls, false)[0]
    if (!hit) return false
    const index = walls.indexOf(hit.object as T.InstancedMesh),
      wall = hit.object.parent!
    projected.copy(hit.point)
    wall.worldToLocal(projected)
    projected.set(
      T.MathUtils.clamp(projected.x, -0.74, 0.74),
      T.MathUtils.clamp(projected.y, -0.26, 0.81),
      0.09,
    )
    wall.localToWorld(projected)
    const gate = gates[index].group
    ghost.position.copy(projected)
    ghost.quaternion.copy(gate.quaternion)
    ghost.material.color.setHex(index ? orange : blue)
    ghost.visible = true
    if (commit) {
      gate.position.copy(projected)
      since -= 0.2
    }
    return true
  }
  return { update, place, cast, gates }
}
