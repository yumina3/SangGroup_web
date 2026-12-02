# Ketentuan Teknis dan Nonfungsional

Ekstraksi dari sheet **Ketentuan Umum (untuk semua tim)** pada dokumen Requirements proyek. Isi dipertahankan sebagai acuan pengujian.

| No. | Aspek | Ketentuan wajib | Bukti pemenuhan saat pengujian |
|---|---|---|---|
| No. | Aspek | Ketentuan wajib | Bukti pemenuhan saat pengujian |
| 1.0 | Teknologi dan alur kerja | Next.js; code editor → GitHub → Vercel ↔ Supabase. Database menggunakan Supabase; Supabase Auth untuk autentikasi. | Repository GitHub tersedia; URL Vercel dapat dibuka dan terhubung ke Supabase. |
| 2.0 | Penyimpanan data | Seluruh data bisnis pengguna tersimpan di database Supabase. Array statis atau localStorage tidak menjadi penyimpanan utama data bisnis. | Data tetap tersedia setelah refresh, logout-login, dan akses dari perangkat lain oleh pengguna berhak. |
| 3.0 | Penyimpanan aset | Foto, dokumen, CV, berkas pendaftaran, dan unggahan disimpan di Supabase Storage atau Cloudflare R2 (opsional). Dilarang menyimpan berkas sebagai Base64 di tabel. | Tabel menyimpan nama, path/object key, atau URL; berkas fisik berada pada penyimpanan aset. |
| 4.0 | Privasi aset | Berkas pribadi hanya dapat diakses pemilik dan role berwenang. Aset katalog publik dapat diakses sesuai kebutuhan. | Pengguna tanpa hak tidak dapat membuka CV, berkas pendaftaran, dan dokumen privat. |
| 5.0 | Autentikasi | Dashboard memerlukan sesi Supabase Auth yang valid. Role tidak dapat diubah sendiri melalui formulir profil biasa. | Login/logout berjalan; pengunjung tanpa login diarahkan ke halaman login. |
| 6.0 | Otorisasi data | Periksa hak akses pada pemrosesan permintaan dan database; terapkan Row Level Security (RLS) sesuai role dan kepemilikan. Menyembunyikan menu saja tidak cukup. | Mengganti ID pada URL/permintaan tidak memberi akses ke data pengguna lain. |
| 7.0 | Kredensial aplikasi | Gunakan environment variables. Password database dan kunci berprivilege seperti service_role tidak masuk repository atau kode browser. | Repository dan kode sisi browser bebas kredensial berprivilege. |
| 8.0 | Integritas data | Relasi tabel memakai kunci sesuai. Validasi nilai wajib, kode unik, stok, kuota, saldo, dan benturan jadwal pada pemrosesan/database. | Data tidak valid ditolak; pengiriman ulang tidak menimbulkan transaksi ganda yang melanggar aturan. |
| 9.0 | Validasi masukan | Periksa field wajib, format, rentang angka, tanggal, jenis dan ukuran berkas; tetap lakukan pemeriksaan sisi pemrosesan. | Input kosong, harga negatif, tanggal tidak sesuai, atau berkas tidak valid ditolak dengan pesan jelas. |
| 10.0 | Konsistensi dashboard | Ringkasan, status, dan rekap dihitung dari data database sesuai hak akses. | Perubahan transaksi tercermin konsisten pada daftar dan ringkasan. |
| 11.0 | Antarmuka responsif | Halaman utama, formulir, tabel, dashboard, dan peta GIS dapat digunakan di desktop serta ponsel. | Navigasi, tombol, formulir, informasi penting terbaca dan dapat digunakan pada keduanya. |
| 12.0 | Umpan balik sistem | Tampilkan kondisi memuat, data kosong, berhasil, gagal; cegah klik berulang selama pengiriman. | Hasil tindakan diketahui pengguna; tidak ada halaman kosong tanpa keterangan. |
| 13.0 | Pengelolaan daftar | Pencarian/filter relevan; daftar panjang menggunakan pagination atau pemuatan bertahap. | Hasil pencarian/filter sesuai data yang tersimpan. |
| 14.0 | Deployment | Fitur URL Vercel berfungsi seperti lokal: login, database, unggah, dan buka ulang URL detail. | Pengujian langsung pada URL deployment tanpa server lokal. |
| 15.0 | Data dummy | Minimal 5 data dummy pada setiap tabel bisnis utama relevan, termasuk transaksi. Tabel referensi berkategori terbatas mengikuti kebutuhan sistem. | Daftar, detail, relasi, filter, ringkasan dapat diuji; aplikasi tidak kosong. |
| 16.0 | Variasi pengujian | Data dummy mencakup beberapa status proses; setiap role punya akun uji; identitas menggunakan data fiktif. | Penguji dapat mencoba semua role dan beberapa tahap proses. |
| 17.0 | Batas pelaksanaan | Pembayaran dapat berupa pencatatan dan konfirmasi status di aplikasi. Perjalanan kereta, properti, pasien, dan kejadian karhutla menggunakan data simulasi. | Seluruh alur wajib berjalan dari antarmuka sampai database tanpa keharusan pembayaran atau data operasional nyata. |

## Data dummy khusus Tim 15

15.0

Minimal 5 properti dengan foto dan koordinat berbeda serta 5 pengajuan kunjungan/minat beli. Variasi harga dan status properti.
