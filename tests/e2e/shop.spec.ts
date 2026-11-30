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
    await expect(page.getByRole("button", { name: /Inspección técnica/ })).toHaveCount(0)
    await page.getByRole("button", { name: "Cerrar ficha" }).click()
    await expect(page.locator(".product-dialog[open]")).toHaveCount(0)
    await card.getByRole("button", { name: /Agregar al carrito/ }).click()
    await page.getByRole("button", { name: /Abrir carrito/ }).click()
    await page.getByRole("button", { name: "Continuar con la compra" }).click()
    await page.getByLabel("Nombre", { exact: true }).fill("Visitante de prueba")
    await page.getByLabel("Correo electrónico").fill("prueba@example.invalid")
    await page.getByLabel("Método de entrega").selectOption("pickup")
    await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
    await page.getByRole("button", { name: "Confirmar pedido" }).click()
    await expect(page.getByRole("heading", { name: "Pedido confirmado" })).toBeVisible()
    await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "pickup")
    await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true")
    await page.getByRole("button", { name: /Rastrear AP-/ }).click()
    await expect(page.locator(".delivery-flight")).toHaveAttribute("data-status", "normal")
    const guides = [
      ["AP-DEMO-TRN01", "normal"],
      ["AP-DEMO-CAL02", "delayed"],
      ["AP-DEMO-ENT03", "delivered"],
    ] as const
    for (const [folio, status] of guides) {
      await page.getByLabel("Folio de pedido o atención").fill(folio)
      await page.getByRole("button", { name: "Consultar", exact: true }).click()
      await expect(page.locator(".delivery-flight")).toHaveAttribute("data-status", status)
    }
    await page.getByRole("tab", { name: /Mis pedidos/ }).click()
    await expect(page.locator(".order-orbit[data-method='pickup']")).toBeVisible()
    expect(errors).toEqual([])
  })
}

test("el pedido estándar genera folio, comprobante y permite rastrear el mismo folio", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.locator(".catalog-card#ashpd").getByRole("button", { name: /Agregar al carrito/ }).click()
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Continuar con la compra" }).click()
  await page.getByLabel("Nombre", { exact: true }).fill("Tripulante de prueba")
  await page.getByLabel("Correo electrónico").fill("orbita@example.invalid")
  await page.getByLabel("Método de entrega").selectOption("standard")
  await page.getByLabel("Calle y número").fill("Calle Prueba 123")
  await page.getByLabel("Ciudad").fill("Ciudad de prueba")
  await page.getByLabel("Código postal").fill("01000")
  await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
  await page.getByRole("button", { name: "Confirmar pedido" }).click()
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "standard")
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true")
  const folio = (await page.locator(".launch-final strong").textContent())?.trim() ?? ""
  expect(folio).toMatch(/^AP-/)
  await page.getByRole("button", { name: new RegExp(`Copiar folio ${folio}`) }).click()
  await expect(page.locator(".launch-folio-copy")).toHaveAttribute("data-copied", "true")
  await expect(page.locator(".shop-toast")).toHaveCount(1)
  await expect(page.locator(".shop-toast-dialog .shop-toast")).toBeVisible()
  await page.getByRole("button", { name: "Ver e imprimir comprobante" }).click()
  await expect(page.locator("dialog[open] .shop-receipt")).toContainText(folio)
  await page.locator("dialog[open] .shop-close").click()
  await page.getByRole("button", { name: "Mis pedidos" }).click()
  await page.getByRole("button", { name: new RegExp(`Rastrear ${folio}`) }).click()
  await expect(page.locator(".post-tracking-result .post-folio")).toHaveText(folio)
})

test("variante onsite (Sector C) muestra comprobante y su estado en pedidos", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.locator(".catalog-card#certificacion-camaras").getByRole("button", { name: /Agregar al carrito/ }).click()
  await page.getByRole("button", { name: /Abrir carrito/ }).click()
  await page.getByRole("button", { name: "Continuar con la compra" }).click()
  await page.getByLabel("Nombre", { exact: true }).fill("Coordinador Sector C")
  await page.getByLabel("Correo electrónico").fill("sectorc@example.invalid")
  await page.getByRole("checkbox", { name: /He revisado las condiciones/ }).check()
  await page.getByRole("button", { name: "Confirmar pedido" }).click()
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-method", "onsite")
  await expect(page.locator(".launch-stage")).toHaveAttribute("data-finished", "true")
  await expect(page.locator(".launch-final")).toContainText(/Sector C/i)
  await page.getByRole("button", { name: "Ver e imprimir comprobante" }).click()
  await expect(page.locator("dialog[open] .receipt-header .receipt-stamp")).toBeVisible()
  await page.locator("dialog[open] .shop-close").click()
  await page.getByRole("button", { name: "Mis pedidos" }).click()
  await expect(page.locator(".order-orbit[data-method='onsite']")).toBeVisible()
})

test("inspección de estación en rastreador y centrado de vista", async ({ page }) => {
  await page.goto("/catalogo.html")
  await page.getByRole("button", { name: "Mis pedidos" }).click()
  await page.getByRole("tab", { name: "Seguimiento" }).click()
  await page.getByLabel("Folio de pedido o atención").fill("AP-DEMO-TRN01")
  await page.getByRole("button", { name: "Consultar", exact: true }).click()
  const plot = page.locator(".flight-plot")
  await expect(plot).toHaveAttribute("data-flight", "parked")
  await expect(plot).toHaveAttribute("viewBox", "0 0 588 192")
  await page.locator(".flight-stations button").first().click()
  await expect(plot).toHaveAttribute("data-inspected", "true")
  await expect(page.getByRole("button", { name: "Volver a posición actual" })).toBeVisible()
  await page.getByRole("button", { name: "Centrar ruta" }).click()
  await expect(plot).toHaveAttribute("data-inspected", "false")
  await expect(plot).toHaveAttribute("viewBox", "0 0 588 192")
})

test("página principal carga sin calibración inicial e interactúa con Portal Gun y Cámara de pruebas", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/index.html")
  await expect(page.locator(".lab-calibration")).toHaveCount(0)
  await expect(page.getByRole("heading", { name: /La realidad/ })).toBeVisible()
  const carcasa = page.getByRole("button", { name: "Explorar Carcasa" })
  await carcasa.scrollIntoViewIfNeeded()
  await carcasa.click()
  await expect(page.locator(".product-hotspot-info")).toContainText("Carcasa")
  const manipulacion = page.getByRole("button", { name: "Explorar Manipulación" })
  await manipulacion.click()
  await expect(page.locator(".product-hotspot-info")).toContainText("Manipulación")
  const activate = page.getByRole("button", { name: "Activar portales" })
  await activate.scrollIntoViewIfNeeded()
  await expect(page.getByRole("button", { name: "Torreta Centinela" })).toHaveCount(0)
  await activate.click()
  const sendCube = page.getByRole("button", { name: "Enviar cubo" })
  await expect(sendCube).toBeVisible()
  await sendCube.click()
  await expect(page.getByRole("button", { name: "Repetir prueba" })).toBeVisible({ timeout: 5_000 })
  await page.getByRole("button", { name: "Reiniciar demostración" }).click()
  await expect(page.getByRole("button", { name: "Activar portales" })).toBeVisible()
  expect(errors).toEqual([])
})

test("áreas y cultura son interactivas, galería navega y soporte flotante registra folios", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.goto("/")

  await page.locator("#areas").scrollIntoViewIfNeeded()
  await page.getByRole("button", { name: "Siguiente área" }).click()
  await expect(page.locator("#areas [role='tabpanel']")).toContainText("Investigación y Desarrollo")

  await page.locator("#forma-de-trabajar").scrollIntoViewIfNeeded()
  await page.getByRole("button", { name: "Siguiente principio" }).click()
  await expect(page.locator("#forma-de-trabajar [role='tabpanel']")).toContainText("Cómo lideramos")

  await page.locator("#instalaciones").scrollIntoViewIfNeeded()
  await page.getByRole("button", { name: /Ampliar imagen: Cámaras de pruebas/ }).click()
  const dialog = page.locator(".image-dialog[open]")
  const title = dialog.locator("#dialog-title")
  await expect(title).toHaveText("Cámaras de pruebas")
  await dialog.getByRole("button", { name: /Siguiente/ }).click()
  await expect(title).toHaveText("Ingeniería en movimiento")
  await dialog.getByRole("button", { name: "Cerrar imagen" }).click()
  await expect(dialog).toHaveCount(0)

  await page.getByRole("button", { name: "Abrir chat de soporte" }).click()
  await expect(page.locator("#chat-atencion")).toBeVisible()
  await page.getByRole("button", { name: "Ver temas y acciones rápidas" }).click()
  await page.getByRole("button", { name: "¿Cómo compro un producto?" }).click()
  await expect(page.locator(".care-bubble")).toHaveCount(3)
  await page.locator("#care-chat-input").fill("¿Dónde va mi pedido?")
  await page.getByRole("button", { name: "Enviar mensaje" }).click()
  await expect(page.getByRole("button", { name: /Abrir seguimiento de pedidos/ })).toBeVisible()
  await expect(page.locator(".shop-dialog[open]")).toHaveCount(0)
  await page.getByRole("button", { name: "Cerrar chat", exact: true }).click()

  await page.locator("#quejas").scrollIntoViewIfNeeded()
  await page.getByLabel("Nombre completo").fill("Chell Johnson")
  await page.getByLabel("Correo electrónico").fill("chell@aperture.example")
  await page.getByLabel("Cuéntanos qué pasó o qué propones").fill("Sugiero mantener visible la señalización de entrega en el Muelle 4.")
  await page.locator("#fb-consent").check()
  await page.getByRole("button", { name: /Enviar solicitud/ }).click()
  const careFolio = (await page.locator(".care-folio").textContent())?.trim() ?? ""
  expect(careFolio).toMatch(/^QJA-/)
  await page.getByRole("button", { name: "Consultar este folio" }).click()
  await expect(page.locator(".post-ticket-result")).toContainText(careFolio)
  await page.locator("dialog[open] .shop-close").click()
  await page.evaluate(() => {
    ;(window as unknown as Record<string, boolean>).__spaAlive = true
  })
  await page.locator(".nav-catalog-link").click()
  await page.waitForURL(/catalogo\.html/)
  await expect(page.getByRole("heading", { name: /El futuro está en catálogo/ })).toBeVisible()
  expect(
    await page.evaluate(
      () => (window as unknown as Record<string, boolean>).__spaAlive === true,
    ),
  ).toBe(true)
  expect(errors).toEqual([])
})
