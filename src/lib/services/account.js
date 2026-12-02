import "server-only";

import { AppError, ERROR_CODES } from "@/lib/errors";
import { passwordChangeSchema } from "@/lib/validators/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Pengelolaan akun pengguna yang sedang login: ubah nama, telepon, foto profil,
 * dan kata sandi (SRS-F-ACC-01, SRS-F-AUTH-05).
 *
 * Hanya field yang boleh diubah sendiri yang dibaca di sini. `role` dan
 * `is_active` tetap diubah admin lewat `services/admin.js`.
 */

/** Bentuk hasil yang selalu dibaca halaman: sukses atau pesan per field. */
function fieldErrorsFrom(issues) {
  /** @type {Record<string,string>} */
  const fieldErrors = {};
  for (const issue of issues) {
    const key = issue.path?.join(".") || "_";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/**
 * Ganti kata sandi lewat Supabase Auth.
 *
 * Supabase tidak menyediakan endpoint "verifikasi kata sandi saat ini", jadi
 * kata sandi lama diverifikasi dengan sign-in ulang memakai email sesi aktif.
 */
export async function changeOwnPassword(user, input) {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      formError: "Periksa kembali isian kata sandi.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  if (!user.email) {
    throw new AppError(ERROR_CODES.CONFLICT, "Akun ini tidak memiliki email untuk verifikasi.", {
      status: 409,
    });
  }

  const supabase = await createSupabaseServerClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });

  if (verifyError) {
    return {
      ok: false,
      formError: "Kata sandi saat ini tidak sesuai.",
      fieldErrors: { currentPassword: "Kata sandi saat ini tidak sesuai" },
    };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    return {
      ok: false,
      formError: "Gagal memperbarui kata sandi. Coba lagi beberapa saat lagi.",
      fieldErrors: {},
    };
  }

  return { ok: true };
}
