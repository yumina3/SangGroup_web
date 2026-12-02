import SalesAnalyticsWorkspace from "@/components/dashboard/analytics/SalesAnalyticsWorkspace";
import { getSalesAnalyticsDatasets } from "@/lib/dashboard/analytics-data";

export const metadata = { title: "Analitik Penjualan" };

/**
 * Halaman ini membaca sesi dan database di setiap request, jadi tidak boleh
 * diprerender/dijadikan instant navigation. `instant = false` mencegah
 * peringatan Next.js "encountered uncached data during prerendering".
 */
export const instant = false;

/**
 * Analitik penjualan penjual/agen.
 *
 * Layout dashboard sudah memasang navbar bersama; halaman ini hanya
 * menyiapkan data demo per periode lalu menyerahkannya ke workspace klien.
 */
export default async function SalesAnalyticsPage() {
  const datasets = await getSalesAnalyticsDatasets();
  return <SalesAnalyticsWorkspace datasets={datasets} />;
}
