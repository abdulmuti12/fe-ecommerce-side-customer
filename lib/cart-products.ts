'use client'

import { useEffect, useState } from 'react'
import type { CheckoutProduct } from '@/lib/checkout'

export function useCartProducts(ids: string) {
  const [quote, setQuote] = useState<{ ids: string; products: (CheckoutProduct | null)[] }>()
  const [failed, setFailed] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!ids) return
    const controller = new AbortController()
    fetch(`/api/checkout/products?ids=${encodeURIComponent(ids)}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Katalog belum tersedia')
        const { data } = await response.json() as { data: (CheckoutProduct | null)[] }
        if (!controller.signal.aborted) setQuote({ ids, products: data })
      }).catch(() => { if (!controller.signal.aborted) setFailed(ids) })
    return () => controller.abort()
  }, [ids, attempt])

  return {
    products: quote?.ids === ids ? quote.products : undefined,
    failed: !!ids && failed === ids,
    retry: () => {
      setFailed('')
      setAttempt(value => value + 1)
    },
  }
}
