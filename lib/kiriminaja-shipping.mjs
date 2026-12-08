const maxPackageWeight = 100_000_000
const destinationCache = new Map()
const destinationCacheTTL = 60 * 60 * 1000
const destinationCacheLimit = 500

export class ShippingQuoteError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ShippingQuoteError'
    this.code = code
  }
}

export function createDevelopmentShippingFallback({ nodeEnv, allowZeroFallback } = {}) {
  const environment = String(nodeEnv || '').trim().toLowerCase()
  const setting = String(allowZeroFallback ?? '').trim().toLowerCase()
  if (!['development', 'test'].includes(environment) || ['0', 'false', 'no', 'off'].includes(setting)) return

  return {
    destination: null,
    weight: 0,
    fallback: true,
    fallback_reason: 'SHIPPING_NOT_CONFIGURED',
    options: [{
      key: 'shoplite:development-free:0',
      service: 'shoplite',
      service_name: 'Ongkir sementara',
      service_type: 'MODE PENGEMBANGAN',
      cost: 0,
      etd: '',
      group: 'development',
      cod: false,
      fallback: true,
    }],
  }
}

function positiveInteger(value) {
  const number = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
  return Number.isSafeInteger(number) && number > 0 ? number : undefined
}

function normalize(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\b(kabupaten|kab\.?|kota|kecamatan|kec\.?|kelurahan|desa)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ').trim()
}

export function pickKiriminajaDestination(candidates, address) {
  const expected = [address.subdistrict_name, address.district_name || address.district,
    address.city_name || address.city, address.province_name || address.province, address.postal_code]
    .map(normalize).filter(Boolean)
  const postal = normalize(address.postal_code)
  const district = normalize(address.district_name || address.district)

  const matches = (Array.isArray(candidates) ? candidates : []).map(candidate => {
    const fullAddress = normalize(candidate?.full_address)
    const score = expected.reduce((total, part) => total + (fullAddress.includes(part) ? 1 : 0), 0)
    return { candidate, fullAddress, score }
  }).filter(({ candidate, fullAddress }) => positiveInteger(candidate?.district_id) && positiveInteger(candidate?.subdistrict_id) &&
    (!postal || fullAddress.includes(postal)) && (!district || fullAddress.includes(district)))
    .sort((left, right) => right.score - left.score)

  return matches[0]?.candidate
}

export function calculatePackage(products, items, defaultWeightGrams) {
  const byID = new Map((Array.isArray(products) ? products : []).map(product => [positiveInteger(product?.id), product]))
  let weight = 0
  let itemValue = 0

  for (const item of items) {
    const product = byID.get(positiveInteger(item?.product_id))
    const quantity = positiveInteger(item?.quantity)
    if (!product || !quantity) throw new ShippingQuoteError('INVALID_ITEMS', 'Produk untuk perhitungan ongkir tidak valid.')
    const unitWeight = positiveInteger(product.weight_grams) || positiveInteger(product.weight) || positiveInteger(product.berat) || positiveInteger(defaultWeightGrams)
    if (!unitWeight) throw new ShippingQuoteError('PRODUCT_WEIGHT_MISSING', `Berat produk ${product.name || product.id} belum dikonfigurasi.`)
    const price = Number.isSafeInteger(product.sale_price) && product.sale_price >= 0 ? product.sale_price : product.price
    if (!Number.isSafeInteger(price) || price < 0) throw new ShippingQuoteError('INVALID_ITEMS', 'Harga produk untuk perhitungan ongkir tidak valid.')
    weight += unitWeight * quantity
    itemValue += price * quantity
    if (!Number.isSafeInteger(weight) || weight > maxPackageWeight || !Number.isSafeInteger(itemValue)) {
      throw new ShippingQuoteError('PACKAGE_TOO_LARGE', 'Paket melebihi batas perhitungan ongkir.')
    }
  }

  if (!weight) throw new ShippingQuoteError('INVALID_ITEMS', 'Produk untuk perhitungan ongkir belum tersedia.')
  return { weight, itemValue }
}

export function normalizeShippingOptions(results) {
  const options = []
  const keys = new Set()
  for (const result of Array.isArray(results) ? results : []) {
    const cost = positiveInteger(result?.cost)
    const service = typeof result?.service === 'string' ? result.service.trim().slice(0, 40) : ''
    const serviceType = typeof result?.service_type === 'string' ? result.service_type.trim().slice(0, 60) : ''
    if (!cost || !service || !serviceType) continue
    const key = `${service}:${serviceType}:${cost}`
    if (keys.has(key)) continue
    keys.add(key)
    options.push({
      key,
      service,
      service_name: typeof result.service_name === 'string' ? result.service_name.trim().slice(0, 100) : service.toUpperCase(),
      service_type: serviceType,
      cost,
      etd: typeof result.etd === 'string' || typeof result.etd === 'number' ? String(result.etd).trim().slice(0, 30) : '',
      group: typeof result.group === 'string' ? result.group.trim().slice(0, 40) : '',
      cod: result.cod === true,
    })
  }
  return options.sort((left, right) => left.cost - right.cost || left.service_name.localeCompare(right.service_name))
}

async function kiriminajaRequest(fetchImpl, url, apiKey, init, signal) {
  let response
  try {
    response = await fetchImpl(url, {
      ...init,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}`, ...init.headers },
      cache: 'no-store', redirect: 'error', signal,
    })
  } catch {
    throw new ShippingQuoteError('UPSTREAM_UNAVAILABLE', 'Layanan ongkir KiriminAja belum dapat dijangkau.')
  }
  let result
  try { result = await response.json() } catch { /* handled below */ }
  if (!response.ok || result?.status !== true) {
    throw new ShippingQuoteError('UPSTREAM_REJECTED', response.status === 401 || response.status === 403
      ? 'Kredensial KiriminAja ditolak.' : 'KiriminAja belum dapat menghitung ongkir untuk alamat ini.')
  }
  return result
}

/**
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   baseURL: string,
 *   apiKey: string,
 *   originDistrictID: unknown,
 *   originSubdistrictID?: unknown,
 *   address: Record<string, any>,
 *   products: Array<Record<string, any>>,
 *   items: Array<Record<string, any>>,
 *   defaultWeightGrams?: unknown,
 *   couriers?: string[],
 *   signal?: AbortSignal,
 * }} options
 */
export async function getKiriminajaQuote({ fetchImpl = fetch, baseURL, apiKey, originDistrictID, originSubdistrictID,
  address, products, items, defaultWeightGrams, couriers = [], signal }) {
  const base = String(baseURL || '').replace(/\/+$/, '')
  if (!base || !apiKey || !positiveInteger(originDistrictID)) throw new ShippingQuoteError('CONFIG_MISSING', 'Konfigurasi KiriminAja belum lengkap.')

  const search = [address.subdistrict_name, address.district_name || address.district, address.city_name || address.city,
    address.province_name || address.province, address.postal_code].filter(Boolean).join(', ')
  if (search.trim().length < 3) throw new ShippingQuoteError('DESTINATION_INCOMPLETE', 'Wilayah alamat pengiriman belum lengkap.')
  const cacheKey = `${base}|${normalize(search)}`
  const cached = fetchImpl === fetch ? destinationCache.get(cacheKey) : undefined
  let destination = cached?.expires > Date.now() ? cached.destination : undefined
  if (!destination) {
    const searchURL = `${base}/api/mitra/v6.1/addresses?search=${encodeURIComponent(search)}`
    const addressResult = await kiriminajaRequest(fetchImpl, searchURL, apiKey, { method: 'GET' }, signal)
    destination = pickKiriminajaDestination(addressResult.data, address)
    if (destination && fetchImpl === fetch) {
      if (destinationCache.size >= destinationCacheLimit) destinationCache.delete(destinationCache.keys().next().value)
      destinationCache.set(cacheKey, { destination, expires: Date.now() + destinationCacheTTL })
    }
  }
  if (!destination) throw new ShippingQuoteError('DESTINATION_NOT_FOUND', 'Alamat belum ditemukan dalam cakupan KiriminAja.')

  const packageDetails = calculatePackage(products, items, defaultWeightGrams)
  const payload = {
    origin: positiveInteger(originDistrictID),
    destination: positiveInteger(destination.district_id),
    subdistrict_destination: positiveInteger(destination.subdistrict_id),
    weight: packageDetails.weight,
    item_value: packageDetails.itemValue,
    insurance: 0,
  }
  const originSubdistrict = positiveInteger(originSubdistrictID)
  if (originSubdistrict) payload.subdistrict_origin = originSubdistrict
  if (couriers.length) payload.courier = couriers

  const pricingResult = await kiriminajaRequest(fetchImpl, `${base}/api/mitra/v6.1/shipping_price`, apiKey,
    { method: 'POST', body: JSON.stringify(payload) }, signal)
  const options = normalizeShippingOptions(pricingResult.results)
  if (!options.length) throw new ShippingQuoteError('NO_SERVICE', 'Belum ada layanan pengiriman untuk alamat ini.')
  return {
    destination: {
      district_id: positiveInteger(destination.district_id),
      subdistrict_id: positiveInteger(destination.subdistrict_id),
      full_address: String(destination.full_address || '').slice(0, 300),
    },
    weight: packageDetails.weight,
    options,
  }
}
