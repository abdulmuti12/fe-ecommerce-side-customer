'use client'

import Link from 'next/link'
import { CheckoutForm } from '@/components/checkout-form'
import { useCart } from '@/lib/cart'
import { useCartProducts } from '@/lib/cart-products'
import type { SavedAddress } from '@/lib/checkout'

export function CartCheckout({ customerID, addresses }: { customerID: number; addresses: SavedAddress[] }) {
  const items = useCart()
  const ids = items.map(item => item.id).join(',')
  const { products, failed, retry } = useCartProducts(ids)
  const cart = products ? items.map((item, index) => ({ quantity: item.quantity,
    product: products[index] ?? { id: item.id, name: item.name, price: item.price, stock: 0, status: '' },
  })) : []
  const cartMessage = !ids ? 'Keranjang masih kosong.' : failed ? 'Harga dan stok belum dapat diperiksa.' : 'Memeriksa harga dan stok produk...'

  return <CheckoutForm customerID={customerID} addresses={addresses} cart={cart} cartMessage={<>
    {cartMessage}{' '}
    {failed ? <button className="account-text-button" type="button" onClick={retry}>Coba lagi</button> :
      !ids && <Link className="account-retry" href="/product#katalog">Lihat produk</Link>}
  </>} />
}
