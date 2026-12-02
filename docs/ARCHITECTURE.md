# Arsitektur Sistem — SANG Group

## Komponen

- **Browser**: halaman publik, dashboard buyer/seller/admin, Leaflet, dan Service Worker.
- **Next.js App Router**: server-rendered pages, Route Handlers, dan Server Actions.
- **Supabase Auth**: autentikasi dan sesi berbasis cookie (`@supabase/ssr`).
- **Prisma**: satu-satunya jalur baca/tulis data bisnis dari backend ke PostgreSQL.
- **Supabase PostgreSQL**: profil, proyek, kategori, properti, foto, favorit, pengajuan, notifikasi, log verifikasi, dan pesan kontak.
- **Supabase Storage**: foto listing. Backend menerbitkan signed upload URL setelah memeriksa role, kepemilikan, MIME, ukuran, dan kuota.
- **Redis + BullMQ**: antrean pengiriman notifikasi dan shared rate limit.
- **Worker terpisah**: memproses job notifikasi dan mengirim Web Push.
- **Vercel**: menjalankan aplikasi Next.js; worker dan Redis harus tersedia di layanan terpisah.

## Alur utama

1. Pengguna login melalui Supabase Auth.
2. Route Handler membaca sesi dan mengambil role dari tabel `profiles`.
3. Zod memvalidasi input, service layer memeriksa aturan bisnis dan kepemilikan.
4. Prisma menulis/membaca PostgreSQL.
5. Peristiwa bisnis membuat notifikasi di database dan memasukkan job ke Redis.
6. Worker mengirim Web Push; kegagalan notifikasi tidak membatalkan transaksi bisnis.

## Batas keamanan

- Role database: `buyer`, `seller`, `admin`.
- Semua akses bisnis dari browser melewati backend; tidak ada query tabel bisnis langsung memakai `supabase-js`.
- RLS aktif pada tabel bisnis dan tidak memberikan policy baca/tulis langsung ke `anon`/`authenticated`.
- File disimpan sebagai object di Supabase Storage; tabel hanya menyimpan path.
- Environment secret tidak boleh menggunakan prefix `NEXT_PUBLIC_`.
