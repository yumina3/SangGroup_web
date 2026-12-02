import HeroManager from "@/components/admin/HeroManager";
import { requireRole } from "@/lib/auth/session";
import { listAdminHeroSlides } from "@/lib/services/hero";

export const metadata = { title: "Hero Beranda" };
export const instant = false;

/** Kelola slide latar hero beranda di dalam shell dashboard admin. */
export default async function AdminHeroPage() {
  await requireRole("admin", "/dashboard/admin/hero");

  const slides = await listAdminHeroSlides();

  return <HeroManager slides={slides} />;
}
