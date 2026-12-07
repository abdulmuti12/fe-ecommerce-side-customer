import { checkoutRequestID } from '@/lib/checkout'

export const customerSessionCookie = 'shoplite_customer_token'

export const customerSessionOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
} as const

export const customerAuthUnavailable = 'Layanan akun belum dapat dijangkau. Silakan coba lagi.'

export function authReturnPath(value: string | string[] | undefined) {
  if (typeof value !== 'string') return undefined
  if (value === '/account' || value === '/account/orders' || value === '/account/address') return value
  if (value === '/akun' || value === '/akun/orders' || value === '/akun/address') return `/account${value.slice('/akun'.length)}`
  if (value === '/checkout?cart=1') return value
  if (/^\/checkout\?product=[1-9][0-9]{0,15}$/.test(value)) return value
  const prefix = '/checkout/selesai/'
  if (value.startsWith(prefix) && checkoutRequestID.test(value.slice(prefix.length))) return value
}

export function fetchCustomerApi(endpoint: string, options: RequestInit = {}, token?: string) {
  const base = (process.env.SHOPLITE_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/+$/, '')
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  return fetch(`${base}/api/customers/${endpoint}`, {
    ...options,
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  })
}

