"use client";

import { useState } from "react";
import PageHeader from "@/components/dashboard/PageHeader";
import ProfileSettingsForm from "@/components/dashboard/settings/ProfileSettingsForm";
import PushNotifications from "@/components/notifications/PushNotifications";
import { agentLogoutAction } from "@/app/(auth)/logout/actions";

const TABS = [{ key: "profil", label: "Profil" }, { key: "notifikasi", label: "Notifikasi" }];

export default function PengaturanPenjual({ initialTab = "profil", agent = { id: "", name: "Agen Sang Group", phone: "", email: "", agentCode: "-" } }) {
  const [tab, setTab] = useState(TABS.some((item) => item.key === initialTab) ? initialTab : "profil");
  const profile = { id: agent.id, fullName: agent.name, phone: agent.phone, email: agent.email };
  return <div className="space-y-5">
    <PageHeader eyebrow={["Portal Agen", "Pengaturan"]} title="Pengaturan" description="Kelola profil dan notifikasi akun agen." meta={<span className="rounded-tag border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">ID Agen: {agent.agentCode}</span>} />
    <div className="flex gap-5 border-b border-ag-line">{TABS.map((item) => <button key={item.key} type="button" onClick={() => setTab(item.key)} aria-current={tab === item.key ? "page" : undefined} className={`-mb-px border-b-2 pb-2.5 pt-1 text-[13px] font-semibold ${tab === item.key ? "border-ag-gold-base text-ag-forest" : "border-transparent text-ag-slate-secondary"}`}>{item.label}</button>)}</div>
    <div className="max-w-4xl space-y-5">
      {tab === "profil" ? <><ProfileSettingsForm profile={profile} /><form action={agentLogoutAction} className="flex justify-end"><button type="submit" className="rounded-md border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">Keluar dari akun</button></form></> : <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-5"><h2 className="font-bold text-[#0d3b2e]">Notifikasi Web Push</h2><p className="text-sm text-gray-600">Aktifkan notifikasi untuk menerima pengajuan baru, hasil verifikasi listing, dan pembaruan tindak lanjut.</p><PushNotifications /><p className="text-xs text-gray-500">Di iOS, Web Push memerlukan situs ditambahkan ke Home Screen.</p></section>}
    </div>
  </div>;
}
