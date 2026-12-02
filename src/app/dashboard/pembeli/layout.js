import AccountShell from "@/components/dashboard/AccountShell";
import { buyerLogoutAction } from "@/app/(auth)/logout/actions";
import { requireRole } from "@/lib/auth/session";

const NAV = [
  { label: "Ringkasan", href: "/dashboard/pembeli" },
  { label: "Favorit", href: "/dashboard/pembeli/favorit" },
  { label: "Pengajuan Saya", href: "/dashboard/pembeli/pengajuan" },
  { label: "Pengaturan", href: "/dashboard/pembeli/pengaturan" },
  { label: "Jelajahi Properti", href: "/properti" },
];

/** Membaca sesi di setiap request. */
export const instant = false;

export default async function BuyerLayout({ children }) {
  const profile = await requireRole("buyer", "/dashboard/pembeli");

  return (
    <AccountShell
      portal="Akun Pembeli"
      profile={profile}
      nav={NAV}
      logoutAction={buyerLogoutAction}
    >
      {children}
    </AccountShell>
  );
}
