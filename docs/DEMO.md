# Skenario Demo dan Pengujian

## Akun seed

| Role | Email | Password |
|---|---|---|
| Admin | `admin@sanggroup.id` | `admin12345` |
| Seller | `nadia.prameswari@sanggroup.id` | `penjual12345` |
| Seller | `bima.santoso@sanggroup.id` | `penjual12345` |
| Buyer | `rani.hartono@gmail.com` | `pembeli12345` |
| Buyer | `arif.setyawan@gmail.com` | `pembeli12345` |

## Alur utama

1. Login sebagai seller, buat listing baru sebagai draft dan unggah foto melalui signed URL.
2. Kirim listing untuk verifikasi; pastikan status menjadi `pending` dan notifikasi admin tercatat.
3. Login sebagai admin, buka antrean, periksa detail foto/koordinat/spesifikasi, lalu setujui atau tolak listing.
4. Login sebagai buyer, cari properti di `/properti`, gunakan filter, buka detail dan peta, simpan favorit.
5. Buyer kirim pengajuan kunjungan atau minat beli. Pastikan data tersimpan dan seller menerima notifikasi.
6. Seller memperbarui status pengajuan, catatan, dan jadwal; buyer melihat pembaruan di dashboard.
7. Admin dapat menyembunyikan listing terverifikasi dengan alasan; keputusan tercatat di `verification_logs`.
8. Kirim pesan umum melalui `/kontak`; admin memprosesnya di `/dashboard/admin/pesan-kontak`.

## Pengujian keamanan minimum

- Buka dashboard tanpa login: harus diarahkan ke login.
- Ubah ID properti/pengajuan milik pengguna lain: harus ditolak.
- Ubah role melalui payload profil: tidak diterima oleh schema/API.
- Kirim harga negatif, koordinat di luar rentang, tanggal kunjungan lampau, MIME/ukuran foto salah: harus ditolak.
- Kirim pengajuan aktif ganda: database harus menolak duplikasi.
- Coba akses tabel bisnis langsung dengan anon/authenticated Supabase key: harus ditolak RLS.
- Hentikan worker lalu jalankan kembali: job pending dapat diproses ulang.

## Perintah verifikasi

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
npm test
npm run lint
npm run build
```

Jalankan aplikasi dan worker di proses terpisah. Pada deployment, worker dan Redis harus tersedia di luar Vercel.
