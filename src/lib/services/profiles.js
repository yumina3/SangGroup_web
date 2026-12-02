import "server-only";

import { getDb } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";

export async function updateOwnProfile(userId, input) {
  const db = getDb();
  try {
    const profile = await db.profile.update({
      where: { id: userId },
      data: { fullName: input.fullName.trim(), phone: input.phone?.trim() || null },
      select: { id: true, fullName: true, phone: true, role: true },
    });
    return profile;
  } catch (error) {
    if (error?.code === "P2002") {
      throw new AppError(ERROR_CODES.CONFLICT, "Nomor telepon sudah digunakan akun lain.", { status: 409, fieldErrors: { phone: "Nomor telepon sudah digunakan" } });
    }
    throw error;
  }
}
