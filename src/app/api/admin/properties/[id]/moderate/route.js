import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { moderateProperty } from "@/lib/services/properties";
import { moderationSchema } from "@/lib/validators/domain";

export const POST = withRoute(async (request, { params }) => {
  const admin = await requireApiUser(["admin"]);
  const { id } = await params;
  const { note } = await readJson(request, moderationSchema);
  return ok(await moderateProperty(admin.id, id, note));
});
