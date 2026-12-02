# Audit & Perbaikan — SANG Group Web

**Basis pemeriksaan:** source code terbaru yang diunggah (`src(4).zip`, `prisma(3).zip`, `package(2).json`, `package-lock.json`, `worker.zip`, `tests.zip`), PRD versi 2, SRS versi 1.1, dan Requirements Tim 15.

**Catatan status:** laporan ini merupakan audit statis kode dan perbaikan implementasi. Migrasi database, build Next.js, dan pengujian end-to-end belum dapat dijalankan karena project Supabase/Redis dan kredensial environment tidak tersedia pada sesi audit.

## 1. Matriks fitur

| Area | Fitur | Hasil audit/perbaikan | Status kode |
|---|---|---|---|
| Publik | Beranda dan portofolio | Listing publik diambil dari database; kartu portofolio memakai URL foto Storage bila tersedia. | Terhubung |
| Publik | Katalog properti | Ditambahkan `/properti`, filter kata kunci/lokasi, harga, luas tanah/bangunan, tipe, status, pagination, dan query string URL. | Terhubung |
| Publik | Peta GIS | Marker Leaflet berasal dari koordinat listing terverifikasi. Peta beranda, katalog, dan detail memakai komponen peta yang sama. | Terhubung |
| Publik | Detail properti | Ditambahkan `/properti/[slug]` berisi galeri, spesifikasi, harga, status, koordinat, peta lokasi, favorit, dan form pengajuan. | Terhubung |
| Publik | Form kontak umum | Form `/kontak` disambungkan ke API dan tabel `contact_messages`, terpisah dari pengajuan properti. | Terhubung |
| Pembeli | Registrasi/login dan profil | Role buyer tetap dibatasi; profil dapat memperbarui nama dan nomor telepon, tanpa mengubah role. | Terhubung |
| Pembeli | Favorit | Tetap menggunakan database; katalog dan detail memakai ID properti yang sah. | Terhubung |
| Pembeli | Pengajuan kunjungan/minat beli | Form detail mengirim ke `/api/inquiries`; data mencakup tanggal usulan, tawaran harga, dan pesan. | Terhubung |
| Pembeli | Pantau status/jadwal | Jadwal usulan dan jadwal yang dikonfirmasi agen dibaca dari database; ditambahkan halaman gabungan `/dashboard/pembeli/pengajuan`. | Terhubung |
| Pembeli | Notifikasi | Web Push tersedia melalui pengaturan akun dan subscription API. | Perlu konfigurasi VAPID/worker |
| Penjual | Listing | Form create/update terhubung ke service Prisma; draft, pengiriman verifikasi, pengiriman ulang, dan penguncian listing pending diperbaiki. | Terhubung |
| Penjual | Foto listing | Signed upload URL, validasi MIME/ukuran, metadata Storage, foto utama, hapus, dan urutkan foto ditambahkan. | Perlu bucket Storage |
| Penjual | Lokasi dan ketersediaan | Koordinat listing dipakai pada peta; perubahan status ketersediaan melalui Server Action dan validasi backend. | Terhubung |
| Penjual | Tindak lanjut pengajuan | Board tindak lanjut sebelumnya hanya pratinjau; sekarang PATCH ke API menyimpan status, catatan, dan jadwal. | Terhubung |
| Admin | Verifikasi listing | Ditambahkan halaman detail listing dengan foto, peta, spesifikasi, penjual, dan riwayat keputusan. | Terhubung |
| Admin | Moderasi listing | Ditambahkan status `hidden`, endpoint moderasi, UI, notifikasi penjual, dan `verification_logs`. | Terhubung |
| Admin | Kategori, pengguna, proyek, rekap | Modul yang sudah ada dipertahankan; pemeriksaan runtime masih menunggu database. | Perlu uji integrasi |
| Admin | Pesan kontak | Ditambahkan inbox pesan umum, status tindak lanjut, catatan admin, dan tautan WhatsApp/email. | Terhubung |
| Sistem | Role | Nilai role database `agent` diselaraskan menjadi `seller` sesuai SRS; label UI tetap dapat menyebut Penjual/Agen. | Perlu migrasi |
| Sistem | Validasi dan integritas | Ditambahkan constraint harga positif, jadwal pengajuan, tawaran harga, satu pengajuan aktif per jenis, dan nomor telepon unik. | Perlu migrasi |
| Sistem | RLS | Policy langsung `anon`/`authenticated` dihapus; RLS tetap aktif sebagai lapisan pertahanan. | Perlu migrasi |
| Sistem | Rate limit | Login, registrasi, kontak, pengajuan, dan upload memakai Redis shared limiter di production; development dapat memakai fallback memori. | Perlu REDIS_URL |
| Sistem | Worker | Pembersihan `prisma.session` yang tidak ada di schema dihapus; script requeue pending ditambahkan. | Perlu uji worker |

## 2. Perbaikan utama yang dilakukan

1. Menyamakan role database `agent` menjadi `seller`, termasuk schema, service, API, login, registrasi, dan seed.
2. Menambahkan dukungan listing `draft` dan `hidden`; listing draft/rejected/hidden dapat dikirim untuk verifikasi, dan perubahan penting mengembalikan listing ke status pending.
3. Menambahkan notifikasi admin ketika listing baru atau listing yang berubah dikirim untuk verifikasi.
4. Menambahkan `proposed_visit_at`, `scheduled_at`, dan `offer_price` pada pengajuan, termasuk validasi tanggal dan penyimpanan jadwal konfirmasi agen.
5. Menghubungkan UI tindak lanjut agen ke API dan database, bukan hanya menyimpan pratinjau lokal.
6. Menambahkan katalog, detail properti, filter, pagination, dan peta yang membaca data properti terverifikasi dari database.
7. Mengubah upload foto ke signed upload URL Supabase Storage; menambahkan pengelolaan foto utama, hapus, dan urutan.
8. Menambahkan `verification_logs` untuk keputusan verifikasi dan moderasi.
9. Menambahkan alur pesan umum `/kontak` ke `contact_messages` dan inbox admin yang terpisah dari `property_inquiries`.
10. Menambahkan pengaturan profil buyer/seller dan mengaktifkan komponen Web Push pada pengaturan.
11. Memperbaiki seed menjadi 2 seller, 2 buyer, 1 admin, 6 listing, 5 pengajuan, 5 favorit, dan 5 notifikasi demo.
12. Menambahkan dokumentasi API, arsitektur, ERD, demo, serta menyertakan PRD, SRS, dan Requirements asli di `docs/`.

## 3. Temuan yang masih perlu dituntaskan

### A. Foto dummy properti belum memenuhi Requirements

Requirements Tim 15 meminta minimal 5 properti dengan **foto dan koordinat berbeda**. Seed saat ini memiliki 6 baris foto, tetapi foto masih menggunakan satu file placeholder 1-pixel yang sama. Koordinat listing sudah berbeda. Mohon sediakan minimal 5 foto properti dummy yang berbeda agar tampilan galeri dan katalog memenuhi persyaratan visual.

### B. Integrasi layanan belum diuji secara langsung

Belum ada akses ke Supabase project dan Redis production pada sesi ini. Karena itu, hal-hal berikut belum dapat dinyatakan lulus:

- `prisma migrate deploy` pada database target;
- `prisma db seed` pada Supabase Auth/Storage;
- login lintas role dengan akun seed;
- upload dan baca foto dari bucket Storage;
- notifikasi Web Push end-to-end;
- IDOR/RLS dengan anon/authenticated key;
- build dan deployment URL Vercel.

### C. Konfigurasi deployment yang wajib disiapkan

- Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`, dan bucket publik `SUPABASE_STORAGE_BUCKET`.
- Redis: `REDIS_URL` harus berupa koneksi Redis TCP yang kompatibel dengan ioredis/BullMQ; URL REST bukan pengganti koneksi Redis worker.
- Web Push: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
- Worker: jalankan sebagai proses terpisah dari Vercel, misalnya di Railway/Render atau host worker lain.

Jangan mengirim secret ke chat atau menyimpannya di repository. Isi `.env.local` secara lokal dan Environment Variables pada Vercel/host worker.

### D. Referensi visual

PRD, SRS, dan Excel Requirements tersedia di `docs/`. Folder acuan desain visual `docs/site`, `docs/agen`, dan `docs/admin` tidak terdapat dalam source ZIP yang diterima, sehingga audit kesesuaian pixel-level terhadap desain belum dilakukan.

## 4. Pemeriksaan yang berhasil dijalankan

- Pemeriksaan sintaks JavaScript/JSX/TypeScript: **298 file diparse, 0 diagnostic sintaks**.
- `tests/transitions.test.mjs`: **2 test lulus**.
- `tests/validators.test.mjs`: belum dapat dijalankan karena dependensi project belum terpasang pada environment audit (`zod` tidak tersedia di runtime ini).
- `npm run lint`, `npm run build`, `prisma validate`, migrasi, dan end-to-end: belum dijalankan karena dependensi Prisma/Next dan layanan database/Redis belum tersedia.

## 5. Langkah setelah ZIP diekstrak

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm test
npm run lint
npm run build
```

Setelah itu jalankan aplikasi dan worker di dua proses terpisah. Perhatikan bahwa migration baru mengubah enum role `agent` menjadi `seller`; karena itu **jalankan generate dan migrate sebelum menjalankan seed atau aplikasi**.
