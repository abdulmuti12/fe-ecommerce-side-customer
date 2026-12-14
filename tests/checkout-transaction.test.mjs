import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import test from 'node:test'
import { buildCheckoutBody, checkoutBodyDigest, checkoutReceiptSummary, parsePendingOrder, pendingOrderMatches } from '../lib/checkout-transaction.mjs'

const first = { product: { id: 20 }, quantity: 2, unitPrice: 125000 }
const second = { product: { id: 10 }, quantity: 1, unitPrice: 50000 }
const delivery = { address_id: 7 }

test('summarizes three purchased items as one paid transaction without sending the shipping address', () => {
  const items = [
    { product_id: 10, product_name: 'Kursi', quantity: 1, subtotal: 90000 },
    { product_id: 20, product_name: 'Meja', quantity: 1, subtotal: 210000 },
    { product_id: 30, product_name: 'Lampu', quantity: 2, subtotal: 100000 },
  ]
  const summary = checkoutReceiptSummary({
    request_id: '12345678-1234-4123-8123-123456789abc',
    order_code: 'ORD-123',
    transaction_code: 'TRX-123',
    items,
    quantity: 4,
    subtotal: 400000,
    status: 'processed',
    payment_status: 'waiting-payment',
    transaction: { payment_status: 'paid-manual' },
    shipping_address: { address_line: 'Jl. Uji' },
  })

  assert.equal(summary.transaction_code, 'TRX-123')
  assert.deepEqual(summary.items, items)
  assert.equal(summary.quantity, 4)
  assert.equal(summary.subtotal, 400000)
  assert.equal(summary.payment_status, 'paid-manual')
  assert.equal(Object.hasOwn(summary, 'shipping_address'), false)
})

test('builds the legacy single-product transaction payload', () => {
  assert.deepEqual(buildCheckoutBody([first], false, delivery), {
    product_id: 20, quantity: 2, expected_unit_price: 125000, address_id: 7,
  })
})

test('includes selected courier and shipping cost in the final transaction payload', () => {
  assert.deepEqual(buildCheckoutBody([first], false, {
    address_id: 9,
    shipping_cost: 18000,
    shipping_courier: 'jne',
    shipping_service: 'REG',
    shipping_service_name: 'JNE Regular',
    shipping_etd: '2-3 hari',
  }), {
    product_id: 20, quantity: 2, expected_unit_price: 125000, address_id: 9,
    shipping_cost: 18000, shipping_courier: 'jne', shipping_service: 'REG',
    shipping_service_name: 'JNE Regular', shipping_etd: '2-3 hari',
  })
})

test('sorts cart transaction lines for a stable idempotency payload without mutating the UI order', () => {
  const lines = [first, second]
  const body = buildCheckoutBody(lines, true, delivery)
  assert.deepEqual(body, {
    items: [
      { product_id: 10, quantity: 1, expected_unit_price: 50000 },
      { product_id: 20, quantity: 2, expected_unit_price: 125000 },
    ],
    address_id: 7,
  })
  assert.deepEqual(lines, [first, second])
})

test('produces the same SHA-256 digest for the same checkout and a different digest after transaction data changes', async () => {
  const body = buildCheckoutBody([first, second], true, delivery)
  const same = buildCheckoutBody([first, second], true, delivery)
  const changed = buildCheckoutBody([{ ...first, quantity: 3 }, second], true, delivery)
  const [digest, sameDigest, changedDigest] = await Promise.all([
    checkoutBodyDigest(body, webcrypto.subtle),
    checkoutBodyDigest(same, webcrypto.subtle),
    checkoutBodyDigest(changed, webcrypto.subtle),
  ])
  assert.match(digest, /^[0-9a-f]{64}$/)
  assert.equal(digest, sameDigest)
  assert.notEqual(digest, changedDigest)
})

test('accepts only complete pending transaction records and blocks reuse with changed data', () => {
  const pending = { id: '12345678-1234-4123-8123-123456789abc', digest: 'a'.repeat(64) }
  assert.deepEqual(parsePendingOrder(JSON.stringify(pending)), pending)
  assert.equal(parsePendingOrder('{broken'), null)
  assert.equal(parsePendingOrder(JSON.stringify({ ...pending, id: '../receipt' })), null)
  assert.equal(parsePendingOrder(JSON.stringify({ ...pending, digest: 'short' })), null)
  assert.equal(pendingOrderMatches(pending, pending.digest), true)
  assert.equal(pendingOrderMatches(pending, 'b'.repeat(64)), false)
  assert.equal(pendingOrderMatches(null, 'b'.repeat(64)), true)
})
