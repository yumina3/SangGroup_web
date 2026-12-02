import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { updateOwnProfile } from "@/lib/services/profiles";
import { profileUpdateSchema } from "@/lib/validators/domain";

export const PATCH = withRoute(async (request) => {
  const user = await requireApiUser(["buyer", "seller"]);
  const input = await readJson(request, profileUpdateSchema);
  return ok(await updateOwnProfile(user.id, input));
});
