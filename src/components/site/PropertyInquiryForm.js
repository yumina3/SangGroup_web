"use client";

import { useState } from "react";

function computeMinimumVisitValue() {
  const minimumVisit = new Date(Date.now() + 60_000);
  minimumVisit.setMinutes(minimumVisit.getMinutes() - minimumVisit.getTimezoneOffset());
  return minimumVisit.toISOString().slice(0, 16);
}

export default function PropertyInquiryForm({ propertyId, canSubmit, loginHref, isAuthenticated = false, isAvailable = true }) {
  // Diinisialisasi sekali lewat initializer useState agar render tetap murni.
  const [minimumVisitValue] = useState(computeMinimumVisitValue);
  const [type, setType] = useState("kunjungan");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(""); setSuccess("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      propertyId,
      inquiryType: type,
      message: String(form.get("message") ?? ""),
    };
    if (type === "kunjungan") payload.proposedVisitAt = new Date(String(form.get("proposedVisitAt"))).toISOString();
    if (type === "minat_beli" && form.get("offerPrice")) payload.offerPrice = Number(form.get("offerPrice"));

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || result?.message || "Pengajuan gagal dikirim.");
      setSuccess("Pengajuan berhasil dikirim. Anda dapat memantau statusnya di dashboard pembeli.");
      formElement.reset();
    } catch (submitError) {
      setError(submitError.message || "Terjadi kesalahan. Silakan coba kembali.");
    } finally {
      setBusy(false);
    }
  }

  if (!isAvailable) return <div className="rounded-xl border border-[#d9dfd9] bg-white p-5"><h3 className="font-semibold text-[#0d3b2e]">Ajukan kunjungan atau minat beli</h3><p className="mt-2 text-sm text-gray-600">Pengajuan hanya tersedia untuk properti yang berstatus tersedia.</p></div>;
  if (!canSubmit) return <div className="rounded-xl border border-[#d9dfd9] bg-white p-5"><h3 className="font-semibold text-[#0d3b2e]">Ajukan kunjungan atau minat beli</h3><p className="mt-2 text-sm text-gray-600">{isAuthenticated ? "Fitur pengajuan hanya tersedia untuk akun pembeli." : "Masuk sebagai pembeli untuk mengirim pengajuan."}</p>{!isAuthenticated ? <a href={loginHref} className="mt-4 inline-flex rounded-md bg-[#0d3b2e] px-4 py-2 text-sm font-semibold text-white no-underline">Masuk sebagai pembeli</a> : null}</div>;

  return (
    <form onSubmit={submit} className="rounded-xl border border-[#d9dfd9] bg-white p-5">
      <h3 className="text-lg font-bold text-[#0d3b2e]">Ajukan kunjungan atau minat beli</h3>
      <label className="mt-4 block text-xs font-semibold text-gray-600">Jenis pengajuan</label>
      <select value={type} onChange={(event) => setType(event.target.value)} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"><option value="kunjungan">Kunjungan</option><option value="minat_beli">Minat beli</option></select>
      {type === "kunjungan" ? <><label className="mt-4 block text-xs font-semibold text-gray-600">Tanggal dan jam kunjungan</label><input name="proposedVisitAt" type="datetime-local" required min={minimumVisitValue} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></> : <><label className="mt-4 block text-xs font-semibold text-gray-600">Tawaran harga (opsional)</label><input name="offerPrice" type="number" min="1" step="1" placeholder="Contoh: 750000000" className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" /></>}
      <label className="mt-4 block text-xs font-semibold text-gray-600">Pesan / catatan</label>
      <textarea name="message" rows={3} maxLength={1000} className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm" placeholder="Tuliskan kebutuhan atau pertanyaan Anda..." />
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
      {success ? <p role="status" className="mt-3 text-sm text-green-700">{success}</p> : null}
      <button disabled={busy} className="mt-4 w-full rounded-md bg-[#0d3b2e] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{busy ? "Mengirim..." : "Kirim Pengajuan"}</button>
    </form>
  );
}
