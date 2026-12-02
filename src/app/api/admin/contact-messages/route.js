import { requireApiUser } from "@/lib/auth/current-user";
import { ok, readPagination, withRoute } from "@/lib/http/api";
import { listContactMessages } from "@/lib/services/contact-messages";

export const GET = withRoute(async (request) => {
  await requireApiUser(["admin"]);
  const { searchParams } = request.nextUrl;
  const { page, pageSize } = readPagination(searchParams, { defaultSize: 25, maxSize: 100 });
  const status = ["new", "read", "follow_up", "done"].includes(searchParams.get("status")) ? searchParams.get("status") : "";
  return ok(await listContactMessages({ page, pageSize, status }));
});
