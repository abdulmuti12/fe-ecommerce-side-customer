import { NextRequest, NextResponse } from 'next/server'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'

const responseHeaders = { 'Cache-Control': 'no-store' }
const maxBodyBytes = 16 * 1024

function failure(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status, headers: responseHeaders })
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(customerSessionCookie)?.value
  if (!token) return failure('Silakan masuk untuk melanjutkan checkout.', 401)

  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite === 'cross-site' || fetchSite === 'same-site') {
    return failure('Buka checkout langsung di Shoplite.', 403)
  }
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/json') return failure('Gunakan Content-Type application/json.', 415)
  if (!request.body) return failure('Data checkout wajib diisi.', 422)

  try {
    const reader = request.body.getReader()
    const decoder = new TextDecoder()
    let size = 0
    let body = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBodyBytes) {
        await reader.cancel().catch(() => {})
        return failure('Data checkout melebihi batas.', 413)
      }
      body += decoder.decode(value, { stream: true })
    }
    body += decoder.decode()

    const upstream = await fetchCustomerApi('checkout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
    }, token)
    return NextResponse.json(await upstream.json(), { status: upstream.status, headers: responseHeaders })
  } catch {
    return failure('Status pesanan belum dapat dipastikan. Cek status sebelum membuat pesanan baru.', 502)
  }
}
