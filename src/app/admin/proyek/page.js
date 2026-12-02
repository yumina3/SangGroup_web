import { redirect } from "next/navigation";

export const metadata = { title: "Proyek" };

/** Rute lama dipertahankan agar tautan/bookmark tetap bekerja. */
export default function LegacyAdminProjectsPage() {
  redirect("/dashboard/admin/proyek");
}
