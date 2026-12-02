/**
 * Seed butir halaman fasilitas.
 *
 * Menjalankan: npm run db:seed:facilities
 *
 * Data diambil dari konten statis src/lib/site/fasilitas.js agar tampilan
 * publik tidak berubah saat sumber data dipindah ke database.
 * Idempoten: butir dicocokkan berdasarkan slug.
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

const IMG = (id, w = 1000) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const FACILITIES = [
  {
    slug: "taman-danau",
    category: "Ekowisata Alami",
    title: "Taman & Danau",
    body: "Ruang terbuka hijau seluas 40% dari total kawasan dengan danau alami berair jernih, area resapan air mandiri, serta ekosistem vegetasi perbukitan sejuk yang menjaga kualitas udara tetap prima sepanjang tahun bagi kesejahteraan keluarga Anda.",
    badge: "Danau Alami & Suaka Botani",
    image: IMG("1501785888041-af3ef285b470"),
    alt: "Danau alami dikelilingi pepohonan",
    tone: "cream",
    sortOrder: 10,
  },
  {
    slug: "pendidikan",
    category: "Edukasi Generasi Unggul",
    title: "Institusi Pendidikan",
    body: "Akses mudah dan aman menuju institusi pendidikan bertaraf unggul di dalam dan sekitar kawasan. Dirancang untuk menunjang tumbuh kembang generasi penerus melalui fasilitas belajar modern, area hijau luas, dan jalur pedestrian terpadu bebas kendaraan cepat.",
    badge: "Kampus Ramah Lingkungan",
    image: IMG("1562774053-701939374585"),
    alt: "Gedung kampus dengan taman hijau",
    tone: "dark",
    sortOrder: 20,
  },
  {
    slug: "spbu",
    category: "Konektivitas Kendaraan",
    title: "SPBU & EV Station",
    body: "Kemudahan mobilitas harian didukung oleh kehadiran stasiun pengisian bahan bakar resmi di koridor terdepan kawasan. Dilengkapi minimarket 24 jam, stasiun pengisian kendaraan listrik (EV Charging Station), dan layanan penunjang berkendara.",
    badge: "Pengisian Ramah Lingkungan",
    image: IMG("1592838064575-70ed626d3a0e"),
    alt: "Stasiun pengisian kendaraan listrik",
    tone: "cream",
    sortOrder: 30,
  },
  {
    slug: "arcade",
    category: "Destinasi Belanja",
    title: "Lifestyle Shopping Arcade",
    body: "Pusat gaya hidup dan belanja keluarga menghadirkan ragam gerai ritel terkemuka, coffee shop bernuansa alam terbuka, serta area kuliner keluarga yang strategis hanya beberapa menit dari hunian Anda tanpa perlu menembus kemacetan kota.",
    badge: "Ritel Modern & Alfresco Dining",
    image: IMG("1441986300917-64674bd600d8"),
    alt: "Deretan gerai ritel dengan area terbuka",
    tone: "dark",
    sortOrder: 40,
  },
  {
    slug: "pasar",
    category: "Bahan Pangan Segar",
    title: "Pasar Bersih Modern",
    body: "Sentra kebutuhan pangan harian dengan konsep pasar bersih yang nyaman, teratur, dan higienis. Menyediakan aneka komoditas segar langsung dari petani lokal, bahan organik, hingga area kuliner tradisional Semarang dalam suasana berbelanja yang representatif.",
    badge: "Higienis, Rapi & Terkurasi",
    image: IMG("1488459716781-31db52582fe9"),
    alt: "Pasar modern dengan komoditas segar",
    tone: "cream",
    sortOrder: 50,
  },
  {
    slug: "keamanan",
    category: "Proteksi Presisi",
    title: "Keamanan Terpadu 24 Jam",
    body: "Perlindungan menyeluruh bagi setiap penghuni melalui sistem one-gate terpadu, pemindaian kartu RFID nirsentuh, patroli berkala 24/7, serta jaringan pemantauan CCTV canggih di setiap sudut strategis klaster demi rasa aman maksimal.",
    badge: "One-Gate System & RFID Barrier",
    image: IMG("1558002038-1055907df827"),
    alt: "Kamera pengawas keamanan kawasan",
    tone: "dark",
    sortOrder: 60,
  },
  {
    slug: "jogging",
    category: "Jalur Kebugaran Panorama",
    title: "Jogging & Cycling Track",
    body: "Jalur lari dan bersepeda khusus yang aman sepanjang bukit dengan kontur elevasi yang menyegarkan. Dilengkapi marka jarak, pencahayaan taman malam hari, dan titik istirahat dengan panorama terbuka menghadap lanskap perbukitan Semarang.",
    badge: "Jalur Bebas Kendaraan Motor",
    image: IMG("1571008887538-b36bb32f4571"),
    alt: "Jalur lari di antara pepohonan",
    tone: "cream",
    sortOrder: 70,
  },
  {
    slug: "taman-aktif",
    category: "Ruang Temu Keluarga",
    title: "Taman Aktif & Pasif",
    body: "Integrasi harmonis antara taman bermain interaktif anak yang aman berlantai rumput sintetis higienis dan area taman kontemplatif yang hening untuk relaksasi. Tempat ideal untuk berinteraksi antar-keluarga sekaligus menikmati keheningan alam pegunungan.",
    badge: "Area Relaksasi & Bermain Ramah Anak",
    image: IMG("1519331379826-f10be5486c6f"),
    alt: "Taman bermain anak di kawasan hijau",
    tone: "dark",
    sortOrder: 80,
  },
];

const SPORTS = [
  {
    slug: "tenis",
    title: "Lapangan Tenis Outdoor",
    body: "Permukaan hard-court premium dengan sistem penerangan malam hari untuk pertandingan persahabatan kapan saja.",
    badge: "ITF Regulation",
    image: IMG("1554068865-24cecd4e34b8", 800),
    alt: "Lapangan tenis outdoor",
    sortOrder: 10,
  },
  {
    slug: "basket",
    title: "Arena Bola Basket",
    body: "Fasilitas multifungsi bagi komunitas penghuni dari segala usia untuk latihan rutin dan kompetisi keluarga.",
    badge: "Half & Full Court",
    image: IMG("1546519638-68e109498ffc", 800),
    alt: "Arena bola basket",
    sortOrder: 20,
  },
  {
    slug: "pool",
    title: "Infinity Lap Pool",
    body: "Kolam renang dewasa dan anak dengan pemandangan terbuka lembah Semarang yang menenangkan indera.",
    badge: "Panoramic Hillside",
    image: IMG("1571896349842-33c89424de2d", 800),
    alt: "Kolam renang infinity dengan panorama",
    sortOrder: 30,
  },
  {
    slug: "gym",
    title: "Gym & Studio Yoga",
    body: "Peralatan kardio dan beban mutakhir dipadukan dengan ruang meditasi beriklim sejuk perbukitan.",
    badge: "Peralatan Lengkap",
    image: IMG("1534438327276-14e5300c3a48", 800),
    alt: "Pusat kebugaran dan studio yoga",
    sortOrder: 40,
  },
];

const client = new pg.Client({ connectionString });

try {
  await client.connect();

  for (const item of FACILITIES) {
    await client.query(
      `insert into public.facility_items
         (kind, slug, category, title, body, badge, image_path, image_alt, tone, sort_order)
       values ('facility', $1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict (slug) do nothing`,
      [
        item.slug,
        item.category,
        item.title,
        item.body,
        item.badge,
        item.image,
        item.alt,
        item.tone,
        item.sortOrder,
      ],
    );
  }

  for (const item of SPORTS) {
    await client.query(
      `insert into public.facility_items
         (kind, slug, title, body, badge, image_path, image_alt, tone, sort_order)
       values ('sport', $1, $2, $3, $4, $5, $6, 'cream', $7)
       on conflict (slug) do nothing`,
      [
        item.slug,
        item.title,
        item.body,
        item.badge,
        item.image,
        item.alt,
        item.sortOrder,
      ],
    );
  }

  const { rows } = await client.query(
    `select kind, count(*)::int as total,
            count(*) filter (where is_active)::int as aktif
       from public.facility_items
      group by kind
      order by kind`,
  );
  const summary = rows
    .map((row) => `${row.kind}: ${row.total} (${row.aktif} aktif)`)
    .join(", ");
  console.log(`Seed fasilitas selesai: ${summary || "tidak ada data"}.`);
} finally {
  await client.end();
}
