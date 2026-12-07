'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Menu, Search, X } from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { CartLink } from '@/components/cart-link'
import { ProductCardDetails } from '@/components/product-card-details'
import { ProductPrice } from '@/components/product-price'
import type { CartProduct } from '@/lib/cart'

type Product = CartProduct & {
  sku_product?: string
  category?: string
  product_type?: string
  brand?: string
  image1?: string
  description?: string
  color?: string
  size?: string
  dimention?: string
}
type ApiResponse<T> = { data?: T; message?: string }
type ProductPage = { data?: Product[]; current_page?: number; last_page?: number; total?: number }
type Category = { id: number; name: string }

const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '')

async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  if (!response.ok) throw new Error('Katalog belum dapat dimuat.')
  const result = await response.json() as ApiResponse<T>
  return result.data as T
}

export default function ProductPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Product | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const availableCategories = useMemo(() => categories.filter((item) => item.name), [categories])

  useEffect(() => {
    let active = true
    apiGet<Category[]>('/api/part-category').then((items) => { if (active) setCategories(items || []) }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ page: String(page) })
    if (query.trim()) params.set('name', query.trim())
    if (category) params.set('category_id', category)
    apiGet<ProductPage>(`/api/product?${params.toString()}`)
      .then((result) => { if (active) { setProducts(result.data || []); setLastPage(result.last_page || 1) } })
      .catch((reason: Error) => { if (active) setError(reason.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, query, category, retry])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="announcement"><span>Ruang yang baik dimulai dari pilihan yang tepat.</span><span>Pengiriman ke seluruh Indonesia <ArrowUpRight size={13} /></span></div>
      <header className="site-header">
        <Link href="/" className="wordmark" aria-label="Shoplite Beranda">shoplite<span>.</span></Link>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
          <Link className="current-nav" href="/product" onClick={() => setMenuOpen(false)}>Produk</Link>
          <Link href="/#koleksi" onClick={() => setMenuOpen(false)}>Belanja</Link>
          <Link href="/#cerita" onClick={() => setMenuOpen(false)}>Cerita kami</Link>
          <Link href="/#newsletter" onClick={() => setMenuOpen(false)}>Jurnal</Link>
        </nav>
        <div className="header-actions">
          <Link className="account-link" href="/account" prefetch={false}>Akun</Link>
          <CartLink />
          <button className="icon-button menu-toggle" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>

      <section className="products-intro">
        <p className="eyebrow">KATALOG SHOPLITE</p>
        <div className="products-intro-row"><h1>Objek untuk<br /><em>hidup sehari-hari.</em></h1><p>Pilihan furnitur dan benda yang dirancang dengan perhatian, untuk menemani ruang dan keseharian Anda.</p></div>
        <div className="products-breadcrumb"><Link href="/">Beranda</Link><span>/</span><span>Produk</span><span className="products-count">{loading ? 'Memuat koleksi...' : error ? 'Katalog tidak tersedia' : `${products.length} produk ditampilkan`}</span></div>
      </section>

      <section className="products-catalog" id="katalog" aria-label="Katalog produk">
        <div className="products-toolbar">
          <div className="category-list" aria-label="Filter kategori">
            <button className={!category ? 'active' : ''} onClick={() => { setCategory(''); setPage(1) }}>Semua produk</button>
            {availableCategories.map((item) => <button key={item.id} className={category === String(item.id) ? 'active' : ''} onClick={() => { setCategory(String(item.id)); setPage(1) }}>{item.name}</button>)}
          </div>
          <label className="search-box"><Search size={16} /><span className="sr-only">Cari produk</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Cari produk" /></label>
        </div>

        {loading ? <div className="loading-state" aria-live="polite"><span className="loader" />Menyiapkan koleksi...</div> : error ? <div className="empty-state"><span className="eyebrow">KONEKSI KATALOG</span><h2>Koleksi belum dapat dimuat.</h2><p>Pastikan layanan katalog tersedia, lalu coba kembali.</p><button className="outline-button" onClick={() => setRetry((value) => value + 1)}>Coba lagi <ArrowRight size={15} /></button></div> : products.length ? <>
          <div className="product-grid">{products.map((product, index) => <article className="product-card" key={product.id}><button className="product-image" onClick={() => setSelected(product)} aria-label={`Lihat detail ${product.name}`}>{product.image1 ? <img src={product.image1} alt={product.name} loading={index > 3 ? 'lazy' : 'eager'} /> : <div className="image-fallback"><span>{product.category || 'SHOPLITE'}</span></div>}<span className="product-number">{String(index + 1 + (page - 1) * 12).padStart(2, '0')}</span></button><ProductCardDetails product={product} onOpen={() => setSelected(product)} /></article>)}</div>
          <div className="pagination"><span>Halaman {page} dari {lastPage}</span><div><button aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => setPage(page - 1)}><ArrowLeft size={16} /></button><button aria-label="Halaman selanjutnya" disabled={page >= lastPage} onClick={() => setPage(page + 1)}><ArrowRight size={16} /></button></div></div>
        </> : <div className="empty-state"><span className="eyebrow">BELUM ADA HASIL</span><h2>Belum ada produk yang cocok.</h2><p>Coba kata kunci lain atau lihat semua koleksi.</p><button className="outline-button" onClick={() => { setQuery(''); setCategory('') }}>Lihat semua produk <ArrowRight size={15} /></button></div>}
      </section>

      <footer className="site-footer"><Link href="/" className="wordmark">shoplite<span>.</span></Link><p>Benda pilihan untuk ruang yang bermakna.</p><div><Link href="/product">Produk</Link><Link href="/#cerita">Tentang kami</Link><Link href="/#newsletter">Hubungi kami</Link></div><small>© 2026 Shoplite. Dibuat dengan perhatian.</small></footer>
      {selected && <ProductDetail product={selected} onClose={() => setSelected(null)} />}
    </main>
  )
}

function ProductDetail({ product, onClose }: { product: Product; onClose: () => void }) {
  const [detail, setDetail] = useState(product)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    apiGet<{ general?: Product }>(`/api/product/${product.id}`).then((result) => { if (active && result.general) setDetail(result.general) }).catch(() => {}).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [product.id])
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', closeOnEscape)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', closeOnEscape); document.body.style.overflow = '' }
  }, [onClose])
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="detail-modal" role="dialog" aria-modal="true" aria-labelledby="product-detail-title"><button className="modal-close" onClick={onClose} aria-label="Tutup detail produk"><X size={20} /></button><div className="detail-image">{detail.image1 ? <img src={detail.image1} alt={detail.name} /> : <div className="image-fallback"><span>{detail.category || 'SHOPLITE'}</span></div>}</div><div className="detail-content"><p className="eyebrow">{detail.brand || detail.category || 'PILIHAN SHOPLITE'}</p><h2 id="product-detail-title">{detail.name}</h2><p className="detail-price"><ProductPrice product={detail} /></p><p className="detail-description">{loading ? 'Memuat detail produk...' : detail.description || 'Benda pilihan yang dirancang untuk menemani keseharian Anda.'}</p><div className="detail-specs">{detail.color && <div><span>Warna</span><strong>{detail.color}</strong></div>}{detail.size && <div><span>Ukuran</span><strong>{detail.size}</strong></div>}{detail.stock !== undefined && <div><span>Ketersediaan</span><strong>{detail.stock > 0 ? 'Tersedia' : 'Stok habis'}</strong></div>}{detail.dimention && <div><span>Dimensi</span><strong>{detail.dimention}</strong></div>}</div><AddToCart key={detail.id} product={detail} /></div></section></div>
}
