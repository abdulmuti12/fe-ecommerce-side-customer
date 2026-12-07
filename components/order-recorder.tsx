'use client'

import { useEffect } from 'react'
import { finishCartCheckout } from '@/lib/cart'
import type { CheckoutReceipt } from '@/lib/checkout'
import { rememberOrder } from '@/lib/customer-orders'

export function OrderRecorder({ customerID, requestID, items }: { customerID: number; requestID: string; items?: CheckoutReceipt['items'] }) {
  useEffect(() => {
    rememberOrder(customerID, requestID)
    if (items) finishCartCheckout(customerID, requestID, items)
  }, [customerID, requestID, items])
  return null
}
