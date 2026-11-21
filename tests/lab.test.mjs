import test from "node:test"
import assert from "node:assert/strict"
import { trackingUrl, folioFromSearch, qrDrawing } from "../src/utils/tracking-url.ts"
import { playSound, readSoundPreference, setSoundEnabled, unlockSound } from "../src/utils/sound.ts"
import { catalog } from "../src/data/catalog.ts"
import { inspectionPoints } from "../src/data/inspection.ts"

test("el enlace de rastreo conserva la página y solo incluye el folio", () => {
  for (const path of ["index.html", "catalogo.html"]) {
    const base = "https://example.org/aperture/" + path
    const link = new URL(trackingUrl(base + "?origen=privado#atencion", "AP-2026-A1B2C3D4"))
    assert.equal(link.href, base + "?folio=AP-2026-A1B2C3D4")
    assert.equal(folioFromSearch(link.search), "AP-2026-A1B2C3D4")
  }
  assert.equal(folioFromSearch("?folio=%20%20"), "")
  assert.equal(folioFromSearch("?otro=123"), "")
  assert.equal(folioFromSearch("?folio=%20AP-DEMO-TRN01%20"), "AP-DEMO-TRN01")
})

test("la matriz SVG tiene zona blanca y patrones de búsqueda en tres esquinas", () => {
  const { size, path } = qrDrawing("https://example.org/catalogo.html?folio=AP-DEMO-TRN01")
  const cells = new Set([...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map(match => match[1] + "," + match[2]))
  const side = size - 8
  for (const key of cells) assert.ok(key.split(",").every(n => +n >= 4 && +n < size - 4))
  for (const [x, y] of [[4,4], [side - 3,4], [4,side - 3]]) {
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const ring = Math.max(Math.abs(3 - i), Math.abs(3 - j))
      assert.equal(cells.has((x + i) + "," + (y + j)), ring !== 2)
    }
  }
})

test("las señales respetan el silencio, el desbloqueo y la preferencia local", t => {
  let stored, starts = 0, contexts = 0
  const previousAudio = Object.getOwnPropertyDescriptor(globalThis, "AudioContext")
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  class FakeAudio {
    currentTime = 1
    state = "running"
    constructor() { contexts++ }
    createOscillator() {
      return { frequency: {}, connect: gain => gain, start: () => { starts++ }, stop() {}, disconnect() {} }
    }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }
    }
  }
  Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: FakeAudio })
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: () => stored, setItem: (_, value) => { stored = value } } })
  t.after(() => {
    setSoundEnabled(false)
    for (const [key, old] of [["AudioContext", previousAudio], ["localStorage", previousStorage]]) {
      if (old) Object.defineProperty(globalThis, key, old)
      else delete globalThis[key]
    }
  })
  assert.equal(readSoundPreference(), false)
  unlockSound(); playSound("tick")
  assert.equal(contexts, 0)
  setSoundEnabled(true, true)
  assert.equal(readSoundPreference(), true)
  playSound("press")
  assert.equal(starts, 0)
  unlockSound(); unlockSound()
  assert.equal(contexts, 1)
  playSound("tick"); playSound("tick")
  assert.equal(starts, 1)
  playSound("added"); playSound("valid"); playSound("error")
  assert.equal(starts, 8)
  setSoundEnabled(false, true)
  playSound("press")
  assert.equal(starts, 8)
  assert.equal(readSoundPreference(), false)
})

test("cada opción de compra cuenta con tres o cuatro puntos de inspección dentro de la imagen", () => {
  for (const item of catalog) {
    const points = inspectionPoints[item.id]
    assert.ok(points.length >= 3 && points.length <= 4, item.id)
    for (const [x, y, title, detail] of points) {
      assert.ok(x > 0 && y > 0 && x < 100 && y < 100)
      assert.ok(title.length && detail.length)
    }
  }
})
