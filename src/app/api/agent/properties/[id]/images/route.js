import { requireApiUser } from "@/lib/auth/current-user";
import { ok, withRoute } from "@/lib/http/api";
import { listPropertyImages } from "@/lib/services/images";

export const GET = withRoute(async (request, { params }) => {
  const user = await requireApiUser(["seller"]);
  const { id } = await params;
  return ok({ items: await listPropertyImages(user.id, id) });
});
