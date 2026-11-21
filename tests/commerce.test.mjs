import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/data/catalog.ts'
import { matchesCatalogSearch } from '../src/data/catalog-search.ts'
import { calculateTotals, createOrder, emptyShop, MAX_QUANTITY, parseShop, sanitizeCart, setQuantity, shippingMethods, validateCustomer } from '../src/store/commerce.ts'
import { addBusinessDays, deliverySteps, demoGuides, findTracking, trackingForOrder } from '../src/data/order-tracking.ts'

const line = (productId, quantity = 1) => ({ productId, quantity })
const customer = { name: 'Cliente de prueba', email: 'prueba@example.com', address: 'Calle de prueba 123', city: 'Ciudad de prueba', postalCode: '01234' }

test('La búsqueda ignora acentos y combina nombre, categoría y código', () => {
  assert.ok(matchesCatalogSearch(catalog[0], 'PORTATIL cuantico'))
  assert.ok(matchesCatalogSearch(catalog[0], 'ashpd'))
  assert.ok(matchesCatalogSearch(catalog[0], '  '))
  assert.equal(matchesCatalogSearch(catalog[0], 'gel'), false)
})

test('El carrito descarta datos inválidos, combina duplicados y limita cantidades', () => {
  assert.deepEqual(sanitizeCart([line('ashpd', 2), line('ashpd', 3), line('inexistente'), line('gel-repulsion', -1), line('gel-propulsion', 1.5), null]), [line('ashpd', 5)])
  assert.deepEqual(sanitizeCart([line('ashpd', 999)]), [line('ashpd', MAX_QUANTITY)])
  let cart = setQuantity([], 'ashpd', 1)
  cart = setQuantity(cart, 'ashpd', 2)
  assert.deepEqual(cart, [line('ashpd', 2)])
  assert.deepEqual(setQuantity(cart, 'ashpd', 0), [])
  assert.deepEqual(setQuantity(cart, 'ashpd', NaN), cart)
  assert.deepEqual(setQuantity(cart, 'desconocido', 1), cart)
})

test('Los cupones usan el precio vigente y redondean a centavos', () => {
  const cart = [line('torreta-centinela')]
  assert.deepEqual(calculateTotals(cart, ' aperture10 '), { subtotal: 89999, discount: 8999.90, shipping: 399, total: 81398.10, coupon: 'APERTURE10' })
  assert.equal(calculateTotals(cart, 'CAKE20').discount, 17999.80)
  assert.equal(calculateTotals(cart, 'GLADOS15').discount, 13499.85)
  assert.equal(calculateTotals(cart, 'FALSO').discount, 0)
  assert.equal(calculateTotals(cart, '__proto__').coupon, '')
  assert.equal(calculateTotals([line('ashpd')], 'CAKE20').subtotal, 150000)
  assert.deepEqual(calculateTotals([]), { subtotal: 0, discount: 0, shipping: 0, total: 0, coupon: '' })
})

test('Entrega coherente con umbral, cupón, paquete premium y servicios', () => {
  const cart = [line('gel-repulsion', 5), line('gel-propulsion')]
  assert.equal(calculateTotals(cart).shipping, 0)
  assert.equal(calculateTotals(cart, 'CAKE20').shipping, 399)
  assert.equal(calculateTotals(cart, '', 'express').shipping, 799)
  assert.equal(calculateTotals(cart, '', 'pickup').shipping, 0)
  assert.equal(calculateTotals([line('paquete-desplazamiento-seguro')], 'CAKE20', 'express').shipping, 0)
  assert.deepEqual(shippingMethods([line('certificacion-camaras')]), ['onsite'])
  assert.equal(calculateTotals([line('certificacion-camaras')]).shipping, 0)
  assert.deepEqual(shippingMethods([line('ashpd')]), ['standard', 'express', 'pickup'])
  assert.deepEqual(shippingMethods([line('ashpd'), line('botas-caida-libre')]), ['standard', 'express'])
  assert.deepEqual(shippingMethods([line('ashpd'), line('certificacion-camaras')]), ['standard', 'express', 'pickup'])
})

test('Checkout valida contacto, dirección y código postal según la entrega', () => {
  assert.deepEqual(validateCustomer(customer, 'standard'), {})
  assert.ok(validateCustomer({ ...customer, postalCode: '1234' }, 'express').postalCode)
  assert.ok(validateCustomer({ ...customer, email: 'a@b' }, 'pickup').email)
  assert.deepEqual(validateCustomer({ ...customer, address: '', city: '', postalCode: '' }, 'pickup'), {})
  assert.throws(() => createOrder([], '', customer, 'standard', 'test-card', 'AP-2026-ABC'), /vacío/)
  assert.throws(() => createOrder([line('botas-caida-libre')], '', customer, 'pickup', 'test-card', 'AP-2026-ABC'), /entrega/)
  assert.throws(() => createOrder([line('ashpd')], '', customer, 'standard', 'real-card', 'AP-2026-ABC'), /prueba/)
})

test('El pedido conserva precios y condiciones, y puede recuperarse tras recargar', () => {
  const cart = [line('ashpd', 2), line('gel-repulsion')]
  const order = createOrder(cart, 'CAKE20', customer, 'express', 'transfer', 'AP-2026-ABCD1234', new Date('2026-11-19T12:00:00Z'))
  assert.equal(order.lines[0].price, 150000)
  assert.equal(order.lines[0].conditions, catalog[0].conditions)
  assert.equal(order.lines[0].delivery, catalog[0].delivery)
  assert.deepEqual(order.totals, calculateTotals(cart, 'CAKE20', 'express'))
  const state = { ...emptyShop(), orders: [order] }
  assert.deepEqual(parseShop(JSON.stringify(state)), state)
  assert.deepEqual(parseShop(JSON.stringify({ ...state, cart: [line('ashpd', 2)], coupon: 'cake20' })).cart, [line('ashpd', 2)])
  assert.equal(parseShop(JSON.stringify({ ...state, coupon: 'cake20' })).coupon, 'CAKE20')
})

test('El almacenamiento incompleto o dañado se recupera sin romper las páginas', () => {
  for (const raw of [null, '', '{bad', '{}', 'null', JSON.stringify({ version: 2 })]) assert.deepEqual(parseShop(raw), emptyShop())
  const restored = parseShop(JSON.stringify({ version: 1, cart: [line('ashpd'), line('retirado')], coupon: '__proto__', orders: [{ id: 'roto' }, null] }))
  assert.deepEqual(restored, { ...emptyShop(), cart: [line('ashpd')] })
})

test('Rastreo reconoce compras recuperadas de aperture.shop.v1 sin alterar el pedido', () => {
  const now = new Date(2026, 10, 19, 10)
  const order = createOrder([line('ashpd')], 'APERTURE10', customer, 'standard', 'test-card', 'AP-2026-TRACK01', now)
  const saved = JSON.stringify({ ...emptyShop(), cart: [line('gel-repulsion')], coupon: 'CAKE20', orders: [order] })
  const restored = parseShop(saved)
  const result = findTracking('  ap-2026-track01 ', restored.orders, now)
  assert.equal(result.folio, order.id)
  assert.equal(result.source, 'local')
  assert.equal(result.currentStep, 0)
  assert.deepEqual(result.steps, deliverySteps)
  assert.equal(result.events.length, 1)
  assert.deepEqual(JSON.parse(JSON.stringify(restored)), JSON.parse(saved))
  assert.equal(findTracking('AP-INEXISTENTE', restored.orders, now), null)
})

test('Rastreador ofrece tres guías con tránsito, retraso y entrega completa', () => {
  const now = new Date(2026, 10, 19, 12)
  assert.equal(new Set(demoGuides.map(guide => guide.folio)).size, 3)
  const [transit, delayed, delivered] = demoGuides.map(guide => findTracking(guide.folio.toLowerCase(), [], now))
  assert.equal(transit.currentStep, 2)
  assert.equal(transit.steps[2], 'En tránsito')
  assert.equal(delayed.currentStep, 1)
  assert.equal(delayed.status, 'delayed')
  assert.match(delayed.events.at(-1).detail, /recalibra/)
  assert.ok(Date.parse(delayed.estimatedAt) > Date.parse(transit.estimatedAt))
  assert.equal(delivered.currentStep, 4)
  assert.equal(delivered.status, 'delivered')
  assert.equal(delivered.events.at(-1).at, delivered.estimatedAt)
  for (const result of [transit, delayed, delivered]) {
    assert.equal(result.steps.length, 5)
    assert.ok(result.events.every(event => Date.parse(event.at) <= +now))
    assert.match(result.notice, /simulad/)
  }
})

test('Etapas y fecha estimada son estables y omiten fines de semana', () => {
  const friday = new Date(2026, 10, 20, 10)
  const monday = addBusinessDays(friday, 1)
  assert.equal(monday.getDay(), 1)
  assert.equal(monday.getDate(), 23)
  assert.equal(friday.getDate(), 20, 'No debe mutar la fecha original')
  const order = createOrder([line('ashpd')], '', customer, 'standard', 'test-card', 'AP-2026-TRACK02', friday)
  const expected = [0, 1, 2, 3, 4]
  for (const step of expected) {
    const time = addBusinessDays(friday, step)
    const result = trackingForOrder(order, time)
    assert.equal(result.currentStep, step)
    assert.equal(result.events.length, step + 1)
    assert.equal(result.estimatedAt, addBusinessDays(friday, 4).toISOString())
    assert.deepEqual(trackingForOrder(order, time), result)
  }
  assert.equal(trackingForOrder(order, addBusinessDays(friday, 8)).status, 'delivered')
})

test('Express, recolección y servicios muestran un seguimiento acorde con su modalidad', () => {
  const start = new Date(2026, 10, 19, 10)
  const express = createOrder([line('ashpd')], '', customer, 'express', 'transfer', 'AP-2026-EXP01', start)
  assert.equal(trackingForOrder(express, new Date(+start + 2 * 3600000)).currentStep, 2)
  assert.equal(trackingForOrder(express, addBusinessDays(start, 2)).status, 'delivered')
  const pickup = createOrder([line('ashpd')], '', customer, 'pickup', 'transfer', 'AP-2026-PICK01', start)
  const pickResult = trackingForOrder(pickup, addBusinessDays(start, 2))
  assert.equal(pickResult.steps[2], 'Listo para recolección')
  assert.doesNotMatch(pickResult.events[2].detail, /transporte/)
  const service = createOrder([line('certificacion-camaras')], '', customer, 'onsite', 'corporate', 'AP-2026-SRV01', start)
  const serviceResult = trackingForOrder(service, addBusinessDays(start, 4))
  assert.equal(serviceResult.steps[4], 'Servicio completado')
  assert.match(serviceResult.events[2].detail, /traslado regional/)
})
