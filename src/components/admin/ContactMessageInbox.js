"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const NEXT_STATUS = {
  baru: ["dibaca"],
  dibaca: ["ditindaklanjuti"],
  ditindaklanjuti: ["selesai"],
  selesai: [],
};

const LABELS = {
  baru: "Baru",
  dibaca: "Dibaca",
  ditindaklanjuti: "Ditindaklanjuti",
  selesai: "Selesai",
};

function formatDate(value) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export default function ContactMessageInbox({ result, selectedStatus = "" }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  async function changeStatus(item, status) {
    setBusyId(item.id);
    setError("");

    try {
      const response = await fetch(`/api/admin/contact-messages/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error?.message || "Status pesan gagal diperbarui.");
      }
      router.refresh();
    } catch (err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-ag-slate">Pesan Kontak</h1>
          <p className="mt-1 text-sm text-ag-slate-secondary">
            Pesan umum yang dikirim pengunjung melalui halaman Kontak.
          </p>
        </div>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="contact-status" className="sr-only">Filter status</label>
          <select id="contact-status" name="status" defaultValue={selectedStatus} className="h-9 rounded-lg border border-ag-line bg-white px-3 text-xs">
            <option value="">Semua status</option>
            <option value="baru">Baru</option>
            <option value="dibaca">Dibaca</option>
            <option value="ditindaklanjuti">Ditindaklanjuti</option>
            <option value="selesai">Selesai</option>
          </select>
          <button className="h-9 rounded-lg bg-ag-forest px-3 text-xs font-semibold text-white" type="submit">Filter</button>
        </form>
      </div>

      <div className="rounded-xl border border-ag-line bg-white px-4 py-3 text-sm text-ag-slate-secondary">
        Total <strong className="text-ag-slate">{result.total}</strong> pesan
      </div>

      {error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      {result.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ag-line bg-white px-5 py-12 text-center">
          <p className="font-semibold text-ag-slate">Belum ada pesan kontak</p>
          <p className="mt-1 text-sm text-ag-slate-secondary">Pesan dari formulir publik akan muncul di sini.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {result.items.map((item) => {
            const next = NEXT_STATUS[item.status] ?? [];
            const digits = item.phone.replace(/\D/g, "");
            const whatsapp = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
            return (
              <article key={item.id} className="rounded-xl border border-ag-line bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-ag-slate">{item.name}</h2>
                      <span className="rounded-full bg-ag-surface-low px-2 py-1 text-[10px] font-semibold text-ag-slate-secondary">{LABELS[item.status] ?? item.status}</span>
                    </div>
                    <p className="mt-1 text-xs text-ag-slate-muted">{formatDate(item.createdAt)}</p>
                  </div>
                  {next.length > 0 ? (
                    <select
                      aria-label={`Perbarui status pesan dari ${item.name}`}
                      defaultValue=""
                      disabled={busyId === item.id}
                      onChange={(event) => {
                        const status = event.target.value;
                        event.target.value = "";
                        if (status) changeStatus(item, status);
                      }}
                      className="h-9 rounded-lg border border-ag-line bg-white px-2 text-xs disabled:opacity-50"
                    >
                      <option value="">Ubah status…</option>
                      {next.map((status) => <option key={status} value={status}>{LABELS[status]}</option>)}
                    </select>
                  ) : <span className="text-xs text-ag-slate-muted">Selesai</span>}
                </div>

                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p><span className="text-ag-slate-muted">WhatsApp: </span><a className="font-semibold text-ag-forest underline" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">{item.phone}</a></p>
                  <p><span className="text-ag-slate-muted">Email: </span>{item.email ? <a className="font-semibold text-ag-forest underline" href={`mailto:${item.email}`}>{item.email}</a> : "Tidak dicantumkan"}</p>
                  <p className="sm:col-span-2"><span className="text-ag-slate-muted">Perumahan diminati: </span><strong>{item.projectName}</strong></p>
                </div>

                <div className="mt-3 rounded-lg bg-ag-surface-low p-3">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-ag-slate-muted">Isi pesan</p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-ag-slate">{item.message}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {result.totalPages > 1 ? (
        <div className="flex items-center justify-between text-xs text-ag-slate-secondary">
          <span>Halaman {result.page} dari {result.totalPages}</span>
          <div className="flex gap-2">
            <a className="rounded-lg border border-ag-line px-3 py-2" href={`/dashboard/admin/pesan-kontak?page=${Math.max(1, result.page - 1)}&status=${selectedStatus}`}>Sebelumnya</a>
            <a className="rounded-lg border border-ag-line px-3 py-2" href={`/dashboard/admin/pesan-kontak?page=${Math.min(result.totalPages, result.page + 1)}&status=${selectedStatus}`}>Berikutnya</a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
