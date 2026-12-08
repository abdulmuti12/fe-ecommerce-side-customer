# Integrasi ongkir otomatis KiriminAja
Status: DITUNDA · Service: ecommerce-side-customer / checkout · Diperbarui: 2026-12-08 20:10

## Sedang dikerjakan
Integrasi quote ongkir KiriminAja dan fallback Rp0 khusus development sudah selesai serta teruji. Live sandbox KiriminAja masih menunggu kredensial dan lokasi asal.

## Status terakhir (apa yang sudah terbukti / sudah deploy)
- Route server-only `POST /api/shipping/quote` sudah dibuat; API key tidak masuk client bundle.
- Alamat Emsifa dipetakan ke KiriminAja lewat `GET /api/mitra/v6.1/addresses`, lalu harga diambil dari `POST /api/mitra/v6.1/shipping_price`.
- Checkout memuat ulang opsi saat alamat/kuantitas berubah, otomatis memilih opsi termurah, dan menampilkan ongkir serta estimasi total.
- Berat/nilai barang dihitung server-side dari katalog; fallback berat wajib dikonfigurasi dan tidak ditebak diam-diam.
- Pemetaan alamat dicache satu jam di proses server untuk menekan endpoint pencarian KiriminAja yang rate-limited.
- Jika konfigurasi KiriminAja kosong, development/test mendapat opsi bertanda jelas `Ongkir sementara` Rp0 agar checkout tidak terblokir. Alamat dan produk tetap divalidasi server lebih dulu.
- Guard keamanan fallback: default hanya untuk `development`/`test`, dapat dimatikan dengan `KIRIMINAJA_ALLOW_ZERO_FALLBACK=false`, dan selalu ditolak di `production` meskipun env dipaksa `true`.
- `npm test`: 12/12 lulus (9 test KiriminAja/fallback).
- `tsc --noEmit`: lulus. `npm run build`: lulus, route quote terdaftar dynamic.
- Browser checkout terautentikasi menerima `POST /api/shipping/quote` HTTP 200 dengan konfigurasi kosong; HTTP tanpa sesi tetap 401. Homepage HTTP 200. Dev server aktif di port 3000 saat handoff ditulis.
- Client bundle production tidak memuat nama `KIRIMINAJA_API_KEY` maupun secret fixture pengujian.

## Keputusan penting
- Gunakan REST API resmi langsung, bukan SDK; acuan branch `subm` repo `kiriminaja/docs`.
- API key hanya boleh memakai `KIRIMINAJA_API_KEY`, jangan pernah `NEXT_PUBLIC_*`.
- Fallback Rp0 tidak boleh diperluas ke production atau ke error upstream/alamat/berat; hanya kondisi konfigurasi KiriminAja kosong yang diperbolehkan.
- Saved address dipakai untuk quote presisi karena memiliki kecamatan/kelurahan; alamat manual lama tetap bisa checkout dengan konfirmasi ongkir manual.
- Checkout backend Go saat ini menolak field ongkir tambahan (`DisallowUnknownFields`), sehingga perubahan ini menghitung dan menampilkan estimasi tetapi belum menyimpan pilihan kurir/ongkir ke receipt/order.

## Langkah berikutnya
1. Owner mengisi `.env.local`: `KIRIMINAJA_API_KEY`, `KIRIMINAJA_ORIGIN_DISTRICT_ID`, opsional origin subdistrict/couriers. Fallback development aktif otomatis sampai konfigurasi tersedia.
2. Pastikan katalog menyediakan `weight_grams`/`weight`/`berat`, atau isi `KIRIMINAJA_DEFAULT_WEIGHT_GRAMS` dengan angka yang disetujui owner.
3. Restart dev server dan live-test minimal dua alamat (dalam kota dan luar provinsi), cocokkan ongkir dengan dashboard/Postman KiriminAja.
4. Jika ongkir harus menjadi nilai final order, perlu perubahan terpisah di `../go-shoplite`: schema + validasi quote server-side + receipt + idempotency hash. Jangan sekadar mempercayai cost dari browser.
5. Setelah live test lulus, hapus handoff ini atau lanjutkan handoff backend bila scope penyimpanan ongkir disetujui.

## Jangan lakukan (jebakan yang sudah ditemukan)
- Jangan kirim ID Emsifa langsung sebagai ID district KiriminAja; namespace ID berbeda.
- Jangan menerima berat, item value, atau ongkir mentah dari browser sebagai sumber tepercaya.
- Jangan mengubah guard menjadi `NODE_ENV !== 'production'`; fallback hanya boleh memakai allowlist eksplisit `development`/`test`.
- Jangan memilih hasil pencarian alamat hanya dari nama kecamatan; nama sama ada di banyak kota. Cocokkan kecamatan + kota + provinsi + kode pos.
- Jangan klaim ongkir tersimpan ke pesanan sebelum backend Go diperluas; sekarang baru quote/estimasi checkout.
