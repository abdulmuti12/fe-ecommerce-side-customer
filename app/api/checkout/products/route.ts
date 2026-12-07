import { NextRequest, NextResponse } from 'next/server'
import { cartItemLimit, type CheckoutProduct } from '@/lib/checkout'
import { fetchCustomerApi } from '@/lib/customer-auth'

const headers = { 'Cache-Control': 'no-store' }

export async function GET(request: NextRequest) {
  const rawIDs = request.nextUrl.searchParams.get('ids')?.split(',') ?? []
  const ids = rawIDs.map(id => /^[1-9]\d*$/.test(id) ? Number(id) : NaN)
  if (!ids.length || ids.length > cartItemLimit || ids.some(id => !Number.isSafeInteger(id)) || new Set(ids).size !== ids.length) {
    return NextResponse.json({ success: false, message: 'Daftar produk tidak valid.' }, { status: 422, headers })
  }

  try {
    const products = await Promise.all(ids.map(async id => {
      const response = await fetchCustomerApi(`product/${id}`)
      if (response.status === 401 || response.status === 404) return null
      if (!response.ok) throw new Error('Gagal memuat produk')
      const { data } = await response.json() as { data?: { general?: CheckoutProduct } }
      return data?.general?.id === id ? data.general : null
    }))
    return NextResponse.json({ success: true, data: products }, { headers })
  } catch {
    return NextResponse.json({ success: false, message: 'Harga dan stok belum dapat diperiksa.' }, { status: 502, headers })
  }
}
