# Patch Pesan Kontak Umum — Sang Group

Patch ini menambahkan jalur **pesan kontak umum** secara terpisah dari `PropertyInquiry`.

## Isi perubahan

- `ContactMessage` model dan migration `contact_messages`.
- `POST /api/contact-messages` untuk menerima form publik.
- Pesan disimpan ke PostgreSQL melalui Prisma.
- Notifikasi in-app dikirim ke seluruh profil admin aktif melalui tabel `notifications` dan outbox worker.
- Inbox admin di `/dashboard/admin/pesan-kontak`.
- Admin dapat mengubah status secara berurutan: Baru → Dibaca → Ditindaklanjuti → Selesai.
- Form `/kontak` mengirim data ke backend dan menampilkan feedback berhasil/gagal.
- Pengajuan properti `POST /api/inquiries` tidak diubah.

## Cara menerapkan

1. Buat backup/commit branch terlebih dahulu.
2. Ekstrak ZIP patch ini ke root repository `SangGroup_web`, lalu izinkan file dengan path sama untuk ditimpa.
3. Pastikan `DATABASE_URL` dan `DIRECT_URL` pada `.env.local` sudah benar. Jangan membagikan file `.env`.
4. Jalankan:

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run lint
   npm test
   npm run build
   ```

5. Jalankan `npm run dev`, buka `/kontak`, kirim pesan uji, lalu login sebagai admin dan buka `/dashboard/admin/pesan-kontak`.

## Catatan operasional

- Migration menambahkan tabel baru; tidak menghapus atau mengubah tabel pengajuan properti.
- Prisma Client perlu digenerate setelah schema berubah.
- Migration menggunakan `prisma7.config.ts`, yang membaca `.env.local` dan `.env`.
- Pesan kontak disimpan meskipun tidak ada admin aktif; notifikasi hanya dibuat untuk admin aktif yang ada saat pesan masuk.
- Form publik belum memakai CAPTCHA atau rate limiting berbasis infrastruktur. Sebelum produksi, tambahkan proteksi spam/rate limiting (misalnya Cloudflare Turnstile atau layanan sejenis).
- Uji terlebih dahulu di database development/staging sebelum menjalankan migration pada database produksi.
