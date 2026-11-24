import * as T from "three"
import { emissiveLayer } from "./lighting"
import { blue, orange } from "./portal"

// Procedural ASHPD. Everything is modelled with its natural axis along +Y
// (cylinders, lathes, rings) and the whole rig is then swung onto -X, so the
// muzzle points left in model space and +X in build space reads as "down".
const UP = new T.Vector3(0, 1, 0)
const MUZZLE = new T.Vector3(0, -1.66, 0)
const CLAW_ANGLES = [Math.PI / 6, (Math.PI * 5) / 6, -Math.PI / 2]

export type PortalGunModel = {
  group: T.Group
  emitterPoint: T.Object3D
  shellPoint: T.Object3D
  clawPoint: T.Object3D
  muzzleWorldPos(target: T.Vector3): T.Vector3
  update(mode: string, time: number): void
  pulse(time: number): void
  dispose(): void
}

export function buildPortalGun(): PortalGunModel {
  const geometries: T.BufferGeometry[] = []
  const materials: T.Material[] = []
  const keepGeometry = <G extends T.BufferGeometry>(geometry: G) => {
    geometries.push(geometry)
    return geometry
  }
  const keepMaterial = <M extends T.Material>(material: M) => {
    materials.push(material)
    return material
  }

  // Ceramic white with a real clearcoat so the RoomEnvironment IBL reads on it.
  const ceramic = keepMaterial(
    new T.MeshPhysicalMaterial({
      color: 0xf2f5f7,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.15,
    }),
  )
  const anodized = keepMaterial(
    new T.MeshStandardMaterial({ color: 0x1b2730, metalness: 0.86, roughness: 0.34 }),
  )
  const machined = keepMaterial(
    new T.MeshStandardMaterial({ color: 0x8fa3b2, metalness: 0.78, roughness: 0.28 }),
  )
  const rubber = keepMaterial(
    new T.MeshStandardMaterial({ color: 0x121b22, metalness: 0.12, roughness: 0.82 }),
  )
  // Transparent glass must not stamp a black silhouette over the core during
  // the bloom pass, so it carries an invisible occluder instead of the default.
  const glass = keepMaterial(
    new T.MeshPhysicalMaterial({
      color: 0xcfeaf6,
      transparent: true,
      opacity: 0.3,
      roughness: 0.05,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  const clearOccluder = keepMaterial(
    new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  )
  const coreTint = new T.Color(blue)
  const emissive = keepMaterial(
    new T.MeshBasicMaterial({ color: new T.Color(blue).multiplyScalar(2.1) }),
  )
  const filamentMaterial = keepMaterial(
    new T.MeshBasicMaterial({ color: new T.Color(blue).multiplyScalar(1.7) }),
  )

  const group = new T.Group()
  const rig = new T.Group()
  // +Y (axial, rear) lands on +X; -Y (muzzle) lands on -X; +X lands on -Y.
  rig.rotation.z = -Math.PI / 2
  group.add(rig)

  const unitRod = keepGeometry(new T.CylinderGeometry(1, 1, 1, 12, 1, false))
  function limb(
    material: T.Material,
    from: T.Vector3,
    to: T.Vector3,
    radius: number,
  ) {
    const direction = to.clone().sub(from)
    const mesh = new T.Mesh(unitRod, material)
    mesh.position.copy(from).addScaledVector(direction, 0.5)
    mesh.quaternion.setFromUnitVectors(UP, direction.clone().normalize())
    mesh.scale.set(radius, direction.length(), radius)
    return mesh
  }

  // --- Rear shell: a ceramic dome over the dark spine ----------------------
  const backProfile: T.Vector2[] = []
  for (let i = 0; i <= 18; i++) {
    const p = i / 18
    const y = 0.42 + p * 0.6
    const r = 0.375 + 0.03 * Math.sin(p * 2.6) - 0.37 * Math.pow(p, 2.6)
    backProfile.push(new T.Vector2(Math.max(0.03, r), y))
  }
  const shellBack = new T.Mesh(
    keepGeometry(new T.LatheGeometry(backProfile, 48)),
    ceramic,
  )
  rig.add(shellBack)

  const frontProfile = [
    new T.Vector2(0.26, -0.52),
    new T.Vector2(0.36, -0.4),
    new T.Vector2(0.4, -0.12),
    new T.Vector2(0.41, 0.16),
    new T.Vector2(0.39, 0.34),
    new T.Vector2(0.32, 0.41),
    new T.Vector2(0.27, 0.42),
  ]
  const shellFront = new T.Mesh(
    keepGeometry(new T.LatheGeometry(frontProfile, 48)),
    ceramic,
  )
  rig.add(shellFront)

  const seam = new T.Mesh(
    keepGeometry(new T.TorusGeometry(0.378, 0.03, 8, 44)),
    anodized,
  )
  seam.rotation.x = Math.PI / 2
  seam.position.y = 0.42
  rig.add(seam)

  const accentMaterial = keepMaterial(
    new T.MeshStandardMaterial({ color: 0xe8781f, metalness: 0.2, roughness: 0.42 }),
  )
  const accent = new T.Mesh(
    keepGeometry(new T.CylinderGeometry(0.372, 0.372, 0.05, 40, 1, true)),
    accentMaterial,
  )
  accent.position.y = 0.56
  rig.add(accent)

  // Ceramic vent fins around the shell seam.
  const finGeometry = keepGeometry(new T.BoxGeometry(0.06, 0.26, 0.46))
  for (let i = 0; i < 6; i++) {
    const fin = new T.Mesh(finGeometry, ceramic)
    const a = (i / 6) * Math.PI * 2
    fin.position.set(Math.cos(a) * 0.355, 0.26, Math.sin(a) * 0.355)
    fin.rotation.y = -a
    rig.add(fin)
  }

  // --- Central anodized body ----------------------------------------------
  const body = new T.Mesh(
    keepGeometry(new T.CylinderGeometry(0.3, 0.27, 0.8, 32)),
    anodized,
  )
  body.position.y = 0.08
  rig.add(body)

  const collar = new T.Mesh(
    keepGeometry(new T.TorusGeometry(0.29, 0.033, 8, 40)),
    machined,
  )
  collar.rotation.x = Math.PI / 2
  collar.position.y = -0.3
  rig.add(collar)

  // --- Translucent chamber with the emissive core --------------------------
  const chamber = new T.Mesh(
    keepGeometry(new T.CylinderGeometry(0.29, 0.25, 0.6, 32, 1, true)),
    glass,
  )
  chamber.position.y = -0.62
  chamber.renderOrder = 4
  chamber.userData.bloomOccluder = clearOccluder
  rig.add(chamber)

  const core = new T.Mesh(keepGeometry(new T.IcosahedronGeometry(0.15, 1)), emissive)
  core.position.y = -0.62
  core.layers.enable(emissiveLayer)
  rig.add(core)

  // Internal filament: a closed loop that spins inside the chamber.
  const loop: T.Vector3[] = []
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    loop.push(
      new T.Vector3(Math.cos(a) * 0.19, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.19),
    )
  }
  const filament = new T.Mesh(
    keepGeometry(
      new T.TubeGeometry(new T.CatmullRomCurve3(loop, true), 72, 0.014, 6, true),
    ),
    filamentMaterial,
  )
  filament.position.y = -0.62
  filament.layers.enable(emissiveLayer)
  rig.add(filament)

  // --- Barrel with concentric rings ---------------------------------------
  const barrel = new T.Mesh(
    keepGeometry(new T.CylinderGeometry(0.145, 0.12, 0.84, 28)),
    anodized,
  )
  barrel.position.y = -1.26
  rig.add(barrel)

  const ringGeometry = keepGeometry(new T.TorusGeometry(0.17, 0.022, 8, 36))
  for (let i = 0; i < 4; i++) {
    const ring = new T.Mesh(ringGeometry, machined)
    ring.rotation.x = Math.PI / 2
    ring.position.y = -1.0 - i * 0.17
    rig.add(ring)
  }

  const lip = new T.Mesh(
    keepGeometry(new T.TorusGeometry(0.135, 0.03, 8, 32)),
    machined,
  )
  lip.rotation.x = Math.PI / 2
  lip.position.y = -1.63
  rig.add(lip)

  const aperture = new T.Mesh(keepGeometry(new T.CircleGeometry(0.11, 28)), emissive)
  aperture.rotation.x = Math.PI / 2
  aperture.position.y = -1.64
  aperture.layers.enable(emissiveLayer)
  rig.add(aperture)

  // --- Three articulated claws --------------------------------------------
  const clawRoots: T.Group[] = []
  const clawTip = keepGeometry(new T.ConeGeometry(0.055, 0.2, 10))
  for (const angle of CLAW_ANGLES) {
    const root = new T.Group()
    root.position.y = -1.3
    root.rotation.y = -angle
    const elbow = new T.Vector3(0.28, -0.32, 0)
    root.add(limb(ceramic, new T.Vector3(0.1, 0.04, 0), elbow, 0.055))
    const tip = new T.Vector3(0.45, -0.64, 0)
    root.add(limb(machined, elbow, tip, 0.04))
    const point = new T.Mesh(clawTip, machined)
    point.position.copy(tip)
    point.quaternion.setFromUnitVectors(UP, tip.clone().sub(elbow).normalize())
    root.add(point)
    rig.add(root)
    clawRoots.push(root)
  }

  // --- Handle and trigger (+X in build space is "down" after the swing) ----
  const grip = new T.Mesh(
    keepGeometry(new T.CapsuleGeometry(0.115, 0.46, 6, 18)),
    rubber,
  )
  grip.position.set(0.52, 0.22, 0)
  grip.rotation.z = Math.PI / 2 - 0.18
  rig.add(grip)

  const guard = new T.Mesh(
    keepGeometry(new T.TorusGeometry(0.21, 0.028, 7, 26, Math.PI * 1.15)),
    ceramic,
  )
  guard.position.set(0.35, -0.12, 0)
  guard.rotation.set(Math.PI / 2, 0, 1.1)
  rig.add(guard)

  const trigger = new T.Mesh(keepGeometry(new T.BoxGeometry(0.16, 0.05, 0.07)), machined)
  trigger.position.set(0.28, -0.14, 0)
  trigger.rotation.z = 0.5
  rig.add(trigger)

  // --- Anchors the DOM hotspots and the energy beam hang off ---------------
  const emitterPoint = new T.Object3D()
  emitterPoint.position.set(0, -1.2, 0.28)
  const shellPoint = new T.Object3D()
  shellPoint.position.set(-0.1, 0.72, 0.34)
  const clawPoint = new T.Object3D()
  clawPoint.position.set(-0.46, -1.9, 0.24)
  const muzzlePoint = new T.Object3D()
  muzzlePoint.position.copy(MUZZLE)
  rig.add(emitterPoint, shellPoint, clawPoint, muzzlePoint)

  const warmCore = new T.Color(orange)
  const coolCore = new T.Color(blue)
  const scratch = new T.Color()
  let pulseAt = -10
  let settled = 0

  return {
    group,
    emitterPoint,
    shellPoint,
    clawPoint,
    muzzleWorldPos(target: T.Vector3) {
      muzzlePoint.updateWorldMatrix(true, false)
      return muzzlePoint.getWorldPosition(target)
    },
    pulse(time: number) {
      pulseAt = time
    },
    update(mode: string, time: number) {
      coreTint.lerp(mode === "orange" ? warmCore : coolCore, 0.12)
      emissive.color.copy(
        scratch.copy(coreTint).multiplyScalar(1.9 + 0.32 * Math.sin(time * 4.6)),
      )
      filamentMaterial.color.copy(
        scratch.copy(coreTint).multiplyScalar(1.45 + 0.3 * Math.sin(time * 7.3 + 1)),
      )
      filament.rotation.y = time * 2.3
      filament.rotation.x = Math.sin(time * 0.9) * 0.35
      core.rotation.set(time * 0.7, time * 1.1, 0)
      // Damped mechanical recoil: snaps open, oscillates, returns to rest.
      const age = time - pulseAt
      const kick = age < 2.4 ? Math.exp(-age * 3.4) * Math.sin(age * 16) : 0
      settled += (kick - settled) * 0.3
      for (let i = 0; i < clawRoots.length; i++) {
        clawRoots[i].rotation.z = settled * (0.3 + i * 0.03)
      }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      group.removeFromParent()
    },
  }
}
