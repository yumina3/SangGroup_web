import { agentLogoutAction } from "@/app/(auth)/logout/actions";
import PengaturanAkun from "@/components/dashboard/settings/PengaturanAkun";
import { requireRole } from "@/lib/auth/session";
import { getAccountProfile } from "@/lib/services/profile";

export const metadata = { title: "Pengaturan" };
export const instant = false;

/**
 * Pengaturan akun penjual — profil, keamanan, dan preferensi notifikasi
 * (SRS-F-ACC-01, SRS-F-SEL-11).
 *
 * Memakai komponen yang sama dengan halaman pengaturan admin agar formulir dan
 * validasi tidak bercabang. Navbar/sidebar agen disediakan layout
 * `/dashboard/penjual`, bukan halaman ini.
 *
 * `?tab=keamanan|notifikasi` membuka bagian tersebut langsung; menu profil di
 * navbar agen memakai tautan ini.
 */
export default async function AgentSettingsPage({ searchParams }) {
  const session = await requireRole("agent", "/dashboard/penjual/pengaturan");
  const [profile, params] = await Promise.all([getAccountProfile(session.id), searchParams]);
  const initialTab = typeof params?.tab === "string" ? params.tab : "profil";

  return (
    <PengaturanAkun
      profile={profile}
      logoutAction={agentLogoutAction}
      contextLabel="Portal Agen"
      showNotifications
      initialTab={initialTab}
    />
  );
}
