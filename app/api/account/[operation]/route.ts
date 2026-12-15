import { NextRequest, NextResponse } from 'next/server'
import { checkoutRequestID, type CheckoutReceipt } from '@/lib/checkout'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'
import { checkoutReceiptSummary } from '@/lib/checkout-transaction.mjs'

type Context = { params: Promise<{ operation: string }> }

const addressFields = ['recipient_name', 'phone', 'address_line', 'address_detail', 'postal_code', 'is_default',
  'province_id', 'province_name', 'city_id', 'city_name', 'district_id', 'district_name', 'subdistrict_id', 'subdistrict_name']
const postFields = new Map([
  ['get-city', ['prov_id']],
  ['get-districts', ['city_id']],
  ['get-subdistrict', ['dis_id']],
  ['get-postal-code', ['prov_id', 'city_id', 'dis_id', 'subdis_id']],
  ['create-address', addressFields],
  ['update-address', ['id', ...addressFields]],
  ['delete-address', ['id']],
  ['cancel-order', ['request_id']],
])

function reply(data: unknown, status: number) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function failure(message: string, status: number) {
  return reply({ success: false, message }, status)
}

export async function GET(request: NextRequest, { params }: Context) {
  const { operation } = await params
  const token = request.cookies.get(customerSessionCookie)?.value
  if (!token) return failure('Silakan masuk kembali.', 401)
  try {
    if (operation === 'get-province') {
      const response = await fetchCustomerApi(operation, {}, token)
      return reply(await response.json(), response.status)
    }
    if (operation !== 'receipt') return failure('Halaman tidak tersedia.', 404)
    const id = request.nextUrl.searchParams.get('id')
    if (!id || !checkoutRequestID.test(id)) return failure('Pesanan tidak ditemukan.', 404)
    const response = await fetchCustomerApi(`checkout/${id}`, {}, token)
    if (!response.ok) return failure('Pesanan belum dapat dimuat.', response.status)
    const { data } = await response.json() as { data: CheckoutReceipt }
    return reply({ success: true, data: checkoutReceiptSummary(data) }, 200)
  } catch {
    return failure('Layanan akun belum dapat dijangkau.', 502)
  }
}

export async function POST(request: NextRequest, { params }: Context) {
  const { operation } = await params
  const fields = postFields.get(operation)
  if (!fields) return failure('Halaman tidak tersedia.', 404)
  const token = request.cookies.get(customerSessionCookie)?.value
  if (!token) return failure('Silakan masuk kembali.', 401)
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite === 'cross-site' || fetchSite === 'same-site') return failure('Buka halaman akun langsung di Shoplite.', 403)
  const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (mediaType !== 'application/json') return failure('Gunakan Content-Type application/json.', 415)
  if (!request.body) return failure('Data wajib diisi.', 422)

  let data: Record<string, unknown>
  try {
    const reader = request.body.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    let text = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > 16 * 1024) {
        await reader.cancel().catch(() => {})
        return failure('Data akun melebihi batas.', 413)
      }
      text += decoder.decode(value, { stream: true })
    }
    data = JSON.parse(text + decoder.decode())
    if (!data || typeof data !== 'object' || Array.isArray(data)) return failure('Data akun tidak valid.', 422)
  } catch {
    return failure('Data akun tidak valid.', 422)
  }

  const body = Object.fromEntries(fields.filter(field => Object.hasOwn(data, field)).map(field => [field, data[field]]))
  let endpoint = operation
  if (operation === 'cancel-order') {
    if (typeof body.request_id !== 'string' || !checkoutRequestID.test(body.request_id)) {
      return failure('Pesanan tidak ditemukan.', 404)
    }
    endpoint = `checkout/${body.request_id}/cancel`
  }
  try {
    const response = await fetchCustomerApi(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }, token)
    const result = await response.json() as { error?: string }
    if (response.status === 401 && result.error === 'Not Found') return failure('Alamat tidak ditemukan.', 404)
    if (response.status === 401) return failure('Silakan masuk kembali.', 401)
    return reply(result, response.status)
  } catch {
    return failure('Layanan akun belum dapat dijangkau.', 502)
  }
}
