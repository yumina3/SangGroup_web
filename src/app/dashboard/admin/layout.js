import AdminShell from "@/components/admin/AdminShell";
import { ToastProvider } from "@/components/dashboard/Toast";
import { adminLogoutAction } from "@/app/(auth)/logout/actions";
import { requireRole } from "@/lib/auth/session";
import { publicImageUrl } from "@/lib/storage/supabase-storage";

export const metadata = {
  title: { default: "Portal Admin", template: "%s — SANG Group" },
};

/** Layout ini membaca sesi di setiap request. */
export const instant = false;

export default async function AdminLayout({ children }) {
  const profile = await requireRole("admin", "/dashboard/admin");
  const avatarUrl = profile.avatarPath ? publicImageUrl(profile.avatarPath) : null;

  return (
    <ToastProvider>
      <AdminShell
        profile={{ ...profile, avatarUrl }}
        logoutAction={adminLogoutAction}
      >
        {children}
      </AdminShell>
    </ToastProvider>
  );
}
