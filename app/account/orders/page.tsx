import type { Metadata } from 'next'
import { AccountOrders } from '@/components/account-orders'
import { readAccount, type Customer } from '@/lib/customer-account'

export const metadata: Metadata = { title: 'Pesanan Shoplite' }

export default async function OrdersPage() {
  const customer = await readAccount<Customer>('/account/orders', 'me')

  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title">Pesanan</h2>
      {customer ? <AccountOrders customerID={customer.id} /> : (
        <p role="alert">Daftar pesanan belum dapat dimuat. <a className="account-retry" href="/account/orders">Muat ulang</a></p>
      )}
    </section>
  )
}
