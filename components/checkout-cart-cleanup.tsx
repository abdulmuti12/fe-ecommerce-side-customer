'use client'

import { useEffect } from 'react'
import { finishCartCheckout } from '@/lib/cart'
import type { CheckoutReceipt } from '@/lib/checkout'

export function CheckoutCartCleanup({ customerID, requestID, items }: { customerID: number; requestID: string; items: NonNullable<CheckoutReceipt['items']> }) {
  useEffect(() => {
    finishCartCheckout(customerID, requestID, items)
  }, [customerID, requestID, items])
  return null
}
