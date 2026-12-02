import PageHeader from "@/components/dashboard/PageHeader";
import ContactMessagesWorkspace from "@/components/admin/ContactMessagesWorkspace";
import { listContactMessages } from "@/lib/services/contact-messages";

export const metadata = { title: "Pesan Kontak" };
export default async function AdminContactMessagesPage() {
  const result = await listContactMessages({ page: 1, pageSize: 100 });
  return <div className="space-y-5"><PageHeader eyebrow={["Portal Admin", "Komunikasi"]} title="Pesan Kontak" description="Pesan umum dari formulir publik /kontak. Pesan ini terpisah dari pengajuan kunjungan atau minat beli properti." /><ContactMessagesWorkspace items={result.items} /></div>;
}
