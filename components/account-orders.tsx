'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { formatRupiah } from '@/lib/checkout'
import { orderDisplayStatus, savedOrderIDs, type OrderSummary } from '@/lib/customer-orders'

const pageSize = 10

export function AccountOrders({ customerID }: { customerID: number }) {
  const [page, setPage] = useState(0)
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [expired, setExpired] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    setExpired(false)
    setOrders([])
    async function load() {
      try {
        const orderIDs = savedOrderIDs(customerID)
        setHasMore(orderIDs.length > (page + 1) * pageSize)
        const results = await Promise.allSettled(orderIDs.slice(page * pageSize, (page + 1) * pageSize).map(async id => {
          const response = await fetch(`/api/account/receipt?id=${id}`, { signal: controller.signal })
          if (response.status === 404) return null
          if (response.status === 401) return 'expired'
          if (!response.ok) throw new Error('Receipt unavailable')
          const { data } = await response.json() as { data: OrderSummary }
          return data
        }))
        if (controller.signal.aborted) return
        setOrders(results.flatMap(result => result.status === 'fulfilled' && result.value && result.value !== 'expired' ? [result.value] : []))
        setExpired(results.some(result => result.status === 'fulfilled' && result.value === 'expired'))
        setFailed(results.some(result => result.status === 'rejected'))
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [customerID, page, retry])

  return (
    <>
      {loading && <p role="status">Memuat pesanan...</p>}
      {expired && <p role="alert">Sesi berakhir. <Link className="account-retry" href="/login?next=%2Faccount%2Forders">Masuk kembali</Link></p>}
      {failed && <p role="alert">Pesanan belum dapat dimuat. <button className="account-text-button" type="button" onClick={() => setRetry(retry + 1)}>Coba lagi</button></p>}
      {!loading && !expired && !failed && orders.length === 0 && <p>Belum ada pesanan yang tercatat di browser ini. <Link className="account-retry" href="/product">Lihat produk</Link></p>}
      <ul className="account-records">
        {orders.map(order => <li key={order.request_id}>
          <div className="account-record-heading"><h3>{order.transaction_code ?? order.order_code}</h3><span>{orderDisplayStatus(order)}</span></div>
          {order.items?.length ? <ul className="cart-lines">
            {order.items.map(item => <li key={item.product_id}>
              {item.product_name} × {item.quantity} · {formatRupiah(item.subtotal)}
            </li>)}
          </ul> : <p>{order.product_name}</p>}
          <p>{order.quantity} unit · {formatRupiah(order.subtotal)}</p>
          {order.transaction_code && <p className="account-order-code">{order.order_code}</p>}
          <Link className="outline-button" href={`/checkout/selesai/${order.request_id}`} prefetch={false}>Lihat bukti <ArrowUpRight size={14} /></Link>
        </li>)}
      </ul>
      {(page > 0 || hasMore) && <div className="account-controls">
        <button className="outline-button" type="button" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>Sebelumnya</button>
        <button className="outline-button" type="button" disabled={loading || !hasMore} onClick={() => setPage(page + 1)}>Selanjutnya</button>
      </div>}
    </>
  )
}
