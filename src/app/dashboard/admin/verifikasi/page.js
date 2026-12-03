import Link from "next/link";
import { connection } from "next/server";

import VerificationQueue from "@/components/admin/VerificationQueue";
import PageHeader from "@/components/dashboard/PageHeader";
import { requireRole } from "@/lib/auth/session";
import {
  filterVerificationQueue,
  toVerificationQueueItems,
} from "@/lib/dashboard/verification-queue";
import { getAdminRecap, listAdminProperties } from "@/lib/services/properties";

export const metadata = { title: "Verifikasi Listing" };
export const instant = false;

/** Halaman khusus antrean verifikasi listing dari agen. */
export default async function AdminVerificationPage({ searchParams }) {
  await connection();

  await requireRole("admin", "/dashboard/admin/verifikasi");
  const params = (await searchParams) ?? {};
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const now = new Date();

  const [recap, pending] = await Promise.all([
    getAdminRecap(),
    listAdminProperties({
      page: 1,
      pageSize: 200,
      verificationStatus: "pending",
    }),
  ]);

  const items = filterVerificationQueue(
    toVerificationQueueItems(pending.items, now),
    query,
  );
  const pendingCount =
    recap.byVerification.pending ?? pending.total ?? items.length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={["Portal Admin", "Verifikasi Listing"]}
        title="Verifikasi Listing"
        description="Tinjau listing baru dari agen sebelum tayang di situs publik. Setiap keputusan langsung mengubah status listing dan mengirim notifikasi ke agen."
        meta={
          query ? (
            <span>
              Hasil pencarian “{query}”.{" "}
              <Link
                href="/dashboard/admin/verifikasi"
                className="font-semibold text-ag-forest underline decoration-ag-gold-base/60 underline-offset-4 hover:text-ag-gold-muted"
              >
                Hapus pencarian
              </Link>
            </span>
          ) : null
        }
      />

      <VerificationQueue
        items={items}
        query={query}
        pendingCount={pendingCount}
      />
    </div>
  );
}
