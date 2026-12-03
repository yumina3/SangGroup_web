import "server-only";

import { randomUUID } from "node:crypto";

import { AppError, ERROR_CODES } from "@/lib/errors";
import {
  deleteLocalImage,
  isLocalPath,
  localPublicUrl,
  LOCAL_UPLOAD_ROOT,
  writeLocalImage,
  writeLocalImageTo,
} from "@/lib/storage/local-storage";
import { getSupabaseAdmin, isServiceRoleConfigured } from "@/lib/supabase/admin";

/**
 * Penyimpanan foto properti di Supabase Storage (BR-05).
 *
 * Bucket bersifat publik untuk foto katalog (FR-47); tabel hanya menyimpan
 * `storage_path`, bukan isi berkas/Base64.
 *
 * Bila `SUPABASE_SERVICE_ROLE_KEY` belum diisi (mode praktik), berkas ditulis
 * ke `public/uploads` lewat `local-storage.js` sehingga alur unggah tetap
 * dapat dipakai tanpa kunci layanan.
 */

export const IMAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "property-images";
export const MAX_IMAGES_PER_PROPERTY = 8;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

const EXTENSION = {
  "image/jpeg": "jpg",
  "image/png": "png",
};

export function isStorageConfigured() {
  return isServiceRoleConfigured();
}

/** Penyimpanan lokal selalu tersedia sebagai cadangan mode praktik. */
export function isStorageAvailable() {
  return true;
}

/** "supabase" bila kunci layanan ada, selain itu "local". */
export function storageMode() {
  return isServiceRoleConfigured() ? "supabase" : "local";
}

/** URL publik untuk foto katalog. */
export function publicImageUrl(storagePath) {
  if (!storagePath) return null;
  if (isLocalPath(storagePath)) return localPublicUrl(storagePath);
  if (!isStorageConfigured()) return null;
  const { data } = getSupabaseAdmin().storage.from(IMAGE_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export function validateImageFile({ contentType, sizeBytes }) {
  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    throw new AppError(
      ERROR_CODES.VALIDATION,
      "Foto harus berformat JPG atau PNG.",
      { status: 422, fieldErrors: { file: "Format foto tidak didukung" } },
    );
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_IMAGE_BYTES) {
    throw new AppError(ERROR_CODES.VALIDATION, "Ukuran foto maksimal 2 MB.", {
      status: 422,
      fieldErrors: { file: "Ukuran foto maksimal 2 MB" },
    });
  }
}

/** @param {{ propertyId: string, contentType: string, buffer: Buffer }} input */
export async function uploadPropertyImage({ propertyId, contentType, buffer }) {
  if (!isStorageConfigured()) {
    // Mode praktik: simpan di public/uploads agar unggah tetap berjalan.
    return writeLocalImage({ propertyId, contentType, buffer });
  }

  const extension = EXTENSION[contentType] ?? "bin";
  const storagePath = `properties/${propertyId}/${randomUUID()}.${extension}`;

  const { error } = await getSupabaseAdmin()
    .storage.from(IMAGE_BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (error) {
    throw new AppError(ERROR_CODES.INTERNAL, "Gagal mengunggah foto ke storage.", {
      status: 502,
      cause: error,
    });
  }

  return storagePath;
}


/** Buat signed upload URL setelah validasi server dan cek bucket terkonfigurasi. */
export async function createPropertySignedUploadUrl({ propertyId, contentType, sizeBytes }) {
  validateImageFile({ contentType, sizeBytes });
  if (!isStorageConfigured()) {
    throw new AppError(ERROR_CODES.NOT_CONFIGURED, "Supabase Storage belum dikonfigurasi.", { status: 503 });
  }
  const extension = EXTENSION[contentType];
  const storagePath = `properties/${propertyId}/${randomUUID()}.${extension}`;
  const { data, error } = await getSupabaseAdmin().storage.from(IMAGE_BUCKET).createSignedUploadUrl(storagePath, { upsert: false });
  if (error || !data?.token) {
    throw new AppError(ERROR_CODES.INTERNAL, "Gagal membuat tautan unggah foto.", { status: 502, cause: error });
  }
  return { storagePath, token: data.token, signedUrl: data.signedUrl, bucket: IMAGE_BUCKET };
}

/** Pastikan object yang diunggah melalui signed URL benar-benar ada dan sesuai metadata. */
export async function verifyUploadedPropertyObject({ storagePath, contentType, sizeBytes }) {
  if (!storagePath || !storagePath.startsWith("properties/") || storagePath.includes("..")) {
    throw new AppError(ERROR_CODES.VALIDATION, "Path foto tidak valid.", { status: 422 });
  }
  const { data, error } = await getSupabaseAdmin().storage.from(IMAGE_BUCKET).info(storagePath);
  if (error || !data) {
    throw new AppError(ERROR_CODES.VALIDATION, "Foto belum berhasil diunggah ke Storage.", { status: 422, cause: error });
  }
  // `storage.info()` mengembalikan `contentType`/`size` di level atas object
  // (supabase-js 2.x). Sebagian versi lama menaruhnya di `metadata`, jadi
  // keduanya dibaca agar verifikasi tidak selalu gagal.
  const metadata = data.metadata ?? {};
  const actualType = data.contentType ?? metadata.mimetype ?? metadata.contentType ?? null;
  const actualSize = Number(data.size ?? metadata.size ?? metadata.contentLength ?? NaN);
  if (actualType !== contentType || actualSize !== sizeBytes) {
    throw new AppError(ERROR_CODES.VALIDATION, "Metadata foto tidak sesuai dengan berkas yang divalidasi.", { status: 422 });
  }
  validateImageFile({ contentType, sizeBytes });
  return true;
}

export async function deletePropertyImageFile(storagePath) {
  if (!storagePath) return false;
  if (isLocalPath(storagePath)) return deleteLocalImage(storagePath);
  if (!isStorageConfigured()) return false;
  const { error } = await getSupabaseAdmin().storage.from(IMAGE_BUCKET).remove([storagePath]);
  return !error;
}

// --- Foto milik pengguna (mis. foto profil) -------------------------------

/** Folder path untuk foto milik satu pengguna: `avatars/<uuid>/...`. */
export function ownImagePrefix(userId) {
  return `avatars/${userId}/`;
}

/** Apakah path ini foto milik `userId` (local maupun Supabase Storage)? */
export function isOwnImagePath(storagePath, userId) {
  if (!storagePath) return false;
  const prefix = ownImagePrefix(userId);
  return isLocalPath(storagePath)
    ? storagePath.startsWith(`${LOCAL_UPLOAD_ROOT}/${prefix}`)
    : storagePath.startsWith(prefix);
}

/**
 * Batas foto profil lebih kecil daripada foto properti: cukup untuk tampilan
 * 112 px di halaman pengaturan.
 */
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function validateAvatarFile({ contentType, sizeBytes }) {
  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    throw new AppError(ERROR_CODES.VALIDATION, "Foto profil harus JPG, PNG, atau WEBP.", {
      status: 422,
      fieldErrors: { avatar: "Format foto tidak didukung" },
    });
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_AVATAR_BYTES) {
    throw new AppError(ERROR_CODES.VALIDATION, "Ukuran foto profil maksimal 2 MB.", {
      status: 422,
      fieldErrors: { avatar: "Ukuran foto maksimal 2 MB" },
    });
  }
}

/**
 * Unggah foto milik satu pengguna ke folder `avatars/<userId>/`. Path-nya
 * disimpan di metadata Supabase pengguna (`avatar_path`), bukan di tabel
 * `profiles`, sama seperti `avatar_path` yang dibaca `getAgentProfileView`.
 */
export async function uploadOwnImage({ userId, contentType, buffer }) {
  if (!isStorageConfigured()) {
    return writeLocalImageTo("avatars", userId, contentType, buffer);
  }

  const extension = EXTENSION[contentType] ?? "bin";
  const storagePath = `${ownImagePrefix(userId)}${randomUUID()}.${extension}`;

  const { error } = await getSupabaseAdmin()
    .storage.from(IMAGE_BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: false });

  if (error) {
    throw new AppError(ERROR_CODES.INTERNAL, "Gagal mengunggah foto profil.", {
      status: 502,
      cause: error,
    });
  }

  return storagePath;
}

/**
 * Hapus foto milik pengguna. Hanya path di dalam folder pengguna tersebut yang
 * diterima, sehingga path lain (mis. foto properti) tidak bisa dihapus lewat
 * pemanggil ini.
 */
export async function deleteOwnImage(storagePath, userId) {
  if (!storagePath) return false;

  if (isLocalPath(storagePath)) {
    const expected = `${LOCAL_UPLOAD_ROOT}/${ownImagePrefix(userId)}`;
    if (!storagePath.startsWith(expected)) return false;
    return deleteLocalImage(storagePath);
  }

  if (!storagePath.startsWith(ownImagePrefix(userId))) return false;
  if (!isStorageConfigured()) return false;
  const { error } = await getSupabaseAdmin().storage.from(IMAGE_BUCKET).remove([storagePath]);
  return !error;
}
