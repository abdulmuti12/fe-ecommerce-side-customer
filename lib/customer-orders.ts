import { checkoutRequestID, type CheckoutReceipt } from '@/lib/checkout'
import {
  currentPaymentStatus as readCurrentPaymentStatus,
  orderDisplayStatus as readOrderDisplayStatus,
  orderStatusLabel as readOrderStatusLabel,
  paymentStatusLabel as readPaymentStatusLabel,
} from '@/lib/order-status.mjs'

export type OrderSummary = Pick<CheckoutReceipt, 'items' | 'transaction_code' | 'request_id' | 'order_code' | 'product_name' | 'quantity' | 'subtotal' | 'status' | 'payment_status' | 'transaction'>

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

export function orderStoragePrefix(customerID: number) {
  return `shoplite-orders:${customerID}:`
}

export function rememberOrder(customerID: number, requestID: string) {
  if (!checkoutRequestID.test(requestID)) return
  try {
    const key = orderStoragePrefix(customerID) + requestID
    if (localStorage.getItem(key) === null) localStorage.setItem(key, String(Date.now()))
  } catch {
    // Storage may be unavailable. The receipt stays available by its URL.
  }
}

export function savedOrderIDs(customerID: number) {
  const prefix = orderStoragePrefix(customerID)
  const orders: { id: string; recordedAt: number }[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(prefix)) {
      const id = key.slice(prefix.length)
      if (checkoutRequestID.test(id)) orders.push({ id, recordedAt: Number(localStorage.getItem(key)) || 0 })
    }
  }
  return orders.sort((a, b) => b.recordedAt - a.recordedAt).map(order => order.id)
}
