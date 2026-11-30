import { useEffect, useRef, useState } from "react"
import { playSound } from "../utils/sound"

export type PortalDirection = "to-catalog" | "to-home"

type Props = {
  direction: PortalDirection | null
  onMidpoint: () => void
  onComplete: () => void
}

const VERT_SRC = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

// Pure analytical Aperture Portal SDF + 3D perspective wormhole rings.
// Zero pow() on negative inputs, zero heavy noise loops -> silky 60fps with crisp Portal 2 bloom.
const FRAG_SRC = `
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_progress; // 0..0.5 enter portal, 0.5..1.0 exit paired portal
uniform vec3 u_enterColor;
uniform vec3 u_enterCore;
uniform vec3 u_exitColor;
uniform vec3 u_exitCore;

float easeInOutCubic(float t) {
  if (t < 0.5) return 4.0 * t * t * t;
  float u = -2.0 * t + 2.0;
  return 1.0 - (u * u * u) * 0.5;
}

float easeOutQuart(float t) {
  float u = 1.0 - t;
  float u2 = u * u;
  return 1.0 - u2 * u2;
}

// Subtle high-frequency plasma shimmer around the crisp Aperture oval perimeter
float rimRipple(float angle, float t) {
  float w1 = sin(angle * 7.0 + t * 8.5) * 0.44;
  float w2 = sin(angle * 13.0 - t * 12.0) * 0.32;
  float w3 = cos(angle * 23.0 + t * 16.0) * 0.24;
  return (w1 + w2 + w3) * 0.0055;
}

// Crisp Aperture cleanroom 3D perspective tunnel inside the portal:
// Entering the Blue portal shows fine architectural light ribs rushing past
// with the paired Orange exit portal glowing softly from the distant vanishing point.
vec3 tunnelInterior(vec2 uv, float t, vec3 enterCol, vec3 exitCol, float blend) {
  float r = length(uv);
  float angle = atan(uv.y, uv.x);

  // Deep cleanroom obsidian slate (#060a12)
  vec3 deep = vec3(0.024, 0.038, 0.068);

  // Perspective z-coordinate rushing smoothly toward viewer
  float depth = 0.56 / (r + 0.11);

  // Razor-thin architectural rings (cleanroom test-chamber light ribs)
  float wave = abs(sin((depth - t * 3.8) * 3.14159));
  float thinRing = smoothstep(0.94, 0.996, wave);
  float softHalo = smoothstep(0.74, 0.99, wave) * 0.16;
  float ringFade = smoothstep(0.03, 0.26, r) * exp(-r * 0.65);

  // Delicate spiral energy filaments (fine, not chunky spokes)
  float s1 = 0.5 + 0.5 * cos(angle * 10.0 - depth * 1.6 - t * 4.4);
  float s2 = s1 * s1;
  float filaments = (s2 * s2 * s2) * smoothstep(0.06, 0.45, r) * exp(-r * 0.8) * 0.18;

  // Color shifts along depth: outer walls carry enterCol, distant vanishing core glows with exitCol
  float coreProximity = exp(-r * 3.8);
  vec3 wallTint = mix(enterCol, exitCol, clamp(blend * 0.85 + coreProximity * 0.55, 0.0, 1.0));

  // Distant paired portal bloom emerging from the center vanishing point
  float exitCore = exp(-r * 5.2) * (0.28 + 0.52 * blend);
  float exitAura = exp(-r * 2.1) * (0.14 + 0.22 * blend);

  vec3 col = deep;
  col += wallTint * ((thinRing * 0.62 + softHalo) * ringFade);
  col += wallTint * filaments;
  col += exitCol * exitAura + mix(exitCol, vec3(1.0), 0.55) * exitCore;
  return col;
}

void main() {
  float minDim = min(u_resolution.x, u_resolution.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / minDim;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float maxRadius = length(vec2(aspect * 0.52, 0.52)) * 1.42;

  if (u_progress < 0.5) {
    // PHASE 1: Enter Portal (classic vertical oval expanding smoothly to engulf viewport)
    float localT = clamp(u_progress * 2.0, 0.0, 1.0);
    float eased = easeInOutCubic(localT);

    float oval = smoothstep(0.0, 0.72, eased);
    vec2 p = vec2(uv.x * mix(1.42, 1.0, oval), uv.y * mix(0.82, 1.0, oval));
    float r = length(p);
    float angle = atan(p.y, p.x);

    float radius = eased * maxRadius;
    float wave = rimRipple(angle, u_time) * smoothstep(0.0, 0.20, localT);
    float d = (r + wave) - radius;

    float inside = 1.0 - smoothstep(-0.012, 0.010, d);

    // Sharp white-hot filament + electric corona + atmospheric outer bloom (zero pow!)
    float presence = smoothstep(0.0, 0.08, localT) * (1.0 - smoothstep(0.86, 1.0, localT));
    float df = d / 0.0095;
    float dc = d / 0.038;
    float db = d / 0.095;
    float filament = exp(-(df * df)) * presence;
    float corona = exp(-(dc * dc)) * presence;
    float outerBloom = exp(-(db * db)) * 0.50 * presence;

    float arc = 0.72 + 0.28 * sin(angle * 4.0 - u_time * 9.5);

    vec3 interior = tunnelInterior(uv, u_time, u_enterColor, u_exitColor, localT * 0.5);
    vec3 rimGlow = u_enterColor * (corona * 1.35 * arc + outerBloom) + u_enterCore * (filament * 1.9);

    vec3 finalCol = clamp(interior * inside + rimGlow, 0.0, 1.0);
    float rimEnergy = max(rimGlow.r, max(rimGlow.g, rimGlow.b));
    float alpha = clamp(max(inside, rimEnergy), 0.0, 1.0);

    gl_FragColor = vec4(finalCol, alpha);
  } else {
    // PHASE 2: Exit Paired Portal (opens cleanly from center in paired opposite color)
    float localT = clamp((u_progress - 0.5) * 2.0, 0.0, 1.0);
    float eased = easeOutQuart(localT);

    float oval = smoothstep(0.0, 0.58, eased);
    vec2 p = vec2(uv.x * mix(1.36, 1.0, oval), uv.y * mix(0.84, 1.0, oval));
    float r = length(p);
    float angle = atan(p.y, p.x);

    float holeRadius = eased * maxRadius * 1.06;
    float wave = rimRipple(angle, u_time + 2.0) * smoothstep(0.0, 0.12, localT) * (1.0 - localT * 0.45);
    float d = (r + wave) - holeRadius;

    // Outside the expanding iris is the receding quantum tunnel (100% solid at localT = 0)
    float veil = mix(1.0, smoothstep(-0.010, 0.014, d), smoothstep(0.0, 0.05, localT));

    float presence = smoothstep(0.0, 0.08, localT) * (1.0 - smoothstep(0.76, 1.0, localT));
    float df = d / 0.0095;
    float dc = d / 0.038;
    float db = d / 0.095;
    float filament = exp(-(df * df)) * presence;
    float corona = exp(-(dc * dc)) * presence;
    float outerBloom = exp(-(db * db)) * 0.50 * presence;
    float arc = 0.72 + 0.28 * sin(angle * 4.0 + u_time * 9.5);

    vec3 interior = tunnelInterior(uv, u_time, u_enterColor, u_exitColor, 0.5 + localT * 0.5);
    vec3 rimGlow = u_exitColor * (corona * 1.35 * arc + outerBloom) + u_exitCore * (filament * 1.9);

    float fadeOut = 1.0 - smoothstep(0.90, 1.0, localT);
    vec3 finalCol = clamp((interior * veil + rimGlow) * fadeOut, 0.0, 1.0);
    float rimEnergy = max(rimGlow.r, max(rimGlow.g, rimGlow.b));
    float alpha = clamp(max(veil, rimEnergy) * fadeOut, 0.0, 1.0);

    gl_FragColor = vec4(finalCol, alpha);
  }
}
`

function initWebGL(canvas: HTMLCanvasElement) {
  const gl =
    canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true }) ||
    canvas.getContext("experimental-webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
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
    uResolution: gl.getUniformLocation(program, "u_resolution"),
    uTime: gl.getUniformLocation(program, "u_time"),
    uProgress: gl.getUniformLocation(program, "u_progress"),
    uEnterColor: gl.getUniformLocation(program, "u_enterColor"),
    uEnterCore: gl.getUniformLocation(program, "u_enterCore"),
    uExitColor: gl.getUniformLocation(program, "u_exitColor"),
    uExitCore: gl.getUniformLocation(program, "u_exitCore"),
    destroy: () => {
      gl.deleteBuffer(buffer)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
      gl.deleteProgram(program)
    },
  }
}

export default function PortalTransition({
  direction,
  onMidpoint,
  onComplete,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [fallbackMode, setFallbackMode] = useState(false)
  const callbacksRef = useRef({ onMidpoint, onComplete })
  callbacksRef.current = { onMidpoint, onComplete }

  useEffect(() => {
    if (!direction) return

    playSound("portal")
    const totalDuration = 860
    let swapped = false

    const canvas = canvasRef.current
    const ctx = canvas ? initWebGL(canvas) : null

    if (!ctx || !canvas) {
      setFallbackMode(true)
      const midTimer = window.setTimeout(() => {
        swapped = true
        callbacksRef.current.onMidpoint()
      }, totalDuration * 0.5)
      const endTimer = window.setTimeout(() => {
        setFallbackMode(false)
        callbacksRef.current.onComplete()
      }, totalDuration)
      return () => {
        clearTimeout(midTimer)
        clearTimeout(endTimer)
      }
    }

    setFallbackMode(false)
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      const w = Math.max(1, Math.floor(window.innerWidth * dpr))
      const h = Math.max(1, Math.floor(window.innerHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.gl.viewport(0, 0, w, h)
    }
    resize()
    window.addEventListener("resize", resize)

    const blue = [0.08, 0.52, 1.0] as const
    const blueCore = [0.82, 0.95, 1.0] as const
    const orange = [1.0, 0.45, 0.08] as const
    const orangeCore = [1.0, 0.92, 0.78] as const

    const enterColor = direction === "to-catalog" ? blue : orange
    const enterCore = direction === "to-catalog" ? blueCore : orangeCore
    const exitColor = direction === "to-catalog" ? orange : blue
    const exitCore = direction === "to-catalog" ? orangeCore : blueCore

    let rafId = 0
    let lastNow: number | null = null
    let elapsed = 0

    const render = (now: number) => {
      if (lastNow === null) {
        lastNow = now
      } else {
        // Clamp per-frame delta so the paired exit portal never skips frames
        // even if mounting the destination route causes a brief main-thread hitch.
        elapsed += Math.min(45, Math.max(0, now - lastNow))
        lastNow = now
      }
      const progress = Math.min(1, elapsed / totalDuration)

      if (!swapped && progress >= 0.5) {
        swapped = true
        callbacksRef.current.onMidpoint()
      }

      ctx.gl.clearColor(0, 0, 0, 0)
      ctx.gl.clear(ctx.gl.COLOR_BUFFER_BIT)
      ctx.gl.uniform2f(ctx.uResolution, canvas.width, canvas.height)
      ctx.gl.uniform1f(ctx.uTime, elapsed * 0.001)
      ctx.gl.uniform1f(ctx.uProgress, progress)
      ctx.gl.uniform3f(ctx.uEnterColor, enterColor[0], enterColor[1], enterColor[2])
      ctx.gl.uniform3f(ctx.uEnterCore, enterCore[0], enterCore[1], enterCore[2])
      ctx.gl.uniform3f(ctx.uExitColor, exitColor[0], exitColor[1], exitColor[2])
      ctx.gl.uniform3f(ctx.uExitCore, exitCore[0], exitCore[1], exitCore[2])
      ctx.gl.drawArrays(ctx.gl.TRIANGLES, 0, 6)

      if (progress < 1) {
        rafId = requestAnimationFrame(render)
      } else {
        callbacksRef.current.onComplete()
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("resize", resize)
      ctx.destroy()
    }
  }, [direction])

  if (!direction) return null

  return (
    <div
      className={`portal-transition is-${direction}${fallbackMode ? " is-fallback" : ""}`}
      role="presentation"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="portal-transition-canvas" />
      {fallbackMode && <div className="portal-transition-ring" />}
    </div>
  )
}
