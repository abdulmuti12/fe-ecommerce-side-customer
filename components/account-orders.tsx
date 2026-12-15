import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { formatRupiah } from '@/lib/checkout'
import { formatOrderDate, orderDisplayStatus, type OrderHistory } from '@/lib/customer-orders'

export function AccountOrders({ history }: { history: OrderHistory }) {
  const { orders, page, has_more: hasMore } = history

  return (
    <>
      {orders.length === 0 && (
        page === 1 ? <p>Belum ada pesanan. <Link className="account-retry" href="/product">Lihat produk</Link></p>
          : <p>Tidak ada pesanan di halaman ini.</p>
      )}
      {orders.length > 0 && <ul className="account-records">
        {orders.map(order => <li key={order.request_id}>
          <div className="account-record-heading"><h3>{order.transaction_code || order.order_code}</h3><span>{orderDisplayStatus(order)}</span></div>
          {order.items?.length ? <ul className="cart-lines">
            {order.items.map(item => <li key={item.product_id}>
              {item.product_name} × {item.quantity} · {formatRupiah(item.subtotal)}
            </li>)}
          </ul> : <p>{order.product_name}</p>}
          <p>{order.quantity} unit · {formatRupiah(order.total_payment ?? order.subtotal)}</p>
          {order.tracking_number && <p>Resi {order.tracking_courier} · {order.tracking_number}</p>}
          {order.payment_due_at && order.payment_status === 'waiting-payment' && (
            <p>Bayar sebelum {formatOrderDate(new Date(order.payment_due_at))} WIB</p>
          )}
          {order.transaction_code && <p className="account-order-code">{order.order_code}</p>}
          <Link className="outline-button" href={`/checkout/selesai/${order.request_id}`} prefetch={false}>Lihat bukti <ArrowUpRight size={14} /></Link>
        </li>)}
      </ul>}
      {(page > 1 || hasMore) && <nav className="account-controls" aria-label="Halaman pesanan">
        {page > 1 && <Link className="outline-button" href={`/account/orders?page=${page - 1}`} prefetch={false}>Sebelumnya</Link>}
        {hasMore && <Link className="outline-button" href={`/account/orders?page=${page + 1}`} prefetch={false}>Selanjutnya</Link>}
      </nav>}
    </>
  )
}
