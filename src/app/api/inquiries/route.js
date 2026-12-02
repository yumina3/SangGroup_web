import { clientMeta, requireApiUser } from "@/lib/auth/current-user";
import { consumeShared, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { ok, readJson, readPagination, withRoute } from "@/lib/http/api";
import { createInquiry, listAgentInquiries, listAllInquiries, listBuyerInquiries } from "@/lib/services/inquiries";
import { inquiryCreateSchema } from "@/lib/validators/domain";
import { AppError, ERROR_CODES } from "@/lib/errors";

/**
 * Pengajuan: pembeli melihat miliknya, agen melihat yang ditugaskan kepadanya,
 * admin melihat rekap (FR-28, FR-29, FR-35, FR-42).
 */
export const GET = withRoute(async (request) => {
  const user = await requireApiUser(["buyer", "seller", "admin"]);
  const { searchParams } = request.nextUrl;
  const { page, pageSize } = readPagination(searchParams, { defaultSize: 20 });

  if (user.role === "seller") {
    return ok(
      await listAgentInquiries(user.id, {
        page,
        pageSize,
        status: searchParams.get("status") ?? "",
        inquiryType: searchParams.get("type") ?? "",
      }),
    );
  }
  if (user.role === "admin") {
    return ok(
      await listAllInquiries({
        page,
        pageSize,
        status: searchParams.get("status") ?? "",
        assignment: searchParams.get("assignment") ?? "",
      }),
    );
  }

  return ok(await listBuyerInquiries(user.id, { page, pageSize }));
});

/** Pembeli mengirim pengajuan kunjungan/minat beli. */
export const POST = withRoute(async (request) => {
  const user = await requireApiUser(["buyer"]);
  const meta = await clientMeta();
  const limit = await consumeShared(`inquiry:${user.id}:${meta.ipAddress ?? "unknown"}`, RATE_LIMITS.inquiry);
  if (!limit.ok) throw new AppError(ERROR_CODES.RATE_LIMITED, `Terlalu banyak pengajuan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`, { status: 429 });
  
const input = await readJson(request, inquiryCreateSchema);

try {
  const inquiry = await createInquiry(user.id, input);

  return ok(inquiry, { status: 201 });
} catch (error) {
  const isDuplicateActiveInquiry =
    error?.code === "P2002" &&
    (
      String(error?.message).includes(
        "property_inquiries_one_active_idx"
      ) ||
      String(error?.meta?.target).includes(
        "property_inquiries_one_active_idx"
      )
    );

  if (isDuplicateActiveInquiry) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Kamu sudah memiliki pengajuan aktif untuk properti ini. Silakan periksa status pengajuan sebelumnya.",
      { status: 409 }
    );
  }

  throw error;
}
});