import type { Metadata } from 'next'
import { AccountAddresses, type CustomerAddress } from '@/components/account-addresses'
import { readAccount } from '@/lib/customer-account'

export const metadata: Metadata = { title: 'Alamat Shoplite' }

export default async function AddressPage() {
  const addresses = await readAccount<CustomerAddress[] | null>('/account/address', 'get-addresses')

  return (
    <section aria-labelledby="address-title">
      <h2 id="address-title">Alamat pengiriman</h2>
      {addresses === undefined ? (
        <p role="alert">Daftar alamat belum dapat dimuat. <a className="account-retry" href="/account/address">Muat ulang</a></p>
      ) : <AccountAddresses addresses={addresses ?? []} />}
    </section>
  )
}
