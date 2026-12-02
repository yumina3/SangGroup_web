/**
 * Seed kategori dan artikel berita awal.
 *
 * Menjalankan: npm run db:seed:news
 *
 * Data diambil dari konten statis halaman /berita dan section berita beranda
 * agar tampilan publik tidak berubah saat sumber data dipindah ke database.
 * Idempoten: artikel dicocokkan berdasarkan slug, kategori berdasarkan slug.
 */

import { config as loadEnv } from "dotenv";
import pg from "pg";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DIRECT_URL atau DATABASE_URL belum diisi di .env.");
  process.exit(1);
}

const IMG = (id, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const CATEGORIES = [
  { name: "Sang Dipa", slug: "sang-dipa", sortOrder: 10 },
  { name: "Sang Wira", slug: "sang-wira", sortOrder: 20 },
  { name: "Sang Naya", slug: "sang-naya", sortOrder: 30 },
  { name: "Promo", slug: "promo", sortOrder: 40 },
  { name: "Progress Proyek", slug: "progress-proyek", sortOrder: 50 },
  { name: "Infrastruktur", slug: "infrastruktur", sortOrder: 60 },
  { name: "Panduan GIS", slug: "panduan-gis", sortOrder: 70 },
];

const POSTS = [
  {
    slug: "penyelesaian-struktur-utama-clubhouse-sang-dipa",
    title:
      "Penyelesaian Struktur Utama Clubhouse Sang Dipa dan Progres Serah Terima Kavling",
    excerpt:
      "Pengembangan infrastruktur kawasan Candisari Hills mencapai fase finishing dengan pembukaan akses jalan ROW 14 meter dan fasilitas infinity pool.",
    category: "progress-proyek",
    project: "sang-dipa",
    image: IMG("1503387762-592deb58ef4e", 1400),
    alt: "Progres konstruksi clubhouse Sang Dipa",
    readingMinutes: 3,
    publishedAt: "2026-02-10T00:00:00+07:00",
    isFeatured: true,
    isHomepageFeatured: false,
  },
  {
    slug: "percepatan-akses-jalan-menuju-sang-wira-tembalang",
    title: "Percepatan Akses Jalan Menuju Sang Wira Tembalang",
    excerpt:
      "Peletakan sirkuit baru di koridor Tembalang memangkas waktu tempuh menuju kawasan sebanyak 12 menit.",
    category: "infrastruktur",
    project: "sang-wira",
    image: IMG("1449824913935-59a10b8d2000", 800),
    alt: "Jalan akses kawasan dengan pepohonan",
    readingMinutes: 4,
    publishedAt: "2026-02-18T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: true,
  },
  {
    slug: "tips-memilih-arah-hadap-rumah-berdasarkan-gis",
    title: "Tips Memilih Arah Hadap Rumah Berdasarkan GIS",
    excerpt:
      "Analisis geospasial membantu menentukan orientasi rumah agar mendapatkan cahaya dan sirkulasi optimal.",
    category: "panduan-gis",
    project: null,
    image: IMG("1524661135-423995f22d0b", 800),
    alt: "Peta digital dan analisis tata ruang kawasan",
    readingMinutes: 6,
    publishedAt: "2026-02-12T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: true,
  },
  {
    slug: "progres-konstruksi-klaster-sang-dipa-85",
    title: "Progres Konstruksi Klaster Sang Dipa Memasuki Tahap 85%",
    excerpt:
      "Pekerjaan struktural atap dan instalasi smart metering terpadu kini berlanjut ke pematangan lansekap taman hijau privat.",
    category: "sang-dipa",
    project: "sang-dipa",
    image: IMG("1541888946425-d81bb19240f5", 900),
    alt: "Konstruksi klaster Sang Dipa",
    readingMinutes: 3,
    publishedAt: "2026-02-04T10:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
  {
    slug: "konstruksi-cluster-sang-dipa-capai-85-persen",
    title: "Konstruksi Cluster Sang Dipa Capai 85%",
    excerpt:
      "Pekerjaan struktur utama cluster Sang Dipa memasuki tahap penyelesaian fasad dan lansekap kawasan.",
    category: "progress-proyek",
    project: "sang-dipa",
    image: IMG("1503387762-592deb58ef4e", 800),
    alt: "Konstruksi bangunan perumahan yang sedang berjalan",
    readingMinutes: 3,
    publishedAt: "2026-02-04T09:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: true,
  },
  {
    slug: "konsep-sirkulasi-silang-efisiensi-termal-tipe-saura",
    title: "Konsep Sirkulasi Silang dan Efisiensi Termal Tipe Saura",
    excerpt:
      "Optimasi ventilasi alami menurunkan konsumsi pendingin ruangan secara terukur berbasis simulasi iklim mikro perbukitan.",
    category: "sang-dipa",
    project: "sang-dipa",
    image: IMG("1600596542815-ffad4c1539a9", 900),
    alt: "Interior tipe Saura dengan sirkulasi silang",
    readingMinutes: 6,
    publishedAt: "2026-01-28T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
  {
    slug: "fasilitas-wellness-pavilion-trek-joging-dibuka",
    title: "Fasilitas Wellness Pavilion dan Trek Joging Mulai Dibuka",
    excerpt:
      "Kawasan kebugaran eksklusif seluas 1,2 hektar kini siap melayani para pemilik hunian awal dengan lanskap rimbun.",
    category: "sang-wira",
    project: "sang-wira",
    image: IMG("1571008887538-b36bb32f4571", 900),
    alt: "Trek joging dengan pepohonan",
    readingMinutes: 4,
    publishedAt: "2026-01-21T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
  {
    slug: "integrasi-sistem-keamanan-ai-main-gate-sang-naya",
    title: "Integrasi Sistem Keamanan Otomatisasi AI di Main Gate Sang Naya",
    excerpt:
      "Pengenalan plat nomor kendaraan otomatis dan RFID multi-titik memberikan proteksi maksimal selama 24 jam penuh.",
    category: "sang-naya",
    project: "sang-naya",
    image: IMG("1558002038-1055907df827", 900),
    alt: "Gerbang utama dengan sistem keamanan",
    readingMinutes: 3,
    publishedAt: "2026-01-15T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
  {
    slug: "program-suku-bunga-kpr-khusus-lima-bank-nasional",
    title: "Program Suku Bunga KPR Khusus Bermitra dengan 5 Bank Nasional",
    excerpt:
      "Dapatkan skema pembiayaan bertahap dengan fixed interest rate kompetitif untuk kepemilikan unit premier di kuartal empat.",
    category: "promo",
    project: null,
    image: IMG("1554224155-6726b3ff858f", 900),
    alt: "Dokumen pembiayaan KPR",
    readingMinutes: 5,
    publishedAt: "2026-01-08T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
  {
    slug: "penguatan-sistem-resapan-air-mandiri",
    title: "Penguatan Sistem Resapan Air Mandiri Ramah Lingkungan",
    excerpt:
      "Pembangunan bioswale bioretensi aktif menjamin kawasan bebas genangan sekaligus menjaga kelembapan tanah perbukitan.",
    category: "sang-dipa",
    project: "sang-dipa",
    image: IMG("1470071459604-3b5ec3a7fe05", 900),
    alt: "Sistem resapan air hijau",
    readingMinutes: 4,
    publishedAt: "2026-01-02T00:00:00+07:00",
    isFeatured: false,
    isHomepageFeatured: false,
  },
];

async function main() {
  const pool = new pg.Pool({ connectionString });
  const client = await pool.connect();

  try {
    const projectRows = await client.query("select id, slug from public.projects");
    const projectIds = new Map(projectRows.rows.map((row) => [row.slug, row.id]));

    const categoryIds = new Map();
    for (const category of CATEGORIES) {
      const result = await client.query(
        `insert into public.news_categories (name, slug, is_active, sort_order)
         values ($1, $2, true, $3)
         on conflict (slug) do update
           set name = excluded.name,
               is_active = true,
               sort_order = excluded.sort_order
         returning id`,
        [category.name, category.slug, category.sortOrder],
      );
      categoryIds.set(category.slug, result.rows[0].id);
    }
    console.log(`Kategori berita: ${categoryIds.size} siap.`);

    for (const post of POSTS) {
      const categoryId = categoryIds.get(post.category);
      if (!categoryId) throw new Error(`Kategori ${post.category} tidak ditemukan`);

      const projectId = post.project ? projectIds.get(post.project) : null;
      if (post.project && !projectId) {
        throw new Error(`Proyek ${post.project} tidak ditemukan`);
      }

      await client.query(
        `insert into public.news_posts
           (category_id, project_id, slug, title, excerpt, content,
            cover_image_path, image_alt, reading_minutes, is_published,
            is_featured, is_homepage_featured, published_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $11, $12)
         on conflict (slug) do update
           set category_id = excluded.category_id,
               project_id = excluded.project_id,
               title = excluded.title,
               excerpt = excluded.excerpt,
               content = excluded.content,
               cover_image_path = excluded.cover_image_path,
               image_alt = excluded.image_alt,
               reading_minutes = excluded.reading_minutes,
               is_published = excluded.is_published,
               is_featured = excluded.is_featured,
               is_homepage_featured = excluded.is_homepage_featured,
               published_at = excluded.published_at`,
        [
          categoryId,
          projectId,
          post.slug,
          post.title,
          post.excerpt,
          post.excerpt,
          post.image,
          post.alt,
          post.readingMinutes,
          post.isFeatured,
          post.isHomepageFeatured,
          new Date(post.publishedAt),
        ],
      );
    }

    const total = await client.query("select count(*)::int as count from public.news_posts");
    console.log(`Artikel berita: ${total.rows[0].count} baris di database.`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Seed berita gagal:", error.message);
  process.exitCode = 1;
});
