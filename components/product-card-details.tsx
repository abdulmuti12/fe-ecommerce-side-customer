import { AddToCart } from '@/components/add-to-cart'
import type { CartProduct } from '@/lib/cart'
import { ProductPrice } from '@/components/product-price'

const stockNumber = new Intl.NumberFormat('id-ID')

export function ProductCardDetails({ product, onOpen }: {
  product: CartProduct & { brand?: string; category?: string }
  onOpen: () => void
}) {
  const { stock } = product
  const stockLabel = stock === 0 ? 'Stok habis' :
    typeof stock === 'number' && Number.isSafeInteger(stock) && stock > 0 ? `Stok ${stockNumber.format(stock)} unit` : 'Stok belum tersedia'

  return (
    <>
      <button className="product-info" type="button" onClick={onOpen}>
        <span className="product-brand">{product.brand || product.category || 'PILIHAN SHOPLITE'}</span>
        <span className="product-title">{product.name}</span>
        <ProductPrice className="product-price" product={product} />
      </button>
      <p className="product-stock">{stockLabel}</p>
      <AddToCart product={product} placement="card" />
    </>
  )
}
