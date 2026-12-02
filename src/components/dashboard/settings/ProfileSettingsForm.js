"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/dashboard/Toast";

export default function ProfileSettingsForm({ profile }) {
  const router = useRouter();
  const toast = useToast();
  const [fullName, setFullName] = useState(profile.fullName ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = fullName !== (profile.fullName ?? "") || phone !== (profile.phone ?? "");

  async function save(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone: phone.trim() || null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Profil gagal disimpan.");
      toast.push("Profil berhasil diperbarui.", "success");
      router.refresh();
    } catch (saveError) { setError(saveError.message || "Profil gagal disimpan."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={save} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
    <div><h2 className="text-base font-bold text-[#0d3b2e]">Data diri</h2><p className="mt-1 text-sm text-gray-500">Perbarui nama dan nomor telepon untuk komunikasi dengan tim SANG Group.</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-xs font-semibold text-gray-600">Nama lengkap<input value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={3} maxLength={120} className="mt-1 block h-11 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-900" /></label>
      <label className="block text-xs font-semibold text-gray-600">Nomor WhatsApp<input value={phone} onChange={(event) => setPhone(event.target.value)} type="tel" minLength={8} maxLength={30} placeholder="+6281234567890" className="mt-1 block h-11 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-900" /></label>
      <label className="block text-xs font-semibold text-gray-600 sm:col-span-2">Email<input value={profile.email ?? ""} readOnly className="mt-1 block h-11 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500" /></label>
    </div>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    <div className="flex justify-end"><button type="submit" disabled={!dirty || busy} className="rounded-md bg-[#0d3b2e] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Menyimpan..." : "Simpan perubahan"}</button></div>
  </form>;
}
