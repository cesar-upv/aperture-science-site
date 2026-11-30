import { useEffect, useRef, useState } from "react"
import { playSound } from "../utils/sound"

type PortalColor = "blue" | "orange"
type TransitionState = {
  mode: "enter" | "exit"
  color: PortalColor
  label: string
}

const STORAGE_KEY = "aperture.portal.transition"

const VERT_SRC = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_progress;
uniform float u_mode;
uniform vec3 u_color;
uniform vec3 u_core;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 3; i++) {
    value += amp * noise(p);
    p *= 2.08;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  // Iconic Aperture vertical oval at small radius, smoothly rounding out as it expands
  float ovalBlend = smoothstep(0.0, 0.72, u_progress);
  vec2 p = vec2(uv.x * mix(1.24, 1.0, ovalBlend), uv.y * mix(0.88, 1.0, ovalBlend));

  float r = length(p);
  float angle = atan(p.y, p.x);

  // Living quantum plasma swirl along the portal edge
  float swirl1 = fbm(vec2(angle * 3.0 + u_time * 3.2, r * 4.5 - u_time * 2.8));
  float swirl2 = fbm(vec2(angle * 5.0 - u_time * 4.1, r * 6.5 + u_time * 2.2));
  float plasma = mix(swirl1, swirl2, 0.45);
  float rimWarp = (plasma - 0.5) * 0.095;

  float maxRadius = length(vec2(aspect * 0.55, 0.55)) * 1.48;

  if (u_mode < 0.5) {
    // DEPARTURE: Portal opens from center and engulfs the viewport
    float eased = pow(u_progress, 1.35);
    float radius = eased * maxRadius;
    float d = (r + rimWarp) - radius;

    // Deep dark quantum chamber inside the portal
    float inside = 1.0 - smoothstep(-0.025, 0.015, d);

    // Swirling vortex wisps inside the dark interior
    float vortexAngle = angle + 2.4 / (r + 0.35) - u_time * 3.6;
    float vortex = fbm(vec2(cos(vortexAngle) * 2.2 + r * 3.0, sin(vortexAngle) * 2.2 + u_time * 1.6));
    vec3 interior = mix(vec3(0.03, 0.055, 0.095), u_color * 0.42, vortex * 0.55 * smoothstep(0.0, 0.55, r));

    // Luminous Aperture rim (hot core + outer electric corona)
    float ringFade = smoothstep(0.0, 0.08, u_progress) * (1.0 - smoothstep(0.88, 1.0, u_progress));
    float coreBand = exp(-pow(d / 0.022, 2.0)) * ringFade;
    float haloBand = exp(-pow(d / 0.075, 2.0)) * (0.75 + plasma * 0.55) * ringFade;
    float spark = pow(max(0.0, swirl2), 3.0) * exp(-pow(d / 0.05, 2.0)) * 1.4 * ringFade;

    vec3 glow = u_color * (haloBand * 1.35) + u_core * (coreBand * 1.65 + spark);
    float alpha = clamp(inside + haloBand * 0.92 + coreBand, 0.0, 1.0);
    vec3 finalCol = interior * inside + glow;

    gl_FragColor = vec4(finalCol, alpha);
  } else {
    // ARRIVAL: Expanding portal iris reveals the destination page from center outward
    float eased = 1.0 - pow(1.0 - u_progress, 2.6);
    float holeRadius = eased * maxRadius * 1.08;
    float d = (r + rimWarp) - holeRadius;

    // Outside the expanding hole is still the quantum portal void
    float veil = smoothstep(-0.02, 0.025, d);

    float vortexAngle = angle - 2.0 / (r + 0.4) + u_time * 3.2;
    float vortex = fbm(vec2(cos(vortexAngle) * 2.0 + r * 2.8, sin(vortexAngle) * 2.0 - u_time * 1.4));
    vec3 interior = mix(vec3(0.03, 0.055, 0.095), u_color * 0.36, vortex * 0.5);

    float ringFade = (1.0 - smoothstep(0.76, 1.0, u_progress));
    float coreBand = exp(-pow(d / 0.022, 2.0)) * ringFade;
    float haloBand = exp(-pow(d / 0.075, 2.0)) * (0.72 + plasma * 0.5) * ringFade;

    vec3 glow = u_color * (haloBand * 1.35) + u_core * (coreBand * 1.65);
    float alpha = clamp(veil + haloBand * 0.9 + coreBand, 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, u_progress));
    vec3 finalCol = interior * veil + glow;

    gl_FragColor = vec4(finalCol, alpha);
  }
}
`

function pageKind(pathname: string): "catalog" | "home" {
  return pathname.toLowerCase().includes("catalogo") ? "catalog" : "home"
}

function readPendingArrival(): TransitionState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    sessionStorage.removeItem(STORAGE_KEY)
    const parsed = JSON.parse(raw) as {
      color?: PortalColor
      at?: number
      label?: string
    }
    if (!parsed.at || Date.now() - parsed.at > 4500) return null
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return null
    }
    return {
      mode: "exit",
      color: parsed.color === "orange" ? "orange" : "blue",
      label: parsed.label ?? "",
    }
  } catch {
    return null
  }
}

function initWebGL(canvas: HTMLCanvasElement) {
  const gl =
    canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false }) ||
    canvas.getContext("experimental-webgl", {
      alpha: true,
      premultipliedAlpha: false,
    })
  if (!gl || !(gl instanceof WebGLRenderingContext)) return null

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader)
      return null
    }
    return shader
  }

  const vs = compile(gl.VERTEX_SHADER, VERT_SRC)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC)
  if (!vs || !fs) return null

  const program = gl.createProgram()
  if (!program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  )

  const posLoc = gl.getAttribLocation(program, "a_position")
  gl.enableVertexAttribArray(posLoc)
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)
  gl.useProgram(program)

  return {
    gl,
    program,
    uResolution: gl.getUniformLocation(program, "u_resolution"),
    uTime: gl.getUniformLocation(program, "u_time"),
    uProgress: gl.getUniformLocation(program, "u_progress"),
    uMode: gl.getUniformLocation(program, "u_mode"),
    uColor: gl.getUniformLocation(program, "u_color"),
    uCore: gl.getUniformLocation(program, "u_core"),
    destroy: () => {
      gl.deleteBuffer(buffer)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteProgram(program)
    },
  }
}

export default function PortalTransition() {
  const [transition, setTransition] = useState<TransitionState | null>(() =>
    readPendingArrival(),
  )
  const [fallbackMode, setFallbackMode] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const navHrefRef = useRef<string | null>(null)
  const activeRef = useRef(false)

  // Intercept cross-page links between Inicio <-> Catálogo
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        activeRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

      const anchor = (event.target as HTMLElement | null)?.closest<HTMLAnchorElement>(
        "a[href]",
      )
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return
      }
      const rawHref = anchor.getAttribute("href")
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) {
        return
      }

      let dest: URL
      try {
        dest = new URL(anchor.href, window.location.href)
      } catch {
        return
      }
      if (dest.origin !== window.location.origin) return

      const fromKind = pageKind(window.location.pathname)
      const toKind = pageKind(dest.pathname)
      if (fromKind === toKind) return

      event.preventDefault()
      activeRef.current = true
      navHrefRef.current = dest.href

      const goingToCatalog = toKind === "catalog"
      const enterColor: PortalColor = goingToCatalog ? "blue" : "orange"
      const exitColor: PortalColor = goingToCatalog ? "orange" : "blue"
      const label = goingToCatalog
        ? "Conectando con el catálogo…"
        : "Regresando a las instalaciones…"

      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ color: exitColor, at: Date.now(), label }),
        )
      } catch {
        // Ignore storage errors in private contexts
      }

      playSound("portal")
      setTransition({ mode: "enter", color: enterColor, label })
    }

    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [])

  // Run WebGL shader animation whenever a transition is active
  useEffect(() => {
    if (!transition) return

    const canvas = canvasRef.current
    const ctx = canvas ? initWebGL(canvas) : null
    const duration = transition.mode === "enter" ? 540 : 520

    if (!ctx || !canvas) {
      setFallbackMode(true)
      const timeout = window.setTimeout(() => {
        if (transition.mode === "enter" && navHrefRef.current) {
          window.location.assign(navHrefRef.current)
        } else {
          setTransition(null)
          setFallbackMode(false)
          activeRef.current = false
        }
      }, duration)
      return () => clearTimeout(timeout)
    }

    setFallbackMode(false)
    const resize = () => {
      const scale = Math.min(1, 960 / Math.max(window.innerWidth, window.innerHeight, 1))
      const w = Math.max(1, Math.floor(window.innerWidth * scale))
      const h = Math.max(1, Math.floor(window.innerHeight * scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.gl.viewport(0, 0, w, h)
    }
    resize()
    window.addEventListener("resize", resize)

    const isBlue = transition.color === "blue"
    const colorRgb = isBlue ? [0.06, 0.48, 1.0] : [1.0, 0.42, 0.06]
    const coreRgb = isBlue ? [0.7, 0.91, 1.0] : [1.0, 0.88, 0.65]

    let rafId = 0
    const start = performance.now()

    const render = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(1, elapsed / duration)

      ctx.gl.clearColor(0, 0, 0, 0)
      ctx.gl.clear(ctx.gl.COLOR_BUFFER_BIT)
      ctx.gl.uniform2f(ctx.uResolution, canvas.width, canvas.height)
      ctx.gl.uniform1f(ctx.uTime, elapsed * 0.001)
      ctx.gl.uniform1f(ctx.uProgress, progress)
      ctx.gl.uniform1f(ctx.uMode, transition.mode === "enter" ? 0.0 : 1.0)
      ctx.gl.uniform3f(ctx.uColor, colorRgb[0], colorRgb[1], colorRgb[2])
      ctx.gl.uniform3f(ctx.uCore, coreRgb[0], coreRgb[1], coreRgb[2])
      ctx.gl.drawArrays(ctx.gl.TRIANGLES, 0, 6)

      if (progress < 1) {
        rafId = requestAnimationFrame(render)
      } else if (transition.mode === "enter" && navHrefRef.current) {
        window.location.assign(navHrefRef.current)
      } else {
        setTransition(null)
        activeRef.current = false
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("resize", resize)
      ctx.destroy()
    }
  }, [transition])

  if (!transition) return null

  return (
    <div
      className={`portal-transition is-${transition.mode} is-${transition.color}${fallbackMode ? " is-fallback" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={transition.label || "Transición de portal"}
    >
      <canvas ref={canvasRef} className="portal-transition-canvas" />
      {fallbackMode && <div className="portal-transition-ring" aria-hidden="true" />}
      {transition.mode === "enter" && (
        <div className="portal-transition-hud" aria-hidden="true">
          <span className="portal-hud-brand">APERTURE SCIENCE</span>
          <span className="portal-hud-label">{transition.label}</span>
        </div>
      )}
    </div>
  )
}
