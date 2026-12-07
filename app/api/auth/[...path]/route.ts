import { NextRequest, NextResponse } from 'next/server'
import { customerAuthUnavailable, customerSessionCookie, customerSessionOptions, fetchCustomerApi } from '@/lib/customer-auth'

const allowedEndpoints = new Set(['login-customer', 'register', 'social-login', 'social-register-auth'])
type AuthPayload = { success: boolean; data?: Record<string, unknown> | null }

export async function POST(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: [endpoint, ...rest] } = await params
  const isLogout = endpoint === 'logout'
  if (rest.length || (!isLogout && !allowedEndpoints.has(endpoint))) {
    return NextResponse.json({ success: false, message: 'Endpoint autentikasi tidak tersedia.' }, { status: 404 })
  }

  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    return NextResponse.json({ success: false, message: 'Gunakan Content-Type application/json.' }, { status: 415 })
  }

  try {
    if (isLogout) {
      const token = request.cookies.get(customerSessionCookie)?.value
      if (token) {
        const upstream = await fetchCustomerApi('logout', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
        }, token)
        if (!upstream.ok && upstream.status !== 401) {
          return NextResponse.json(await upstream.json(), {
            status: upstream.status, headers: { 'Cache-Control': 'no-store' },
          })
        }
      }

      const response = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } })
      response.cookies.set(customerSessionCookie, '', { ...customerSessionOptions, maxAge: 0 })
      return response
    }

    const upstream = await fetchCustomerApi(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await request.text(),
    })
    const payload = await upstream.json() as AuthPayload
    const { token, ...safeData } = payload.data ?? {}
    const authenticated = upstream.ok && payload.success === true
    if (authenticated && (typeof token !== 'string' || !token)) {
      return NextResponse.json({ success: false, message: 'Token sesi tidak diterima dari layanan akun.' }, { status: 502 })
    }

    const response = NextResponse.json({ ...payload, data: payload.data ? safeData : payload.data }, {
      status: upstream.status, headers: { 'Cache-Control': 'no-store' },
    })
    if (authenticated && typeof token === 'string') {
      response.cookies.set(customerSessionCookie, token, customerSessionOptions)
    }
    return response
  } catch {
    return NextResponse.json({ success: false, message: customerAuthUnavailable }, { status: 502 })
  }
}
