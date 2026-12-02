# SRS — Sistem Informasi Jual Beli Perumahan (GIS)

**Software Requirements Specification** · Versi 1.1 · 31 Oktober 2026
Acuan format: IEEE 29148 (disesuaikan untuk proyek kuliah)

| Dokumen terkait | Lokasi |
|---|---|
| Product Requirements | `docs/PRD.md` |
| Technical Requirements (standar teknis wajib) | `docs/Technical_Requirements.md` |
| Acuan desain visual | `docs/admin/`, `docs/agen/`, `docs/site/` |

**Prinsip dokumen ini:** struktur website (halaman, menu, rute, fitur) ditetapkan oleh kebutuhan pada SRS ini, **bukan** oleh susunan folder desain. Folder `docs/` hanya dipakai sebagai acuan tampilan (gaya visual).

---

## 1. Pendahuluan

### 1.1 Tujuan

Menetapkan kebutuhan perangkat lunak yang terukur dan dapat diuji untuk website jual beli perumahan berbasis GIS, sebagai jembatan antara PRD (apa dan mengapa) dan implementasi (bagaimana).

### 1.2 Ruang Lingkup

Sistem memungkinkan:

- pengunjung/pembeli menjelajah properti lewat katalog dan peta, lalu (setelah login) menyimpan favorit serta mengajukan kunjungan atau minat beli;
- penjual/agen mengelola listing, lokasi, foto, dan menindaklanjuti pengajuan;
- admin memverifikasi listing, mengelola kategori dan pengguna, serta memoderasi data.

**Di luar lingkup:** pembayaran nyata (hanya pencatatan status), data nyata (semua fiktif), aplikasi mobile native, serta fitur CRM/analitik lanjutan (lihat 3.5).

### 1.3 Definisi

| Istilah | Arti |
|---|---|
| SRS | Software Requirements Specification |
| GIS | Peta interaktif berbasis koordinat |
| Listing | Data properti yang dipasarkan penjual |
| Pengajuan | Permintaan kunjungan atau minat beli dari pembeli (`Inquiry`) |
| Pengunjung/Pembeli | Satu role: belum login = pengunjung; sudah login = pembeli (`BUYER`) |
| RLS | Row Level Security |
| VAPID | Kunci identifikasi server untuk Web Push |
| M / S / C | Prioritas Must (wajib) / Should (seharusnya) / Could (opsional) |

### 1.4 Referensi

- Dokumen tema "Website Sistem Informasi Jual Beli Perumahan (GIS)".
- `Technical_Requirements.md`.
- `PRD.md`.

---

## 2. Deskripsi Umum

### 2.1 Perspektif Produk

Aplikasi web tunggal berbasis Next.js (frontend dan backend sendiri), dengan Supabase sebagai PostgreSQL, Auth, dan Storage. Akses data bisnis hanya lewat backend (Prisma). Pengiriman notifikasi dilakukan worker terpisah.

```
Browser (Next.js UI, Service Worker)
   │  HTTPS
Next.js Route Handlers / Server Actions ── Zod, sesi Supabase, cek role & kepemilikan
   │ Prisma                        │ enqueue
Supabase PostgreSQL            Redis (antrean)
   ▲                                │
   └──────── Worker (proses terpisah) ── web-push ──► Push Service ──► Service Worker ──► Notifikasi
Supabase Storage ◄── signed upload URL dari backend
```

### 2.2 Role Pengguna

Sistem memiliki **3 role**. Di database hanya `BUYER`, `SELLER`, `ADMIN`.

| Role | Karakteristik | Hak utama |
|---|---|---|
| Pengunjung / Pembeli | Pengguna umum, banyak memakai ponsel | Belum login: jelajah peta, katalog, detail. Sudah login: favorit, pengajuan kunjungan/minat beli, pantau status |
| Penjual / Agen | Mengelola listing dan pengajuan, dominan desktop | CRUD listing miliknya, foto, lokasi, ketersediaan, tindak lanjut pengajuan |
| Admin | Pengawas kualitas data | Verifikasi listing, kelola kategori dan pengguna, moderasi, rekap |

### 2.3 Batasan

- Stack: Next.js, JavaScript, Prisma, Supabase. Dilarang memakai PostgREST atau layanan lain sebagai pengganti backend.
- Berkas di Supabase Storage; dilarang Base64 di tabel.
- Tampilan mengikuti acuan visual pada `docs/` (bagian 3).
- Pembayaran hanya pencatatan; semua data simulasi.
- Worker dan Redis berjalan di luar Vercel.

### 2.4 Asumsi dan Ketergantungan

- Merek pada desain adalah **Sang Group Semarang** (dari nama folder).
- Tile peta OpenStreetMap, Redis, dan hosting worker tersedia saat demo.

---

## 3. Acuan Desain Visual

### 3.1 Peran Folder `docs/`

Folder `docs/admin`, `docs/agen`, dan `docs/site` berisi layar desain (`code.html` + `screen.png`) dan sebuah design system (`sang_geographic_estate_system`). Semuanya dipakai **hanya sebagai acuan gaya visual**:

- yang diambil: warna, tipografi, radius, bayangan, spasi, gaya komponen (tombol, kartu, field form, tabel, badge status, sidebar, panel peta), dan pola tata letak;
- yang **tidak** diambil: daftar layar, urutan menu, nama halaman, dan struktur folder desain. Susunan halaman web mengikuti bagian 4.

### 3.2 Aturan Memakai Desain

| ID | Aturan |
|---|---|
| SRS-D-01 | `code.html` adalah acuan, bukan kode produksi. Gaya dan markup dikonversi menjadi komponen React yang dapat dipakai ulang. |
| SRS-D-02 | Token desain (warna, tipografi, radius, bayangan, spasi) diambil dari design system dan disimpan di satu sumber (konfigurasi Tailwind atau CSS variables). Tidak disalin berulang di banyak komponen. |
| SRS-D-03 | Teks, angka, nama, dan gambar contoh di `code.html` tidak boleh dibawa sebagai data hard-coded. Semua data berasal dari database dan Storage. |
| SRS-D-04 | Peta, grafik, atau gambar statis pada desain diganti elemen yang hidup dan berdata nyata (peta Leaflet + OpenStreetMap dengan marker dari koordinat database). |
| SRS-D-05 | Halaman yang dibutuhkan SRS tetapi tidak punya padanan di desain dibuat dengan komponen dan token yang sama. |
| SRS-D-06 | State yang tidak digambarkan desain (memuat, kosong, berhasil, gagal, tombol nonaktif saat kirim) dibuat dengan token yang sama. |
| SRS-D-07 | Bila desain hanya berukuran desktop, versi ponsel dibuat adaptif: sidebar menjadi drawer atau bottom navigation, tabel menjadi kartu atau scroll horizontal dalam kontainernya, peta dan daftar menjadi tab atau panel geser. |
| SRS-D-08 | Tampilan akhir dibandingkan dengan `screen.png` yang relevan saat review; penyimpangan disengaja dicatat. |

### 3.3 Acuan Visual per Halaman (Tidak Mengikat)

Kolom kanan hanya menunjukkan folder desain yang paling dekat untuk dijadikan contoh tampilan. Bila tidak cocok, pakai design system saja.

| Halaman di web (bagian 4) | Contoh acuan visual |
|---|---|
| Beranda + peta, katalog, detail | `docs/site/` dan gaya peta pada `docs/agen/masterplan_gis_*` |
| Ringkasan penjual | `docs/agen/dashboard_penjual_agen_*` |
| Daftar properti penjual | `docs/agen/properties_listing_saya_*` |
| Form tambah/ubah properti | `docs/agen/tambah_listing_baru_*` |
| Daftar pengajuan masuk | `docs/agen/leads_calon_pembeli_*` |
| Pengaturan akun dan notifikasi | `docs/agen/settings_*` |
| Dashboard dan halaman admin | `docs/admin/` |
| Dashboard pembeli | `docs/site/` (atau design system bila tidak ada) |

### 3.4 Gaya Komponen Umum

Komponen berikut dibuat sekali lalu dipakai lintas halaman: tombol, field form dan pesan error, kartu properti, badge status (listing, penjualan, pengajuan), tabel/daftar dengan pagination, sidebar dashboard, panel peta, modal konfirmasi, toast, skeleton memuat, dan tampilan kosong.

### 3.5 Layar pada Desain yang Tidak Dibangun (Rilis Ini)

Layar berikut ada di desain namun bukan kebutuhan wajib tema, sehingga **tidak dibangun** dan tidak ditampilkan sebagai menu: pipeline transaksi, corong konversi, analitik penjualan, kinerja agen, kontak CRM, obrolan, integrasi layanan, dan pusat bantuan. Bila ada waktu, dapat dikerjakan sebagai pengembangan lanjutan setelah seluruh kebutuhan M selesai.

---

## 4. Arsitektur Informasi (Struktur Website)

Struktur ini ditetapkan oleh SRS dan tidak mengikuti folder desain.

| Rute | Halaman | Role | Kebutuhan |
|---|---|---|---|
| `/` | Beranda: peta persebaran + properti pilihan | Semua | PUB-01, 04, 05 |
| `/properti` | Katalog + pencarian/filter, sinkron dengan peta | Semua | PUB-02, 03, 04, 07 |
| `/properti/[id]` | Detail: galeri, spesifikasi, koordinat, aksi | Semua | PUB-06, BUY-02, 03 |
| `/masuk`, `/daftar` | Login, registrasi | Tamu | AUTH-01 s.d. 03 |
| `/dashboard` | Pengalihan ke dashboard sesuai role | Login | AUTH-04 |
| `/dashboard/pembeli/favorit` | Favorit | Pembeli | BUY-01 |
| `/dashboard/pembeli/pengajuan` | Pengajuan kunjungan dan minat beli beserta status | Pembeli | BUY-02 s.d. 05 |
| `/dashboard/pembeli/pengaturan` | Profil, notifikasi | Pembeli | ACC-01, PUSH-10 |
| `/dashboard/penjual` | Ringkasan | Penjual | SEL-01 |
| `/dashboard/penjual/properti` | Daftar properti milik sendiri | Penjual | SEL-02, 06, 07 |
| `/dashboard/penjual/properti/baru` | Tambah properti | Penjual | SEL-03 s.d. 05 |
| `/dashboard/penjual/properti/[id]/ubah` | Ubah properti | Penjual | SEL-03 s.d. 05, 08 |
| `/dashboard/penjual/pengajuan` | Pengajuan masuk dan tindak lanjut | Penjual | SEL-09, 10 |
| `/dashboard/penjual/pengaturan` | Profil, notifikasi | Penjual | ACC-01, PUSH-10 |
| `/dashboard/admin` | Rekap | Admin | ADM-05 |
| `/dashboard/admin/verifikasi` | Antrean verifikasi listing | Admin | ADM-01, 02 |
| `/dashboard/admin/kategori` | Kelola kategori | Admin | ADM-03 |
| `/dashboard/admin/pengguna` | Kelola pengguna | Admin | ADM-04 |
| `/dashboard/admin/moderasi` | Moderasi listing | Admin | ADM-06 |

Navigasi dashboard menampilkan hanya menu yang sesuai role, dan hak akses tetap diperiksa di server.

---

## 5. Antarmuka Eksternal

| Komponen | Kegunaan | Catatan |
|---|---|---|
| Supabase Auth | Registrasi, login, sesi | Sesi diverifikasi di server |
| Supabase PostgreSQL | Penyimpanan data | Lewat Prisma; RLS aktif |
| Supabase Storage | Foto properti | Signed upload URL dari backend |
| Redis + BullMQ | Antrean job | Persisten |
| Push Service browser | Pengiriman Web Push | Lewat `web-push` + VAPID |
| OpenStreetMap tiles | Peta dasar | Leaflet |

Browser target: Chrome, Edge, Firefox, Safari terbaru; layar desktop (≥1024 px) dan ponsel (≥360 px). Web Push di iOS hanya bila situs dipasang ke Home Screen (keterbatasan dicatat). Semua trafik lewat HTTPS.

---

## 6. Kebutuhan Fungsional

### 6.1 Publik (Pengunjung/Pembeli)

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-PUB-01 | Beranda menampilkan peta dengan marker properti `VERIFIED` dari koordinat database | M |
| SRS-F-PUB-02 | Katalog menampilkan kartu: foto utama, harga, lokasi, luas, tipe, status | M |
| SRS-F-PUB-03 | Filter: kata kunci lokasi, rentang harga, rentang luas, tipe/kategori, status | M |
| SRS-F-PUB-04 | Daftar dan marker peta sinkron dari satu query; filter tersimpan di URL | M |
| SRS-F-PUB-05 | Klik marker menampilkan ringkasan dan tautan detail; kartu terkait tersorot | M |
| SRS-F-PUB-06 | Detail: galeri, spesifikasi, harga, status, koordinat, peta lokasi, tombol aksi | M |
| SRS-F-PUB-07 | Pagination atau muat bertahap; URL detail dapat dibuka ulang langsung | M |
| SRS-F-PUB-08 | Hanya properti `VERIFIED` yang terlihat publik | M |

### 6.2 Autentikasi dan Akun

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-AUTH-01 | Registrasi, login, logout dengan Supabase Auth | M |
| SRS-F-AUTH-02 | Registrasi hanya menawarkan Pembeli atau Penjual/Agen; server menolak role lain | M |
| SRS-F-AUTH-03 | Dashboard memerlukan sesi valid; tanpa login diarahkan ke login lalu kembali ke halaman semula | M |
| SRS-F-AUTH-04 | Setelah login, pengguna diarahkan ke dashboard sesuai role | M |
| SRS-F-AUTH-05 | Role tidak dapat diubah lewat form profil atau request manual | M |
| SRS-F-AUTH-06 | Akun nonaktif tidak dapat masuk dashboard | S |
| SRS-F-ACC-01 | Pengguna dapat mengubah nama dan telepon miliknya (bukan role) | M |

### 6.3 Pembeli

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-BUY-01 | Tambah/hapus favorit; satu properti satu kali per pembeli | M |
| SRS-F-BUY-02 | Ajukan kunjungan (tanggal/jam usulan, catatan) | M |
| SRS-F-BUY-03 | Ajukan minat beli (pesan, opsional tawaran harga) | M |
| SRS-F-BUY-04 | Daftar pengajuan dengan status dan riwayat perubahan | M |
| SRS-F-BUY-05 | Batalkan pengajuan yang belum `COMPLETED` | M |
| SRS-F-BUY-06 | Tidak boleh ada dua pengajuan aktif untuk (pembeli, properti, tipe) yang sama | M |
| SRS-F-BUY-07 | Pengajuan hanya untuk properti `VERIFIED` dan `AVAILABLE` | M |

### 6.4 Penjual/Agen

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-SEL-01 | Ringkasan: jumlah listing per status, pengajuan baru, pengajuan menunggu tindak lanjut; dihitung dari database | M |
| SRS-F-SEL-02 | Daftar properti milik sendiri dengan pencarian, filter status, pagination | M |
| SRS-F-SEL-03 | Form properti: judul, deskripsi, kategori, harga, luas tanah/bangunan, kamar, alamat, koordinat | M |
| SRS-F-SEL-04 | Pilih koordinat dengan klik/geser marker di peta atau input lat/lng; keduanya tersinkron | M |
| SRS-F-SEL-05 | Unggah banyak foto ke Storage; atur urutan dan foto utama; hapus foto | M |
| SRS-F-SEL-06 | Kirim listing untuk verifikasi (`DRAFT/REJECTED → PENDING`); alasan penolakan terlihat | M |
| SRS-F-SEL-07 | Ubah ketersediaan `AVAILABLE`, `BOOKED`, `SOLD` sesuai matriks transisi | M |
| SRS-F-SEL-08 | Perubahan field kunci (harga, lokasi, foto utama) pada listing `VERIFIED` mengembalikannya ke `PENDING` | M |
| SRS-F-SEL-09 | Daftar pengajuan atas properti miliknya, filter tipe/status, urut terbaru | M |
| SRS-F-SEL-10 | Ubah status pengajuan (`CONFIRMED`, `RESCHEDULED`, `REJECTED`, `COMPLETED`) dengan catatan; tercatat di log | M |
| SRS-F-SEL-11 | Pengaturan notifikasi: aktifkan/nonaktifkan push dan lihat perangkat terdaftar | M |

### 6.5 Admin

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-ADM-01 | Antrean verifikasi: lihat detail lengkap (foto, peta, spesifikasi), setujui atau tolak dengan alasan wajib | M |
| SRS-F-ADM-02 | Keputusan verifikasi tercatat di `VerificationLog` dan memicu notifikasi ke penjual | M |
| SRS-F-ADM-03 | Kelola kategori: tambah, ubah, nonaktifkan; kategori yang dipakai tidak dapat dihapus | M |
| SRS-F-ADM-04 | Kelola pengguna: daftar, filter role, nonaktifkan/aktifkan akun | M |
| SRS-F-ADM-05 | Rekap properti: per status, per kategori, per penjual; jumlah pengajuan | M |
| SRS-F-ADM-06 | Moderasi: sembunyikan listing (`HIDDEN`) dengan alasan; penjual diberi tahu | S |

### 6.6 Notifikasi Web Push

| ID | Kejadian | Penerima | Tujuan klik |
|---|---|---|---|
| SRS-F-PUSH-01 | Listing dikirim untuk verifikasi | Admin | Antrean verifikasi |
| SRS-F-PUSH-02 | Listing disetujui/ditolak | Penjual | Detail properti |
| SRS-F-PUSH-03 | Pengajuan baru | Penjual pemilik properti | Pengajuan masuk |
| SRS-F-PUSH-04 | Status pengajuan berubah | Pembeli pengaju | Pengajuan saya |

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-PUSH-10 | Izin notifikasi diminta lewat interaksi pengguna (tombol) | M |
| SRS-F-PUSH-11 | Subscription disimpan di PostgreSQL dan dihubungkan ke pengguna | M |
| SRS-F-PUSH-12 | Kejadian bisnis menulis `NotificationEvent` lalu job ke antrean; worker memproses dan mengirim | M |
| SRS-F-PUSH-13 | Retry terbatas dengan backoff; kegagalan permanen tercatat dan dapat diperiksa | M |
| SRS-F-PUSH-14 | Respons 404/410 menonaktifkan subscription | M |
| SRS-F-PUSH-15 | `dedupeKey` unik mencegah pengiriman ganda | M |
| SRS-F-PUSH-16 | Kegagalan notifikasi tidak membatalkan transaksi bisnis yang sudah tersimpan | M |
| SRS-F-PUSH-17 | Klik notifikasi membuka halaman relevan lewat `notificationclick` | M |
| SRS-F-PUSH-18 | Tangani izin ditolak dan browser tidak mendukung dengan pesan jelas | M |

### 6.7 Penyimpanan Aset

| ID | Kebutuhan | P |
|---|---|---|
| SRS-F-FILE-01 | Foto disimpan di Supabase Storage; tabel hanya menyimpan path | M |
| SRS-F-FILE-02 | Server memvalidasi tipe MIME dan ukuran sebelum menerbitkan signed upload URL | M |
| SRS-F-FILE-03 | Hanya pemilik listing yang dapat mengunggah/menghapus foto listingnya | M |
| SRS-F-FILE-04 | Foto katalog publik dapat dibaca; berkas privat (bila ada) hanya lewat signed URL berumur pendek setelah cek hak akses | M |
| SRS-F-FILE-05 | Batas jumlah foto per listing dan ukuran per foto ditetapkan dan terlihat di UI | M |

### 6.8 Matriks Transisi Status

| Entitas | Dari | Ke | Oleh |
|---|---|---|---|
| Listing | `DRAFT` | `PENDING` | Penjual pemilik |
| Listing | `PENDING` | `VERIFIED`, `REJECTED` | Admin |
| Listing | `REJECTED` | `PENDING` | Penjual pemilik (setelah revisi) |
| Listing | `VERIFIED` | `HIDDEN` | Admin |
| Listing | `VERIFIED` | `PENDING` | Sistem (perubahan field kunci) |
| Penjualan | `AVAILABLE` | `BOOKED` | Penjual pemilik (hanya listing `VERIFIED`) |
| Penjualan | `BOOKED` | `SOLD`, `AVAILABLE` | Penjual pemilik |
| Pengajuan | `PENDING` | `CONFIRMED`, `RESCHEDULED`, `REJECTED` | Penjual pemilik properti |
| Pengajuan | `CONFIRMED`, `RESCHEDULED` | `COMPLETED` | Penjual pemilik properti |
| Pengajuan | `PENDING`, `CONFIRMED`, `RESCHEDULED` | `CANCELLED` | Pembeli pengaju |

Transisi di luar tabel ditolak oleh backend.

---

## 7. Kebutuhan Non-Fungsional

### 7.1 Keamanan

| ID | Kebutuhan |
|---|---|
| SRS-N-SEC-01 | Autentikasi dan otorisasi diperiksa di server pada setiap handler sensitif; role, pemilik, harga, dan status dari client tidak dipercaya |
| SRS-N-SEC-02 | Setiap query detail/ubah menyertakan filter kepemilikan; mengganti ID tidak membuka data pengguna lain |
| SRS-N-SEC-03 | RLS aktif di semua tabel bisnis; `anon` dan `authenticated` tidak punya akses langsung ke tabel |
| SRS-N-SEC-04 | Secret (`SUPABASE_SERVICE_ROLE_KEY`, password DB, `VAPID_PRIVATE_KEY`) hanya di environment server, tidak masuk repository atau bundle browser |
| SRS-N-SEC-05 | Rate limiting pada login, registrasi, pengajuan, dan upload |
| SRS-N-SEC-06 | Kueri terparameterisasi (Prisma); tidak ada SQL hasil gabungan input |
| SRS-N-SEC-07 | Respons error tidak membocorkan detail internal; log tidak memuat password, token, atau kunci |

### 7.2 Integritas Data

| ID | Kebutuhan |
|---|---|
| SRS-N-DAT-01 | Validasi 3 lapisan (frontend, backend, database) untuk setiap input bisnis, masing-masing dapat didemonstrasikan bekerja sendiri |
| SRS-N-DAT-02 | Constraint database: `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `UNIQUE`, `CHECK` (harga > 0, rentang lat/lng, tawaran > 0) |
| SRS-N-DAT-03 | Operasi multi-langkah memakai transaksi (mis. ubah status + catat log + buat event notifikasi) |
| SRS-N-DAT-04 | Perubahan ke `BOOKED` memakai update bersyarat agar tidak ada dua pemesanan bersamaan |
| SRS-N-DAT-05 | Pengiriman ulang request tidak membuat data ganda yang melanggar aturan |
| SRS-N-DAT-06 | Migration file tersedia sehingga database dapat dibuat ulang dari kondisi kosong |
| SRS-N-DAT-07 | Ringkasan dan rekap dihitung dari database sesuai hak akses dan konsisten dengan daftar |

### 7.3 Kinerja

| ID | Kebutuhan |
|---|---|
| SRS-N-PERF-01 | Daftar memakai pagination; peta memuat marker sesuai filter, dengan clustering bila marker banyak |
| SRS-N-PERF-02 | Indeks pada kolom filter utama (status, harga, kota, koordinat); hindari N+1 |
| SRS-N-PERF-03 | Halaman publik utama dimuat ≤ 3 detik pada koneksi umum untuk dataset dummy |
| SRS-N-PERF-04 | Foto ditampilkan dengan ukuran sesuai (lazy loading, `next/image`) |

### 7.4 Keandalan dan Observabilitas

| ID | Kebutuhan |
|---|---|
| SRS-N-REL-01 | Log terstruktur (Pino) dengan requestId, userId, rute, durasi, status |
| SRS-N-REL-02 | Worker mencatat jobId, jenis, percobaan, hasil, durasi; kegagalan tidak diam-diam |
| SRS-N-REL-03 | Job tertunda tetap diproses setelah worker dihidupkan kembali |
| SRS-N-REL-04 | Cara menemukan error dan memeriksa job gagal didokumentasikan |

### 7.5 Kegunaan

| ID | Kebutuhan |
|---|---|
| SRS-N-USE-01 | Semua halaman dapat dipakai di desktop dan ponsel (SRS-D-07) |
| SRS-N-USE-02 | Setiap halaman data memiliki state memuat, kosong, berhasil, gagal |
| SRS-N-USE-03 | Tombol kirim dinonaktifkan selama proses |
| SRS-N-USE-04 | Alur utama dapat dioperasikan dengan keyboard; label form dan kontras memadai |
| SRS-N-USE-05 | Pesan error spesifik per field dan berbahasa Indonesia |

### 7.6 Pemeliharaan

| ID | Kebutuhan |
|---|---|
| SRS-N-MNT-01 | Skema Zod dipakai bersama frontend dan backend |
| SRS-N-MNT-02 | Logika bisnis berada di `services/`; Route Handler tipis |
| SRS-N-MNT-03 | ESLint aktif; bila JavaScript dipertahankan, pertimbangkan JSDoc dengan `checkJs` |
| SRS-N-MNT-04 | README, `.env.example`, ERD, dan dokumentasi arsitektur/worker tersedia dan memungkinkan menjalankan ulang di lingkungan baru |

---

## 8. Kebutuhan Data

| Entitas | Keterangan | Catatan |
|---|---|---|
| `Profile` | id (= id Supabase Auth), nama, telepon, role, isActive | role enum 3 nilai |
| `Category` | nama, slug, isActive | slug unik |
| `Property` | sellerId, categoryId, judul, deskripsi, harga, luas, kamar, alamat, kota, latitude, longitude, listingStatus, saleStatus | `CHECK` harga dan koordinat |
| `PropertyPhoto` | propertyId, storagePath, urutan, isPrimary | satu foto utama per properti |
| `Favorite` | buyerId, propertyId | unik pasangan |
| `Inquiry` | propertyId, buyerId, tipe, jadwalUsulan, pesan, tawaranHarga, status, catatanPenjual | partial unique pengajuan aktif |
| `InquiryStatusLog` | inquiryId, dari, ke, oleh, catatan | riwayat status |
| `VerificationLog` | propertyId, adminId, keputusan, alasan | riwayat verifikasi |
| `PushSubscription` | userId, endpoint, p256dh, auth, isActive | endpoint unik |
| `NotificationEvent` | userId, jenis, payload, url, status, attempts, dedupeKey | dedupeKey unik |

### Data Dummy dan Akun Uji

| ID | Kebutuhan |
|---|---|
| SRS-DUM-01 | Minimal 5 data pada setiap tabel bisnis utama (Property, PropertyPhoto, Favorite, Inquiry, dan seterusnya), termasuk transaksi |
| SRS-DUM-02 | Minimal 5 properti dengan foto dan koordinat berbeda, harga bervariasi, status bervariasi (`AVAILABLE`, `BOOKED`, `SOLD`, serta beberapa `PENDING`/`REJECTED`) |
| SRS-DUM-03 | Minimal 5 pengajuan kunjungan/minat beli dengan status berbeda |
| SRS-DUM-04 | Akun uji: 1 admin, minimal 2 penjual, minimal 2 pembeli; identitas fiktif; daftar di README |
| SRS-DUM-05 | Seed dijalankan lewat `prisma db seed` dan dapat diulang |

---

## 9. Kepatuhan terhadap Technical Requirements

| Bagian | Pemenuhan | ID |
|---|---|---|
| 1 Teknologi wajib | Next.js, React, JavaScript, PostgreSQL (Supabase), Prisma, Zod, Git, `web-push`, worker + antrean | 2.3, 6.6 |
| 2 Validasi 3 lapisan | Frontend, backend, database | SRS-N-DAT-01, 02 |
| 3 Database dan integritas | Migration, transaksi, race condition, indeks, pagination | SRS-N-DAT-03 s.d. 06, SRS-N-PERF-02 |
| 4 Autentikasi dan keamanan | Cek di server, kepemilikan, rate limit, secret di env | SRS-N-SEC-01 s.d. 07, SRS-F-AUTH |
| 5 Web Push dan worker | Service Worker, VAPID, antrean persisten, retry, dedupe, subscription tidak valid | SRS-F-PUSH |
| 6 Upload dan object storage | Supabase Storage, validasi server, signed URL | SRS-F-FILE |
| 7 Error handling dan observabilitas | Pino, log worker, cara telusur error | SRS-N-REL |
| 8 Performa dan kualitas kode | Pagination, state UI, responsif, ESLint, tanpa data hard-coded | SRS-D-03, SRS-N-USE, SRS-N-MNT |
| 9 Deployment dan dokumentasi | README, `.env.example`, migration, ERD, arsitektur, VAPID, worker | SRS-N-MNT-04 |
| 10 Testing dan verifikasi | Skenario bagian 11 | 11 |
| 11 Ketentuan umum | Klarifikasi ke pengajar | 12 |

---

## 10. Keterlacakan: Halaman → Kebutuhan → Data → API

| Halaman | Kebutuhan | Tabel | Endpoint utama |
|---|---|---|---|
| Beranda, katalog, detail | PUB-01 s.d. 08 | Property, PropertyPhoto | `GET /api/properties`, `/api/properties/[id]` |
| Favorit | BUY-01 | Favorite | `/api/favorites` |
| Pengajuan (pembeli) | BUY-02 s.d. 07 | Inquiry, InquiryStatusLog | `/api/inquiries` |
| Ringkasan penjual | SEL-01 | Property, Inquiry | `GET /api/dashboard/seller` |
| Properti penjual | SEL-02 s.d. 08 | Property, PropertyPhoto, Category | `/api/properties`, `/api/properties/[id]/photos` |
| Pengajuan masuk | SEL-09, 10 | Inquiry, InquiryStatusLog | `GET /api/inquiries`, `PATCH /api/inquiries/[id]` |
| Pengaturan | ACC-01, SEL-11, PUSH-10, 11 | Profile, PushSubscription | `PATCH /api/profile`, `/api/push/subscribe` |
| Admin | ADM-01 s.d. 06 | VerificationLog, Category, Profile | `/api/admin/*` |

---

## 11. Kriteria Penerimaan dan Pengujian

Bukti pengujian berupa demonstrasi dan pemeriksaan kode, bukan hanya tangkapan layar.

| # | Skenario | Hasil yang diharapkan | Kebutuhan |
|---|---|---|---|
| 1 | Alur minimum: penjual isi properti/lokasi → admin verifikasi → tampil di katalog/peta → pembeli ajukan kunjungan → penjual perbarui tindak lanjut/status, di URL Vercel | Semua langkah berhasil; data tersimpan di Supabase | PRD bagian 4 |
| 2 | Refresh, logout-login, buka dari perangkat lain | Data tetap ada | SRS-N-DAT |
| 3 | Buka dashboard tanpa login | Diarahkan ke login | SRS-F-AUTH-03 |
| 4 | Ganti ID properti/pengajuan di URL atau request | Ditolak; data orang lain tidak terbuka | SRS-N-SEC-02 |
| 5 | Ubah role lewat request manual | Ditolak | SRS-F-AUTH-05 |
| 6 | Input kosong, harga negatif, koordinat di luar rentang, berkas tidak valid | Ditolak di frontend, backend (via curl/Postman), dan database (insert SQL) | SRS-N-DAT-01, 02 |
| 7 | Kirim pengajuan dua kali | Tidak ada pengajuan aktif ganda | SRS-F-BUY-06 |
| 8 | Dua penjual/pembeli memicu `BOOKED` pada properti yang sama bersamaan | Hanya satu berhasil | SRS-N-DAT-04 |
| 9 | Filter harga, lokasi, tipe | Daftar dan peta sinkron | SRS-F-PUB-04 |
| 10 | Query langsung ke tabel memakai anon key | Ditolak oleh RLS | SRS-N-SEC-03 |
| 11 | Pengajuan baru | Penjual menerima Web Push; klik membuka halaman pengajuan masuk | SRS-F-PUSH-03, 17 |
| 12 | Matikan worker, buat kejadian, hidupkan worker | Notifikasi tetap terkirim; transaksi tidak terpengaruh | SRS-N-REL-03 |
| 13 | Subscription tidak valid | Ditandai nonaktif; worker tetap jalan | SRS-F-PUSH-14 |
| 14 | Ubah status pengajuan lalu lihat ringkasan dan daftar | Angka konsisten | SRS-N-DAT-07 |
| 15 | Bandingkan tampilan dengan `screen.png` yang relevan | Gaya visual sesuai design system; penyimpangan tercatat | SRS-D-08 |
| 16 | Buka di ponsel | Navigasi, form, tabel, peta dapat dipakai | SRS-N-USE-01 |
| 17 | Cari data dummy hard-coded dari `code.html` di kode | Tidak ada | SRS-D-03 |

---

## 12. Pertanyaan Terbuka

1. **JavaScript vs TypeScript.** Technical Requirements menyebut stack JavaScript namun bagian kualitas kode menyebut TypeScript. Konfirmasi ke pengajar.
2. **Supabase vs larangan PostgREST.** Interpretasi di sini: Supabase sebagai PostgreSQL, Auth, Storage; semua akses data bisnis lewat backend sendiri. Konfirmasi ke pengajar.
3. **Dashboard pembeli** mungkin tidak punya desain; dibuat dengan design system yang sama.
4. **Merek dan bahasa UI.** Diasumsikan "Sang Group Semarang" dan antarmuka berbahasa Indonesia.
5. **Hosting worker dan Redis** belum dipilih (Railway/Render + Redis terkelola diusulkan).
6. **Isi `skill.md`** belum dimasukkan; bila berisi aturan pengerjaan, jadikan referensi tambahan.
