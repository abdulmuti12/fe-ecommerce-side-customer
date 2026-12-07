'use client'

import Link from 'next/link'
import { Minus, Plus } from 'lucide-react'
import { ProductPrice } from '@/components/product-price'
import { removeCartItem, setCartQuantity, useCart } from '@/lib/cart'
import { useCartProducts } from '@/lib/cart-products'
import { formatRupiah } from '@/lib/checkout'
import { salePrice } from '@/lib/product-pricing'

export function CartContents() {
  const items = useCart()
  const { products } = useCartProducts(items.map(item => item.id).join(','))
  if (!items.length) return <p>Keranjang masih kosong. <Link className="account-retry" href="/product#katalog">Lihat produk</Link></p>

  const lines = items.map((item, index) => {
    const product = products?.[index] ?? item
    return { item, product, subtotal: (salePrice(product) ?? item.price) * item.quantity }
  })
  const total = lines.reduce((amount, line) => amount + line.subtotal, 0)

  return <div className="checkout-layout">
    <section aria-label="Produk dalam keranjang">
      <ul className="cart-lines">
        {lines.map(({ item, product, subtotal }) => <li key={item.id}>
          <div className="account-record-heading"><h3>{item.name}</h3><strong>{formatRupiah(subtotal)}</strong></div>
          <p><ProductPrice product={product} /> per unit</p>
          <div className="cart-line-actions">
            <button type="button" className="outline-button" aria-label={`Kurangi jumlah ${item.name}`} disabled={item.quantity === 1}
              onClick={() => setCartQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button>
            <span aria-label={`Jumlah ${item.name}`}>{item.quantity}</span>
            <button type="button" className="outline-button" aria-label={`Tambah jumlah ${item.name}`} disabled={item.quantity >= item.stock}
              onClick={() => setCartQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button>
            <button type="button" className="account-text-button" aria-label={`Hapus ${item.name} dari keranjang`}
              onClick={() => removeCartItem(item.id)}>Hapus</button>
          </div>
        </li>)}
      </ul>
    </section>
    <section className="checkout-summary" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title">Ringkasan keranjang</h2>
      <p className="checkout-total"><span>Subtotal produk</span><strong>{Number.isSafeInteger(total) ? formatRupiah(total) : '—'}</strong></p>
      <Link className="auth-submit" href="/checkout?cart=1" prefetch={false}>Lanjut checkout</Link>
    </section>
  </div>
}
