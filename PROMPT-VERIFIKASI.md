# Prompt: Verifikasi Role Pengguna (Situs Publik)

Salin seluruh isi blok di bawah ini ke sesi baru saat ingin memverifikasi hasil
kerja halaman role pengguna. Prompt ini sengaja dibuat agar tidak bergantung pada
ingatan sesi sebelumnya.

---

```
Kamu bekerja di repo Next.js "Sang Group" (App Router, JavaScript, Tailwind v4).
Tugasmu HANYA memverifikasi, bukan menambah fitur.

## Lingkup
Role pengguna (situs publik) ada di grup rute src/app/(site)/ :
  /               beranda          (sumber: docs/site/beranda_sang_group_persis_gambar_referensi/code.html)
  /about          tentang kami     (sumber: docs/site/tentang_kami_sang_group_semarang/code.html)
  /fasilitas      fasilitas        (sumber: docs/site/fasilitas_sang_group_semarang/code.html)
  /lokasi         lokasi           (sumber: docs/site/lokasi_sang_group_semarang/code.html)
  /berita         berita           (sumber: docs/site/berita_sang_group_semarang/code.html)
  /kontak         kontak           (sumber: docs/site/kontak_sang_group_semarang/code.html)
  /sang-dipa      produk/tipe      (sumber: docs/site/sang_dipa_proyek_residensial_property_kita/code.html)

Navbar  : src/components/site/NavbarSite.js   (dipasang sekali di (site)/layout.js)
Footer  : src/components/site/FooterSite.js   (dipasang sekali di (site)/layout.js)

## Aturan desain yang berlaku
- Warna dari code.html: forest #0d3b2e, gold #c5a869, accent #e6c875, cream #f9f8f5.
- Judul section memakai Plus Jakarta Sans (font-sans).
- Judul HERO tiap halaman dan wordmark "Sang Group" tetap serif (font-serif).
- Navbar dan footer WAJIB hanya satu file masing-masing; halaman tidak boleh
  mendeklarasikan sendiri.

## Langkah verifikasi (kerjakan berurutan)
1. Jalankan `npx next build`. Harus exit code 0.
   - Jika gagal, baca error, perbaiki penyebabnya, ulangi.
   - PENTING: jangan memakai `headers()` di layout grup (site) — itu membuat
     seluruh grup gagal prerender.
2. Jalankan dev server di port 3100 (background): `npx next dev -p 3100`
3. Untuk SETIAP rute di daftar Lingkup, lakukan:
   a. Cek status HTTP harus 200 dan ukuran byte > 20000.
   b. Cek menu navbar yang bertanda `aria-current="page"` sesuai rute.
   c. Cek navbar hadir (teks "Residential & Lifestyle Community") dan
      footer hadir (teks "Kantor Gallery Semarang").
   d. Ambil daftar heading (h1/h2/h3) dari HTML dan bandingkan jumlahnya
      dengan jumlah heading di code.html sumbernya.
4. Cek tidak ada karakter rusak pada respons: pastikan tidak ada "\u00e2",
   "\u00c2", atau "\ufffd" di HTML yang dikirim.
5. Cek semua tautan internal yang dirender mengarah ke rute yang benar-benar
   ada (daftar 7 rute di atas). Laporkan tautan yatim.

## Format laporan
Buat tabel:
  Rute | Status | Byte | Menu aktif | Navbar | Footer | Heading (got/want) | Catatan

Lalu bagian terpisah:
  - Tautan yatim: <daftar atau "tidak ada">
  - Karakter rusak: <daftar atau "tidak ada">
  - Selisih heading vs code.html: <daftar>

## Yang TIDAK boleh kamu lakukan
- Jangan mengubah desain, teks, atau menambah section.
- Jangan menyentuh file di luar src/components/site, src/lib/site, src/app/(site).
- Jangan menjalankan `taskkill /F /IM node.exe`; hentikan proses berdasarkan PID.
- Jangan menghapus docs/ atau berkas lain di luar lingkup verifikasi.
```
