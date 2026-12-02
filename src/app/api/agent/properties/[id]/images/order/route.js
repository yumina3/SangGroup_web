import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { reorderPropertyImages } from "@/lib/services/images";
import { imageOrderSchema } from "@/lib/validators/domain";

export const PATCH = withRoute(async (request, { params }) => {
  const user = await requireApiUser(["seller"]);
  const { id } = await params;
  const { imageIds } = await readJson(request, imageOrderSchema);
  return ok({ items: await reorderPropertyImages(user.id, id, imageIds) });
});
