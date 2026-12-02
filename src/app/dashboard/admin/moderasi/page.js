import { connection } from "next/server";

import PageHeader from "@/components/dashboard/PageHeader";
import ModerationWorkspace from "@/components/admin/ModerationWorkspace";
import { listAdminProperties } from "@/lib/services/properties";

export const metadata = {
  title: "Moderasi Listing",
};

export default async function AdminModerationPage() {
  // Memastikan halaman dirender saat request,
  // bukan saat proses prerendering build.
  await connection();

  const result = await listAdminProperties({
    page: 1,
    pageSize: 100,
    verificationStatus: "approved",
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={["Portal Admin", "Moderasi"]}
        title="Moderasi Listing"
        description="Sembunyikan listing terverifikasi yang melanggar ketentuan dengan mencatat alasan moderasi."
      />

      <ModerationWorkspace items={result.items} />
    </div>
  );
}
