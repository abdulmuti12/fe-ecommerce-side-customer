# Aktivasi Google OAuth customer
Status: DITUNDA · Service: ecommerce-side-customer dan go-shoplite · Diperbarui: 2026-12-06 10:27

## Sedang dikerjakan

Kedua proses lokal sudah memuat konfigurasi OAuth. Google masih mengembalikan HTTP 403 untuk tombol di origin frontend lokal.

## Status terakhir

- Fix #1 memverifikasi registrasi manual, login, profil, dan logout di Go dan MariaDB lokal terisolasi.
- Client ID frontend dan backend sudah cocok. Client Secret tersimpan di `.env` Go. Proses Go di port 8080 sudah dimuat ulang dan `/healthz` HTTP 200.
- Pada `http://localhost:3000`, SDK Google HTTP 200, sedangkan iframe tombol `/login` dan `/register` sama-sama HTTP 403. Kedua endpoint Go menolak token dummy dengan HTTP 401.

## Keputusan penting

- Kedua form mengirim `id_token` ke Go. Backend memvalidasi token dan frontend menyimpan JWT Shoplite dalam cookie HttpOnly.

## Langkah berikutnya

1. Periksa jenis OAuth client Web application dan entri Authorized JavaScript origins di Google Cloud. Untuk pengujian pada port 3000, daftarkan `http://localhost` dan `http://localhost:3000`.
2. Uji ulang tombol di Chrome. Daftar menggunakan akun Google uji, cek profil, logout, dan masuk kembali dengan akun yang sama. Tambahkan hasil ke Fix #1.

## Jangan lakukan

- Simpan Client Secret hanya di sisi server jika backend membutuhkannya untuk alur authorization code.
