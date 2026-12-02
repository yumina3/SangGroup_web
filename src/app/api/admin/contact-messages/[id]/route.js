import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readJson, withRoute } from "@/lib/http/api";
import { updateContactMessage } from "@/lib/services/contact-messages";
import { contactMessageUpdateSchema } from "@/lib/validators/domain";

export const PATCH = withRoute(async (request, { params }) => {
  await requireApiUser(["admin"]);
  const { id } = await params;
  const input = await readJson(request, contactMessageUpdateSchema);
  return ok(await updateContactMessage(id, input));
});
