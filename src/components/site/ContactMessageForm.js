"use client";

import { useState } from "react";

const inputClass = "h-11 w-full rounded-lg border border-gray-200 bg-white px-3 font-sans text-[12.5px] text-[#1b2a22] placeholder:text-gray-400 focus:border-[#c5a869] focus:outline-none focus:ring-[3px] focus:ring-[#c5a869]/15";
const labelClass = "font-sans text-[10px] font-bold uppercase tracking-[0.1em] text-gray-500";

export default function ContactMessageForm({ form }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const values = new FormData(formElement);
    setBusy(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/contact-messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("nama"), phone: values.get("whatsapp"), email: values.get("email"),
          projectName: values.get("cluster"), message: values.get("pesan"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Pesan gagal dikirim. Silakan coba lagi.");
      formElement.reset();
      setSuccess("Pesan Anda berhasil dikirim ke tim admin SANG Group. Tim kami akan menghubungi Anda.");
    } catch (submitError) { setError(submitError.message || "Terjadi kesalahan saat mengirim pesan."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5"><label htmlFor="k-nama" className={labelClass}>{form.nameLabel}</label><input id="k-nama" name="nama" type="text" autoComplete="name" required minLength={3} maxLength={120} placeholder={form.namePlaceholder} className={inputClass} /></div>
      <div className="flex flex-col gap-1.5"><label htmlFor="k-wa" className={labelClass}>{form.phoneLabel}</label><input id="k-wa" name="whatsapp" type="tel" inputMode="tel" autoComplete="tel" required minLength={8} maxLength={30} placeholder={form.phonePlaceholder} className={inputClass} /></div>
    </div>
    <div className="flex flex-col gap-1.5"><label htmlFor="k-email" className={labelClass}>{form.emailLabel}</label><input id="k-email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder={form.emailPlaceholder} className={inputClass} /></div>
    <div className="flex flex-col gap-1.5"><label htmlFor="k-cluster" className={labelClass}>{form.clusterLabel}</label><select id="k-cluster" name="cluster" required className={inputClass}>{form.clusters.map((cluster) => <option key={cluster} value={cluster}>{cluster}</option>)}</select></div>
    <div className="flex flex-col gap-1.5"><label htmlFor="k-pesan" className={labelClass}>{form.messageLabel}</label><textarea id="k-pesan" name="pesan" rows={4} required minLength={5} maxLength={2000} placeholder={form.messagePlaceholder} className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-sans text-[12.5px] text-[#1b2a22] placeholder:text-gray-400 focus:border-[#c5a869] focus:outline-none focus:ring-[3px] focus:ring-[#c5a869]/15" /></div>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    {success ? <p role="status" className="rounded-md bg-green-50 p-3 text-sm text-green-800">{success}</p> : null}
    <button type="submit" disabled={busy} className="mt-1 inline-flex h-11 items-center justify-center rounded-md bg-[#0d3b2e] font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#134e3f] disabled:opacity-60">{busy ? "Mengirim..." : form.submit}</button>
    <p className="font-sans text-[9.5px] text-gray-400">{form.privacy}</p>
  </form>;
}
