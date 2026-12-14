# Audit unit test seluruh fitur transaksi
Status: BERJALAN · Service: ecommerce-side-customer + go-shoplite · Diperbarui: 2026-12-09 14:50

## Sedang dikerjakan
Menambah unit test frontend/backend berdasarkan gap hasil inventarisasi; dua temuan domain backend menunggu test reproduksi lalu perbaikan.

## Status terakhir (apa yang sudah terbukti / sudah deploy)
- Fix status pembayaran terbaru sudah live lokal: frontend port 3000 dan backend port 8080.
- Sebelum audit ini: frontend 16/16 test lulus, seluruh test Go lulus, dan 3 receipt stale berhasil di-refresh dari transaction.
- Inventaris selesai: cakupan lama kuat di integrasi checkout tetapi unit test belum mencakup handler, repository receipt, semua validasi input, payload/digest frontend, dan konfirmasi pembayaran atomik.

## Keputusan penting
- Scope: checkout request, harga/stok, idempotensi, order + transaction persistence, payment confirmation/status, receipt, account orders, serta guard auth/input.
- Jangan membuat transaksi nyata untuk unit test; gunakan pure unit test, fixture, mock, atau transaksi database yang rollback.
- Pertahankan seluruh perubahan user yang sudah ada di kedua worktree.

## Langkah berikutnya
1. ✅ Inventarisasi kode transaksi, test, riwayat fix, dan instruksi repo.
2. ✅ Petakan skenario wajib serta gap coverage frontend/backend.
3. Tambah test payload/digest/pending request frontend.
4. Tambah test validasi, handler, receipt, dan payment confirmation backend.
5. Perbaiki `paid-manual` yang belum valid dan update payment/order yang belum atomik.
6. Jalankan seluruh test berulang sampai hijau, lalu type-check/build.
7. Catat fix terverifikasi ke changelog dan hapus handoff ini.

## Jangan lakukan (jebakan yang sudah ditemukan)
- Receipt JSON adalah snapshot; payment status mutable wajib dibaca dari tabel transaction.
- Jangan memakai endpoint admin transaction dari frontend customer atau mempercayai status/nominal dari browser.
- Jangan mengubah/menghapus perubahan backend lain yang sudah ada (manual payment, migrasi, seed, docs).
