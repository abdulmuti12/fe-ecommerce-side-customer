'use client'

import Link from 'next/link'
import { ShoppingBag } from 'lucide-react'
import { useCart } from '@/lib/cart'

export function CartLink() {
  const count = useCart().reduce((quantity, item) => quantity + item.quantity, 0)
  return <Link className="icon-button shop-link" href="/cart" aria-label={count ? `Keranjang belanja, ${count} unit` : 'Keranjang belanja'}>
    <ShoppingBag size={19} aria-hidden="true" />
    {count > 0 && <span className="cart-count" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
  </Link>
}
