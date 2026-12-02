import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { registerUploadedPropertyImage } from "@/lib/services/images";
import { imageCompleteSchema } from "@/lib/validators/domain";

export const POST = withRoute(async (request, { params }) => {
  const user = await requireApiUser(["seller"]);
  const { id } = await params;
  const input = await readJson(request, imageCompleteSchema);
  return ok(await registerUploadedPropertyImage(user.id, id, input), { status: 201 });
});
