import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contactEmail } from '../src/data/catalog.ts'
import { channels, chatTopics, followUpSteps, emptyRequest, validateRequest, createFolio, requestMailto } from '../src/data/customer-care.ts'
import { CARE_STORAGE_KEY, demoTickets, findCareTicket, makeCareTicket, parseCareTickets, saveCareTicket, ticketProgress } from '../src/data/care-tickets.ts'
import { facilityLocations, findFacilityLocation } from '../src/data/facility-locations.ts'
import { careActionReply, careQuickActions, cheapestProducts } from '../src/data/care-actions.ts'
import { catalog, formatPrice } from '../src/data/catalog.ts'
import { FREE_SHIPPING_FROM, SHIPPING_RATES, calculateTotals, couponRates } from '../src/store/commerce.ts'
import { findStorePolicy, storePolicies } from '../src/data/store-policies.ts'

const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
const valid = { ...emptyRequest, type: 'reclamacion', name: 'Doug Rattmann', email: 'doug@cliente.example', product: 'Torreta Centinela Doméstica', message: 'La torreta llegó con el sensor óptico desalineado.', consent: true }

test('Estamos para ayudarte: correo, chat y atención presencial', () => {
  assert.deepEqual(channels.map(channel => channel.id), ['correo', 'chat', 'presencial'])
  assert.equal(channels[0].detail, contactEmail)
  assert.ok(chatTopics.length >= 5)
  assert.equal(new Set(chatTopics.map(topic => topic.id)).size, chatTopics.length)
  for (const topic of chatTopics) assert.ok(topic.question.trim() && topic.answer.trim())
})

test('Los enlaces del chat y los canales apuntan a destinos existentes', () => {
  const pages = { '': read('components/CustomerCare.tsx') + read('components/CareChat.tsx'), './catalogo.html': read('catalogo.tsx') }
  const links = [...chatTopics.map(topic => topic.link), ...channels.map(channel => channel.action)].filter(Boolean)
  for (const { href } of links) {
    if (href.startsWith('mailto:')) { assert.ok(href.startsWith(`mailto:${contactEmail}`)); continue }
    const [page, hash] = href.split('#')
    assert.ok(page in pages, `Página desconocida: ${href}`)
    if (hash) assert.ok(pages[page].includes(`id="${hash}"`), `Ancla inexistente: ${href}`)
  }
})

test('El formulario de quejas valida los datos obligatorios', () => {
  assert.deepEqual(Object.keys(validateRequest(emptyRequest)).sort(), ['consent', 'email', 'message', 'name'])
  assert.deepEqual(validateRequest(valid), {})
  for (const email of ['doug', 'doug@cliente', 'doug @cliente.example']) assert.ok(validateRequest({ ...valid, email }).email, email)
  assert.ok(validateRequest({ ...valid, message: 'Muy corto.' }).message)
})

test('Cada solicitud recibe folio y se envía con sus datos por correo', () => {
  assert.equal(createFolio('queja', new Date(2026, 9, 30), 42), 'QJA-261030-0042')
  assert.equal(createFolio('sugerencia', new Date(2027, 0, 5), 12345), 'SUG-270105-2345')
  const href = requestMailto(valid, 'REC-261030-0042')
  assert.ok(href.startsWith(`mailto:${contactEmail}?subject=`))
  const body = decodeURIComponent(href.split('&body=')[1])
  for (const text of ['Folio: REC-261030-0042', 'Tipo: Reclamación', 'Doug Rattmann', 'Número de pedido: No aplica', valid.message]) assert.ok(body.includes(text), text)
  assert.equal(followUpSteps.length, 4)
})

test('Los textos públicos de Unidad 2 mantienen la voz de la empresa', () => {
  const files = ['components/CustomerCare.tsx', 'components/CareChat.tsx', 'components/FeedbackForm.tsx', 'components/CatalogOffers.tsx', 'components/ProductCard.tsx', 'components/ProductDialog.tsx', 'catalogo.tsx', 'data/catalog.ts', 'data/customer-care.ts']
  for (const file of files) assert.doesNotMatch(read(file), /acad[eé]mic|\btareas?\b|\bunidad \d|demostraci[oó]n|profesor|alumno/i, file)
  // Las promociones se anuncian hasta agotar existencias, sin fechas explícitas.
  for (const file of files) assert.doesNotMatch(read(file), /\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b|\b20\d\d\b/i, file)
})

test('Los folios de atención persisten y se recuperan sin guardar nombre ni correo', () => {
  const data = new Map([['aperture.shop.v1', '{"version":1,"cart":[]}']])
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
  const now = new Date(2026, 10, 19, 10)
  const ticket = saveCareTicket(valid, storage, now, 42)
  assert.equal(ticket.folio, 'REC-261119-0042')
  assert.equal(data.get('aperture.shop.v1'), '{"version":1,"cart":[]}')
  const recovered = parseCareTickets(data.get(CARE_STORAGE_KEY))
  assert.deepEqual(recovered, [ticket])
  const result = findCareTicket(` ${ticket.folio.toLowerCase()} `, recovered, now)
  assert.equal(result.status, 'Recibido')
  assert.equal(result.source, 'local')
  assert.equal(result.message, valid.message)
  assert.doesNotMatch(data.get(CARE_STORAGE_KEY), /Doug Rattmann|doug@cliente/)
})

test('Generación evita colisiones y solo guarda solicitudes válidas', () => {
  const now = new Date(2026, 10, 19, 10)
  const first = makeCareTicket(valid, [], now, 9999)
  const second = makeCareTicket(valid, [first], now, 9999)
  assert.notEqual(first.folio, second.folio)
  assert.equal(second.folio, 'REC-261119-0000')
  assert.throws(() => makeCareTicket({ ...valid, consent: false }, [], now), /autorización/)
  assert.throws(() => makeCareTicket({ ...valid, message: 'corto' }, [], now), /solicitud/)
  const failure = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') } }
  assert.throws(() => saveCareTicket(valid, failure, now, 42), /QuotaExceededError/)
})

test('Seguimiento de atención recorre Recibido, En revisión y Atendido de forma determinista', () => {
  const start = new Date(2026, 10, 19, 10)
  const ticket = makeCareTicket(valid, [], start, 42)
  assert.equal(ticketProgress(ticket, start).status, 'Recibido')
  assert.equal(ticketProgress(ticket, new Date(+start + 86400000)).status, 'En revisión')
  assert.equal(ticketProgress(ticket, new Date(+start + 3 * 86400000)).status, 'Atendido')
  assert.equal(ticketProgress(ticket, new Date(+start - 86400000)).status, 'Recibido')
  assert.ok(ticketProgress(ticket, start).response.length > 20)
  const suggestion = { ...ticket, type: 'sugerencia' }
  assert.match(ticketProgress(suggestion, new Date(+start + 4 * 86400000)).response, /propuesta/)
  assert.equal(findCareTicket('FOLIO-DESCONOCIDO', [ticket], start), null)
})

test('Dos folios demo muestran revisión y respuesta de cierre sin contaminar el registro local', () => {
  const now = new Date(2026, 10, 19, 12)
  const tickets = []
  assert.equal(demoTickets.length, 2)
  const results = demoTickets.map(demo => findCareTicket(demo.folio, tickets, now))
  assert.deepEqual(results.map(result => result.status), ['En revisión', 'Atendido'])
  assert.ok(results.every(result => result.source === 'demo' && result.response))
  assert.deepEqual(tickets, [])
})

test('Registro dañado descarta entradas inválidas y folios duplicados', () => {
  const ticket = makeCareTicket(valid, [], new Date(2026, 10, 19), 42)
  for (const raw of [null, 'bad', '{}', '{"version":2,"tickets":[]}']) assert.deepEqual(parseCareTickets(raw), [])
  const data = { version: 1, tickets: [null, {}, { ...ticket, type: 'inventado' }, { ...ticket, createdAt: 'invalid' }, { ...ticket, folio: 'QJA-261119-0042' }, ticket, ticket] }
  assert.deepEqual(parseCareTickets(JSON.stringify(data)), [ticket])
})

test('Mapa ofrece recepción, despacho y laboratorio con referencias e instrucciones ficticias', () => {
  assert.equal(new Set(facilityLocations.map(location => location.id)).size, 3)
  for (const location of facilityLocations) {
    assert.ok(location.hours && location.instructions.length > 30)
    assert.match(location.reference, /ficticia/)
    assert.deepEqual(findFacilityLocation(location.id), location)
    for (const point of [location.surface, location.floor]) assert.ok(point.every(coordinate => coordinate > 0 && coordinate < 100))
  }
  assert.match(findFacilityLocation('recepcion').instructions, /folio/)
  assert.match(findFacilityLocation('despacho').instructions, /Muelle 4/)
  assert.equal(findFacilityLocation('inexistente'), null)
})

test('Acciones programadas del chat abren rastreo y mapa y conservan los temas existentes', () => {
  assert.equal(careQuickActions.length, 4)
  assert.equal(new Set(careQuickActions.map(action => action.id)).size, 4)
  assert.equal(careActionReply('tracking').panel, 'tracking')
  assert.equal(careActionReply('map').panel, 'map')
  assert.equal(careActionReply('inexistente'), null)
  assert.ok(chatTopics.some(topic => topic.id === 'comprar'))
  assert.ok(chatTopics.some(topic => topic.id === 'asesor'))
})

test('Las recomendaciones económicas usan precios actuales sin mutar el catálogo', () => {
  const before = JSON.stringify(catalog)
  const recommended = careActionReply('budget').products
  assert.equal(recommended.length, 3)
  assert.equal(new Set(recommended.map(item => item.id)).size, 3)
  assert.deepEqual(recommended.map(item => item.price), catalog.map(item => item.price).sort((a, b) => a - b).slice(0, 3))
  assert.ok(recommended.every(item => catalog.some(original => original.id === item.id && original.price === item.price)))
  assert.equal(JSON.stringify(catalog), before)
  assert.deepEqual(cheapestProducts([], 3), [])
  assert.deepEqual(cheapestProducts(catalog, 0), [])
})

test('La recompensa GLaDOS coincide con el cupón y el descuento centralizado', () => {
  const reply = careActionReply('glados')
  assert.match(reply.text, /GLADOS15/)
  assert.ok(reply.text.includes(`${couponRates.GLADOS15}%`))
  const totals = calculateTotals([{ productId: 'ashpd', quantity: 1 }], 'GLADOS15')
  assert.equal(totals.discount, 150000 * couponRates.GLADOS15 / 100)
  assert.match(reply.text, /un cupón por compra/)
})

test('Políticas ficticias usan las tarifas de compra y explican el almacenamiento local', () => {
  assert.deepEqual(storePolicies.map(policy => policy.id), ['shipping', 'returns', 'privacy'])
  const shipping = findStorePolicy('shipping').paragraphs.join(' ')
  for (const value of [SHIPPING_RATES.standard, SHIPPING_RATES.express, FREE_SHIPPING_FROM]) assert.ok(shipping.includes(formatPrice(value)))
  assert.match(findStorePolicy('returns').paragraphs.join(' '), /ficha de cada producto/)
  const privacy = findStorePolicy('privacy').paragraphs.join(' ')
  for (const text of ['aperture.shop.v1', 'aperture.care.v1', 'opcional', 'datos ficticios']) assert.ok(privacy.includes(text))
  assert.equal(findStorePolicy('desconocida'), null)
})

test('Registrar una solicitud no abre correo ni ventanas externas de forma automática', () => {
  const source = read('components/FeedbackForm.tsx')
  assert.doesNotMatch(source, /window\.(?:location|open)|document\.location|location\.(?:assign|replace)/)
  assert.match(source, /href=\{sent\.href\}/, 'Debe conservar el enlace opcional al borrador')
  assert.match(source, /Preparar correo \(opcional\)/)
  assert.match(source, /const ticket = save\(request\)/)
})
