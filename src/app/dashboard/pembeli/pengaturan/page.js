import PageHeader from "@/components/dashboard/PageHeader";
import ProfileSettingsForm from "@/components/dashboard/settings/ProfileSettingsForm";
import PushNotifications from "@/components/notifications/PushNotifications";
import { requireRole } from "@/lib/auth/session";

export const metadata = { title: "Pengaturan Akun" };
export default async function BuyerSettingsPage() {
  const profile = await requireRole("buyer", "/dashboard/pembeli/pengaturan");
  return <div className="max-w-4xl space-y-5"><PageHeader eyebrow={["Akun Pembeli", "Pengaturan"]} title="Pengaturan Akun" description="Perbarui informasi profil dan aktifkan notifikasi pengajuan." /><ProfileSettingsForm profile={profile} /><section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5"><h2 className="font-bold text-[#0d3b2e]">Notifikasi Web Push</h2><p className="text-sm text-gray-600">Terima pembaruan status pengajuan dan jadwal kunjungan.</p><PushNotifications /></section></div>;
}
