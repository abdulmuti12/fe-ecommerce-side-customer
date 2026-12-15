import assert from 'node:assert/strict'
import test from 'node:test'
import { currentPaymentStatus, orderDisplayStatus, paymentStatusLabel } from '../lib/order-status.mjs'

test('uses the latest transaction payment status instead of a stale top-level value', () => {
  const order = { status: 'pending', payment_status: 'waiting-payment', transaction: { payment_status: 'paid' } }
  assert.equal(currentPaymentStatus(order), 'paid')
  assert.equal(orderDisplayStatus(order), 'Lunas')
})

test('shows manual payment confirmation from the nested transaction', () => {
  assert.equal(orderDisplayStatus({ status: 'pending', transaction: { payment_status: 'paid-manual' } }), 'Lunas (konfirmasi manual)')
})

test('keeps compatibility with legacy top-level payment status', () => {
  assert.equal(orderDisplayStatus({ status: 'pending', payment_status: 'failed' }), 'Pembayaran gagal')
  assert.equal(orderDisplayStatus({ status: 'completed' }), 'Selesai')
})

test('renders a new payment status instead of reverting to waiting payment', () => {
  assert.equal(paymentStatusLabel(' awaiting_capture '), 'Awaiting Capture')
})

test('shows fulfillment and expired states when payment status would obscure them', () => {
  assert.equal(orderDisplayStatus({ status: 'shipped', payment_status: 'paid-manual' }), 'Dikirim')
  assert.equal(orderDisplayStatus({ status: 'delivered', payment_status: 'paid' }), 'Selesai')
  assert.equal(orderDisplayStatus({ status: 'expired', payment_status: 'cancel' }), 'Kedaluwarsa')
  assert.equal(orderDisplayStatus({ status: 'refunded', payment_status: 'refunded' }), 'Dana dikembalikan')
})
