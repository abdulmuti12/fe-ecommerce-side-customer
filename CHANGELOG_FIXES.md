# Catatan Perbaikan

### Fix #14 — Customer dapat membatalkan dan mengikuti pengiriman

| Item | Detail |
|---|---|
| Tanggal | 2026-12-14 |
| File | API akun, bukti dan riwayat, `components/cancel-customer-order.tsx`, `lib/order-status.mjs` |
| Masalah | Bukti dan riwayat belum menampilkan tenggat, resi, atau perubahan status setelah pembayaran. |
| Akar | Frontend hanya menampilkan status pembayaran dan belum menyediakan alur pembatalan. |
| Fix | Tampilkan tenggat dan resi, tampilkan status kiriman dan refund pada bukti/riwayat, dan hubungkan pembatalan checkout belum dibayar ke API dengan sesi customer. |
| Verifikasi | 23 tes frontend dan TypeScript lulus. Uji HTTP memeriksa pembatalan lewat API frontend. Chrome menampilkan resi dan perubahan status sampai dana dikembalikan. |
| Pelajaran | Pisahkan informasi status pesanan dari status pembayaran supaya status Dikirim, Selesai, dan Kedaluwarsa terlihat. |
| Log Keyword | `cancel-order`, `tracking_number`, `payment_due_at` |
| Deploy | Frontend lokal pada port 3000. |

### Fix #13 — Riwayat pesanan tersedia pada sesi login baru

| Item | Detail |
|---|---|
| Tanggal | 2026-12-14 |
| File | `app/account/orders/page.tsx`, `components/account-orders.tsx`, checkout dan bukti pesanan |
| Masalah | Riwayat pesanan kosong setelah data browser dihapus atau customer pindah perangkat. |
| Akar | Halaman akun membaca daftar request ID dari localStorage. |
| Fix | Muat riwayat langsung dari backend dengan sesi akun. Hapus pencatatan ID untuk riwayat di browser dan pertahankan pembersihan keranjang setelah checkout. |
| Verifikasi | 22 tes frontend dan TypeScript lulus. Permintaan halaman dari sesi baru, tanpa data localStorage, menampilkan dua halaman riwayat, status lunas, dan tautan bukti milik akun. |
| Pelajaran | Simpan riwayat checkout di backend agar pesanan tersedia di setiap perangkat. |
| Log Keyword | `/account/orders`, `checkout-history`, `shoplite-orders` |
| Deploy | Frontend customer lokal pada port 3000. |

### Fix #12 — Ongkir menjadi bagian dari total transaksi

| Item | Detail |
|---|---|
| Tanggal | 2026-12-14 |
| File | `components/checkout-form.tsx`, `lib/checkout.ts`, `lib/checkout-transaction.mjs`, bukti checkout |
| Masalah | Checkout hanya menampilkan estimasi ongkir; pilihan kurir dan biaya tidak ikut dikirim atau ditampilkan sebagai nilai transaksi final. |
| Akar | State `selectedShipping` berhenti di frontend dan payload checkout hanya membawa alamat. |
| Fix | Sertakan kurir, layanan, ETA, dan biaya ongkir pada payload; tampilkan ongkir serta total transaksi pada bukti pesanan. Backend menghitung ulang total dari subtotal produk + biaya ongkir dan memakai Rp0 hanya saat ongkir memang tidak dikonfigurasi. |
| Verifikasi | 22/22 test frontend, TypeScript, dan production build webpack lulus. |
| Pelajaran | Estimasi yang dipilih customer harus menjadi bagian dari payload idempotensi dan receipt, bukan hanya state tampilan. |
| Log Keyword | `shipping_cost`, `shipping_service`, `total_payment`, `checkout-final-total` |
| Deploy | ✅ LIVE lokal 2026-12-14; frontend port 3000 dan backend port 8080 aktif setelah migrasi database. |

### Fix #11 — Customer melihat semua item dengan satu kode transaksi

| Item | Detail |
|---|---|
| Tanggal | 2026-12-10 |
| File | `lib/checkout.ts`, `lib/customer-orders.ts`, API akun, riwayat dan bukti checkout |
| Masalah | Daftar pesanan hanya menampilkan ringkasan produk dan kode order. |
| Akar | API perantara membuang rincian pembelian sebelum mengirimkannya ke halaman akun. |
| Fix | Teruskan kode transaksi dan rincian item. Tampilkan setiap item, jumlah, dan subtotal dalam kartu pesanan dan tampilkan kode pembayaran yang sama pada bukti. |
| Verifikasi | Chrome menampilkan 3 produk dalam satu kartu pesanan dan bukti Rp400.000 berubah ke status lunas setelah 1 konfirmasi admin. TypeScript, 20 unit test, dan build Webpack lulus. |
| Pelajaran | Riwayat dan bukti perlu menampilkan kode transaksi dan status pembayaran yang sama dari backend. |
| Log Keyword | `transaction_code`, `account-orders`, `checkout/selesai` |
| Deploy | Build lokal di port 3000. |

### Fix #10 — Status pesanan tertinggal setelah pembayaran berubah

| Item | Detail |
|---|---|
| Tanggal | 2026-12-09 |
| File | `components/account-orders.tsx`, `app/api/account/[operation]/route.ts`, `lib/order-status.mjs`, `lib/customer-orders.ts`, `lib/checkout.ts`, dan receipt repository Go |
| Masalah | `/account/orders` tetap menampilkan “Menunggu pembayaran” setelah `transaction.payment_status` berubah. |
| Akar | Kartu pesanan memakai `order.status`, sedangkan endpoint receipt mengembalikan `payment_status` dari snapshot JSON saat checkout dan tidak membaca ulang transaksi. |
| Fix | Backend menyegarkan status dari baris transaksi setiap receipt dibaca. Frontend memprioritaskan `transaction.payment_status`, mendukung field top-level lama, lalu memakai status pembayaran sebagai label kartu pesanan. |
| Verifikasi | 16/16 test frontend dan seluruh test Go lulus; TypeScript dan production build lulus. Database development memiliki 3/3 receipt dengan snapshot lama dan ketiganya mengembalikan status transaksi terbaru setelah fix. Endpoint receipt tanpa sesi tetap HTTP 401. |
| Pelajaran | Data receipt yang tetap boleh disimpan sebagai snapshot, tetapi status pembayaran yang berubah harus dibaca dari sumber transaksi terkini. |
| Log Keyword | `account-orders-payment-status`, `transaction.payment_status`, `stale receipt_json`, `orderDisplayStatus` |
| Deploy | ✅ LIVE lokal 2026-12-09; frontend port 3000 dan API port 8080 sudah direstart. |

### Fix #9 — Harga diskon tampil dari katalog sampai bukti pesanan

| Item | Detail |
|---|---|
| Tanggal | 2026-12-06 |
| File | `app/page.tsx`, `app/product/page.tsx`, `components/product-price.tsx`, keranjang dan checkout |
| Masalah | Daftar produk, keranjang, dan checkout selalu menampilkan harga awal. |
| Akar | Kontrak produk dan ringkasan belanja hanya memakai `price`. |
| Fix | Tampilkan `sale_price`, harga awal yang dicoret, dan persentase diskon. Ambil ulang harga keranjang dari katalog dan kirim harga jual pada checkout. |
| Verifikasi | 17 pemeriksaan Chrome lulus. Perubahan diskon 25% ke 30% menurunkan subtotal dua produk dari Rp200.000 ke Rp190.000 pada keranjang, checkout, dan bukti pesanan. TypeScript, 3 tes frontend, dan build Webpack lulus. |
| Pelajaran | Harga di localStorage adalah cadangan saat katalog belum selesai dimuat. Gunakan harga jual dari backend untuk konfirmasi pesanan. |
| Log Keyword | `diskon produk`, `sale_price`, `expected_unit_price` |
| Deploy | Diverifikasi di lingkungan lokal. |

### Fix #8 — Produk masuk keranjang sebelum checkout

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/cart/page.tsx`, `components/add-to-cart.tsx`, `components/cart-contents.tsx`, `components/cart-checkout.tsx`, `components/checkout-form.tsx`, `lib/cart.ts`, dan checkout Go |
| Masalah | Kartu dan modal pada Fix #7 langsung membuka checkout. Customer belum bisa menyimpan beberapa pilihan sebelum memesan. |
| Akar | Belum ada keranjang browser, dan endpoint Go hanya menerima satu produk per checkout. |
| Fix | Tambahkan keranjang yang bertahan setelah reload dengan pengaturan jumlah dan hapus. Validasi ulang harga dan stok untuk checkout keranjang. Go mencatat semua item dalam satu transaksi dan membuat satu bukti gabungan. Produk dikurangi dari keranjang setelah checkout terkonfirmasi. |
| Verifikasi | Chrome mobile lulus 15 pemeriksaan, termasuk kartu, modal, reload, login, subtotal Rp45.000, dan dua produk pada satu bukti. API terisolasi menghasilkan HTTP 201 untuk checkout, 200 untuk retry dengan urutan item terbalik, 409 untuk harga atau stok tidak sesuai, serta rollback saat penulisan item kedua dipaksa gagal. TypeScript, build Webpack, dan unit test Go lulus. |
| Pelajaran | Simpan request ID untuk seluruh checkout dan kunci produk menurut urutan ID. Hapus hanya jumlah yang sudah diproses setelah pesanan terkonfirmasi. |
| Log Keyword | `customer-cart`, `/cart`, `/checkout?cart=1`, `shoplite-cart:v1` |
| Deploy | ✅ LIVE lokal 2026-12-06. Halaman keranjang HTTP 200 dan checkout meneruskan tamu ke login. |

### Fix #7 — Checkout langsung dari kartu produk dan stok terlihat di katalog

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/page.tsx`, `app/product/page.tsx`, `app/globals.css`, `components/product-card-details.tsx`, `components/buy-product.tsx` |
| Masalah | Jumlah stok belum tampil di kartu dan tombol checkout dari Fix #3 hanya ada di modal produk. |
| Akar | Tampilan kartu hanya merender merek, nama, dan harga. Header belum memiliki pintasan belanja. |
| Fix | Tambah jumlah stok dan tombol Checkout di kartu beranda dan katalog, samakan tombolnya dengan modal, serta tambahkan ikon belanja yang menuju katalog. Produk dengan stok habis menampilkan checkout nonaktif. |
| Verifikasi | TypeScript, 3 unit test frontend, dan 10 pemeriksaan Chrome mobile lulus. Katalog lokal mengirim dua produk dengan stok 12 dan 5. Klik checkout di kartu dan modal mempertahankan ID produk pada pengalihan login. Respons uji dengan stok 0 menonaktifkan checkout di kedua tampilan. |
| Pelajaran | Gunakan satu komponen checkout untuk kartu dan modal. Uji stok yang berubah ketika modal memuat data terbaru. |
| Log Keyword | `product-checkout`, `product-stock`, `shop-link`, `/product#katalog` |
| Deploy | ✅ LIVE lokal 2026-12-06. |

### Fix #6 — Customer dapat mengedit alamat tersimpan dari `/akun/address`

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `components/account-addresses.tsx`, `app/api/account/[operation]/route.ts`, handler dan repository alamat di Go |
| Masalah | Halaman akun hanya menyediakan tambah dan hapus alamat. |
| Akar | Form hanya punya mode tambah dan API customer belum menyediakan update alamat. |
| Fix | Gunakan form yang sama untuk tambah dan edit. Isi nilai lama, sediakan pilihan ganti wilayah, validasi kepemilikan dan wilayah di Go, serta simpan pergantian alamat utama dalam satu transaksi. |
| Verifikasi | Go, 3 unit test frontend, TypeScript, dan Webpack lulus. Chrome menampilkan data lama, membatalkan draf, mengganti Sukarasa `40152` ke Isola `40154`, lalu menemukan satu kartu yang sama setelah reload. API menolak edit lintas akun HTTP 404. Dua update paralel menyisakan satu alamat utama. |
| Pelajaran | Tes penyimpanan dengan ID customer dan alamat berbeda. Lookup GORM awal memakai ulang struct tujuan sehingga edit pemilik sempat HTTP 404. Struct terpisah memulihkan HTTP 200. |
| Log Keyword | `/akun/address`, `update-address`, `SaveCustomerAddress` |
| Deploy | ✅ LIVE lokal 2026-12-06. Go :8080 sehat dan proxy edit menolak request tanpa sesi HTTP 401. |

### Fix #5 — Dropdown alamat terisi dari katalog wilayah Emsifa

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `components/account-addresses.tsx`, `lib/address-regions.mjs`, `tests/address-regions.test.mjs`, dan importer serta endpoint wilayah Go |
| Masalah | Form tambah alamat pada Fix #4 tidak bisa memilih provinsi karena katalog wilayah Go kosong. |
| Akar | Database lokal belum memiliki data wilayah. Kode wilayah bertitik dari sumber Emsifa tidak sesuai dengan ID numerik tabel master lama. |
| Fix | Impor data dari workflow Emsifa v2 ke katalog Go dengan kode asli dan ID internal terpisah. Go memvalidasi hierarki dan kode pos saat menyimpan. Frontend mengosongkan pilihan turunan ketika induk berubah dan mengisi kode pos secara otomatis. |
| Verifikasi | Unit test frontend 3 lulus, `go test ./...`, TypeScript, dan build produksi Webpack lulus. Impor ulang menghitung 91.599 wilayah aktif dan 83.762 pemetaan kode pos. API menolak hierarki dan kode pos yang tidak sesuai dengan HTTP 422. Chrome memilih Sukarasa, mengisi kode pos 40152, mengosongkan pilihan setelah kota diganti, dan menyimpan alamat resmi. |
| Pelajaran | Dump upstream berisi beberapa blok INSERT. Pengujian satu blok saja sempat membaca 6.500 kelurahan. Uji dengan dump penuh dan bandingkan cuplikan dengan JSON Emsifa yang diterbitkan. |
| Log Keyword | `customer-emsifa-regions`, `emsifa_regions`, `get-postal-code`, `/akun/address` |
| Deploy | ✅ LIVE lokal 2026-12-06. Migrasi 0005 dan 91.599 wilayah aktif terverifikasi di `golan-market`; Go :8080 lulus health check. |

### Fix #4 — Menu Account, Orders, dan Address di `/akun`

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/akun`, `app/api/account`, `components/account-sidebar.tsx`, `components/account-orders.tsx`, `components/account-addresses.tsx`, `lib/customer-account.ts`, `lib/customer-orders.ts`, dan integrasi bukti checkout |
| Masalah | `/akun` hanya menampilkan profil. Customer belum bisa membuka daftar pesanan atau mengelola alamat dari halaman akun. |
| Akar | Frontend belum punya navigasi akun untuk API profil, bukti checkout, dan alamat Go. API checkout saat ini menyediakan bukti per permintaan. |
| Fix | Tambah navigasi responsif dengan gaya Shoplite, dua subhalaman, pengelolaan alamat lewat API yang ada, serta daftar pesanan berdasarkan ID bukti yang tercatat di browser per akun. Detail pesanan diverifikasi ulang oleh Go. |
| Verifikasi | Tiga rute lokal mengembalikan HTTP 307 ke login untuk tamu. Uji Chrome terisolasi lulus 20 pemeriksaan, termasuk alamat utama, empat tingkat wilayah dan kode pos, checkout Rp125.000, daftar pesanan setelah reload, hapus alamat, dan tata letak mobile serta desktop. TypeScript dan build Webpack lulus. Database lokal mengembalikan 0 baris pada tabel master wilayah sehingga alamat baru tersedia melalui checkout bila daftar wilayah kosong. |
| Pelajaran | Catat ID bukti per customer di browser. Gunakan respons Go untuk profil dan rincian pesanan. Periksa data wilayah sebelum mengandalkan dropdown alamat. |
| Log Keyword | `/akun/orders`, `/akun/address`, `shoplite-orders`, `master_province` |
| Deploy | Terverifikasi dan tersedia lokal. |

### Fix #3 — Checkout produk dari katalog sampai bukti pesanan

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/checkout`, `app/api/checkout`, `components/checkout-form.tsx`, `components/buy-product.tsx`, `components/auth-page.tsx`, dan implementasi Go di `go-shoplite` |
| Masalah | Detail produk menampilkan tombol placeholder dan customer belum bisa membuat pesanan dari katalog. |
| Akar | Alur katalog dan autentikasi belum terhubung ke tabel pesanan, transaksi, dan alamat. |
| Fix | Tambah checkout satu produk dengan jumlah, alamat tersimpan atau baru, serta bukti pesanan. Go memvalidasi customer, alamat, harga, dan stok, lalu menyimpan perubahan secara atomik. Pengulangan dengan request ID dan isi yang sama memakai pesanan yang sudah tercatat. |
| Verifikasi | `go test ./...`, TypeScript, dan build Webpack lulus. Uji API menghasilkan HTTP 401 untuk tamu, 404 untuk akses akun lain, 409 untuk harga atau stok yang tidak cocok, serta 200 dan 201 untuk dua retry paralel dengan satu pesanan. Dua checkout terakhir menghasilkan HTTP 201 dan 409. Kegagalan insert transaksi mengembalikan HTTP 500 tanpa menyimpan baris atau mengurangi stok. Di Chrome mobile, pembelian 2 unit menghasilkan subtotal Rp250.000, stok turun dari 3 menjadi 1, dan bukti pesanan tetap tersedia setelah dimuat ulang. |
| Pelajaran | Uji jumlah dan subtotal setelah hidrasi, serta cek transaksi dan stok di database setelah kegagalan atau retry. |
| Log Keyword | `customer-checkout`, `/api/customers/checkout`, `customer_checkouts`, `expected_unit_price` |
| Deploy | ✅ LIVE lokal 2026-12-06. Migrasi 0004 tercatat pada `golan-market`; Go port 8080 HTTP 200 pada health check dan checkout frontend mengarahkan tamu ke login. |

### Fix #2 — Profil `/akun` belum menampilkan semua data customer dari `/me`

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/akun/page.tsx` |
| Masalah | Profil email belum menampilkan metode login dan status akun. Profil Google juga belum menampilkan nomor telepon. |
| Akar | Tampilan dari Fix #1 membaca `provider` hanya untuk menyembunyikan nomor telepon akun Google dan belum memakai `status` dari respons `/api/customers/me`. |
| Fix | Tampilkan nomor telepon untuk setiap profil, metode login dari `provider`, dan status dari `status`. Gunakan label pengganti untuk nomor telepon atau status yang kosong. |
| Verifikasi | TypeScript lulus. Pada frontend uji dengan respons `/me` terkontrol, profil Google semula menampilkan 2 kolom. Setelah perbaikan, 4 variasi profil mengembalikan HTTP 200 dengan 5 kolom yang sesuai. Tanpa sesi dan sesi ditolak masing-masing HTTP 307 ke `/login`. |
| Pelajaran | Uji profil dengan `provider` Google, `provider` kosong, dan `status` kosong atau belum dipetakan. |
| Log Keyword | `/akun`, `/api/customers/me`, `phone_number`, `provider`, `status` |
| Deploy | Terverifikasi lokal. |

### Fix #1 — Autentikasi customer berhenti setelah login karena sesi belum dibaca frontend

| Bidang | Detail |
| --- | --- |
| Tanggal | 2026-12-06 |
| File | `app/api/auth/[...path]/route.ts`, `lib/customer-auth.ts`, `app/akun/page.tsx`, `components/customer-logout.tsx`, `components/auth-page.tsx`, `app/login/page.tsx`, `app/register/page.tsx`, `app/page.tsx`, `app/product/page.tsx`, `app/globals.css`, `next.config.mjs`, `.env.example` |
| Masalah | Setelah login atau registrasi, pengunjung kembali ke beranda tanpa cara melihat sesi. `/akun` dan `/api/auth/logout` sama-sama HTTP 404. Pesan validasi Go bisa tampil sebagai satu huruf dan tombol Google bergantung pada pemuatan pertama skrip. |
| Akar | Proxy menyimpan JWT tanpa konsumen di frontend. Form menganggap `error` selalu objek, padahal Go memakai string `error` dan objek `errors`. Google Identity Services perlu dirender kembali saat form berpindah halaman dan skrip sudah ada di cache. |
| Fix | Kedua form memakai proxy Next.js yang meneruskan empat endpoint Go. Setelah autentikasi, `/akun` mengambil profil dari `/api/customers/me` dengan JWT dari cookie HttpOnly. Logout mencabut sesi di Go dan menghapus cookie. Form membaca `errors` dan `message`, serta menangani pemuatan dan pemasangan ulang skrip Google. |
| Verifikasi | TypeScript dan build produksi Webpack lulus. Pada Go dan MariaDB lokal terisolasi, registrasi, login ulang, profil, dan logout HTTP 200. Password salah dan JWT yang dicabut HTTP 401. Email ganda HTTP 409. Akun tanpa sesi HTTP 307 ke `/login`. Chrome dengan viewport 390 piksel lulus 7 pemeriksaan form dan navigasi. Skrip simulasi GIS mengirim 2 callback ke endpoint yang sesuai, keduanya HTTP 401 untuk token dummy. Setelah OAuth dikonfigurasi lokal, `/healthz` Go dan SDK Google HTTP 200, sedangkan iframe tombol di `/login` dan `/register` sama-sama HTTP 403 dari Google. **PENDING verifikasi** menggunakan akun Google asli. |
| Pelajaran | Verifikasi sesi dari sudut pandang pengunjung dengan memeriksa profil dan pencabutan JWT. Uji navigasi antarform setelah skrip Google sudah dimuat. |
| Log Keyword | `shoplite_customer_token`, `/api/customers/me`, `Google token tidak valid`, `customer-google-oauth` |
| Deploy | Terverifikasi lokal. |
