# PRD — Sistem Informasi Jual Beli Perumahan (GIS)

Versi 1.1 · Stack: Next.js, JavaScript, Prisma, Supabase (PostgreSQL, Auth, Storage)

## 1. Ringkasan

Website jual beli perumahan yang menampilkan persebaran properti di atas peta (GIS). Pengunjung/pembeli mencari properti lewat katalog dan peta yang sinkron, lalu setelah login dapat menyimpan favorit dan mengajukan kunjungan atau minat beli. Penjual/agen mengelola listing miliknya dan menindaklanjuti pengajuan. Admin memverifikasi listing, mengelola kategori, dan memoderasi data.

**Tujuan produk**

- Mempertemukan pembeli dan penjual dengan pencarian berbasis lokasi yang mudah dipakai di desktop maupun ponsel.
- Menjamin kualitas listing lewat verifikasi admin sebelum tampil ke publik.
- Memenuhi seluruh ketentuan teknis mata kuliah: data persisten, keamanan berlapis, Web Push nyata dengan background worker, dan dokumentasi yang bisa direproduksi.

**Di luar cakupan (simulasi)**

- Pembayaran nyata. Transaksi cukup berupa pencatatan dan perubahan status.
- Data properti dan identitas pengguna nyata. Semua data dummy fiktif.

## 2. Role dan Hak Akses

Sistem memiliki **3 role**:

1. **Pengunjung / Pembeli**
2. **Penjual / Agen**
3. **Admin**

Pengunjung dan pembeli adalah **satu role**. Orang yang belum login berstatus pengunjung dan hanya bisa menjelajah. Setelah login, orang yang sama menjadi pembeli dan mendapat fitur tambahan. Di database hanya ada tiga nilai role: `BUYER`, `SELLER`, `ADMIN`. "Pengunjung" adalah kondisi tanpa sesi, bukan nilai role.

| Role | Tujuan | Boleh | Tidak boleh |
|---|---|---|---|
| Pengunjung / Pembeli — belum login | Menjelajah | Lihat beranda, peta, katalog, pencarian/filter, detail, galeri properti berstatus terverifikasi | Akses dashboard, favorit, pengajuan |
| Pengunjung / Pembeli — sudah login | Mencari dan menghubungi | Semua hak di atas, ditambah simpan favorit; ajukan kunjungan/minat beli; lihat dan batalkan pengajuan miliknya | Ubah listing; lihat pengajuan pembeli lain |
| Penjual / Agen | Memasarkan | CRUD properti miliknya, unggah foto, atur lokasi dan ketersediaan, tindak lanjut pengajuan atas propertinya | Mengubah listing penjual lain; memverifikasi sendiri listing |
| Admin | Mengawasi | Verifikasi/tolak listing, kelola kategori, kelola pengguna, moderasi, lihat rekap | — |

Aturan role:

- Role disimpan di tabel profil dan **tidak bisa diubah** lewat form profil biasa.
- Saat registrasi, pengguna hanya boleh memilih Pembeli atau Penjual/Agen (divalidasi di server). Akun Admin dibuat lewat seed atau oleh admin.
- Seluruh pemeriksaan hak akses dan kepemilikan dilakukan di server. Menyembunyikan menu tidak dianggap cukup.
- Pengunjung yang menekan aksi yang butuh login (favorit, ajukan kunjungan) diarahkan ke halaman login lalu dikembalikan ke halaman semula.

## 3. Arsitektur dan Tech Stack

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Frontend + Backend | Next.js (App Router), React, JavaScript | Route Handlers atau Server Actions sebagai backend sendiri |
| ORM | Prisma | Satu-satunya jalur akses data bisnis dari aplikasi |
| Database | Supabase PostgreSQL | Dipakai sebagai PostgreSQL terkelola |
| Autentikasi | Supabase Auth (`@supabase/ssr`) | Sesi dicek di server dengan `getUser()` |
| Penyimpanan aset | Supabase Storage | Foto properti; bucket publik untuk katalog, privat bila ada dokumen |
| Validasi | Zod | Dipakai bersama di frontend dan backend |
| Peta | Leaflet + OpenStreetMap | Tanpa API key berbayar; marker dari koordinat database |
| Web Push | Service Worker, VAPID, `web-push` | Subscription disimpan di PostgreSQL |
| Antrean + worker | BullMQ + Redis (mis. Upstash/Redis hosting) | Worker proses terpisah |
| Logging | Pino | Log terstruktur; opsional Sentry |
| Deployment | GitHub → Vercel (app); Railway/Render (worker) | App tetap terhubung ke Supabase |

**Keputusan penting: batas peran Supabase**

Ketentuan teknis melarang PostgREST atau layanan lain menggantikan backend. Karena itu:

- Supabase dipakai untuk **PostgreSQL, Auth, dan Storage** saja.
- Aplikasi **tidak** memakai `supabase-js` untuk `from('tabel').select()` dari browser. Semua baca/tulis data bisnis lewat Route Handlers/Server Actions + Prisma.
- Upload file memakai signed upload URL yang dibuat backend setelah validasi hak akses, ukuran, dan tipe.
- RLS tetap diaktifkan sebagai lapisan pertahanan tambahan (lihat bagian 9).

**Alur arsitektur**

Browser → Next.js (Route Handlers, Zod, cek sesi dan role) → Prisma → Supabase PostgreSQL. Kejadian bisnis menulis ke database lalu menambah job ke antrean Redis. Worker mengambil job, mengirim Web Push lewat `web-push`, dan Service Worker di browser menampilkan notifikasi.

**Catatan Prisma + Supabase**

- `DATABASE_URL` memakai connection pooler (mode transaksi, `pgbouncer=true`) untuk aplikasi di Vercel.
- `DIRECT_URL` memakai koneksi langsung untuk `prisma migrate`.
- Constraint yang tidak didukung Prisma (mis. `CHECK`, partial unique index) ditulis sebagai SQL manual di file migrasi.

## 4. Alur Utama (Wajib Lolos Uji)

1. Penjual mengisi properti dan lokasi (status listing `PENDING`).
2. Admin memverifikasi listing menjadi `VERIFIED`. Penjual menerima Web Push.
3. Listing tampil di katalog dan peta.
4. Pembeli mengajukan kunjungan atau minat beli. Penjual menerima Web Push.
5. Penjual memperbarui tindak lanjut dan status. Pembeli menerima Web Push.

Seluruh alur harus berjalan dari antarmuka sampai database pada URL Vercel, tanpa server lokal.

## 5. Kebutuhan Fungsional

### 5.1 Halaman Publik (Pengunjung / Pembeli)

- **FR-PUB-01** Beranda menampilkan peta persebaran properti terverifikasi dengan marker dari koordinat database.
- **FR-PUB-02** Katalog properti dalam bentuk kartu dengan foto utama, harga, lokasi, luas, tipe, dan status.
- **FR-PUB-03** Pencarian dan filter: kata kunci lokasi, rentang harga, rentang luas, tipe/kategori, dan status.
- **FR-PUB-04** Hasil daftar dan marker peta **sinkron**: perubahan filter memperbarui keduanya dari satu sumber query. Filter tersimpan di URL (query string) agar bisa dibagikan dan dibuka ulang.
- **FR-PUB-05** Klik marker menampilkan ringkasan dan tautan ke detail; menyorot kartu terkait di daftar.
- **FR-PUB-06** Halaman detail menampilkan galeri foto, spesifikasi, harga, status, koordinat dan peta lokasi, serta tombol aksi (favorit, ajukan kunjungan, minat beli).
- **FR-PUB-07** Daftar panjang memakai pagination atau muat bertahap. URL detail bisa dibuka ulang langsung.

### 5.2 Autentikasi

- **FR-AUTH-01** Registrasi, login, logout dengan Supabase Auth.
- **FR-AUTH-02** Halaman dashboard mewajibkan sesi valid; pengunjung tanpa login diarahkan ke halaman login.
- **FR-AUTH-03** Pengalihan dashboard sesuai role setelah login.

### 5.3 Dashboard Pembeli

- **FR-BUY-01** Daftar favorit (tambah/hapus; satu properti hanya sekali per pembeli).
- **FR-BUY-02** Daftar pengajuan kunjungan dan status.
- **FR-BUY-03** Daftar minat beli dan statusnya.
- **FR-BUY-04** Mengajukan kunjungan (tanggal dan jam usulan, catatan) dan minat beli (pesan, opsional tawaran harga). Pembeli dapat membatalkan pengajuan yang masih aktif.

### 5.4 Dashboard Penjual/Agen

- **FR-SEL-01** Kelola listing: judul, deskripsi, kategori/tipe, harga, luas tanah/bangunan, kamar, alamat, koordinat (pilih di peta atau input lat/lng).
- **FR-SEL-02** Unggah dan atur foto (batas jumlah dan ukuran ditentukan; satu foto utama).
- **FR-SEL-03** Atur ketersediaan dan status properti: `AVAILABLE`, `BOOKED`, `SOLD`.
- **FR-SEL-04** Daftar pengajuan atas properti miliknya; ubah status tindak lanjut dengan catatan.
- **FR-SEL-05** Perubahan data listing yang sudah terverifikasi kembali ke `PENDING` bila field kunci berubah (harga, lokasi, foto utama). Aturan ini ditetapkan dan didokumentasikan.
- **FR-SEL-06** Ringkasan: jumlah listing per status, pengajuan baru, pengajuan menunggu tindak lanjut.

### 5.5 Dashboard Admin

- **FR-ADM-01** Antrean verifikasi listing: lihat detail, setujui, atau tolak dengan alasan.
- **FR-ADM-02** Kelola kategori properti (tambah, ubah, nonaktifkan; kategori yang dipakai tidak boleh dihapus).
- **FR-ADM-03** Kelola pengguna: daftar, filter role, nonaktifkan akun.
- **FR-ADM-04** Moderasi: sembunyikan atau tarik listing yang melanggar.
- **FR-ADM-05** Rekap properti: total per status, per kategori, per penjual, dan jumlah pengajuan. Semua angka dihitung dari database sesuai hak akses.

### 5.6 Notifikasi Web Push

- **FR-PUSH-01** Tombol aktifkan notifikasi (izin diminta lewat interaksi pengguna).
- **FR-PUSH-02** Kejadian yang memicu notifikasi: pengajuan baru (ke penjual), perubahan status pengajuan (ke pembeli), hasil verifikasi listing (ke penjual), listing baru menunggu verifikasi (ke admin).
- **FR-PUSH-03** Klik notifikasi membuka halaman yang relevan (mis. detail pengajuan).
- **FR-PUSH-04** Tangani izin ditolak, browser tidak mendukung, dan subscription tidak valid (410/404 menandai subscription nonaktif).

## 6. Model Data (Draft)

Semua tabel memakai primary key, `createdAt`, dan `updatedAt`.

| Tabel | Kolom utama | Relasi dan constraint |
|---|---|---|
| `Profile` | id (= id Supabase Auth), nama, telepon, role, isActive | role enum `BUYER/SELLER/ADMIN`; `telepon` unik bila diisi |
| `Category` | id, nama, slug, isActive | `slug` unik |
| `Property` | id, sellerId, categoryId, judul, deskripsi, harga, luasTanah, luasBangunan, kamarTidur, kamarMandi, alamat, kota, latitude, longitude, listingStatus, saleStatus | FK ke Profile dan Category; `CHECK harga > 0`; `CHECK latitude BETWEEN -90 AND 90`; `CHECK longitude BETWEEN -180 AND 180`; indeks pada (listingStatus, saleStatus, harga, kota) |
| `PropertyPhoto` | id, propertyId, storagePath, urutan, isPrimary | FK cascade; satu foto utama per properti (partial unique index) |
| `Favorite` | id, buyerId, propertyId | unik (buyerId, propertyId) |
| `Inquiry` | id, propertyId, buyerId, tipe (`VISIT/INTEREST`), jadwalUsulan, pesan, tawaranHarga, status, catatanPenjual | FK; partial unique: satu pengajuan aktif per (buyerId, propertyId, tipe); `CHECK tawaranHarga > 0` |
| `InquiryStatusLog` | id, inquiryId, dari, ke, oleh, catatan | riwayat perubahan status |
| `VerificationLog` | id, propertyId, adminId, keputusan, alasan | riwayat verifikasi |
| `PushSubscription` | id, userId, endpoint, p256dh, auth, isActive | `endpoint` unik; FK ke Profile |
| `NotificationEvent` | id, userId, jenis, payload, url, status, attempts, dedupeKey | `dedupeKey` unik untuk mencegah kirim ganda |

**Enum status**

- `listingStatus`: `DRAFT`, `PENDING`, `VERIFIED`, `REJECTED`, `HIDDEN`.
- `saleStatus`: `AVAILABLE`, `BOOKED`, `SOLD`.
- `Inquiry.status`: `PENDING`, `CONFIRMED`, `RESCHEDULED`, `REJECTED`, `COMPLETED`, `CANCELLED`.

**Transisi yang diizinkan (divalidasi backend)**

- Listing: `DRAFT → PENDING → VERIFIED | REJECTED`; `REJECTED → PENDING` setelah revisi; `VERIFIED → HIDDEN` oleh admin.
- Penjualan: `AVAILABLE → BOOKED → SOLD`; `BOOKED → AVAILABLE` bila dibatalkan. Hanya listing `VERIFIED` yang dapat diubah ke `BOOKED/SOLD`.
- Pengajuan: `PENDING → CONFIRMED | RESCHEDULED | REJECTED`; `CONFIRMED → COMPLETED`; pembeli dapat `CANCELLED` selama belum `COMPLETED`.

## 7. Validasi Tiga Lapisan

| Aturan | Frontend | Backend | Database |
|---|---|---|---|
| Field wajib dan format | Zod + pesan error per field | Zod pada setiap handler | `NOT NULL` |
| Harga tidak negatif | Rentang angka | Tolak ≤ 0 | `CHECK harga > 0` |
| Koordinat valid | Rentang lat/lng | Cek rentang | `CHECK` lat/lng |
| Tanggal kunjungan | Tidak boleh masa lalu | Cek lagi di server | — |
| Berkas foto | Tipe dan ukuran | Cek tipe MIME dan ukuran sebelum signed URL | Metadata path wajib |
| Kepemilikan | — | Penjual hanya mengubah propertinya | FK `sellerId` |
| Transisi status | Tombol hanya untuk aksi valid | Matriks transisi | Enum |
| Duplikasi | Tombol dinonaktifkan saat kirim | Cek pengajuan aktif | Unique/partial unique |

Setiap lapisan harus dapat didemonstrasikan bekerja sendiri (mis. request langsung via curl/Postman, dan insert SQL tidak valid).

## 8. Keamanan

- Sesi dicek di server pada setiap Route Handler/Server Action yang sensitif. Role, pemilik, harga, dan status tidak dipercaya dari client.
- Pencegahan IDOR: setiap query detail/ubah menyertakan filter kepemilikan (mis. `where: { id, sellerId: user.id }`). Mengganti ID di URL tidak membuka data orang lain.
- Rate limiting pada login, registrasi, pengajuan, dan upload.
- Environment variables untuk semua rahasia. `SUPABASE_SERVICE_ROLE_KEY`, password database, dan `VAPID_PRIVATE_KEY` hanya di server; hanya `NEXT_PUBLIC_*` yang boleh sampai ke browser. Repository dan bundle browser bebas kredensial berprivilege.
- Respons error generik ke client; detail hanya di log server.
- Log tidak mencatat password, token, atau kunci.

## 9. Row Level Security dan Storage

Karena akses data lewat Prisma dengan koneksi server, RLS berfungsi sebagai lapisan tambahan:

- RLS **diaktifkan** di semua tabel bisnis.
- Role `anon` dan `authenticated` tidak diberi policy akses langsung ke tabel (akses langsung dari browser ditolak). Kebijakan ini dibuktikan saat pengujian dengan mencoba query langsung memakai anon key.
- Kebijakan Storage: bucket foto katalog dapat dibaca publik; penulisan hanya melalui signed upload URL dari backend; objek berada di path per-pemilik (`properties/{propertyId}/{file}`).
- Dokumen privat (bila ada) memakai bucket privat dan signed URL berumur pendek yang dibuat backend setelah cek hak akses.
- Tabel hanya menyimpan path/object key, bukan Base64.

## 10. Web Push dan Background Worker

**Alur minimum:** kejadian bisnis → database → antrean → background worker → Web Push → Service Worker → notifikasi di browser.

- Saat transaksi bisnis berhasil disimpan, backend membuat `NotificationEvent` dengan `dedupeKey` dan menambah job ke antrean. Kegagalan enqueue atau pengiriman **tidak membatalkan** transaksi bisnis.
- Worker (proses terpisah, `npm run worker`) mengambil job, mengirim lewat `web-push` dengan kunci VAPID, lalu memperbarui status event.
- Retry terbatas dengan backoff (mis. 3–5 percobaan); job gagal permanen dicatat dan dapat diperiksa.
- Respons 404/410 dari push service menonaktifkan subscription terkait.
- Pencegahan kirim ganda lewat `dedupeKey` dan ID job unik.
- Service Worker (`/sw.js`) menangani event `push` dan `notificationclick`, lalu membuka URL relevan.
- Panduan: cara membuat kunci VAPID, mengisi environment, dan menjalankan worker. Push di production wajib HTTPS (Vercel sudah HTTPS).

**Catatan deployment:** Vercel tidak cocok untuk proses worker yang berjalan terus. Worker dan Redis dijalankan terpisah (mis. Railway/Render + Redis terkelola). Alternatif setara bila ingin menghindari Redis: pg-boss di PostgreSQL yang sama.

## 11. Observabilitas

- Log terstruktur (Pino) dengan konteks: requestId, userId, rute, durasi, status.
- Worker mencatat jobId, jenis, percobaan, hasil, dan durasi; kegagalan tidak boleh diam-diam.
- Cara menemukan error dan memeriksa job gagal didokumentasikan dan dapat didemonstrasikan (log Vercel/worker, daftar `NotificationEvent` gagal).
- Opsional: Sentry untuk error monitoring.

## 12. Antarmuka dan Pengalaman Pengguna

- **Desain visual mengikuti docs/design milik tim** (warna, tipografi, komponen, tata letak). PRD ini tidak menetapkan gaya visual; kebutuhan di bawah adalah perilaku yang harus ada.
- Responsif: beranda, peta, form, tabel, dan dashboard dapat dipakai di desktop dan ponsel. Di ponsel, peta dan daftar dapat berupa tab atau panel geser.
- Setiap halaman data memiliki state memuat, kosong, berhasil, dan gagal. Tombol kirim dinonaktifkan selama proses untuk mencegah klik ganda.
- Alur utama dapat dioperasikan dengan keyboard; kontras dan label form memadai.
- Pesan error jelas dan spesifik per field.

## 13. Data Dummy dan Akun Uji

- Minimal 5 data pada setiap tabel bisnis utama (Property, PropertyPhoto, Favorite, Inquiry, dan lainnya yang relevan), termasuk transaksi.
- Minimal 5 properti dengan foto dan koordinat berbeda, harga bervariasi, dan status bervariasi (`AVAILABLE`, `BOOKED`, `SOLD`; beberapa `PENDING` dan `REJECTED` untuk uji admin).
- Minimal 5 pengajuan kunjungan/minat beli dengan status berbeda.
- Akun uji untuk tiap role (1 admin, minimal 2 penjual, minimal 2 pembeli) dengan identitas fiktif. Daftar akun uji dicantumkan di README.
- Seed dijalankan lewat `prisma db seed`; seed tidak menggantikan fitur yang seharusnya memakai data persisten.

## 14. Kriteria Penerimaan

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Alur minimum (bagian 4) di URL Vercel | Seluruh langkah berhasil, data tersimpan di Supabase |
| 2 | Refresh, logout-login, buka dari perangkat lain | Data tetap ada |
| 3 | Akses dashboard tanpa login | Diarahkan ke login |
| 4 | Ganti ID properti/pengajuan di URL atau request | Ditolak (403/404), data pengguna lain tidak terbuka |
| 5 | Pengguna mengubah role lewat form profil atau request manual | Ditolak |
| 6 | Input kosong, harga negatif, koordinat di luar rentang, berkas tidak valid | Ditolak dengan pesan jelas di frontend, backend, dan database |
| 7 | Kirim pengajuan dua kali | Tidak membuat pengajuan aktif ganda |
| 8 | Dua pembeli memesan properti yang sama bersamaan | Hanya satu yang berhasil menjadi `BOOKED` |
| 9 | Filter harga/lokasi/tipe | Daftar dan peta sinkron dan sesuai data |
| 10 | Buka dokumen/aset tanpa hak | Ditolak |
| 11 | Kejadian bisnis memicu Web Push | Notifikasi muncul, klik membuka halaman yang benar |
| 12 | Worker dihentikan lalu dijalankan lagi | Job tertunda tetap terkirim; transaksi bisnis tidak terpengaruh |
| 13 | Subscription tidak valid | Ditandai nonaktif, tidak menghentikan worker |
| 14 | Ringkasan dashboard setelah perubahan data | Angka konsisten dengan daftar |
| 15 | Tampilan di ponsel | Navigasi, form, tabel, dan peta dapat dipakai |

## 15. Dokumentasi dan Deliverable Repository

- Source code dengan riwayat Git yang wajar.
- README: instalasi, menjalankan aplikasi dan worker, akun uji.
- `.env.example` tanpa secret asli.
- Migration Prisma (termasuk SQL manual untuk `CHECK` dan partial unique) dan petunjuk inisialisasi database.
- ERD atau dokumentasi skema.
- Dokumentasi arsitektur frontend, backend, database, dan worker.
- Petunjuk konfigurasi VAPID dan menjalankan worker.
- Daftar fitur selesai dan keterbatasan.
- Bukti pengujian: bukan hanya screenshot, tetapi demonstrasi dan pemeriksaan kode.

## 16. Pertanyaan Terbuka dan Risiko

1. **JavaScript vs TypeScript.** Dokumen teknis menyebut stack JavaScript, tetapi bagian kualitas kode menyebut TypeScript. Perlu klarifikasi ke pengajar. Jika JavaScript tetap dipakai, pertimbangkan JSDoc dengan `checkJs` dan ESLint ketat.
2. **Supabase vs larangan PostgREST.** Dokumen tema mewajibkan Supabase Auth, Storage, dan RLS, sedangkan dokumen teknis melarang PostgREST sebagai pengganti backend. Interpretasi di PRD ini: Supabase sebagai PostgreSQL, Auth, dan Storage, dengan semua akses data lewat backend sendiri. Disarankan dikonfirmasi ke pengajar.
3. **Worker di luar Vercel.** Perlu layanan terpisah untuk worker dan Redis; periksa batas gratis dan kesiapan sebelum demo.
4. **Push di iOS** hanya bekerja bila situs dipasang ke Home Screen; cantumkan sebagai keterbatasan.
5. **Provider peta.** Tile OpenStreetMap publik punya kebijakan pemakaian; untuk beban besar gunakan penyedia tile lain.
6. **Race condition pemesanan.** Perlu transaksi dan update bersyarat (`updateMany` dengan `where saleStatus = AVAILABLE`) agar tidak ada dua pemesanan bersamaan.

## 17. Rencana Pengerjaan (Usulan)

| Tahap | Isi |
|---|---|
| 1. Fondasi | Setup Next.js, Prisma, Supabase, env, auth, profil dan role, migrasi awal |
| 2. Listing | CRUD properti penjual, upload foto, pilih lokasi di peta, validasi 3 lapis |
| 3. Verifikasi dan publik | Antrean verifikasi admin, katalog, filter, peta sinkron, detail |
| 4. Interaksi pembeli | Favorit, pengajuan kunjungan/minat beli, tindak lanjut penjual, transisi status |
| 5. Push dan worker | Service Worker, subscription, antrean, worker, retry, dedupe |
| 6. Dashboard dan admin | Rekap, kategori, pengguna, moderasi |
| 7. Finalisasi | Seed, RLS dan policy Storage, responsif, observabilitas, dokumentasi, uji di URL Vercel |
