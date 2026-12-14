'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { formatRupiah, type CheckoutLine, type CheckoutProduct, type SavedAddress } from '@/lib/checkout'
import { rememberOrder } from '@/lib/customer-orders'
import { cancelCartCheckout, cartProductAvailable, finishCartCheckout, markCartCheckout } from '@/lib/cart'
import { ProductPrice } from '@/components/product-price'
import { buildCheckoutBody, checkoutBodyDigest, parsePendingOrder, pendingOrderMatches } from '@/lib/checkout-transaction.mjs'

type PendingOrder = { id: string; digest: string }
type ShippingOption = {
  key: string
  service: string
  service_name: string
  service_type: string
  cost: number
  etd: string
  group: string
  cod: boolean
  fallback?: boolean
}

function savePendingOrder(key: string, order: PendingOrder | null) {
  try {
    if (order) sessionStorage.setItem(key, JSON.stringify(order))
    else sessionStorage.removeItem(key)
  } catch {
    // The page can still retry using its in-memory request ID.
  }
}

function loadPendingOrder(key: string): PendingOrder | null {
  try {
    return parsePendingOrder(sessionStorage.getItem(key)) as PendingOrder | null
  } catch {
    // A previous attempt may have no readable browser storage.
  }
  return null
}

export function CheckoutForm({ productID, customerID, product, addresses, cart, cartMessage }: {
  productID?: number
  customerID: number
  product?: CheckoutProduct
  addresses: SavedAddress[]
  cart?: CheckoutLine[]
  cartMessage?: ReactNode
}) {
  const fromCart = cart !== undefined
  const storageKey = `shoplite-checkout:${customerID}:${fromCart ? 'cart' : productID}`
  const checkoutURL = fromCart ? '/checkout?cart=1' : `/checkout?product=${productID}`
  const loginURL = `/login?next=${encodeURIComponent(checkoutURL)}`
  const [quantity, setQuantity] = useState('1')
  const [addressID, setAddressID] = useState(() => String((addresses.find(address => address.is_default) ?? addresses[0])?.id ?? 'new'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(false)
  const [pending, setPending] = useState<PendingOrder | null>(null)
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([])
  const [shippingKey, setShippingKey] = useState('')
  const [shippingLoading, setShippingLoading] = useState(false)
  const [shippingError, setShippingError] = useState('')
  const requestInProgress = useRef(false)

  useEffect(() => setPending(loadPendingOrder(storageKey)), [storageKey])

  const lines = (cart ?? (product ? [{ product, quantity: Number(quantity) }] : [])).map(line => ({
    ...line, unitPrice: line.product.sale_price ?? line.product.price,
  }))
  const available = lines.length > 0 && lines.every(({ product: item }) => item.status?.trim().toLowerCase() === 'active' &&
    cartProductAvailable(item))
  const subtotal = lines.reduce((total, line) => total + line.unitPrice * line.quantity, 0)
  const validQuantity = Number.isSafeInteger(subtotal) && lines.every(line => Number.isInteger(line.quantity) &&
    line.quantity > 0 && line.quantity <= line.product.stock)
  const quoteItems = lines.map(line => ({ product_id: line.product.id, quantity: line.quantity }))
  const quoteKey = JSON.stringify(quoteItems)
  const selectedShipping = shippingOptions.find(option => option.key === shippingKey)

  useEffect(() => {
    setShippingOptions([])
    setShippingKey('')
    setShippingError('')
    if (addressID === 'new' || !quoteItems.length || quoteItems.some(item => !Number.isSafeInteger(item.quantity) || item.quantity < 1)) {
      setShippingLoading(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setShippingLoading(true)
      fetch('/api/shipping/quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ address_id: Number(addressID), items: quoteItems }),
      }).then(async response => {
        const result = await response.json() as { message?: string; data?: { options?: ShippingOption[] } }
        if (!response.ok || !result.data?.options?.length) throw new Error(result.message || 'Ongkir belum dapat dihitung.')
        setShippingOptions(result.data.options)
        setShippingKey(result.data.options[0].key)
      }).catch((reason: Error) => {
        if (reason.name !== 'AbortError') setShippingError(reason.message || 'Ongkir belum dapat dihitung.')
      }).finally(() => { if (!controller.signal.aborted) setShippingLoading(false) })
    }, 250)
    return () => { window.clearTimeout(timer); controller.abort() }
  // quoteKey intentionally represents product IDs and quantities without depending on a freshly-created array.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addressID, quoteKey])

  function startNewOrder() {
    if (!window.confirm('Pesanan sebelumnya mungkin sudah tercatat. Setelah memeriksa statusnya, mulai pesanan baru?')) return
    if (fromCart && pending) cancelCartCheckout(pending.id)
    setPending(null)
    savePendingOrder(storageKey, null)
    setError('')
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!available || !validQuantity || requestInProgress.current) return
    if (addressID !== 'new' && !selectedShipping) {
      setError('Pilih layanan pengiriman sebelum membuat pesanan.')
      return
    }
    if (!globalThis.crypto?.subtle || !globalThis.crypto?.randomUUID) {
      setError('Buka Shoplite melalui HTTPS untuk melanjutkan checkout.')
      return
    }

    const form = new FormData(event.currentTarget)
    const delivery = addressID === 'new' ? {
      shipping_address: Object.fromEntries(['recipient_name', 'phone', 'address_line', 'city', 'province', 'postal_code']
        .map(field => [field, String(form.get(field) ?? '').trim()])),
      shipping_cost: 0,
      shipping_courier: 'shoplite',
      shipping_service: 'development-free',
      shipping_service_name: 'Ongkir sementara',
      shipping_etd: '',
    } : {
      address_id: Number(addressID),
      shipping_cost: selectedShipping?.cost ?? 0,
      shipping_courier: selectedShipping?.group ?? selectedShipping?.service ?? '',
      shipping_service: selectedShipping?.service_type ?? selectedShipping?.service ?? '',
      shipping_service_name: selectedShipping?.service_name ?? '',
      shipping_etd: selectedShipping?.etd ?? '',
    }
    const body = buildCheckoutBody(lines, fromCart, delivery)
    const items = fromCart ? body.items : [{ product_id: body.product_id, quantity: body.quantity, expected_unit_price: body.expected_unit_price }]

    requestInProgress.current = true
    setBusy(true)
    setError('')
    try {
      const digest = await checkoutBodyDigest(body, crypto.subtle)
      const previous = pending ?? loadPendingOrder(storageKey)
      if (!pendingOrderMatches(previous, digest)) {
        setError('Cek status pesanan sebelumnya atau ulangi checkout dengan data yang sama.')
        return
      }

      const order = previous ?? { id: crypto.randomUUID(), digest }
      setPending(order)
      savePendingOrder(storageKey, order)
      if (fromCart) markCartCheckout(order.id)
      const response = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, request_id: order.id }),
      })
      const result = await response.json() as { success?: boolean; message?: string }
      if (response.ok && result.success) {
        rememberOrder(customerID, order.id)
        if (fromCart) finishCartCheckout(customerID, order.id, items)
        savePendingOrder(storageKey, null)
        window.location.replace(`/checkout/selesai/${order.id}`)
        return
      }

      if (response.status === 401) setExpired(true)
      if ([400, 403, 404, 409, 413, 415, 422].includes(response.status)) {
        if (fromCart) cancelCartCheckout(order.id)
        setPending(null)
        savePendingOrder(storageKey, null)
      }
      setError(result.message || 'Checkout belum berhasil. Silakan coba lagi.')
    } catch {
      setError('Status pesanan belum dapat dipastikan. Cek status atau kirim ulang dengan data yang sama.')
    } finally {
      requestInProgress.current = false
      setBusy(false)
    }
  }

  return (
    <>
      {pending && <div className="checkout-message checkout-actions">
        <Link className="account-retry" href={`/checkout/selesai/${pending.id}`} prefetch={false}>Cek status pesanan terakhir</Link>
        <button className="account-retry" type="button" disabled={busy} onClick={startNewOrder}>Mulai pesanan baru</button>
      </div>}
      {!available ? <p role="status">{fromCart && lines.length === 0 ? cartMessage : fromCart ? <>
        Ada produk yang sudah tidak tersedia. <Link className="account-retry" href="/cart">Periksa keranjang</Link>
      </> : 'Produk ini sudah tidak tersedia untuk dipesan.'}</p> : (
        <form onSubmit={placeOrder}>
          <fieldset className="checkout-layout" disabled={busy || expired}>
            <section aria-labelledby="delivery-heading">
              <h2 id="delivery-heading">Alamat pengiriman</h2>
              {addresses.length > 0 && <label className="checkout-field">Alamat
                <select value={addressID} onChange={event => setAddressID(event.target.value)}>
                  {addresses.map(address => <option key={address.id} value={address.id}>{address.recipient_name || 'Alamat tersimpan'} · {address.address_line}</option>)}
                  <option value="new">Tambah alamat baru</option>
                </select>
              </label>}
              {addressID === 'new' && <div className="checkout-address">
                <label className="checkout-field">Nama penerima<input name="recipient_name" autoComplete="shipping name" required maxLength={100} /></label>
                <label className="checkout-field">Nomor telepon<input name="phone" type="tel" autoComplete="shipping tel" required minLength={7} maxLength={24} /></label>
                <label className="checkout-field checkout-street">Alamat lengkap<textarea name="address_line" autoComplete="shipping street-address" required maxLength={500} rows={3} /></label>
                <label className="checkout-field">Kota atau kabupaten<input name="city" autoComplete="shipping address-level2" required maxLength={100} /></label>
                <label className="checkout-field">Provinsi<input name="province" autoComplete="shipping address-level1" required maxLength={100} /></label>
                <label className="checkout-field">Kode pos<input name="postal_code" inputMode="numeric" autoComplete="shipping postal-code" required pattern="[0-9]{5}" maxLength={5} /></label>
              </div>}
              {addressID === 'new' && <p>Alamat disimpan ke akun saat pesanan berhasil dibuat.</p>}
            </section>
            <section className="checkout-summary" aria-labelledby="summary-heading">
              <h2 id="summary-heading">Ringkasan pesanan</h2>
              {fromCart ? <ul className="cart-lines">
                {lines.map(line => <li key={line.product.id}>
                  <h3>{line.product.name}</h3>
                  <p>{line.quantity} × <ProductPrice product={line.product} />{line.quantity > line.product.stock && ` · Stok tersisa ${line.product.stock}`}</p>
                </li>)}
              </ul> : product && <>
                <h3>{product.name}</h3>
                <p><ProductPrice product={product} /> per unit</p>
                <label className="checkout-field">Jumlah<input type="number" min={1} max={product.stock} required value={quantity} onInput={event => setQuantity(event.currentTarget.value)} /></label>
              </>}
              {fromCart && !validQuantity && <p><Link className="account-retry" href="/cart">Sesuaikan jumlah di keranjang</Link></p>}
              <p className="checkout-total"><span>Subtotal produk</span><strong>{validQuantity ? formatRupiah(subtotal) : '—'}</strong></p>
              {addressID === 'new' ? <p>Ongkir otomatis tersedia untuk alamat yang sudah disimpan. Anda tetap dapat melanjutkan dan ongkir akan dikonfirmasi Shoplite.</p> : <section className="checkout-shipping" aria-labelledby="shipping-heading">
                <h3 id="shipping-heading">Pilihan pengiriman</h3>
                {shippingLoading ? <p role="status">Menghitung ongkir untuk alamat ini...</p> : shippingError ? <p className="checkout-shipping-error" role="alert">{shippingError}</p> : <div className="checkout-shipping-options">
                  {shippingOptions.map(option => <label key={option.key} className={shippingKey === option.key ? 'is-selected' : ''}>
                    <input type="radio" name="shipping_service" value={option.key} checked={shippingKey === option.key} onChange={() => setShippingKey(option.key)} />
                    <span><strong>{option.service_name}</strong><small>{option.service_type}{option.etd ? ` · Estimasi ${option.etd} hari` : ''}</small></span>
                    <b>{formatRupiah(option.cost)}</b>
                  </label>)}
                </div>}
                {selectedShipping?.fallback && <p className="checkout-shipping-warning" role="status">Mode pengembangan: KiriminAja belum dikonfigurasi, jadi ongkir sementara Rp0. Fallback ini tidak aktif di production.</p>}
              </section>}
              {selectedShipping && <><p className="checkout-total"><span>Ongkos kirim</span><strong>{formatRupiah(selectedShipping.cost)}</strong></p><p className="checkout-total checkout-grand-total"><span>Estimasi total</span><strong>{validQuantity ? formatRupiah(subtotal + selectedShipping.cost) : '—'}</strong></p></>}
              <button type="submit" className="auth-submit" disabled={!validQuantity || busy || expired || (addressID !== 'new' && (shippingLoading || !selectedShipping))}>{busy ? 'Mengirim pesanan...' : 'Buat pesanan'}</button>
            </section>
          </fieldset>
          {error && <p className="checkout-message" role="alert">{error} {expired ? <Link className="account-retry" href={loginURL}>Masuk kembali</Link> : <a className="account-retry" href={checkoutURL}>Muat ulang</a>}</p>}
        </form>
      )}
    </>
  )
}
