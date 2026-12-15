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
  weight_grams?: number
  weight?: number
  berat?: number
}

export type ShippingAddress = {
  recipient_name: string
  phone: string
  address_line: string
  city: string
  province: string
  postal_code: string
}

export type SavedAddress = ShippingAddress & {
  id: number
  is_default: boolean | number
  province_id?: number | string | null
  province_name?: string | null
  city_id?: number | string | null
  city_name?: string | null
  district_id?: number | string | null
  district?: string | null
  district_name?: string | null
  subdistrict_id?: number | string | null
  subdistrict_name?: string | null
}

export type OrderFulfillment = {
  can_cancel?: boolean
  payment_due_at?: string
  tracking_number?: string
  tracking_courier?: string
  shipped_at?: string
  delivered_at?: string
  refunded_at?: string
}

export type CheckoutReceipt = OrderFulfillment & {
  transaction_code?: string
  request_id: string
  order_code: string
  product_name: string
  quantity: number
  unit_price: number
  subtotal: number
  shipping_cost?: number
  total_payment?: number
  shipping_courier?: string
  shipping_service?: string
  shipping_service_name?: string
  shipping_etd?: string
  status: string
  payment_status?: string
  transaction?: { payment_status?: string | null } | null
  shipping_address: ShippingAddress
  items?: { product_id: number; order_code: string; product_name: string; quantity: number; unit_price: number; subtotal: number }[]
}
