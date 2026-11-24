import * as T from "three"
import { emissiveLayer } from "./lighting"
import { buildPortalGun } from "./portal-gun-model"
import { addDust, blue, makePortal, orange } from "./portal"

// Pose and scale per stage. The model is ~3.1 units nose to tail, so these
// factors land it at the framing the old billboard occupied.
const POSE = {
  hero: { scale: 1.18, rotation: [0.06, -0.38, -0.14] },
  showroom: { scale: 1.12, rotation: [0.04, -0.52, -0.1] },
  explorer: { scale: 0.95, rotation: [0.03, -0.3, -0.08] },
} as const

export function buildShowroom(
  scene: T.Scene,
  kind: "hero" | "showroom" | "explorer",
  ready: () => void,
) {
  const pedestal = kind !== "hero"
  const studio = kind === "explorer"
  const mount = new T.Group()
  // The hero frames the device left of the blue gate it fires into.
  mount.position.set(kind === "hero" ? -0.62 : 0, 1.7, 0.48)
  scene.add(mount)

  const model = buildPortalGun()
  const pose = POSE[kind]
  model.group.scale.setScalar(pose.scale)
  model.group.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2])
  mount.add(model.group)

  const anchors = [model.emitterPoint, model.shellPoint, model.clawPoint]
  const worldHotspots = anchors.map(() => new T.Vector3())
  const projected = anchors.map(() => ({ x: 0, y: 0 }))
  function getHotspotWorld(index: number) {
    anchors[index].updateWorldMatrix(true, false)
    return anchors[index].getWorldPosition(worldHotspots[index])
  }
  function projectHotspots(camera: T.Camera) {
    for (let i = 0; i < anchors.length; i++) {
      getHotspotWorld(i).project(camera)
      projected[i].x = (worldHotspots[i].x * 0.5 + 0.5) * 100
      projected[i].y = (0.5 - worldHotspots[i].y * 0.5) * 100
    }
    return projected
  }

  // The model is procedural, so the stage can reveal the canvas immediately.
  ready()

  let current = "",
    lastSwitch = -4

  if (studio) {
    const platform = new T.Mesh(
      new T.CylinderGeometry(2.08, 2.3, 0.18, 64),
      new T.MeshStandardMaterial({ color: 0x455d6c, metalness: 0.68, roughness: 0.31 }),
    )
    platform.position.y = 0.02
    scene.add(platform)
    const ring = new T.Mesh(
      new T.TorusGeometry(1.68, 0.018, 8, 96),
      new T.MeshBasicMaterial({ color: blue }),
    )
    ring.layers.enable(emissiveLayer)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.14
    scene.add(ring)
    const studioHalo = new T.PointLight(blue, 2.4, 2.4, 2)
    studioHalo.position.set(-0.7, 0, 0.3)
    mount.add(studioHalo)
    return {
      getHotspotWorld,
      projectHotspots,
      update(mode: string, t: number, _x: number, _y: number, _scroll = 0) {
        if (mode !== current) {
          current = mode
          lastSwitch = t
          model.pulse(t)
        }
        const warm = mode === "orange"
        model.update(mode, t)
        // The orbit camera owns all motion here: a levitating mount would fight
        // the drag and keep the projected hotspots from ever settling.
        mount.position.y = 2.12
        mount.rotation.set(0, 0, -0.02)
        ;(ring.material as T.MeshBasicMaterial).color.setHex(warm ? orange : blue)
        ring.rotation.z = t * 0.09
        studioHalo.color.setHex(warm ? orange : blue)
      },
      dispose() {
        model.dispose()
      },
    }
  }

  const gates = [makePortal(blue), makePortal(orange)]
  gates.forEach((gate, i) => {
    gate.group.position.set(i ? -1.88 : 1.25, i ? 1.18 : 1.94, -0.49)
    gate.group.rotation.set(0.13, i ? 0.65 : -0.48, i ? -0.28 : -0.13)
    gate.group.scale.multiplyScalar(i ? 0.87 : 1.54)
    scene.add(gate.group)
  })
  const dust = gates.map((g, i) => addDust(g.group, i ? orange : blue))
  const rings: T.Mesh[] = []
  if (pedestal) {
    const platform = new T.Mesh(
      new T.CylinderGeometry(2.14, 2.37, 0.22, 64),
      new T.MeshStandardMaterial({
        color: 0x495c69,
        roughness: 0.32,
        metalness: 0.74,
      }),
    )
    platform.position.y = -0.02
    scene.add(platform)
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(
        new T.TorusGeometry(1.62 + i * 0.19, 0.014, 6, 112),
        new T.MeshBasicMaterial({ color: i === 1 ? orange : blue }),
      )
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.16 + i * 0.07
      scene.add(ring)
      rings.push(ring)
    }
  }
  const panelGeo = new T.BoxGeometry(0.85, 1, 0.14)
  const panelMat = new T.MeshStandardMaterial({
    color: 0x406174,
    roughness: 0.53,
    metalness: 0.52,
  })
  const panels = new T.InstancedMesh(panelGeo, panelMat, 14)
  panels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  panels.frustumCulled = false
  scene.add(panels)
  const panel = new T.Object3D()
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.075, 0.09, 1, 24, 1, true),
    new T.ShaderMaterial({
      uniforms: {
        tint: { value: new T.Color(blue) },
        time: { value: 0 },
        power: { value: 0.5 },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform vec3 tint;uniform float time,power;void main(){
        float band=.34+.54*pow(.5+.5*sin(v.y*54.-time*17.+2.*sin(v.x*6.28+v.y*20.)),3.);
        float core=pow(abs(sin(v.x*6.283+time*2.)),12.);
        gl_FragColor=vec4(tint*2.4+core*vec3(2.),power*band*(.22+.78*core));
        #include <colorspace_fragment>
      }`,
    }),
  )
  beam.layers.enable(emissiveLayer)
  scene.add(beam)
  const halo = new T.PointLight(blue, 2.8, 2.7, 2)
  mount.add(halo)
  halo.position.set(-0.7, 0, 0.35)
  const start = new T.Vector3(),
    delta = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const beamTint = new T.Color(blue)
  const warmBeam = new T.Color(orange)
  const coolBeam = new T.Color(blue)
  const aimVector = new T.Vector3()
  let aimYaw = Number.NaN

  // Local -X is the muzzle, so Ry(yaw) maps it to (-cos, 0, sin): solving for
  // the gate direction keeps the beam leaving the barrel from every angle.
  function yawToward(gate: T.Object3D) {
    aimVector.copy(gate.position).sub(mount.position)
    return Math.atan2(aimVector.z, -aimVector.x)
  }

  function update(mode: string, t: number, x: number, y: number, scroll = 0) {
    if (mode !== current) {
      current = mode
      lastSwitch = t
      model.pulse(t)
    }
    const warm = mode === "orange",
      burst = Math.max(0, 1 - (t - lastSwitch) * 1.4)
    beamTint.lerp(warm ? warmBeam : coolBeam, 0.12)
    const targetYaw = yawToward(gates[warm ? 1 : 0].group)
    if (Number.isNaN(aimYaw)) aimYaw = targetYaw
    else {
      const turn =
        (((targetYaw - aimYaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) %
          (Math.PI * 2) -
        Math.PI
      aimYaw += turn * 0.07
    }
    model.group.rotation.y = aimYaw
    model.update(mode, t)
    mount.position.y = 1.66 + 0.07 * Math.sin(t * 1.05)
    mount.rotation.set(
      -0.05 - y * 0.11,
      0.1 + x * 0.2,
      -0.075 + 0.022 * Math.sin(t * 0.74),
    )
    gates.forEach((g, i) => {
      g.group.scale.setScalar((i ? 0.87 : 1.54) * (1 + scroll * 0.16))
      g.group.scale.x *= 0.69
      g.group.position.z = -0.49 + scroll * 0.28
      g.field.uniforms.time.value = t
      g.field.uniforms.burst.value = burst
      dust[i].rotation.z = t * (i ? -0.48 : 0.48)
    })
    rings.forEach((ring, i) => {
      ring.rotation.x = 1.19 + Math.sin(t * 0.42 + i) * 0.24
      ring.rotation.y = Math.cos(t * 0.38 + i) * 0.23
      ring.rotation.z = t * (i + 1) * 0.13
    })
    for (let i = 0; i < panels.count; i++) {
      const wave = burst * Math.sin(i * 0.77 - t * 3)
      panel.position.set(
        ((i % 7) - 3) * 1.12,
        1.1 + Math.floor(i / 7) * 1.28,
        -2.3 + 0.17 * Math.cos(t * 0.28 + i) + wave * 0.32,
      )
      panel.rotation.set(
        wave * 0.2,
        Math.sin(t * 0.24 + i) * 0.12 + wave * 0.35,
        0,
      )
      panel.updateMatrix()
      panels.setMatrixAt(i, panel.matrix)
    }
    panels.instanceMatrix.needsUpdate = true
    // The beam now leaves the real muzzle, so it tracks the model from any angle.
    model.muzzleWorldPos(start)
    delta.copy(gates[warm ? 1 : 0].group.position).sub(start)
    beam.position.copy(start).addScaledVector(delta, 0.5)
    beam.scale.y = delta.length()
    beam.quaternion.setFromUnitVectors(up, delta.normalize())
    beam.material.uniforms.tint.value.copy(beamTint)
    beam.material.uniforms.time.value = t
    beam.material.uniforms.power.value = 0.36 + 0.63 * burst
    halo.color.copy(beamTint)
  }
  return {
    getHotspotWorld,
    projectHotspots,
    update,
    dispose: () => {
      model.dispose()
    },
  }
}
