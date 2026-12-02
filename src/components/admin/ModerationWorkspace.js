"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ModerationWorkspace({ items = [] }) {
  const router = useRouter();
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function hide(propertyId) {
    setBusyId(propertyId); setError(""); setSuccess("");
    try {
      const response = await fetch(`/api/admin/properties/${propertyId}/moderate`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: notes[propertyId] ?? "" }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message ?? "Moderasi gagal diproses.");
      setSuccess("Listing berhasil disembunyikan.");
      router.refresh();
    } catch (err) { setError(err.message); }
    finally { setBusyId(null); }
  }

  return <div className="space-y-4">
    {error ? <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
    {success ? <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-700">{success}</p> : null}
    {items.length === 0 ? <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">Tidak ada listing terverifikasi untuk dimoderasi.</div> : items.map((item) => <article key={item.id} className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-[#0d3b2e]">{item.title}</h2><p className="mt-1 text-xs text-gray-500">{item.owner?.fullName} · {item.address}</p></div><span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">Terverifikasi</span></div>
      <label className="mt-4 block text-xs font-semibold text-gray-600">Alasan menyembunyikan listing</label>
      <textarea rows={2} value={notes[item.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Tuliskan alasan moderasi minimal 5 karakter" />
      <button type="button" disabled={busyId === item.id} onClick={() => hide(item.id)} className="mt-3 rounded-md bg-red-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{busyId === item.id ? "Memproses..." : "Sembunyikan Listing"}</button>
    </article>)}
  </div>;
}
