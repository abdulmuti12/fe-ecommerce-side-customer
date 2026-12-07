import type { Metadata } from 'next'
import Link from 'next/link'
import { CartContents } from '@/components/cart-contents'

export const metadata: Metadata = { title: 'Keranjang Shoplite' }

export default function CartPage() {
  return <main className="checkout-page">
    <Link href="/product#katalog" className="auth-back">← Kembali ke produk</Link>
    <h1>Keranjang</h1>
    <CartContents />
  </main>
}
