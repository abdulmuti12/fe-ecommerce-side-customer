import type { Metadata } from 'next'
import { AccountOrders } from '@/components/account-orders'
import { readAccount } from '@/lib/customer-account'
import type { OrderHistory } from '@/lib/customer-orders'

export const metadata: Metadata = { title: 'Pesanan Shoplite' }

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const { page: query } = await searchParams
  const requestedPage = typeof query === 'string' && /^\d+$/.test(query) ? Number(query) : 1
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 ? requestedPage : 1
  const history = await readAccount<OrderHistory>('/account/orders', `orders?page=${page}`)

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title">Pesanan</h2>
      {history ? <AccountOrders history={history} /> : (
        <p role="alert">Daftar pesanan belum dapat dimuat. <a className="account-retry" href={`/account/orders?page=${page}`}>Muat ulang</a></p>
      )}
    </section>
  )
}
