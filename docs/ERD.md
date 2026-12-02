# ERD — Ringkasan Relasi Data

```mermaid
erDiagram
  PROFILE ||--o{ PROPERTY : owns
  PROFILE ||--o{ FAVORITE : saves
  PROPERTY ||--o{ FAVORITE : receives
  PROJECT ||--o{ PROPERTY : groups
  PROPERTY_CATEGORY ||--o{ PROPERTY : classifies
  PROPERTY ||--o{ PROPERTY_IMAGE : contains
  PROFILE ||--o{ PROPERTY_INQUIRY : submits
  PROPERTY ||--o{ PROPERTY_INQUIRY : receives
  PROPERTY_INQUIRY ||--o{ INQUIRY_UPDATE : tracks
  PROFILE ||--o{ INQUIRY_UPDATE : acts
  PROFILE ||--o{ NOTIFICATION : receives
  PROFILE ||--o{ PUSH_SUBSCRIPTION : registers
  PROPERTY ||--o{ VERIFICATION_LOG : records
  PROFILE ||--o{ VERIFICATION_LOG : decides
```

## Entitas utama

- `profiles`: identitas aplikasi, role, nama, nomor telepon, status aktif.
- `projects`, `property_categories`: data referensi.
- `properties`: listing, harga, spesifikasi, koordinat, status bisnis dan verifikasi.
- `property_images`: path Storage, urutan, foto utama.
- `favorites`: relasi unik pembeli-properti.
- `property_inquiries`: jenis pengajuan, pesan, waktu kunjungan usulan/konfirmasi, tawaran harga, status.
- `inquiry_updates`: catatan dan riwayat tindak lanjut.
- `notifications`, `push_subscriptions`: inbox notifikasi dan endpoint Web Push.
- `verification_logs`: riwayat keputusan admin.
- `contact_messages`: pesan umum dari formulir publik, terpisah dari pengajuan properti; diproses admin melalui API, tanpa foreign key ke profil.

Skema definitif berada di `prisma/schema.prisma` dan migrasi SQL.
