import qrcode from "qrcode-generator"

export function trackingUrl(current: string, folio: string) {
  const url = new URL(current)
  url.hash = ""
  url.search = ""
  url.searchParams.set("folio", folio)
  return url.href
}

export function folioFromSearch(search: string) {
  return new URLSearchParams(search).get("folio")?.trim().slice(0, 80) || ""
}

export function qrDrawing(url: string) {
  const code = qrcode(0, "M")
  code.addData(url, "Byte")
  code.make()
  const cells = code.getModuleCount()
  const runs: string[] = []
  // Four blank modules on each edge preserve the quiet zone in print.
  for (let row = 0; row < cells; row++) {
    for (let col = 0; col < cells; col++) {
      if (code.isDark(row, col)) runs.push(`M${col + 4} ${row + 4}h1v1h-1z`)
    }
  }
  return { size: cells + 8, path: runs.join("") }
}
