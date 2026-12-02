"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/current-user";
import {
  FOLLOW_UP_NOTE_MAX,
  validateFollowUp,
} from "@/lib/dashboard/inquiry-rules";
import { isAppError } from "@/lib/errors";
import { sellerTransition } from "@/lib/services/inquiries";

const LEGACY_ACTIONS = ["CONFIRMED", "RESCHEDULED", "REJECTED", "COMPLETED"];

/**
 * Tindak lanjut pengajuan dari UI dashboard lama.
 * Status lama dipetakan ke status SRS di service (CONFIRMED→dihubungi, dst).
 * Validasi catatan dan jadwal memakai aturan yang sama dengan dialog klien.
 */
export async function respondInquiryAction({ inquiryId, next, note, scheduledAt = null }) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "seller" && user.role !== "admin")) {
    return { ok: false, formError: "Sesi berakhir. Silakan masuk kembali.", fieldErrors: {} };
  }

  if (!LEGACY_ACTIONS.includes(next)) {
    return { ok: false, formError: "Status tindak lanjut tidak dikenal.", fieldErrors: {} };
  }

  const validated = validateFollowUp({ next, note, scheduledAt });
  if (!validated.ok) {
    return {
      ok: false,
      formError: validated.message,
      fieldErrors: { note: validated.message },
    };
  }
  if (validated.note.length > FOLLOW_UP_NOTE_MAX) {
    return {
      ok: false,
      formError: `Catatan tindak lanjut maksimal ${FOLLOW_UP_NOTE_MAX} karakter.`,
      fieldErrors: { note: `Catatan maksimal ${FOLLOW_UP_NOTE_MAX} karakter` },
    };
  }

  try {
    const inquiry = await sellerTransition(user.id, inquiryId, {
      next,
      note: validated.note,
      scheduledAt,
    });
    revalidatePath("/dashboard/penjual/pengajuan");
    revalidatePath("/dashboard/penjual");
    return { ok: true, inquiry };
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}
