function normalizeStatus(value) {
  if (typeof value !== 'string') return undefined
  const status = value.trim().toLowerCase().replace(/[_\s]+/g, '-').slice(0, 64)
  return status || undefined
}

function readableStatus(status) {
  if (!status) return undefined
  return status.split('-').filter(Boolean).map(word => word[0]?.toUpperCase() + word.slice(1)).join(' ')
}

export function currentPaymentStatus(receipt) {
  const transaction = receipt?.transaction
  const nested = transaction && typeof transaction === 'object' && !Array.isArray(transaction)
    ? normalizeStatus(transaction.payment_status)
    : undefined
  return nested || normalizeStatus(receipt?.payment_status)
}

export function paymentStatusLabel(paymentStatus) {
  const status = normalizeStatus(paymentStatus)
  switch (status) {
    case 'waiting-payment': return 'Menunggu pembayaran'
    case 'paid': return 'Lunas'
    case 'paid-manual': return 'Lunas (konfirmasi manual)'
    case 'mixed': return 'Perlu ditinjau'
    case 'failed': return 'Pembayaran gagal'
    case 'refunded': return 'Dikembalikan'
    case 'cancel':
    case 'cancelled': return 'Dibatalkan'
    default: return readableStatus(status)
  }
}

export function orderStatusLabel(orderStatus) {
  const status = normalizeStatus(orderStatus)
  switch (status) {
    case 'pending': return 'Menunggu pembayaran'
    case 'processed': return 'Diproses'
    case 'shipped': return 'Dikirim'
    case 'delivered':
    case 'completed': return 'Selesai'
    case 'expired': return 'Kedaluwarsa'
    case 'refunded': return 'Dana dikembalikan'
    case 'cancel':
    case 'cancelled': return 'Dibatalkan'
    default: return readableStatus(status)
  }
}

export function orderDisplayStatus(order) {
  const status = normalizeStatus(order?.status)
  if (['shipped', 'delivered', 'completed', 'expired', 'cancelled', 'cancel', 'refunded'].includes(status)) {
    return orderStatusLabel(status)
  }
  return paymentStatusLabel(currentPaymentStatus(order)) || orderStatusLabel(order?.status)
}
