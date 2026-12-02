import { clientMeta } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { consumeShared, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { createContactMessage } from "@/lib/services/contact-messages";
import { contactMessageSchema } from "@/lib/validators/domain";

export const POST = withRoute(async (request) => {
  const meta = await clientMeta();
  const limit = await consumeShared(`contact:${meta.ipAddress ?? "unknown"}`, RATE_LIMITS.contact);
  if (!limit.ok) throw new AppError(ERROR_CODES.RATE_LIMITED, `Terlalu banyak pesan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`, { status: 429 });
  const input = await readJson(request, contactMessageSchema);
  return ok(await createContactMessage(input), { status: 201 });
});
