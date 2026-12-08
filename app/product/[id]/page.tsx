'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { CartLink } from '@/components/cart-link'
import { ProductPrice } from '@/components/product-price'
import type { CartProduct } from '@/lib/cart'

type Product = CartProduct & {
  sku_product?: string
  category?: string
  product_type?: string
  brand?: string
  brand_link?: string
  image1?: string | null
  image2?: string | null
  image3?: string | null
  image4?: string | null
  image5?: string | null
  image6?: string | null
  description?: string
  color?: string
  size?: string
  dimention?: string
  mades?: Array<{ id: number; name: string }>
  recomended_products?: Array<Pick<Product, 'id' | 'name' | 'brand' | 'image1'>>
}

type ApiEnvelope<T> = { data?: T; message?: string }

const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '')
const imageKeys = ['image1', 'image2', 'image3', 'image4', 'image5', 'image6'] as const
const stockNumber = new Intl.NumberFormat('id-ID')

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setID] = useState('')
  const [product, setProduct] = useState<Product | null>(null)
  const [activeImage, setActiveImage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    params.then(({ id: productID }) => { if (active) setID(productID) })
    return () => { active = false }
  }, [params])

  useEffect(() => {
    if (!id) return
    if (!/^[1-9]\d*$/.test(id)) {
      setError('Alamat produk tidak valid.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetch(`${apiBase}/api/product/${id}`, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as ApiEnvelope<{ general?: Product }>
        if (!response.ok || !result.data?.general) throw new Error(result.message || 'Produk tidak ditemukan.')
        return result.data.general
      })
      .then((detail) => {
        setProduct(detail)
        setActiveImage(imageKeys.map((key) => detail[key]).find((image): image is string => Boolean(image)) || '')
      })
      .catch((reason: Error) => { if (reason.name !== 'AbortError') setError(reason.message || 'Detail produk belum dapat dimuat.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [id])

  const images = useMemo(() => product ? imageKeys.map((key) => product[key]).filter((image): image is string => Boolean(image)) : [], [product])
  const recommendations = product?.recomended_products?.filter((item) => item.id !== product.id) || []

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="announcement"><span>Ruang yang baik dimulai dari pilihan yang tepat.</span><span>Pengiriman ke seluruh Indonesia <ArrowUpRight size={13} /></span></div>
      <ProductHeader />

      <section className="product-detail-page" aria-labelledby="product-name">
        <nav className="product-detail-breadcrumb" aria-label="Breadcrumb"><Link href="/">Beranda</Link><span>/</span><Link href="/product">Produk</Link>{product && <><span>/</span><span>{product.name}</span></>}</nav>

        {loading ? <div className="loading-state product-detail-state" aria-live="polite"><span className="loader" />Memuat detail produk...</div> : error || !product ? <div className="empty-state product-detail-state"><span className="eyebrow">DETAIL PRODUK</span><h1>Produk belum dapat ditampilkan.</h1><p>{error || 'Produk tidak ditemukan.'}</p><Link className="outline-button" href="/product"><ArrowLeft size={15} /> Kembali ke katalog</Link></div> : <>
          <article className="product-detail-layout">
            <div className="product-gallery">
              <div className="product-gallery-main">
                {activeImage ? <img src={activeImage} alt={`${product.name} - gambar utama`} /> : <div className="image-fallback"><span>{product.category || 'SHOPLITE'}</span></div>}
              </div>
              {images.length > 1 && <div className="product-thumbnails" aria-label={`Galeri ${product.name}`}>
                {images.map((image, index) => <button key={image} type="button" className={activeImage === image ? 'is-active' : ''} onClick={() => setActiveImage(image)} aria-label={`Tampilkan gambar ${index + 1}`} aria-pressed={activeImage === image}><img src={image} alt={`${product.name} - gambar ${index + 1}`} /></button>)}
              </div>}
            </div>

            <div className="product-detail-summary">
              <p className="eyebrow">{product.brand || product.category || 'PILIHAN SHOPLITE'}</p>
              <h1 id="product-name">{product.name}</h1>
              <p className="product-detail-price"><ProductPrice product={product} /></p>
              <p className="product-detail-description">{product.description || 'Benda pilihan yang dirancang untuk menemani keseharian Anda.'}</p>
              <p className={`product-availability ${product.stock && product.stock > 0 ? 'is-available' : ''}`}>{product.stock && product.stock > 0 ? `Tersedia · ${stockNumber.format(product.stock)} unit` : 'Stok habis'}</p>
              <AddToCart key={product.id} product={product} />

              <section className="product-information" aria-labelledby="product-information-title">
                <h2 id="product-information-title">Informasi produk</h2>
                <dl>
                  {product.sku_product && <div><dt>SKU</dt><dd>{product.sku_product}</dd></div>}
                  {product.category && <div><dt>Kategori</dt><dd>{product.category}</dd></div>}
                  {product.product_type && <div><dt>Tipe produk</dt><dd>{product.product_type}</dd></div>}
                  {product.brand && <div><dt>Merek</dt><dd>{product.brand}</dd></div>}
                  {!!product.mades?.length && <div><dt>Material</dt><dd>{product.mades.map((material) => material.name).join(', ')}</dd></div>}
                  {product.color && <div><dt>Warna</dt><dd>{product.color}</dd></div>}
                  {product.size && <div><dt>Ukuran</dt><dd>{product.size}</dd></div>}
                  {product.dimention && <div><dt>Dimensi</dt><dd>{product.dimention}</dd></div>}
                  <div><dt>Status</dt><dd>{product.status?.trim().toLowerCase() === 'active' ? 'Aktif' : product.status || 'Tidak tersedia'}</dd></div>
                  <div><dt>Stok</dt><dd>{typeof product.stock === 'number' ? `${stockNumber.format(product.stock)} unit` : 'Belum tersedia'}</dd></div>
                </dl>
              </section>
            </div>
          </article>

          {recommendations.length > 0 && <section className="recommended-products" aria-labelledby="recommended-products-title"><div><p className="eyebrow">PILIHAN LAIN</p><h2 id="recommended-products-title">Produk terkait</h2></div><div className="recommended-products-grid">{recommendations.map((item) => <Link key={item.id} href={`/product/${item.id}`}><div>{item.image1 ? <img src={item.image1} alt={item.name} /> : <div className="image-fallback"><span>SHOPLITE</span></div>}</div><span>{item.brand || 'PILIHAN SHOPLITE'}</span><strong>{item.name}</strong></Link>)}</div></section>}
        </>}
      </section>

      <footer className="site-footer"><Link href="/" className="wordmark">shoplite<span>.</span></Link><p>Benda pilihan untuk ruang yang bermakna.</p><div><Link href="/product">Produk</Link><Link href="/#cerita">Tentang kami</Link><Link href="/#newsletter">Hubungi kami</Link></div><small>© 2026 Shoplite. Dibuat dengan perhatian.</small></footer>
    </main>
  )
}

function ProductHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  return <header className="site-header">
    <Link href="/" className="wordmark" aria-label="Shoplite Beranda">shoplite<span>.</span></Link>
    <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Navigasi utama">
      <Link className="current-nav" href="/product" onClick={() => setMenuOpen(false)}>Produk</Link>
      <Link href="/#koleksi" onClick={() => setMenuOpen(false)}>Belanja</Link>
      <Link href="/#cerita" onClick={() => setMenuOpen(false)}>Cerita kami</Link>
      <Link href="/#newsletter" onClick={() => setMenuOpen(false)}>Jurnal</Link>
    </nav>
    <div className="header-actions"><Link className="account-link" href="/account" prefetch={false}>Akun</Link><CartLink /><button className="icon-button menu-toggle" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button></div>
  </header>
}
