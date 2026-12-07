'use client'

import { useSyncExternalStore } from 'react'
import { cartItemLimit, type CheckoutItem } from '@/lib/checkout'
import { salePrice, type ProductPricing } from '@/lib/product-pricing'

export type CartProduct = ProductPricing & { id: number; name: string; stock?: number; status?: string }
export type CartItem = { id: number; name: string; price: number; stock: number; quantity: number }

const storageKey = 'shoplite-cart:v1'
const empty: CartItem[] = []
let cachedItems = empty
let cachedStorage: string | null = null
let storageAvailable = true
const listeners = new Set<() => void>()

function readCart() {
  if (typeof window === 'undefined' || !storageAvailable) return cachedItems
  try {
    const value = localStorage.getItem(storageKey)
    if (value !== cachedStorage) {
      cachedStorage = value
      const items: unknown = JSON.parse(value ?? '[]')
      const ids = new Set<number>()
      cachedItems = Array.isArray(items) ? items.filter((item: CartItem | null) => {
        if (!item || !Number.isSafeInteger(item.id) || item.id < 1 || ids.has(item.id) || typeof item.name !== 'string' ||
          !Number.isSafeInteger(item.price) || item.price < 0 || !Number.isSafeInteger(item.stock) || item.stock < 1 ||
          !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > item.stock) return false
        ids.add(item.id)
        return true
      }).slice(0, cartItemLimit) : empty
    }
  } catch {
    cachedItems = empty
  }
  return cachedItems
}

function writeCart(items: CartItem[]) {
  cachedItems = items
  cachedStorage = JSON.stringify(items)
  try {
    localStorage.setItem(storageKey, cachedStorage)
    storageAvailable = true
  } catch {
    storageAvailable = false
  }
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useCart() { return useSyncExternalStore(subscribe, readCart, () => empty) }

export function cartProductAvailable(product: CartProduct): product is CartProduct & { price: number; stock: number } {
  const price = salePrice(product)
  return Number.isSafeInteger(product.id) && product.id > 0 && typeof product.price === 'number' &&
    Number.isSafeInteger(product.price) && product.price > 0 &&
    typeof price === 'number' && Number.isSafeInteger(price) && price >= 0 && typeof product.stock === 'number' &&
    Number.isSafeInteger(product.stock) && product.stock > 0 && (!product.status || product.status.trim().toLowerCase() === 'active')
}

export function addToCart(product: CartProduct): 'added' | 'stock' | 'limit' {
  if (!cartProductAvailable(product)) return 'stock'
  const items = readCart()
  const existing = items.find(item => item.id === product.id)
  if (existing && existing.quantity >= product.stock) return 'stock'
  if (!existing && items.length >= cartItemLimit) return 'limit'
  const next = { id: product.id, name: product.name, price: product.sale_price ?? product.price, stock: product.stock, quantity: (existing?.quantity ?? 0) + 1 }
  writeCart(existing ? items.map(item => item.id === product.id ? next : item) : [...items, next])
  return 'added'
}

export function setCartQuantity(id: number, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return
  const items = readCart()
  const item = items.find(entry => entry.id === id)
  if (item && quantity <= item.stock && quantity !== item.quantity) {
    writeCart(items.map(entry => entry.id === id ? { ...entry, quantity } : entry))
  }
}

export function removeCartItem(id: number) {
  writeCart(readCart().filter(item => item.id !== id))
}

export function markCartCheckout(requestID: string) {
  try { sessionStorage.setItem(`shoplite-cart-attempt:${requestID}`, '1') } catch { /* Receipt is still available. */ }
}

export function cancelCartCheckout(requestID: string) {
  try { sessionStorage.removeItem(`shoplite-cart-attempt:${requestID}`) } catch { /* Storage is unavailable. */ }
}

export function finishCartCheckout(customerID: number, requestID: string, items: Pick<CheckoutItem, 'product_id' | 'quantity'>[]) {
  try {
    const key = `shoplite-cart-attempt:${requestID}`
    if (sessionStorage.getItem(key) !== '1') return
    sessionStorage.removeItem(key)
    const purchased = new Map(items.map(item => [item.product_id, item.quantity]))
    writeCart(readCart().flatMap(item => {
      const quantity = item.quantity - (purchased.get(item.id) ?? 0)
      return quantity > 0 ? [{ ...item, quantity }] : []
    }))
    const pendingKey = `shoplite-checkout:${customerID}:cart`
    const pending = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null')
    if (pending?.id === requestID) sessionStorage.removeItem(pendingKey)
  } catch {
    // A storage error never changes whether the order was recorded by Go.
  }
}
