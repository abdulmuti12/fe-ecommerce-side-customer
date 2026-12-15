import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { CheckoutCartCleanup } from '@/components/checkout-cart-cleanup'
import { CancelCustomerOrder } from '@/components/cancel-customer-order'
import { customerSessionCookie, fetchCustomerApi } from '@/lib/customer-auth'
import { checkoutRequestID, formatRupiah, type CheckoutReceipt } from '@/lib/checkout'
import { currentPaymentStatus, formatOrderDate, orderStatusLabel, paymentStatusLabel } from '@/lib/customer-orders'

export const metadata: Metadata = { title: 'Pesanan Shoplite' }

async function loadReceipt(requestID: string, token: string) {
  try {
    const response = await fetchCustomerApi(`checkout/${requestID}`, {}, token)
    const receipt = response.ok ? (await response.json() as { data?: CheckoutReceipt }).data : undefined
    return { status: response.status, receipt }
  } catch {
    return { status: 502 }
  }
}

async function loadReceiptCustomer(token: string) {
  try {
    const response = await fetchCustomerApi('me', {}, token)
    if (response.ok) {
      const { data } = await response.json() as { data?: { id: number } }
      if (data && Number.isSafeInteger(data.id) && data.id > 0) return data.id
    }
  } catch {
    // The receipt is still usable when profile lookup fails.
  }
}

export default async function ReceiptPage({ params }: { params: Promise<{ requestID: string }> }) {
  const { requestID } = await params
  if (!checkoutRequestID.test(requestID)) notFound()

  const token = (await cookies()).get(customerSessionCookie)?.value
  const path = `/checkout/selesai/${requestID}`
  if (!token) redirect(`/login?next=${encodeURIComponent(path)}`)
  const [{ status, receipt }, customerID] = await Promise.all([loadReceipt(requestID, token), loadReceiptCustomer(token)])
  if (status === 401) redirect(`/login?next=${encodeURIComponent(path)}`)

  if (!receipt) return (
    <main className="account-page">
      <h1>{status === 404 ? 'Pesanan belum ditemukan' : 'Pesanan belum dapat dimuat'}</h1>
      <p>Jika checkout baru dikirim, muat ulang halaman ini untuk memeriksa statusnya.</p>
      <a className="outline-button" href={path}>Muat ulang</a>
    </main>
  )

  const shipping = receipt.shipping_address
  const paymentStatus = currentPaymentStatus(receipt)
  return (
    <main className="account-page">
      {customerID && receipt.items && <CheckoutCartCleanup customerID={customerID} requestID={requestID} items={receipt.items} />}
      <h1>Rincian pesanan</h1>
      <dl className="account-details">
        {receipt.transaction_code && <div><dt>Nomor transaksi</dt><dd>{receipt.transaction_code}</dd></div>}
        <div><dt>Nomor pesanan</dt><dd>{receipt.order_code}</dd></div>
        <div><dt>Status</dt><dd>{orderStatusLabel(receipt.status)}</dd></div>
        {paymentStatusLabel(paymentStatus) && <div><dt>Status pembayaran</dt><dd>{paymentStatusLabel(paymentStatus)}</dd></div>}
        {receipt.payment_due_at && paymentStatus === 'waiting-payment' && <div><dt>Bayar sebelum</dt>
          <dd>{formatOrderDate(new Date(receipt.payment_due_at))} WIB</dd></div>}
        {receipt.tracking_number && <div><dt>Nomor resi</dt><dd>{receipt.tracking_courier} · {receipt.tracking_number}</dd></div>}
        {receipt.shipped_at && <div><dt>Dikirim pada</dt><dd>{formatOrderDate(new Date(receipt.shipped_at))} WIB</dd></div>}
        {receipt.delivered_at && <div><dt>Diterima pada</dt><dd>{formatOrderDate(new Date(receipt.delivered_at))} WIB</dd></div>}
        {receipt.refunded_at && <div><dt>Pengembalian dana dicatat pada</dt><dd>{formatOrderDate(new Date(receipt.refunded_at))} WIB</dd></div>}
        <div><dt>Produk</dt><dd>{receipt.items?.length ? <ul className="cart-lines">
          {receipt.items.map(item => <li key={item.product_id}>{item.product_name} × {item.quantity} · {formatRupiah(item.subtotal)}</li>)}
        </ul> : <>{receipt.product_name} × {receipt.quantity} · {formatRupiah(receipt.unit_price)} per unit</>}</dd></div>
        <div><dt>Subtotal produk</dt><dd>{formatRupiah(receipt.subtotal)}</dd></div>
        <div><dt>Ongkos kirim</dt><dd>{formatRupiah(receipt.shipping_cost ?? 0)}{receipt.shipping_service_name ? ` · ${receipt.shipping_service_name}` : ''}</dd></div>
        <div><dt>Total transaksi</dt><dd>{formatRupiah(receipt.total_payment ?? receipt.subtotal + (receipt.shipping_cost ?? 0))}</dd></div>
        <div><dt>Alamat pengiriman</dt><dd>{shipping.recipient_name} · {shipping.phone}<br />{shipping.address_line}<br />{[shipping.city, shipping.province, shipping.postal_code].filter(Boolean).join(', ')}</dd></div>
      </dl>
      <p>Biaya pengiriman dan layanan kurir di atas sudah menjadi bagian dari transaksi.</p>
      <div className="account-controls">
        {receipt.can_cancel && <CancelCustomerOrder requestID={requestID} />}
        <Link className="outline-button" href="/account/orders">Lihat pesanan</Link>
        <Link className="outline-button" href="/product">Kembali ke produk</Link>
      </div>
    </main>
  )
}
