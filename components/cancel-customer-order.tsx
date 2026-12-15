'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

export function CancelCustomerOrder({ requestID }: { requestID: string }) {
  const router = useRouter()
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function cancelOrder() {
    if (submitting.current || !window.confirm('Batalkan pesanan ini? Stok yang dipesan akan dilepas.')) return
    submitting.current = true
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/account/cancel-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ request_id: requestID }),
      })
      if (response.ok) {
        router.refresh()
        return
      }
      const result = await response.json()
      setError(result.message || 'Pesanan belum dapat dibatalkan.')
      if (response.status === 409) router.refresh()
    } catch {
      setError('Pesanan belum dapat dibatalkan. Silakan coba lagi.')
    }
    submitting.current = false
    setPending(false)
  }

  return (
    <>
      <button className="outline-button" onClick={cancelOrder} disabled={pending} type="button">
        {pending ? 'Membatalkan…' : 'Batalkan pesanan'}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
