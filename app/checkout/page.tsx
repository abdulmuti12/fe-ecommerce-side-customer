import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { CheckoutForm } from '@/components/checkout-form'
import { CartCheckout } from '@/components/cart-checkout'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'
import type { CheckoutProduct, SavedAddress } from '@/lib/checkout'

export const metadata: Metadata = { title: 'Checkout Shoplite' }

async function loadCheckout(productID: number, token: string) {
  try {
    const [product, addresses, profile] = await Promise.all([
      productID > 0 ? fetchCustomerApi(`product/${productID}`) : undefined,
      fetchCustomerApi('get-addresses', {}, token),
      fetchCustomerApi('me', {}, token),
    ])
    if (addresses.status === 401 || profile.status === 401) return { expired: true }
    if (!addresses.ok || !profile.ok) return {}
    const { data: customer } = await profile.json() as { data?: { id: number } }
    if (!customer || !Number.isSafeInteger(customer.id) || customer.id < 1) return {}
    const { data: savedAddresses } = await addresses.json() as { data: SavedAddress[] | null }
    const data = product?.ok ? (await product.json() as { data?: { general?: CheckoutProduct } }).data : undefined
    return { customerID: customer.id, product: data?.general, addresses: savedAddresses ?? [] }
  } catch {
    return {}
  }
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ product?: string | string[]; cart?: string | string[] }> }) {
  const { product: rawID, cart: rawCart } = await searchParams
  const productID = typeof rawID === 'string' && /^[1-9]\d*$/.test(rawID) ? Number(rawID) : 0
  const hasProduct = Number.isSafeInteger(productID) && productID > 0
  const fromCart = rawCart === '1' && rawID === undefined
  const path = fromCart ? '/checkout?cart=1' : `/checkout?product=${productID}`

  let details: Awaited<ReturnType<typeof loadCheckout>> = {}
  if (hasProduct || fromCart) {
    const token = (await cookies()).get(customerSessionCookie)?.value
    if (!token) redirect(`/login?next=${encodeURIComponent(path)}`)
    details = await loadCheckout(productID, token)
    if (details.expired) redirect(`/login?next=${encodeURIComponent(path)}`)
  }

  return (
    <main className="checkout-page">
      <Link href={fromCart ? '/cart' : '/product'} className="auth-back"><ArrowLeft size={15} /> {fromCart ? 'Kembali ke keranjang' : 'Kembali ke produk'}</Link>
      <h1>Checkout</h1>
      {!hasProduct && !fromCart ? <p>Pilih produk dari katalog untuk melanjutkan checkout.</p> : details.addresses && details.customerID ? (
        fromCart ? <CartCheckout customerID={details.customerID} addresses={details.addresses} /> :
          <CheckoutForm key={productID} productID={productID} customerID={details.customerID} product={details.product} addresses={details.addresses} />
      ) : <p role="alert">Checkout belum dapat dimuat. <a className="account-retry" href={path}>Muat ulang</a></p>}
    </main>
  )
}
