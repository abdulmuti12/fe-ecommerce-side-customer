'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Heart, Menu, Search, SlidersHorizontal, X } from 'lucide-react'
import { CartLink } from '@/components/cart-link'
import { ProductCardDetails } from '@/components/product-card-details'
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
  recomended_products?: Product[]
}

type ApiEnvelope<T> = { success?: boolean; data?: T; message?: string }
type PageData = { data?: Product[]; current_page?: number; last_page?: number; total?: number }

const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '')

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  if (!response.ok) throw new Error('Katalog belum dapat dimuat.')
  const json = await response.json() as ApiEnvelope<T>
  return json.data as T
}

export default function Page() {
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Semua produk')
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([])
  const [saved, setSaved] = useState<number[]>([])
  const [mobileMenu, setMobileMenu] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const params = new URLSearchParams({ page: String(page) })
    if (query.trim()) params.set('name', query.trim())
    if (category !== 'Semua produk') params.set('category_id', category)
    getJson<PageData>(`/api/product?${params.toString()}`)
      .then((result) => {
        if (!active) return
        setProducts(result.data || [])
        setLastPage(result.last_page || 1)
      })
      .catch((reason: Error) => { if (active) setError(reason.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page, query, category])

  useEffect(() => {
    let active = true
    getJson<Array<{ id: number; name: string }>>('/api/part-category')
      .then((result) => { if (active) setCategories(result) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const filteredCategories = useMemo(() => categories.filter((item) => item.name), [categories])
  const toggleSaved = (id: number) => setSaved((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="announcement"><span>Ruang yang baik dimulai dari pilihan yang tepat.</span><span>Pengiriman ke seluruh Indonesia <ArrowUpRight size={13} /></span></div>
      <header className="site-header">
        <a href="#top" className="wordmark" aria-label="Shoplite Beranda">shoplite<span>.</span></a>
        <nav className={`main-nav ${mobileMenu ? 'is-open' : ''}`} aria-label="Navigasi utama">
          <a href="/product" onClick={() => setMobileMenu(false)}>Produk</a>
          <a href="#koleksi" onClick={() => setMobileMenu(false)}>Belanja</a>
          <a href="#cerita" onClick={() => setMobileMenu(false)}>Cerita kami</a>
          <a href="#newsletter" onClick={() => setMobileMenu(false)}>Jurnal</a>
        </nav>
        <div className="header-actions">
          <Link className="account-link" href="/account" prefetch={false}>Akun</Link>
          <CartLink />
          <button className="icon-button menu-toggle" aria-label={mobileMenu ? 'Tutup menu' : 'Buka menu'} onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={21} /> : <Menu size={21} />}</button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy"><p className="eyebrow">OBJEK UNTUK HIDUP SEHARI-HARI</p><h1>Lebih tenang,<br />lebih <em>berarti.</em></h1><p className="hero-description">Temukan furnitur dan benda pilihan yang menghadirkan rasa nyaman, tanpa berlebihan.</p><a className="text-link" href="#koleksi">Jelajahi koleksi <ArrowDown size={15} /></a><div className="hero-index"><span>01</span><span className="index-line"/><span>RUANG PILIHAN</span></div></div>
        <div className="hero-image" role="img" aria-label="Ruang keluarga dengan kursi rotan dan furnitur pilihan"><div className="image-caption"><span>Objek yang bertahan melampaui musim.</span><span>01 / 04</span></div></div>
      </section>

      <section className="value-strip" aria-label="Keunggulan Shoplite"><div><span className="value-mark">01</span><p>Dipilih dengan cermat</p></div><div><span className="value-mark">02</span><p>Material yang jujur</p></div><div><span className="value-mark">03</span><p>Dibuat untuk digunakan</p></div><a href="#cerita">Kenali Shoplite <ArrowUpRight size={14} /></a></section>

      <section className="collection-section" id="koleksi">
        <div className="section-heading"><div><p className="eyebrow">KATALOG PILIHAN</p><h2>Temukan yang <em>tepat.</em></h2></div><p className="section-note">Benda sehari-hari, dipilih untuk menemani lebih lama.</p></div>
        <div className="catalog-controls">
          <div className="category-list" aria-label="Filter kategori"><button className={category === 'Semua produk' ? 'active' : ''} onClick={() => { setCategory('Semua produk'); setPage(1) }}>Semua produk</button>{filteredCategories.map((item) => <button key={item.id} className={category === String(item.id) ? 'active' : ''} onClick={() => { setCategory(String(item.id)); setPage(1) }}>{item.name}</button>)}</div>
          <label className="search-box"><Search size={16} /><span className="sr-only">Cari produk</span><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Cari benda pilihan" /><SlidersHorizontal size={15} /></label>
        </div>
        {loading ? <div className="loading-state" aria-live="polite"><span className="loader" />Menyiapkan koleksi...</div> : error ? <div className="empty-state"><span className="eyebrow">KONEKSI KATALOG</span><h3>Koleksi belum dapat dimuat.</h3><p>Pastikan layanan katalog tersedia, lalu coba kembali.</p><button className="outline-button" onClick={() => setPage((current) => current)}>Coba lagi <ArrowRight size={15} /></button></div> : products.length ? <><div className="product-grid">{products.map((product, index) => {
          const href = `/product/${product.id}`
          return <article className="product-card" key={product.id}><Link className="product-image" href={href} aria-label={`Lihat detail ${product.name}`}>{product.image1 ? <img src={product.image1} alt={product.name} loading={index > 3 ? 'lazy' : 'eager'} /> : <div className="image-fallback"><span>{product.category || 'SHOPLITE'}</span></div>}<span className="product-number">{String(index + 1 + (page - 1) * 12).padStart(2, '0')}</span></Link><button className={`save-button ${saved.includes(product.id) ? 'is-saved' : ''}`} onClick={() => toggleSaved(product.id)} aria-label={saved.includes(product.id) ? `Hapus ${product.name} dari favorit` : `Simpan ${product.name}`}><Heart size={17} fill={saved.includes(product.id) ? 'currentColor' : 'none'} /></button><ProductCardDetails product={product} href={href} showAddToCart={false} /></article>
        })}</div><div className="pagination"><span>Halaman {page} dari {lastPage}</span><div><button aria-label="Halaman sebelumnya" disabled={page <= 1} onClick={() => setPage(page - 1)}><ArrowLeft size={16} /></button><button aria-label="Halaman selanjutnya" disabled={page >= lastPage} onClick={() => setPage(page + 1)}><ArrowRight size={16} /></button></div></div></> : <div className="empty-state"><span className="eyebrow">BELUM ADA HASIL</span><h3>Benda yang dicari belum ditemukan.</h3><p>Coba kata kunci lain atau lihat semua produk pilihan kami.</p><button className="outline-button" onClick={() => { setQuery(''); setCategory('Semua produk') }}>Lihat semua produk <ArrowRight size={15} /></button></div>}
      </section>

      <section className="story-section" id="cerita"><div className="story-image" role="img" aria-label="Detail tekstur material furnitur alami"><span>RUANG YANG TERASA SEPERTI RUMAH</span></div><div className="story-copy"><p className="eyebrow">TENTANG SHOPLITE</p><h2>Yang sederhana,<br />bisa terasa <em>istimewa.</em></h2><p>Kami percaya benda yang baik tidak perlu banyak bicara. Bentuk yang jujur, bahan yang nyaman disentuh, dan detail yang dipikirkan baik-baik—untuk ruang yang benar-benar Anda tinggali.</p><a className="text-link" href="#koleksi">Lihat pilihan kami <ArrowRight size={15} /></a><span className="story-footnote">DIPILIH UNTUK HIDUP YANG NYATA, SETIAP HARI.</span></div></section>

      <section className="newsletter" id="newsletter"><div><p className="eyebrow">SURAT DARI SHOPLITE</p><h2>Ruang untuk<br /><em>inspirasi baru.</em></h2></div><NewsletterForm onSuccess={() => setNotice('Terima kasih. Email Anda sudah terdaftar.')} /></section>
      <footer className="site-footer"><a href="#top" className="wordmark">shoplite<span>.</span></a><p>Benda pilihan untuk ruang yang bermakna.</p><div><a href="#koleksi">Koleksi</a><a href="#cerita">Tentang kami</a><a href="#newsletter">Hubungi kami</a></div><small>© 2026 Shoplite. Dibuat dengan perhatian.</small></footer>

      {notice && <div className="toast" role="status"><Check size={16} />{notice}<button aria-label="Tutup" onClick={() => setNotice('')}><X size={15} /></button></div>}
    </main>
  )
}

function NewsletterForm({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [message, setMessage] = useState('')
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setState('loading')
    setMessage('')
    try {
      const response = await fetch(`${apiBase}/api/email-subscriber`, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result?.error?.email?.[0] || result?.message || 'Email belum dapat didaftarkan.')
      onSuccess(); setEmail(''); setState('idle')
    } catch (error) { setState('error'); setMessage(error instanceof Error ? error.message : 'Terjadi kendala. Silakan coba lagi.') }
  }
  return <form className="newsletter-form" onSubmit={submit}><label htmlFor="newsletter-email">Dapatkan kabar pilihan terbaru kami.</label><div><input id="newsletter-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Alamat email Anda" /><button type="submit" disabled={state === 'loading'} aria-label="Daftar email">{state === 'loading' ? 'Mengirim...' : <ArrowRight size={19} />}</button></div>{message && <p className="form-error" role="alert">{message}</p>}<small>Dengan mendaftar, Anda menyetujui menerima kabar berkala dari Shoplite.</small></form>
}
