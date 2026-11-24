import * as T from "three"
import { emissiveLayer } from "./lighting"

export const blue = 0x00c8ff
export const orange = 0xff7a18

// The rim is real geometry. A transparent disc adds depth with angular filaments
// and a rippling, fading boundary instead of an opaque luminous oval.
export function makePortal(color: number) {
  const group = new T.Group()
  const field = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {
      tint: { value: new T.Color(color) },
      time: { value: 0 },
      burst: { value: 0 },
      viewTexture: { value: null },
      useView: { value: 0 },
    },
    vertexShader: `varying vec2 v; varying vec4 vClip; varying vec3 eye; void main(){v=uv*2.-1.; vec4 p=modelViewMatrix*vec4(position,1.);eye=normalize(-p.xyz)*mat3(modelViewMatrix);vClip=projectionMatrix*p;gl_Position=vClip;}`,
    fragmentShader: `varying vec2 v; varying vec4 vClip; varying vec3 eye; uniform vec3 tint; uniform float time,burst,useView; uniform sampler2D viewTexture;
      void main(){
        float r=length(v), a=atan(v.y,v.x), t=time*.7;
        float rim=.77+.017*sin(9.*a+2.*t)+.011*cos(a*14.-3.*t);
        float hot=exp(-60.*abs(r-rim));
        float halo=exp(-15.*abs(r-rim));
        float tunnel=0.;
        for(int i=0;i<5;i++){
          float depth=float(i)*.17;
          vec2 layer=v*(1.+depth*1.25)+eye.xy*depth*.36;
          float rd=length(layer), theta=atan(layer.y,layer.x);
          float spiral=.5+.5*cos(theta*5.+rd*22.-t*2.+depth*11.+sin(theta*3.-rd*9.));
          tunnel+=pow(spiral,5.)*(1.-smoothstep(.6,.81,rd))*.22;
        }
        float wave=burst*exp(-29.*abs(r-(1.-burst)));
        float interior=useView*(1.-smoothstep(.56,.72,r));
        float alpha=max(clamp(.32*(1.-smoothstep(.70,.80,r))+halo*.82+wave,0.,1.),interior*.94);
        vec2 screenUv=vClip.xy/max(vClip.w,.0001)*.5+.5;
        vec3 through=texture2D(viewTexture,clamp(screenUv,0.,1.)).rgb;
        vec3 surface=tint*(.07+.83*tunnel+halo*1.4+wave)+vec3(1.4)*hot;
        surface=mix(surface,through*.82+surface*.16,interior);
        gl_FragColor=vec4(surface,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const disc = new T.Mesh(new T.PlaneGeometry(2.8, 2.8), field)
  const rim = new T.Mesh(
    new T.TorusGeometry(1.075, 0.022, 8, 80),
    new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(2.1) }),
  )
  rim.layers.enable(emissiveLayer)
  group.add(disc, rim)
  group.scale.set(0.69, 1, 1)
  return { group, field, disc }
}

export function attachPortalViews(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, portals: ReturnType<typeof makePortal>[]) {
  const targets = portals.map(() => new T.WebGLRenderTarget(320, 200, { depthBuffer: true }))
  const virtual = new T.PerspectiveCamera(camera.fov, camera.aspect, .35, camera.far)
  const positionIn = new T.Vector3(), positionOut = new T.Vector3(), clipAnchor = new T.Vector3()
  const normalOut = new T.Vector3(), unitScale = new T.Vector3(1, 1, 1)
  const rotationIn = new T.Quaternion(), rotationOut = new T.Quaternion(), inverseIn = new T.Quaternion()
  const flipRotation = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)
  const matrixIn = new T.Matrix4(), matrixOut = new T.Matrix4(), flip = new T.Matrix4().makeRotationY(Math.PI), mapping = new T.Matrix4()
  const exitPlane = new T.Plane()
  const visibility = [true, true]
  portals.forEach((portal, i) => {
    portal.field.uniforms.viewTexture.value = targets[i].texture
    portal.field.uniforms.useView.value = 1
  })
  return {
    render() {
      const previous = renderer.getRenderTarget()
      const previousClips = renderer.clippingPlanes
      for (let i = 0; i < 2; i++) visibility[i] = portals[i].disc.visible
      for (let i = 0; i < 2; i++) portals[i].disc.visible = false
      try {
        const height = Math.max(160, Math.min(320, Math.round(320 / camera.aspect)))
        for (let i = 0; i < 2; i++) {
          const entrance = portals[i].group, exit = portals[1 - i].group
          entrance.updateWorldMatrix(true, false)
          exit.updateWorldMatrix(true, false)
          entrance.getWorldPosition(positionIn)
          entrance.getWorldQuaternion(rotationIn)
          exit.getWorldPosition(positionOut)
          exit.getWorldQuaternion(rotationOut)
          matrixIn.compose(positionIn, rotationIn, unitScale).invert()
          matrixOut.compose(positionOut, rotationOut, unitScale)
          mapping.copy(matrixOut).multiply(flip).multiply(matrixIn)
          virtual.position.copy(camera.position).applyMatrix4(mapping)
          normalOut.set(0, 0, 1).applyQuaternion(rotationOut).normalize()
          // Clip geometry behind the exit portal wall so the virtual camera sees straight into the chamber.
          clipAnchor.copy(positionOut).addScaledVector(normalOut, 0.02)
          exitPlane.setFromNormalAndCoplanarPoint(normalOut, clipAnchor)
          renderer.clippingPlanes = [exitPlane]
          inverseIn.copy(rotationIn).invert()
          virtual.quaternion.copy(rotationOut).multiply(flipRotation).multiply(inverseIn).multiply(camera.quaternion)
          virtual.aspect = camera.aspect
          virtual.fov = camera.fov
          virtual.updateProjectionMatrix()
          virtual.updateMatrixWorld()
          if (targets[i].height !== height) targets[i].setSize(320, height)
          renderer.setRenderTarget(targets[i])
          renderer.clear()
          renderer.render(scene, virtual)
        }
      } finally {
        renderer.clippingPlanes = previousClips
        for (let i = 0; i < 2; i++) portals[i].disc.visible = visibility[i]
        renderer.setRenderTarget(previous)
      }
    },
    dispose() {
      portals.forEach(portal => { portal.field.uniforms.useView.value = 0; portal.field.uniforms.viewTexture.value = null })
      targets.forEach(target => target.dispose())
    },
  }
}

export function addDust(parent: T.Object3D, color: number, count = 90) {
  const xyz = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      radius = 0.85 + ((i * 17) % 23) / 50
    xyz.set(
      [Math.cos(a) * radius, Math.sin(a) * radius, Math.sin(i * 1.47) * 0.28],
      i * 3,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute("position", new T.BufferAttribute(xyz, 3))
  const dust = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { color: { value: new T.Color(color) } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `void main(){ vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(20./-p.z,2.,7.);gl_Position=projectionMatrix*p; }`,
      fragmentShader:
        `uniform vec3 color;void main(){float radial=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(color*1.5,exp(-radial*radial*4.)*(1.-smoothstep(.65,1.,radial))); #include <colorspace_fragment>
      }`.replace(" #include", "\n#include"),
    }),
  )
  parent.add(dust)
  return dust
}
