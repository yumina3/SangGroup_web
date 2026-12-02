import FacilityManager from "@/components/admin/FacilityManager";
import { requireRole } from "@/lib/auth/session";
import { listAdminFacilityItems } from "@/lib/services/facilities";

export const metadata = { title: "Fasilitas" };
export const instant = false;

/** Kelola butir halaman fasilitas dan kartu klub olahraga. */
export default async function AdminFacilitiesPage() {
  await requireRole("admin", "/dashboard/admin/fasilitas");

  const items = await listAdminFacilityItems();

  return <FacilityManager items={items} />;
}
