"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const labels = { new: "Baru", read: "Dibaca", follow_up: "Perlu tindak lanjut", done: "Selesai" };
export default function ContactMessagesWorkspace({ items = [] }) {
  const router = useRouter();
  const [notes, setNotes] = useState({});
  const [statuses, setStatuses] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  async function save(item) {
    setBusyId(item.id); setError("");
    try {
      const response = await fetch(`/api/admin/contact-messages/${item.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statuses[item.id] || item.status, adminNote: notes[item.id] ?? item.adminNote ?? "" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Pesan gagal diperbarui.");
      router.refresh();
    } catch (err) { setError(err.message); }
    finally { setBusyId(null); }
  }

  return <div className="space-y-4">
    {error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    {items.length === 0 ? <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm text-gray-500">Belum ada pesan kontak yang masuk.</div> : items.map((item) => <article key={item.id} className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold text-[#0d3b2e]">{item.name}</h2><p className="text-xs text-gray-500">{item.email} · {item.phone}</p><p className="mt-1 text-xs font-semibold text-[#b39556]">{item.projectName} · {new Date(item.createdAt).toLocaleString("id-ID")}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{labels[item.status]}</span></div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-gray-700">{item.message}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><div><label className="block text-xs font-semibold text-gray-600">Status</label><select value={statuses[item.id] || item.status} onChange={(event) => setStatuses((current) => ({ ...current, [item.id]: event.target.value }))} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm">{Object.entries(labels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div><div><label className="block text-xs font-semibold text-gray-600">Catatan admin</label><input value={notes[item.id] ?? item.adminNote ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={1000} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Catatan tindak lanjut" /></div><button type="button" disabled={busyId === item.id} onClick={() => save(item)} className="rounded-md bg-[#0d3b2e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busyId === item.id ? "Menyimpan..." : "Simpan"}</button></div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs"><a href={`https://wa.me/${String(item.phone).replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="font-semibold text-[#0d3b2e] underline">Hubungi WhatsApp</a><a href={`mailto:${item.email}`} className="font-semibold text-[#0d3b2e] underline">Kirim email</a></div>
    </article>)}
  </div>;
}
