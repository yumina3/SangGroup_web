import Link from "next/link";
import BuyerPageHeader from "@/components/dashboard/buyer/BuyerPageHeader";
import BuyerVisitCard from "@/components/dashboard/buyer/BuyerVisitCard";
import Alert from "@/components/ui/Alert";
import { IconInbox } from "@/components/dashboard/icons";
import { requireRole } from "@/lib/auth/session";
import { listBuyerInquiries } from "@/lib/properties/inquiries";

export const metadata = { title: "Pengajuan Saya" };
export const instant = false;

export default async function BuyerInquiriesPage() {
  const profile = await requireRole("buyer", "/dashboard/pembeli/pengajuan");
  const result = await listBuyerInquiries(profile.id);
  const inquiries = result.ok ? result.inquiries : [];
  const visits = inquiries.filter((item) => item.type === "kunjungan");
  const interests = inquiries.filter((item) => item.type === "minat_beli");
  return <div className="space-y-6">
    <BuyerPageHeader icon={IconInbox} eyebrow="Akun pembeli" title="Pengajuan Saya" description="Pantau seluruh pengajuan kunjungan dan minat beli, termasuk jadwal dan tindak lanjut dari agen." counterLabel="Total pengajuan" counterValue={result.ok ? inquiries.length : "—"} primary={{ href: "/properti", label: "Jelajahi Properti" }} />
    {!result.ok ? <Alert tone="danger" title="Pengajuan gagal dimuat">Terjadi kendala saat memuat data pengajuan. Muat ulang halaman untuk mencoba kembali.</Alert> : null}
    {result.ok && inquiries.length === 0 ? <div className="rounded-xl border border-dashed border-brand-line bg-white p-10 text-center"><h2 className="font-bold text-brand-ink">Belum ada pengajuan</h2><p className="mt-2 text-sm text-muted">Buka katalog properti untuk mengajukan kunjungan atau minat beli.</p><Link href="/properti" className="mt-4 inline-flex rounded-md bg-brand-deep px-4 py-2 text-sm font-semibold text-white no-underline">Buka Katalog</Link></div> : null}
    {visits.length ? <section className="space-y-3"><h2 className="text-base font-bold text-brand-ink">Pengajuan kunjungan ({visits.length})</h2><ul className="space-y-4">{visits.map((item) => <li key={item.id}><BuyerVisitCard inquiry={item} /></li>)}</ul></section> : null}
    {interests.length ? <section className="space-y-3"><h2 className="text-base font-bold text-brand-ink">Pengajuan minat beli ({interests.length})</h2><ul className="space-y-4">{interests.map((item) => <li key={item.id}><BuyerVisitCard inquiry={item} /></li>)}</ul></section> : null}
  </div>;
}
