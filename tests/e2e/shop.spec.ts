import { expect, test } from "@playwright/test"

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`compra y rastreo con movimiento ${reducedMotion}`, async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.emulateMedia({ reducedMotion })
    await page.goto("/catalogo.html")
    const card = page.locator(".catalog-card#ashpd")
    await card.getByRole("button", { name: /Ver ficha completa/ }).click()
    await expect(page.locator(".product-dialog[open]")).toBeVisible()
    await page.getByRole("button", { name: "Cerrar ficha" }).click()
    await expect(page.locator(".product-dialog[open]")).toHaveCount(0)
    await card.getByRole("button", { name: /Agregar al carrito/ }).click()
    await page.getByRole("button", { name: /Abrir carrito/ }).click()
    await page.getByRole("button", { name: "Continuar con la compra" }).click()
    await page.getByLabel("Nombre", { exact: true }).fill("Visitante de prueba")
    await page.getByLabel("Correo electrónico").fill("prueba@example.invalid")
    await page.getByLabel("Método de entrega").selectOption("pickup")
    await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
    await page.getByRole("button", { name: "Confirmar pedido de prueba" }).click()
    await expect(page.getByRole("heading", { name: "Pedido confirmado" })).toBeVisible()
    await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "pickup")
    const skip = page.getByRole("button", { name: "Saltar animación" })
    if (await skip.isVisible()) await skip.click()
    await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true")
    await page.getByRole("button", { name: /Rastrear AP-/ }).click()
    await expect(page.locator(".delivery-flight")).toHaveAttribute("data-status", "normal")
    const guides = [
      ["AP-DEMO-TRN01", "normal"],
      ["AP-DEMO-CAL02", "delayed"],
      ["AP-DEMO-ENT03", "delivered"],
    ] as const
    for (const [folio, status] of guides) {
      await page.getByRole("button", { name: new RegExp(folio) }).click()
      await expect(page.locator(".delivery-flight")).toHaveAttribute("data-status", status)
    }
    if (reducedMotion === "reduce") {
      await expect(page.locator(".flight-plot")).toHaveAttribute("data-flight", "parked")
    }
    await page.getByRole("button", { name: "Ver mis pedidos guardados" }).click()
    await expect(page.locator(".order-orbit[data-method='pickup']")).toBeVisible()
    expect(errors).toEqual([])
  })
}

test("el lanzamiento orbital termina y habilita el rastreo", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.locator(".catalog-card#ashpd").getByRole("button", { name: /Agregar al carrito/ }).click()
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Continuar con la compra" }).click()
  await page.getByLabel("Nombre", { exact: true }).fill("Tripulante de prueba")
  await page.getByLabel("Correo electrónico").fill("orbita@example.invalid")
  await page.getByLabel("Método de entrega").selectOption("standard")
  await page.getByLabel("Calle y número (ficticios)").fill("Calle Prueba 123")
  await page.getByLabel("Ciudad").fill("Ciudad de prueba")
  await page.getByLabel("Código postal").fill("01000")
  await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
  await page.getByRole("button", { name: "Confirmar pedido de prueba" }).click()
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "standard")
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true", { timeout: 10_000 })
  await expect(page.getByRole("button", { name: /Rastrear AP-/ })).toBeVisible()
  await expect(page.locator(".shop-success .launch-final strong")).toHaveCount(1)
})

test("variante onsite (Sector C) completa el lanzamiento y muestra su icono en pedidos", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.locator(".catalog-card#certificacion-camaras").getByRole("button", { name: /Agregar al carrito/ }).click()
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Continuar con la compra" }).click()
  await page.getByLabel("Nombre", { exact: true }).fill("Coordinador Sector C")
  await page.getByLabel("Correo electrónico").fill("sectorc@example.invalid")
  await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
  await page.getByRole("button", { name: "Confirmar pedido de prueba" }).click()
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "onsite")
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true", { timeout: 10_000 })
  await expect(page.locator(".launch-final")).toContainText("SECTOR C")
  await page.getByRole("button", { name: "Ver e imprimir comprobante" }).click()
  await expect(page.locator("dialog[open] .receipt-header .receipt-stamp")).toBeVisible()
  await page.locator("dialog[open]").getByRole("button", { name: "Cerrar" }).click()
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Mis pedidos y rastreo" }).click()
  await expect(page.locator(".order-orbit[data-method='onsite']")).toBeVisible()
})

test("inspección de estación en rastreador y reseteo de viewBox al reproducir vuelo", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Mis pedidos y rastreo" }).click()
  await page.getByRole("button", { name: "Abrir rastreador y guías de ejemplo" }).click()
  await page.getByRole("button", { name: /AP-DEMO-TRN01/ }).click()
  const plot = page.locator(".flight-plot")
  await expect(plot).toHaveAttribute("data-flight", "parked", { timeout: 8_000 })
  await expect(plot).toHaveAttribute("viewBox", "0 0 588 192")
  // Inspect station 1 ("Pedido confirmado") -> viewBox zooms within safe bounds
  await page.locator(".flight-stations button").first().click()
  await expect(plot).toHaveAttribute("data-inspected", "true")
  await expect(page.getByRole("button", { name: "Volver a posición actual" })).toBeVisible()
  // Replay flight -> resets inspected state and restores full viewBox after parking
  await page.getByRole("button", { name: /Reproducir vuelo/ }).click()
  await expect(plot).toHaveAttribute("data-inspected", "false")
  await expect(plot).toHaveAttribute("data-flight", "parked", { timeout: 8_000 })
  await expect(plot).toHaveAttribute("viewBox", "0 0 588 192")
})

test("página principal carga sin errores e interactúa con Portal Gun y Cámara de pruebas", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/index.html")
  await expect(page.getByRole("heading", { name: /La realidad/ })).toBeVisible()
  await page.getByRole("button", { name: "Portal naranja" }).click()
  await expect(page.locator("#inicio")).toHaveClass(/portal-state-orange/)
  // Interact with #portal-gun hotspots
  const carcasa = page.getByRole("button", { name: "Explorar Carcasa" })
  await carcasa.scrollIntoViewIfNeeded()
  await carcasa.click()
  await expect(page.locator(".product-hotspot-info")).toContainText("CARCASA")
  const manipulacion = page.getByRole("button", { name: "Explorar Manipulación" })
  await manipulacion.click()
  await expect(page.locator(".product-hotspot-info")).toContainText("MANIPULACIÓN")
  // Interact with PortalDemo
  const activate = page.getByRole("button", { name: "Activar portales" })
  await activate.scrollIntoViewIfNeeded()
  await activate.click()
  const sendCube = page.getByRole("button", { name: "Enviar cubo" })
  await expect(sendCube).toBeVisible()
  await sendCube.click()
  await expect(page.getByRole("button", { name: "Repetir prueba" })).toBeVisible({ timeout: 5_000 })
  expect(errors).toEqual([])
})

test("la cámara de pruebas cambia de sujeto y completa el envío", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/")
  await page.locator("#tecnologia").scrollIntoViewIfNeeded()
  for (const subject of ["Esfera de Gel Azul", "Torreta Centinela"]) {
    const option = page.getByRole("button", { name: subject })
    await option.click()
    await expect(option).toHaveAttribute("aria-pressed", "true")
    await page.getByRole("button", { name: "Activar portales" }).click()
    await page.getByRole("button", { name: "Enviar cubo" }).click()
    await expect(page.getByRole("button", { name: "Repetir prueba" })).toBeVisible({ timeout: 8_000 })
    await page.getByRole("button", { name: "Reiniciar demostración" }).click()
    await expect(page.getByRole("button", { name: "Activar portales" })).toBeVisible()
  }
  expect(errors).toEqual([])
})

test("el explorador de la Portal Gun gira al arrastrar y la galería navega entre instalaciones", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/")
  await page.locator("#portal-gun").scrollIntoViewIfNeeded()
  const reading = page.locator(".orbit-reading")
  await expect(page.locator("#portal-gun .lab-stage")).toHaveAttribute("data-ready", "true", { timeout: 15_000 })
  const before = await reading.textContent()
  const stage = await page.locator("#portal-gun .product-view").boundingBox()
  if (!stage) throw new Error("no se pudo medir el visor del producto")
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2)
  await page.mouse.down()
  for (let step = 1; step <= 10; step++)
    await page.mouse.move(stage.x + stage.width / 2 + step * 15, stage.y + stage.height / 2)
  await page.mouse.up()
  await expect(reading).not.toHaveText(before ?? "", { timeout: 5_000 })

  // Gallery: open once and walk the three facilities without closing.
  await page.locator("#instalaciones").scrollIntoViewIfNeeded()
  await page.getByRole("button", { name: /Ampliar imagen: Cámaras de pruebas/ }).click()
  const title = page.locator("#dialog-title")
  await expect(title).toHaveText("Cámaras de pruebas")
  await page.getByRole("button", { name: /Siguiente/ }).click()
  await expect(title).toHaveText("Ingeniería en movimiento")
  await page.getByRole("button", { name: /Siguiente/ }).click()
  await expect(title).toHaveText("Ciencia aplicada")
  await page.getByRole("button", { name: /Anterior/ }).click()
  await expect(title).toHaveText("Ingeniería en movimiento")
  await page.getByRole("button", { name: "Cerrar imagen" }).click()
  await expect(page.locator(".image-dialog[open]")).toHaveCount(0)
  expect(errors).toEqual([])
})

test("el rastreador alterna entre vista 2D y vista 3D sin errores", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/catalogo.html")
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Mis pedidos y rastreo" }).click()
  await page.getByRole("button", { name: "Abrir rastreador y guías de ejemplo" }).click()
  await page.getByRole("button", { name: /AP-DEMO-TRN01/ }).click()
  const plot = page.locator(".flight-plot")
  await expect(plot).toHaveAttribute("data-flight", "parked", { timeout: 8_000 })

  await page.getByRole("button", { name: "Vista 3D" }).click()
  await expect(page.locator(".flight-stage-3d canvas")).toBeVisible({ timeout: 15_000 })
  // Station inspection stays wired while the orbital view is on screen.
  await page.locator(".flight-stations button").first().click()
  await expect(page.getByRole("button", { name: "Volver a posición actual" })).toBeVisible()

  await page.getByRole("button", { name: "Vista 2D" }).click()
  await expect(page.locator(".flight-stage-3d")).toHaveCount(0)
  // The 2D plot kept the inspection it was given while the canvas was up, so
  // releasing it must restore the full view exactly as it does on its own.
  await expect(plot).toHaveAttribute("data-inspected", "true")
  await page.getByRole("button", { name: "Volver a posición actual" }).click()
  await expect(plot).toHaveAttribute("data-inspected", "false")
  await expect(plot).toHaveAttribute("viewBox", "0 0 588 192", { timeout: 8_000 })
  expect(errors).toEqual([])
})
