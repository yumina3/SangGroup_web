import MasterplanWorkspace from "@/components/dashboard/masterplan/MasterplanWorkspace";
import { getAgentMasterplan } from "@/lib/dashboard/masterplan-data";

export const metadata = { title: "Masterplan GIS" };
export const instant = false;

/**
 * Peta sebaran unit milik agen (Intelligence & GIS).
 *
 * Navbar dan sidebar dipasang sekali oleh `src/app/dashboard/penjual/layout.js`.
 * Titik peta berasal dari listing agen yang login; filter berjalan di browser
 * karena daftar unit per agen sudah dimuat utuh untuk kebutuhan lain.
 */
export default async function MasterplanPage() {
  const data = await getAgentMasterplan();

  return <MasterplanWorkspace {...data} />;
}
