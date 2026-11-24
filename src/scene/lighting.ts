import * as T from "three"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js"
import { RenderPass } from "three/addons/postprocessing/RenderPass.js"
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js"
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/addons/postprocessing/OutputPass.js"

export const emissiveLayer = 1

export function lightStage(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  bloomAllowed: boolean,
) {
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const pmrem = new T.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const environment = pmrem.fromScene(room, 0.08, 0.1, 25, { size: 128 })
  scene.environment = environment.texture
  scene.environmentIntensity = 0.74
  room.dispose()
  pmrem.dispose()

  let bloom = bloomAllowed
  // Render dark occluders with their real depth so a light behind a wall cannot glow through it.
  const darkMaterial = new T.MeshBasicMaterial({ color: 0x000000, side: T.DoubleSide })
  const darkPoints = new T.PointsMaterial({ color: 0x000000, size: 1 })
  const darkLines = new T.LineBasicMaterial({ color: 0x000000 })
  const clippedOccluders = new Map<T.Material, T.MeshBasicMaterial>()
  const originalMaterials = new Map<T.Mesh | T.Points | T.Line, T.Material | T.Material[]>()
  function darken(material: T.Material) {
    if (!material.clippingPlanes?.length) return darkMaterial
    let cached = clippedOccluders.get(material)
    if (!cached) {
      cached = new T.MeshBasicMaterial({
        color: 0x000000,
        side: material.side,
        clippingPlanes: material.clippingPlanes,
        clipIntersection: material.clipIntersection,
        depthWrite: true,
      })
      clippedOccluders.set(material, cached)
    }
    return cached
  }
  const glow = bloom ? new EffectComposer(renderer) : null
  const output = glow ? new EffectComposer(renderer) : null
  const blur = glow
    ? new UnrealBloomPass(new T.Vector2(1, 1), 0.54, 0.36, 0.8)
    : null
  const glowScene = glow ? new RenderPass(scene, camera) : null
  const base = output ? new RenderPass(scene, camera) : null
  const final = output ? new OutputPass() : null
  const composite = blur
    ? new ShaderPass({
        uniforms: { tDiffuse: { value: null }, bloom: { value: null } },
        vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform sampler2D tDiffuse,bloom; varying vec2 v;
      void main(){vec4 base=texture2D(tDiffuse,v);vec3 glow=texture2D(bloom,v).rgb;
        gl_FragColor=vec4(base.rgb+glow,max(base.a,clamp(length(glow)*.46,0.,1.)));}`,
      })
    : null
  if (glow && glowScene && blur && output && base && composite && final) {
    composite.uniforms.bloom.value = blur.renderTargetsHorizontal[0].texture
    glow.renderToScreen = false
    glow.addPass(glowScene)
    glow.addPass(blur)
    output.addPass(base)
    output.addPass(composite)
    output.addPass(final)
  }
  function releaseBloom() {
    if (!bloom) return
    bloom = false
    blur?.dispose()
    glowScene?.dispose()
    base?.dispose()
    composite?.dispose()
    final?.dispose()
    glow?.dispose()
    output?.dispose()
  }
  return {
    setBloomStrength(progress: number) {
      if (blur) blur.strength = 0.54 + Math.max(0, Math.min(1, progress)) * 0.34
    },
    dropBloom() {
      if (!bloom) return false
      releaseBloom()
      return true
    },
    resize(width: number, height: number, dpr: number) {
      if (!bloom) return
      glow!.setPixelRatio(Math.min(0.8, dpr * 0.67))
      glow!.setSize(width, height)
      output!.setPixelRatio(dpr)
      output!.setSize(width, height)
    },
    render() {
      if (!bloom) {
        renderer.render(scene, camera)
        return
      }
      scene.traverse((object) => {
        if (!(object instanceof T.Mesh || object instanceof T.Points || object instanceof T.Line) || object.layers.isEnabled(emissiveLayer)) return
        originalMaterials.set(object, object.material)
        object.material = object instanceof T.Mesh
          ? object.userData.bloomOccluder instanceof T.Material
            ? object.userData.bloomOccluder
            : Array.isArray(object.material)
              ? object.material.map(darken)
              : darken(object.material)
          : object instanceof T.Points ? darkPoints : darkLines
      })
      try {
        glow!.render()
      } finally {
        originalMaterials.forEach((material, mesh) => { mesh.material = material })
        originalMaterials.clear()
      }
      output!.render()
    },
    dispose() {
      releaseBloom()
      darkMaterial.dispose()
      darkPoints.dispose()
      darkLines.dispose()
      clippedOccluders.forEach(material => material.dispose())
      scene.environment = null
      environment.dispose()
    },
  }
}
