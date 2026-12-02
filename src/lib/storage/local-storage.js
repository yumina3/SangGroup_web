import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Penyimpanan berkas lokal (mode praktik).
 *
 * Dipakai HANYA ketika Supabase Storage belum dikonfigurasi
 * (`SUPABASE_SERVICE_ROLE_KEY` kosong). Berkas ditulis ke `public/uploads`
 * sehingga Next.js menyajikannya langsung lewat URL statis `/{path}`.
 *
 * Tujuan: alur unggah foto dan CRUD listing tetap bisa dipraktikkan tanpa
 * kunci layanan. Untuk produksi, isi `SUPABASE_SERVICE_ROLE_KEY` agar berkas
 * pindah ke Supabase Storage dan tidak hilang saat server dibangun ulang.
 */

/** Folder tujuan di dalam `public/`. */
export const LOCAL_UPLOAD_ROOT = "uploads";

/** Awalan path yang menandai berkas lokal (bukan path Supabase). */
export const LOCAL_PATH_PREFIX = `${LOCAL_UPLOAD_ROOT}/`;

const EXTENSION = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function isLocalPath(storagePath) {
  return typeof storagePath === "string" && storagePath.startsWith(LOCAL_PATH_PREFIX);
}

/** URL publik untuk berkas lokal. `uploads/...` -> `/uploads/...`. */
export function localPublicUrl(storagePath) {
  if (!isLocalPath(storagePath)) return null;
  return `/${storagePath}`;
}

/**
 * Tulis berkas ke `public/uploads/<folder>/<id>/<uuid>.<ext>`.
 * Mengembalikan path relatif terhadap `public/`.
 */
export async function writeLocalImageTo(folder, id, contentType, buffer) {
  const extension = EXTENSION[contentType] ?? "bin";
  const filename = `${randomUUID()}.${extension}`;
  const relativePath = `${LOCAL_UPLOAD_ROOT}/${folder}/${id}/${filename}`;
  const absoluteDir = path.join(
    process.cwd(),
    "public",
    LOCAL_UPLOAD_ROOT,
    folder,
    id,
  );
  const absolutePath = path.join(process.cwd(), "public", ...relativePath.split("/"));

  await mkdir(absoluteDir, { recursive: true });
  await writeFile(absolutePath, buffer);

  return relativePath;
}

/** Foto properti (jalur lama, dipertahankan untuk pemanggil yang sudah ada). */
export async function writeLocalImage({ propertyId, contentType, buffer }) {
  return writeLocalImageTo("properties", propertyId, contentType, buffer);
}

/** Hapus berkas lokal. Diam-diam gagal bila berkas sudah tidak ada. */
export async function deleteLocalImage(storagePath) {
  if (!isLocalPath(storagePath)) return false;

  // Cegah path traversal: tolak segmen ".." dan path absolut.
  const segments = storagePath.split("/").filter(Boolean);
  if (segments.some((segment) => segment === ".." || segment === ".")) return false;

  const absolutePath = path.join(process.cwd(), "public", ...segments);
  try {
    await unlink(absolutePath);
    return true;
  } catch {
    return false;
  }
}
