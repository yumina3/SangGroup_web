/**
 * Seed slide latar hero beranda.
 *
 * Menjalankan: npm run db:seed:hero
 *
 * Gambar diambil dari foto yang sudah dipakai situs agar tampilan hero tidak
 * berubah saat sumber data dipindah ke database. Idempoten: slide dicocokkan
 * berdasarkan `image_path`, jadi menjalankan ulang tidak menggandakan data.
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

const IMG = (id, w = 1920) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const SLIDES = [
  {
    imagePath: IMG("1600585154340-be6161a56a0c"),
    imageAlt: "Villa tropis modern dua lantai dengan fasad kayu dan kaca saat senja",
    sortOrder: 10,
  },
  {
    imagePath: IMG("1441974231531-c6227db76b6e"),
    imageAlt: "Pohon besar rindang di samping rumah tropis",
    sortOrder: 20,
  },
  {
    imagePath: IMG("1571896349842-33c89424de2d"),
    imageAlt: "Panorama kolam infinity clubhouse",
    sortOrder: 30,
  },
];

const client = new pg.Client({ connectionString });

try {
  await client.connect();

  for (const slide of SLIDES) {
    await client.query(
      `insert into public.hero_slides (image_path, image_alt, sort_order)
       values ($1, $2, $3)
       on conflict (image_path) do nothing`,
      [slide.imagePath, slide.imageAlt, slide.sortOrder],
    );
  }

  const { rows } = await client.query(
    "select count(*)::int as total, count(*) filter (where is_active)::int as aktif from public.hero_slides",
  );
  console.log(
    `Seed hero selesai: ${rows[0].total} slide (${rows[0].aktif} aktif).`,
  );
} finally {
  await client.end();
}
