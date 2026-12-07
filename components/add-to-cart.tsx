'use client'

import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { addToCart, cartProductAvailable, type CartProduct } from '@/lib/cart'

export function AddToCart({ product, placement = 'detail' }: { product: CartProduct; placement?: 'card' | 'detail' }) {
  const [message, setMessage] = useState('')
  return (
    <>
      <button type="button" className={placement === 'card' ? 'product-checkout' : 'detail-cta'}
        disabled={!cartProductAvailable(product)} aria-label={`Masukkan ${product.name} ke keranjang`}
        onClick={() => {
          const result = addToCart(product)
          setMessage(result === 'added' ? 'Ditambahkan ke keranjang.' : result === 'limit'
            ? 'Keranjang sudah penuh.' : 'Jumlah di keranjang sudah mencapai stok yang tersedia.')
        }}>
        Masukkan ke keranjang <ShoppingBag size={14} aria-hidden="true" />
      </button>
      {message && <p className="product-cart-message" role="status">{message}</p>}
    </>
  )
}
