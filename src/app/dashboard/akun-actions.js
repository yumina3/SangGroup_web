"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/current-user";
import { isAppError } from "@/lib/errors";
import { changeOwnPassword } from "@/lib/services/account";
import {
  removeOwnAvatar,
  replaceOwnAvatar,
  updateOwnProfile,
} from "@/lib/services/profile";
import { profileUpdateSchema } from "@/lib/validators/domain";

/**
 * Server Actions pengaturan akun untuk SEMUA role (SRS-F-ACC-01).
 *
 * Ditempatkan satu tingkat di atas ketiga portal agar halaman agen dan admin
 * memakai aksi yang sama; tidak ada pemeriksaan role di sini karena setiap
 * pengguna hanya boleh mengubah akunnya sendiri. Role tetap diperiksa di
 * layout masing-masing portal.
 */

const SETTINGS_PATHS = [
  "/dashboard/penjual/pengaturan",
  "/dashboard/admin/pengaturan",
  "/dashboard/pembeli/pengaturan",
];

function fieldErrorsFrom(issues) {
  /** @type {Record<string,string>} */
  const fieldErrors = {};
  for (const issue of issues) {
    const key = issue.path?.join(".") || "_";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function revalidateSettings() {
  for (const path of SETTINGS_PATHS) revalidatePath(path);
}

/** Simpan nama dan nomor WhatsApp milik sendiri. */
export async function saveAccountProfileAction(input) {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, formError: "Sesi berakhir. Silakan masuk kembali.", fieldErrors: {} };
  }

  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      formError: "Periksa kembali isian profil.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  try {
    const updated = await updateOwnProfile(user.id, {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
    });
    revalidateSettings();
    return {
      ok: true,
      profile: {
        name: updated.fullName,
        phone: updated.phone ?? "",
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}

/** Unggah foto profil baru (field `file` pada FormData). */
export async function uploadAccountAvatarAction(formData) {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, formError: "Sesi berakhir. Silakan masuk kembali.", fieldErrors: {} };
  }

  const file = formData?.get?.("file");
  if (!file || typeof file === "string") {
    return {
      ok: false,
      formError: "Pilih berkas foto terlebih dahulu.",
      fieldErrors: { avatar: "Berkas foto wajib dipilih" },
    };
  }

  try {
    const result = await replaceOwnAvatar(user.id, {
      contentType: file.type,
      sizeBytes: file.size,
      buffer: Buffer.from(await file.arrayBuffer()),
    });
    revalidateSettings();
    return { ok: true, ...result };
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}

/** Hapus foto profil sendiri. */
export async function removeAccountAvatarAction() {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, formError: "Sesi berakhir. Silakan masuk kembali.", fieldErrors: {} };
  }

  try {
    const result = await removeOwnAvatar(user.id);
    revalidateSettings();
    return { ok: true, ...result };
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}

/** Ubah kata sandi akun sendiri. */
export async function changeAccountPasswordAction(input) {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, formError: "Sesi berakhir. Silakan masuk kembali.", fieldErrors: {} };
  }

  try {
    const result = await changeOwnPassword(user, input);
    if (result.ok) revalidateSettings();
    return result;
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}
