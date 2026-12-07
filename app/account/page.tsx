import type { Metadata } from 'next'
import { customerAuthUnavailable } from '@/lib/customer-auth'
import { readAccount, type Customer } from '@/lib/customer-account'

export const metadata: Metadata = { title: 'Akun Shoplite' }

const accountStatusLabels = new Map([
  ['active', 'Aktif'],
  ['inactive', 'Nonaktif'],
])

export default async function AccountPage() {
  const customer = await readAccount<Customer>('/account', 'me')
  const provider = customer?.provider?.trim()
  const loginMethod = provider?.toLowerCase() === 'google' ? 'Google' : provider || 'Email dan kata sandi'
  const status = customer?.status?.trim()
  const accountStatus = status ? accountStatusLabels.get(status.toLowerCase()) ?? status : 'Belum tersedia'

  return (
    <section aria-labelledby="profile-title">
      <h2 id="profile-title">Informasi akun</h2>
      {customer ? (
        <dl className="account-details">
          <div><dt>Nama</dt><dd>{customer.full_name || customer.name}</dd></div>
          <div><dt>Email</dt><dd>{customer.email}</dd></div>
          <div><dt>Nomor telepon</dt><dd>{customer.phone_number?.trim() || 'Belum diisi'}</dd></div>
          <div><dt>Metode login</dt><dd>{loginMethod}</dd></div>
          <div><dt>Status akun</dt><dd>{accountStatus}</dd></div>
        </dl>
      ) : (
        <p role="alert">{customerAuthUnavailable} <a className="account-retry" href="/account">Muat ulang</a></p>
      )}
    </section>
  )
}
