import { redirect } from "next/navigation";

export const metadata = { title: "Berita" };

/** Rute lama dipertahankan agar tautan/bookmark tetap bekerja. */
export default function LegacyAdminNewsPage() {
  redirect("/dashboard/admin/berita");
}
