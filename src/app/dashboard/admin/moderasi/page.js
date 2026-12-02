import ModerationWorkspace from "@/components/admin/ModerationWorkspace";
import { requireRole } from "@/lib/auth/session";
import { listModerationProperties } from "@/lib/services/properties";

export const metadata = { title: "Moderasi Data" };
export const instant = false;

/** Moderasi listing tayang di dalam shell dashboard admin (SRS-F-ADM-06). */
export default async function AdminModerationPage() {
  await requireRole("admin", "/dashboard/admin/moderasi");
  const items = await listModerationProperties();

  return <ModerationWorkspace items={items} />;
}
