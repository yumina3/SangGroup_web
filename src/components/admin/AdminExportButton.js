"use client";

import { useState } from "react";

import ActionButton from "@/components/dashboard/ActionButton";
import { IconDownload } from "@/components/dashboard/icons";
import { useToast } from "@/components/dashboard/Toast";
import { downloadCsv } from "@/lib/dashboard/csv";
import { reportStamp } from "@/lib/dashboard/report";

/**
 * Tombol ekspor rekap admin.
 *
 * Angka rekap sudah dihitung di server lalu diteruskan sebagai prop, sehingga
 * ekspor berjalan sepenuhnya di browser dan selalu sama dengan yang tampil.
 */
export default function AdminExportButton({
  summary,
  byProject,
  generatedAt,
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  function exportRecap() {
    setBusy(true);
    try {
      const rows = [
        ["Ringkasan", "Jumlah"],
        ["Total properti", summary.total],
        ["Tersedia", summary.tersedia],
        ["Dipesan", summary.dipesan],
        ["Terjual", summary.terjual],
        ["Menunggu verifikasi", summary.pending],
        ["Disetujui", summary.approved],
        ["Ditolak", summary.rejected],
        ["Disembunyikan", summary.hidden ?? 0],
        [],
        ["Per proyek", "Jumlah"],
        ...byProject.map((row) => [row.projectName ?? row.label, row.count]),
      ];

      const created = downloadCsv("rekap-admin", rows, {
        title: "Laporan Rekap Admin SANG Group",
        generatedAt: generatedAt ? new Date(generatedAt) : new Date(),
        stamp: reportStamp(generatedAt ? new Date(generatedAt) : new Date()),
      });
      toast.push(
        created ? "Rekap admin diekspor ke CSV." : "Tidak ada data untuk diekspor.",
        created ? "success" : "info",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ActionButton variant="outline" onClick={exportRecap} disabled={busy}>
      <IconDownload size={16} />
      Ekspor Rekap
    </ActionButton>
  );
}
