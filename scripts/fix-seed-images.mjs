/**
 * Memperbaiki path foto seed lama agar menunjuk ke gambar lokal yang ada.
 *
 * Jalankan: node scripts/fix-seed-images.mjs
 *
 * Latar: seed awal menulis `seed/placeholder.png` ke Supabase Storage, padahal
 * berkas itu tidak pernah diunggah sehingga URL-nya 400 (foto tidak tampil).
 * Skrip ini memetakan tiap listing ke berkas SVG di `public/uploads/seed/`
 * dan menambah foto untuk listing yang belum punya.
 *
 * Idempoten: aman dijalankan berulang.
 */

import { readFileSync } from "node:fs";
import pg from "pg";

const raw = readFileSync(".env", "utf8");
const env = {};
for (const line of raw.split(/\r?\n/)) {
  const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}

/** slug properti -> berkas gambar di public/uploads/seed/. */
const IMAGE_BY_SLUG = {
  "rumah-tipe-36-sang-dipa": "tipe-36.svg",
  "rumah-tipe-45-sang-wira": "tipe-45.svg",
  "rumah-tipe-60-sang-naya": "tipe-60.svg",
  "ruko-dua-lantai-sang-wira": "ruko.svg",
  "rumah-tipe-72-sang-dipa": "tipe-72.svg",
  "kavling-120-sang-naya": "kavling.svg",
  "rumah-tipe-54-sang-dipa": "tipe-54.svg",
  "rumah-tipe-45-sang-naya": "tipe-45.svg",
  "rumah-tipe-60-sang-wira": "tipe-60.svg",
  "rumah-tipe-72-sang-naya": "tipe-72.svg",
  "rumah-tipe-50-kavling-a": "tipe-50.svg",
  "rumah-tipe-75": "tipe-75.svg",
  "rumah-tipe-50": "tipe-50.svg",
};

/** Dipakai bila ada slug baru di luar peta di atas. */
const FALLBACK_IMAGE = "tipe-60.svg";

const imagePathFor = (slug) => `uploads/seed/${IMAGE_BY_SLUG[slug] ?? FALLBACK_IMAGE}`;

const client = new pg.Client({
  connectionString: env.DIRECT_URL || env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const properties = await client.query("select id, slug from properties order by created_at");
let fixed = 0;
let added = 0;

for (const property of properties.rows) {
  const storagePath = imagePathFor(property.slug);
  const images = await client.query(
    "select id, storage_path, is_primary from property_images where property_id = $1 order by sort_order",
    [property.id],
  );

  if (images.rowCount === 0) {
    await client.query(
      `insert into property_images (property_id, storage_path, alt_text, sort_order, is_primary)
       values ($1, $2, $3, 0, true)`,
      [property.id, storagePath, `Foto ${property.slug}`],
    );
    added += 1;
    console.log(`+ foto ditambahkan  ${property.slug}`);
    continue;
  }

  const primary = images.rows.find((row) => row.is_primary) ?? images.rows[0];
  if (primary.storage_path !== storagePath) {
    await client.query("update property_images set storage_path = $1 where id = $2", [
      storagePath,
      primary.id,
    ]);
    fixed += 1;
    console.log(`~ foto diperbaiki   ${property.slug}  (${primary.storage_path} -> ${storagePath})`);
  }
}

console.log(`\nSelesai: ${fixed} diperbaiki, ${added} ditambahkan, ${properties.rowCount} listing diperiksa.`);
await client.end();
