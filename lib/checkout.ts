import type { ProductPricing } from '@/lib/product-pricing'

export const checkoutRequestID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
export const cartItemLimit = 20

export type CheckoutItem = { product_id: number; quantity: number; expected_unit_price: number }
export type CheckoutLine = { product: CheckoutProduct; quantity: number }

export const formatRupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
}).format

export type CheckoutProduct = ProductPricing & {
  id: number
  name: string
  image1?: string
  price: number
  stock: number
  status: string
}

export type ShippingAddress = {
  recipient_name: string
  phone: string
  address_line: string
  city: string
  province: string
  postal_code: string
}

export type SavedAddress = ShippingAddress & { id: number; is_default: boolean | number }

export type CheckoutReceipt = {
  request_id: string
  order_code: string
  product_name: string
  quantity: number
  unit_price: number
  subtotal: number
  status: string
  shipping_address: ShippingAddress
  items?: { product_id: number; order_code: string; product_name: string; quantity: number; unit_price: number; subtotal: number }[]
}
