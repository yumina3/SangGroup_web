import { adminLogoutAction } from "@/app/(auth)/logout/actions";
import PengaturanAkun from "@/components/dashboard/settings/PengaturanAkun";
import { requireRole } from "@/lib/auth/session";
import { getAccountProfile } from "@/lib/services/profile";

export const metadata = { title: "Pengaturan" };
export const instant = false;

/**
 * Pengaturan akun admin (SRS-F-ACC-01).
 *
 * Profil, email, peran, keamanan, dan preferensi notifikasi dikelola di sini.
 * Shell/sidebar disediakan layout `/dashboard/admin`, jadi halaman ini hanya
 * mengisi konten di dalam shell tersebut.
 */
export default async function AdminSettingsPage() {
  const session = await requireRole("admin", "/dashboard/admin/pengaturan");
  const profile = await getAccountProfile(session.id);

  return (
    <PengaturanAkun
      profile={profile}
      logoutAction={adminLogoutAction}
      contextLabel="Portal Admin"
    />
  );
}
