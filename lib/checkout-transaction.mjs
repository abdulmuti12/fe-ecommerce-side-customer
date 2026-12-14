const requestID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const digestPattern = /^[0-9a-f]{64}$/

export function parsePendingOrder(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (value && typeof value === 'object' && requestID.test(value.id) && digestPattern.test(value.digest)) {
      return { id: value.id, digest: value.digest }
    }
  } catch {
    // Invalid browser storage is treated as empty.
  }
  return null
}

export function buildCheckoutBody(lines, fromCart, delivery) {
  const items = lines.map(line => ({
    product_id: line.product.id,
    quantity: line.quantity,
    expected_unit_price: line.unitPrice,
  }))
  if (fromCart) items.sort((left, right) => left.product_id - right.product_id)
  return { ...(fromCart ? { items } : items[0]), ...delivery }
}

export async function checkoutBodyDigest(body, subtle = globalThis.crypto?.subtle) {
  if (!subtle) throw new Error('Web Crypto is unavailable')
  const buffer = await subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(body)))
  return Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('')
}

export function pendingOrderMatches(pending, digest) {
  return !pending || pending.digest === digest
}
import { currentPaymentStatus } from './order-status.mjs'


/** @param {import('./checkout').CheckoutReceipt} receipt */
export function checkoutReceiptSummary(receipt) {
  const { request_id, transaction_code, items, order_code, product_name, quantity, subtotal, shipping_cost, total_payment, status } = receipt
  return { request_id, transaction_code, items, order_code, product_name, quantity, subtotal, status,
    shipping_cost, total_payment,
    payment_status: currentPaymentStatus(receipt) }
}
