import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

import AdminExportButton from "@/components/admin/AdminExportButton";
import ListingStatusPanel from "@/components/admin/ListingStatusPanel";
import RecentActivity from "@/components/admin/RecentActivity";
import ActionButton from "@/components/dashboard/ActionButton";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import {
  HeaderSkeleton,
  PanelSkeleton,
  StatGridSkeleton,
} from "@/components/dashboard/Skeletons";
import {
  IconAlert,
  IconBadge,
} from "@/components/dashboard/icons";
import { countProfilesByRole } from "@/lib/auth/profile";
import { requireRole } from "@/lib/auth/session";
import { formatLongDate } from "@/lib/dashboard/format";
import { listRecentInquiriesForAdmin } from "@/lib/services/admin";
import { getAdminRecap, listAdminProperties } from "@/lib/services/properties";

export const metadata = { title: "Rekap Admin" };

/**
 * Ringkasan admin (SRS-F-ADM-05).
 *
 * Semua angka dibaca langsung dari database: rekap properti/pengajuan
 * (`getAdminRecap`), antrean pending (`listAdminProperties`), dan aktivitas
 * terbaru dari pengajuan + pengguna yang baru masuk.
 */
export default function AdminDashboardPage() {
  return (
    <div className="space-y-5">
      <Suspense fallback={<AdminDashboardSkeleton />}>
        <AdminDashboardContent />
      </Suspense>
    </div>
  );
}

/** Ringkasan operasional admin; antrean verifikasi punya halaman sendiri. */
async function AdminDashboardContent() {
  await connection();

  const profile = await requireRole("admin", "/dashboard/admin");
  const now = new Date();

  const [recap, pending, recentInquiries, userResult] = await Promise.all([
    getAdminRecap(),
    listAdminProperties({ page: 1, pageSize: 200, verificationStatus: "pending" }),
    listRecentInquiriesForAdmin(4),
    countProfilesByRole(),
  ]);

  const userCounts = userResult.ok ? userResult.counts : null;

  const oldestPending = pending.items.reduce(
    (oldest, item) => (item.updatedAt < oldest ? item.updatedAt : oldest),
    pending.items[0]?.updatedAt ?? "",
  );
  const oldestPendingDays = oldestPending
    ? Math.max(
        0,
        Math.floor((now.getTime() - new Date(oldestPending).getTime()) / 86_400_000),
      )
    : 0;
  const pendingCount = recap.byVerification.pending ?? 0;

  const listingStatus = {
    verified: recap.byVerification.approved ?? 0,
    pending: pendingCount,
    rejected: recap.byVerification.rejected ?? 0,
    hidden: recap.byVerification.hidden ?? 0,
    total: recap.totalProperties,
  };

  const recentActivity = recentInquiries.map((inquiry) => ({
    id: inquiry.id,
    type: inquiry.inquiryType === "kunjungan" ? "visit" : "listing",
    actor: inquiry.buyerName,
    action: `${inquiry.inquiryType === "kunjungan" ? "mengajukan kunjungan" : "mengajukan minat beli"} untuk ${inquiry.propertyTitle}`,
    timeLabel: formatLongDate(inquiry.createdAt),
  }));

  const firstName = profile.fullName?.split(" ")[0] || "Admin";

  return (
    <>
      <PageHeader
        eyebrow={["Portal Admin", formatLongDate(now)]}
        title={`Selamat datang, ${firstName}`}
        description="Pantau status listing, pengguna, dan aktivitas sistem SANG Group."
        actions={
          <>
            <AdminExportButton
              summary={{
                total: recap.totalProperties,
                tersedia: recap.byBusiness.tersedia ?? 0,
                dipesan: recap.byBusiness.dipesan ?? 0,
                terjual: recap.byBusiness.terjual ?? 0,
                pending: recap.byVerification.pending ?? 0,
                approved: recap.byVerification.approved ?? 0,
                rejected: recap.byVerification.rejected ?? 0,
                hidden: recap.byVerification.hidden ?? 0,
              }}
              byProject={recap.byProject}
              generatedAt={now.toISOString()}
            />
            <ActionButton
              as="link"
              href="/dashboard/admin/verifikasi"
              variant="primary"
            >
              <IconBadge size={16} />
              Buka Antrean Verifikasi
            </ActionButton>
          </>
        }
      />

      <div className="flex flex-col gap-3 rounded-dash border border-ag-booked/30 bg-[#fff8e6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span aria-hidden="true" className="mt-0.5 text-ag-booked">
            <IconAlert size={18} />
          </span>
          <p className="text-[12.5px] leading-relaxed text-ag-slate">
            <span className="font-semibold">
              {pendingCount} listing
            </span>{" "}
            menunggu verifikasi. Terlama masuk {oldestPendingDays} hari
            lalu.
          </p>
        </div>
        <Link
          href="/dashboard/admin/verifikasi"
          className="shrink-0 pl-6 text-[12px] font-semibold text-ag-slate underline decoration-ag-booked/50 underline-offset-4 hover:text-ag-forest sm:pl-0"
        >
          Tinjau sekarang →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Properti"
          value={recap.totalProperties}
          unit="listing"
          footnote={`${recap.byBusiness.tersedia ?? 0} tersedia · ${recap.byBusiness.dipesan ?? 0} dipesan · ${recap.byBusiness.terjual ?? 0} terjual`}
        />
        <StatCard
          label="Menunggu Verifikasi"
          value={pendingCount}
          unit="listing"
          footnote={`Terlama ${oldestPendingDays} hari`}
        />
        <StatCard
          label="Total Pengguna"
          value={userCounts ? userCounts.total : "—"}
          unit={userCounts ? "akun" : undefined}
          footnote={
            userCounts
              ? `${userCounts.admin} admin · ${userCounts.agent} agen · ${userCounts.buyer} pembeli`
              : "Data pengguna belum tersedia"
          }
        />
        <StatCard
          label="Total Pengajuan"
          value={recap.totalInquiries}
          unit="pengajuan"
          footnote={`${recap.inquiriesByStatus.menunggu ?? 0} masih menunggu tindak lanjut`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <ListingStatusPanel status={listingStatus} />
        <RecentActivity items={recentActivity} />
      </div>
    </>
  );
}

function AdminDashboardSkeleton() {
  return (
    <div className="space-y-5">
      <HeaderSkeleton />
      <StatGridSkeleton />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <PanelSkeleton rows={3} />
        <PanelSkeleton rows={4} />
      </div>
    </div>
  );
}
