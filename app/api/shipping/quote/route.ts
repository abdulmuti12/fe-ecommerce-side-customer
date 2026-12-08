import { NextRequest, NextResponse } from 'next/server'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'
import { cartItemLimit } from '@/lib/checkout'
import { createDevelopmentShippingFallback, getKiriminajaQuote, ShippingQuoteError } from '@/lib/kiriminaja-shipping.mjs'

const headers = { 'Cache-Control': 'no-store, max-age=0' }
const maxBodyBytes = 4 * 1024

type QuoteItem = { product_id: number; quantity: number }
type QuoteAddress = {
  id: number
  postal_code?: string
  province?: string | null
  province_name?: string | null
  city?: string | null
  city_name?: string | null
  district?: string | null
  district_name?: string | null
  subdistrict_name?: string | null
}

function reply(message: string, status: number, data?: unknown) {
  return NextResponse.json({ success: status < 400, message, ...(data === undefined ? {} : { data }) }, { status, headers })
}

function shippingNotConfigured() {
  const fallback = createDevelopmentShippingFallback({
    nodeEnv: process.env.NODE_ENV,
    allowZeroFallback: process.env.KIRIMINAJA_ALLOW_ZERO_FALLBACK,
  })
  return fallback
    ? reply('Perhitungan ongkir belum dikonfigurasi oleh Shoplite.', 200, fallback)
    : reply('Perhitungan ongkir belum dikonfigurasi oleh Shoplite.', 503)
}

function positiveInteger(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : undefined
}

function parseItems(value: unknown): QuoteItem[] | undefined {
  if (!Array.isArray(value) || !value.length || value.length > cartItemLimit) return
  const items = value.map(item => ({
    product_id: positiveInteger((item as Record<string, unknown>)?.product_id),
    quantity: positiveInteger((item as Record<string, unknown>)?.quantity),
  }))
  if (items.some(item => !item.product_id || !item.quantity) || new Set(items.map(item => item.product_id)).size !== items.length) return
  return items as QuoteItem[]
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(customerSessionCookie)?.value
  if (!token) return reply('Silakan masuk untuk menghitung ongkir.', 401)
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply('Buka checkout langsung di Shoplite.', 403)
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return reply('Gunakan Content-Type application/json.', 415)
  }
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > maxBodyBytes) return reply('Data perhitungan ongkir melebihi batas.', 413)

  const apiKey = process.env.KIRIMINAJA_API_KEY?.trim()
  const originDistrictID = process.env.KIRIMINAJA_ORIGIN_DISTRICT_ID?.trim()

  let body: Record<string, unknown>
  try { body = await request.json() as Record<string, unknown> } catch { return reply('Data perhitungan ongkir tidak valid.', 422) }
  const addressID = positiveInteger(body.address_id)
  const items = parseItems(body.items)
  if (!addressID || !items) return reply('Alamat dan produk untuk perhitungan ongkir tidak valid.', 422)

  try {
    const [addressResponse, ...productResponses] = await Promise.all([
      fetchCustomerApi('get-addresses', {}, token),
      ...items.map(item => fetchCustomerApi(`product/${item.product_id}`)),
    ])
    if (addressResponse.status === 401) return reply('Sesi berakhir. Silakan masuk kembali.', 401)
    if (!addressResponse.ok || productResponses.some(response => !response.ok)) throw new Error('Shoplite API unavailable')

    const { data: addresses } = await addressResponse.json() as { data?: QuoteAddress[] | null }
    const address = addresses?.find(item => item.id === addressID)
    if (!address) return reply('Alamat pengiriman tidak ditemukan.', 404)

    const products = await Promise.all(productResponses.map(async response => {
      const { data } = await response.json() as { data?: { general?: Record<string, unknown> } }
      return data?.general
    }))
    if (products.some((product, index) => !product || product.id !== items[index].product_id)) {
      return reply('Produk untuk perhitungan ongkir tidak ditemukan.', 404)
    }
    const validProducts = products.filter((product): product is Record<string, unknown> => Boolean(product))

    // Validate the authenticated address and catalog items before granting the development-only Rp0 fallback.
    if (!apiKey || !originDistrictID) return shippingNotConfigured()

    const couriers = (process.env.KIRIMINAJA_COURIERS || '').split(',').map(value => value.trim().toLowerCase())
      .filter(value => /^[a-z0-9_-]{2,30}$/.test(value)).slice(0, 30)
    const quote = await getKiriminajaQuote({
      baseURL: process.env.KIRIMINAJA_API_URL || 'https://tdev.kiriminaja.com',
      apiKey,
      originDistrictID,
      originSubdistrictID: process.env.KIRIMINAJA_ORIGIN_SUBDISTRICT_ID,
      defaultWeightGrams: process.env.KIRIMINAJA_DEFAULT_WEIGHT_GRAMS,
      couriers,
      address,
      products: validProducts,
      items,
      signal: AbortSignal.timeout(12_000),
    })
    return reply('Ongkir berhasil dihitung.', 200, quote)
  } catch (error) {
    if (error instanceof ShippingQuoteError) {
      if (error.code === 'CONFIG_MISSING') return shippingNotConfigured()
      if (['DESTINATION_INCOMPLETE', 'DESTINATION_NOT_FOUND', 'PRODUCT_WEIGHT_MISSING', 'NO_SERVICE'].includes(error.code)) {
        return reply(error.message, 422)
      }
      return reply(error.message, 502)
    }
    return reply('Perhitungan ongkir belum dapat diproses.', 502)
  }
}
