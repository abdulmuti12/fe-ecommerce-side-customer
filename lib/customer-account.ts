import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'

export type AccountPath = '/account' | '/account/orders' | '/account/address'

export type Customer = {
  id: number
  name: string
  full_name: string | null
  email: string
  phone_number: string | null
  provider: string | null
  status: string | null
}

export function accountLoginPath(path: AccountPath) {
  return `/login?next=${encodeURIComponent(path)}`
}

export async function readAccount<T>(path: AccountPath, endpoint: string): Promise<T | undefined> {
  const token = (await cookies()).get(customerSessionCookie)?.value
  if (!token) redirect(accountLoginPath(path))

  let status: number | undefined
  try {
    const response = await fetchCustomerApi(endpoint, {}, token)
    status = response.status
    if (response.ok) {
      const { success, data } = await response.json() as { success: boolean; data: T }
      if (success) return data
    }
  } catch {
    return undefined
  }
  if (status === 401) redirect(accountLoginPath(path))
}
