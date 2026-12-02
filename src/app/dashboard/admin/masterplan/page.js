import AdminMasterplanWorkspace from "@/components/admin/MasterplanWorkspace";
import { requireRole } from "@/lib/auth/session";
import { getAdminMasterplan } from "@/lib/dashboard/admin-masterplan-data";

export const metadata = { title: "Masterplan GIS" };
export const instant = false;

/**
 * Peta sebaran seluruh listing lintas agen di dalam shell dashboard admin.
 *
 * Navbar dan sidebar dipasang sekali oleh `src/app/dashboard/admin/layout.js`.
 * Berbeda dari Masterplan agen yang hanya menampilkan listing milik sendiri,
 * halaman ini memuat semua listing termasuk yang menunggu verifikasi.
 */
export default async function AdminMasterplanPage() {
  await requireRole("admin", "/dashboard/admin/masterplan");
  const data = await getAdminMasterplan();

  return <AdminMasterplanWorkspace {...data} />;
}
