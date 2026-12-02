import { clientMeta, requireApiUser } from "@/lib/auth/current-user";
import { consumeShared, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { createImageUploadUrl } from "@/lib/services/images";
import { imageUploadSchema } from "@/lib/validators/domain";

export const POST = withRoute(async (request, { params }) => {
  const user = await requireApiUser(["seller"]);
  const { id } = await params;
  const meta = await clientMeta();
  const limit = await consumeShared(`upload:${user.id}:${meta.ipAddress ?? "unknown"}`, RATE_LIMITS.upload);
  if (!limit.ok) throw new AppError(ERROR_CODES.RATE_LIMITED, `Terlalu banyak unggahan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`, { status: 429 });
  const input = await readJson(request, imageUploadSchema);
  return ok(await createImageUploadUrl(user.id, id, input));
});
