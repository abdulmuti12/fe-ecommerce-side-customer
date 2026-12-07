import { formatRupiah } from '@/lib/checkout'
import { salePrice, type ProductPricing } from '@/lib/product-pricing'

const percent = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export function ProductPrice({ product, className }: { product: ProductPricing; className?: string }) {
  return (
    <span className={`selling-price ${className ?? ''}`}>
      <span>{formatRupiah(salePrice(product) ?? 0)}</span>
      {!!product.discount_percent && typeof product.price === 'number' && <>
        <del className="original-price">{formatRupiah(product.price)}</del>
        <span className="product-discount">Diskon {percent.format(product.discount_percent)}%</span>
      </>}
    </span>
  )
}
