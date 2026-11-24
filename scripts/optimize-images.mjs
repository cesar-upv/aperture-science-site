import sharp from "sharp"
import { stat } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const folder = new URL("../src/assets/", import.meta.url)
const sources = new URL("./image-sources/", import.meta.url)
const names = ["test-chamber.jpg", "architecture.jpg", "repulsion.jpg", "companion-cube.png", "atlas.png", "p-body.png"]
let original = 0
let optimized = 0
for (const name of names) {
  const source = new URL(name, sources)
  const output = new URL(name.replace(/\.(jpg|png)$/, ".webp"), folder)
  try { await stat(source) } catch { console.log(`${name}: source absent, skipping`); continue }
  const sourceSize = (await stat(source)).size
  const image = sharp(fileURLToPath(source))
  const { width } = await image.metadata()
  await image.webp({ quality: 82, effort: 6 }).toFile(fileURLToPath(output))
  const outputSize = (await stat(output)).size
  original += sourceSize
  optimized += outputSize
  if (width && width > 900 && name !== "portal-gun.png")
    await sharp(fileURLToPath(source)).resize({ width: 800, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toFile(fileURLToPath(new URL(name.replace(/\.(jpg|png)$/, "-small.webp"), folder)))
  console.log(`${name}: ${sourceSize} → ${outputSize} bytes`)
}
console.log(`Total: ${original} → ${optimized} bytes; saved ${original - optimized} bytes`)
