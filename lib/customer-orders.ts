import type { CheckoutReceipt, OrderFulfillment } from '@/lib/checkout'
import {
  currentPaymentStatus as readCurrentPaymentStatus,
  orderDisplayStatus as readOrderDisplayStatus,
  orderStatusLabel as readOrderStatusLabel,
  paymentStatusLabel as readPaymentStatusLabel,
} from '@/lib/order-status.mjs'

export type OrderSummary = OrderFulfillment & Pick<CheckoutReceipt, 'items' | 'transaction_code' | 'request_id' | 'order_code' | 'product_name' | 'quantity' | 'subtotal' | 'shipping_cost' | 'total_payment' | 'status' | 'payment_status'>

export const formatOrderDate = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta',
}).format

export type OrderHistory = { orders: OrderSummary[]; page: number; has_more: boolean }

export function currentPaymentStatus(receipt: Pick<CheckoutReceipt, 'payment_status' | 'transaction'>) {
  return readCurrentPaymentStatus(receipt) as string | undefined
}

export function paymentStatusLabel(paymentStatus?: string) {
  return readPaymentStatusLabel(paymentStatus) as string | undefined
}

export function orderStatusLabel(status?: string) {
  return readOrderStatusLabel(status) as string | undefined
}

export function orderDisplayStatus(order: Pick<CheckoutReceipt, 'status' | 'payment_status' | 'transaction'>) {
  return readOrderDisplayStatus(order) as string | undefined
}
