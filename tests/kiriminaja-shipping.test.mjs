import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ShippingQuoteError,
  calculatePackage,
  createDevelopmentShippingFallback,
  getKiriminajaQuote,
  normalizeShippingOptions,
  pickKiriminajaDestination,
} from '../lib/kiriminaja-shipping.mjs'

test('defaults to a clearly marked Rp0 option in development when shipping is not configured', () => {
  const quote = createDevelopmentShippingFallback({ nodeEnv: 'development' })
  assert.equal(quote.fallback, true)
  assert.equal(quote.fallback_reason, 'SHIPPING_NOT_CONFIGURED')
  assert.equal(quote.options.length, 1)
  assert.equal(quote.options[0].cost, 0)
  assert.equal(quote.options[0].fallback, true)
})

test('allows the development Rp0 fallback to be explicitly disabled', () => {
  assert.equal(createDevelopmentShippingFallback({ nodeEnv: 'development', allowZeroFallback: 'false' }), undefined)
  assert.equal(createDevelopmentShippingFallback({ nodeEnv: 'test', allowZeroFallback: 'off' }), undefined)
})

test('never enables the Rp0 fallback in production, even when explicitly requested', () => {
  assert.equal(createDevelopmentShippingFallback({ nodeEnv: 'production', allowZeroFallback: 'true' }), undefined)
  assert.equal(createDevelopmentShippingFallback({ nodeEnv: undefined, allowZeroFallback: 'true' }), undefined)
})

const address = {
  subdistrict_name: 'Pasteur',
  district_name: 'Sukajadi',
  city_name: 'Kota Bandung',
  province_name: 'Jawa Barat',
  postal_code: '40161',
}

const destination = {
  province_id: 9,
  city_id: 23,
  district_id: 5507,
  subdistrict_id: 65005,
  full_address: 'Pasteur, Sukajadi, Kota Bandung, Jawa Barat, 40161',
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

test('maps an Emsifa-style saved address to the exact KiriminAja destination', () => {
  const selected = pickKiriminajaDestination([
    { ...destination, district_id: 1, subdistrict_id: 2, full_address: 'Pasteur, Sukajadi, Pekanbaru, Riau, 28122' },
    destination,
  ], address)
  assert.deepEqual(selected, destination)
})

test('calculates package weight and item value from trusted catalog products', () => {
  const result = calculatePackage([
    { id: 10, name: 'Kursi', weight_grams: 2500, price: 120000, sale_price: 100000 },
    { id: 20, name: 'Lampu', price: 50000, sale_price: 50000 },
  ], [{ product_id: 10, quantity: 2 }, { product_id: 20, quantity: 3 }], 750)
  assert.deepEqual(result, { weight: 7250, itemValue: 350000 })
})

test('rejects a product without weight instead of silently guessing', () => {
  assert.throws(() => calculatePackage([{ id: 10, name: 'Kursi', price: 120000 }], [{ product_id: 10, quantity: 1 }]),
    error => error instanceof ShippingQuoteError && error.code === 'PRODUCT_WEIGHT_MISSING')
})

test('calls KiriminAja address and pricing APIs with Bearer auth and returns sorted safe options', async () => {
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, init })
    if (String(url).includes('/addresses?')) return jsonResponse({ status: true, data: [destination] })
    return jsonResponse({ status: true, results: [
      { service: 'jne', service_name: 'JNE REG', service_type: 'REG23', cost: '12000', etd: '2-3', group: 'regular', cod: true },
      { service: 'sicepat', service_name: 'SiCepat HALU', service_type: 'HALU', cost: '9000', etd: '3-4', group: 'regular', cod: false },
      { service: 'broken', service_name: 'Invalid', service_type: '', cost: '0' },
    ] })
  }

  const quote = await getKiriminajaQuote({
    fetchImpl,
    baseURL: 'https://tdev.kiriminaja.com/',
    apiKey: 'sandbox-secret',
    originDistrictID: '5783',
    originSubdistrictID: '31532',
    defaultWeightGrams: '1000',
    couriers: ['jne', 'sicepat'],
    address,
    products: [{ id: 10, name: 'Kursi', price: 120000, sale_price: 100000 }],
    items: [{ product_id: 10, quantity: 2 }],
  })

  assert.equal(calls.length, 2)
  assert.match(calls[0].url, /\/api\/mitra\/v6\.1\/addresses\?search=/)
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sandbox-secret')
  assert.equal(calls[1].url, 'https://tdev.kiriminaja.com/api/mitra/v6.1/shipping_price')
  assert.deepEqual(JSON.parse(calls[1].init.body), {
    origin: 5783,
    destination: 5507,
    subdistrict_destination: 65005,
    weight: 2000,
    item_value: 200000,
    insurance: 0,
    subdistrict_origin: 31532,
    courier: ['jne', 'sicepat'],
  })
  assert.equal(quote.weight, 2000)
  assert.deepEqual(quote.options.map(option => [option.service, option.cost]), [['sicepat', 9000], ['jne', 12000]])
})

test('normalizes duplicate and malformed KiriminAja services', () => {
  const options = normalizeShippingOptions([
    { service: 'jne', service_name: 'JNE REG', service_type: 'REG', cost: '12000' },
    { service: 'jne', service_name: 'JNE REG', service_type: 'REG', cost: '12000' },
    { service: '', service_type: 'BAD', cost: '9000' },
    { service: 'bad', service_type: 'BAD', cost: '-1' },
  ])
  assert.equal(options.length, 1)
  assert.equal(options[0].key, 'jne:REG:12000')
})

test('does not call pricing when the destination is ambiguous or absent', async () => {
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    return jsonResponse({ status: true, data: [{ ...destination, full_address: 'Pasteur, Sukajadi, Pekanbaru, Riau, 28122' }] })
  }
  await assert.rejects(() => getKiriminajaQuote({
    fetchImpl, baseURL: 'https://tdev.kiriminaja.com', apiKey: 'secret', originDistrictID: 5783,
    defaultWeightGrams: 1000, address, products: [{ id: 10, price: 1000 }], items: [{ product_id: 10, quantity: 1 }],
  }), error => error instanceof ShippingQuoteError && error.code === 'DESTINATION_NOT_FOUND')
  assert.equal(calls, 1)
})
