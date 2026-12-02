import "server-only";

import { getDb } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";
import {
  deleteOwnImage,
  isOwnImagePath,
  publicImageUrl,
  uploadOwnImage,
  validateAvatarFile,
} from "@/lib/storage/supabase-storage";

/**
 * Profil pengguna yang sedang login (SRS-F-ACC-01).
 *
 * Email dan foto profil tidak disimpan di tabel `profiles`: email ada di
 * `auth.users`, foto di metadata pengguna (`avatar_path`) pada baris yang sama.
 * Dengan begitu tidak perlu migrasi hanya untuk menyimpan satu path foto.
 */

const ROLE_LABEL = { buyer: "Pembeli", agent: "Penjual / Agen", admin: "Administrator" };
const ROLE_CODE = { buyer: "BUY", agent: "AGT", admin: "ADM" };

async function readAuthMeta(db, userId) {
  const rows = await db.$queryRaw`
    SELECT
      u.email AS "email",
      u.created_at AS "createdAt",
      u.updated_at AS "updatedAt",
      u.raw_user_meta_data->>'avatar_path' AS "avatarPath",
      u.raw_user_meta_data->>'agency_name' AS "agencyName"
    FROM auth.users u
    WHERE u.id = ${userId}::uuid
    LIMIT 1
  `;
  return rows[0] ?? {};
}

function avatarUrlFromPath(storagePath) {
  if (!storagePath) return null;
  const url = publicImageUrl(storagePath);
  return url ?? null;
}

/**
 * Profil lengkap untuk halaman pengaturan.
 *
 * @param {string} userId
 * @returns {Promise<{
 *   id: string, name: string, email: string, phone: string,
 *   role: "buyer"|"agent"|"admin", roleLabel: string, accountCode: string,
 *   agencyName: string, avatarPath: string|null, avatarUrl: string|null,
 *   updatedAt: string|null,
 * }>}
 */
export async function getAccountProfile(userId) {
  const db = getDb();
  const [profile, authMeta] = await Promise.all([
    db.profile.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        phone: true,
        role: true,
        updatedAt: true,
      },
    }),
    readAuthMeta(db, userId).catch(() => ({})),
  ]);

  if (!profile) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Profil Anda tidak ditemukan.", { status: 404 });
  }

  return {
    id: profile.id,
    name: profile.fullName,
    email: authMeta.email ?? "",
    phone: profile.phone ?? "",
    role: profile.role,
    roleLabel: ROLE_LABEL[profile.role] ?? profile.role,
    accountCode: `${ROLE_CODE[profile.role] ?? "USR"}-${profile.id.slice(0, 8).toUpperCase()}`,
    agencyName: authMeta.agencyName ?? "SANG Group",
    avatarPath: authMeta.avatarPath ?? null,
    avatarUrl: avatarUrlFromPath(authMeta.avatarPath),
    updatedAt: profile.updatedAt ? new Date(profile.updatedAt).toISOString() : null,
  };
}

/**
 * Ubah nama dan telepon milik sendiri. Role TIDAK bisa diubah dari sini
 * (SRS-F-AUTH-05); field role tidak pernah dibaca dari input.
 */
export async function updateOwnProfile(userId, { fullName, phone }) {
  const db = getDb();
  const data = {
    fullName,
    phone: phone ?? null,
  };

  // Nama juga disimpan di metadata Supabase agar konsisten dengan pemakaian
  // `raw_user_meta_data.full_name` saat trigger/registrasi membaca profil.
  // Parameter diberi cast eksplisit: raw SQL Prisma tidak membawa tipe, dan
  // PostgreSQL menolak `jsonb_build_object($2)` tanpa tipe ("could not
  // determine data type of parameter").
  await db.$executeRaw`
    UPDATE auth.users
    SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
      || jsonb_build_object(
           'full_name', ${fullName}::text,
           'phone', ${phone ?? null}::text
         )
    WHERE id = ${userId}::uuid
  `.catch(() => null);

  return db.profile.update({
    where: { id: userId },
    data,
    select: { id: true, fullName: true, phone: true, updatedAt: true },
  });
}

/** Ganti foto profil: unggah berkas baru lalu tukar path di metadata. */
export async function replaceOwnAvatar(userId, { contentType, sizeBytes, buffer }) {
  validateAvatarFile({ contentType, sizeBytes });

  const db = getDb();
  const before = await readAuthMeta(db, userId).catch(() => ({}));
  const previousPath = before.avatarPath ?? null;

  const storagePath = await uploadOwnImage({ userId, contentType, buffer });

  try {
    await db.$executeRaw`
      UPDATE auth.users
      SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
        || jsonb_build_object('avatar_path', ${storagePath}::text)
      WHERE id = ${userId}::uuid
    `;
  } catch (error) {
    // Metadata gagal ditulis: jangan tinggalkan berkas yatim di Storage.
    await deleteOwnImage(storagePath, userId).catch(() => null);
    throw new AppError(ERROR_CODES.INTERNAL, "Gagal menyimpan foto profil.", {
      status: 500,
      cause: error,
    });
  }

  if (previousPath && previousPath !== storagePath && isOwnImagePath(previousPath, userId)) {
    await deleteOwnImage(previousPath, userId).catch(() => null);
  }

  return { avatarPath: storagePath, avatarUrl: avatarUrlFromPath(storagePath) };
}

/** Hapus foto profil milik sendiri (metadata dikosongkan, berkas dihapus). */
export async function removeOwnAvatar(userId) {
  const db = getDb();
  const before = await readAuthMeta(db, userId).catch(() => ({}));
  const previousPath = before.avatarPath ?? null;

  await db.$executeRaw`
    UPDATE auth.users
    SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'avatar_path'
    WHERE id = ${userId}::uuid
  `;

  if (previousPath && isOwnImagePath(previousPath, userId)) {
    await deleteOwnImage(previousPath, userId).catch(() => null);
  }

  return { removed: Boolean(previousPath) };
}
