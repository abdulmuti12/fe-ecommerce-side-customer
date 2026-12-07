export type ProductPricing = {
  price?: number
  discount_percent?: number
  sale_price?: number
}

export function salePrice(product: ProductPricing) {
  return product.sale_price ?? product.price
}
