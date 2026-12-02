"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { reassignInquiryAction, updateInquiryStatusAction } from "@/app/admin/actions";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";

const NEXT_STATUS = {
  menunggu: ["dihubungi", "kunjungan_dijadwalkan", "ditolak"],
  dihubungi: ["kunjungan_dijadwalkan", "selesai", "ditolak"],
  kunjungan_dijadwalkan: ["selesai", "ditolak"],
  selesai: [],
  dibatalkan: [],
  ditolak: [],
};

const STATUS_LABEL = {
  menunggu: "Menunggu",
  dihubungi: "Dihubungi",
  kunjungan_dijadwalkan: "Kunjungan dijadwalkan",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
  ditolak: "Ditolak",
};

const SOURCE_LABEL = {
  owner: "Pemilik listing",
  round_robin: "Round-robin",
  round_robin_transfer: "Dialihkan otomatis",
  reassign: "Reassign admin",
  backfill: "Data lama",
};

const ACTIVE = ["menunggu", "dihubungi", "kunjungan_dijadwalkan"];

/** Tabel pengajuan admin + reassign & tindak lanjut status (FR-42). */
export default function InquiryAdminList({ items, agents = [] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [reassigning, setReassigning] = useState(null);

  async function apply(inquiry, status) {
    const note = window.prompt(
      `Catatan untuk status "${STATUS_LABEL[status]}" (opsional, maks 500 karakter):`,
      "",
    );
    if (note === null) return;

    setBusyId(inquiry.id);
    setError("");
    const response = await updateInquiryStatusAction(inquiry.id, {
      status,
      note: note.trim() || undefined,
    });
    setBusyId(null);

    if (!response.ok) {
      setError(response.formError ?? "Gagal mengubah status.");
      return;
    }
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <p className="rounded-dash border border-dashed border-ag-line bg-white px-4 py-10 text-center text-[13px] text-ag-slate-secondary">
        Tidak ada pengajuan pada filter ini.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
          {error}
        </p>
      ) : null}

      <div className="rounded-dash border border-ag-line bg-white">
        <table className="w-full table-fixed text-left text-[12.5px]">
          <thead className="border-b border-ag-line bg-ag-surface-low text-[11px] uppercase tracking-wider text-ag-slate-muted">
            <tr>
              <th className="w-[18%] px-3 py-2.5">Pembeli</th>
              <th className="w-[22%] px-3 py-2.5">Properti</th>
              <th className="hidden w-[9%] px-3 py-2.5 lg:table-cell">Jenis</th>
              <th className="hidden w-[15%] px-3 py-2.5 xl:table-cell">Pesan</th>
              <th className="w-[18%] px-3 py-2.5">Agen</th>
              <th className="w-[10%] px-3 py-2.5">Status</th>
              <th className="w-[13%] px-3 py-2.5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ag-line">
            {items.map((inquiry) => {
              const options = NEXT_STATUS[inquiry.status] ?? [];
              return (
                <tr key={inquiry.id}>
                  <td className="px-3 py-3">
                    <p className="truncate font-semibold">{inquiry.buyer.fullName}</p>
                    <p className="truncate text-[11.5px] text-ag-slate-muted">
                      {inquiry.buyer.phone ?? "—"}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="truncate">{inquiry.property.title}</p>
                    <p className="truncate text-[11.5px] text-ag-slate-muted">
                      {inquiry.property.project?.name ?? "—"}
                    </p>
                  </td>
                  <td className="hidden px-3 py-3 lg:table-cell">
                    {inquiry.inquiryType === "kunjungan" ? "Kunjungan" : "Minat beli"}
                  </td>
                  <td className="hidden px-3 py-3 text-ag-slate-secondary xl:table-cell">
                    <span className="line-clamp-3">{inquiry.message || "—"}</span>
                  </td>
                  <td className="px-3 py-3">
                    {inquiry.assignment?.agentName ? (
                      <>
                        <p className="truncate font-semibold">{inquiry.assignment.agentName}</p>
                        <p className="truncate text-[11px] text-ag-slate-muted">
                          {SOURCE_LABEL[inquiry.assignment.source] ?? "Ditugaskan"}
                        </p>
                      </>
                    ) : (
                      <span className="text-[11.5px] font-semibold text-amber-700">
                        Belum ada agen
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3">{STATUS_LABEL[inquiry.status] ?? inquiry.status}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-col items-start gap-1.5">
                      {options.length === 0 ? (
                        <span className="text-[11.5px] text-ag-slate-muted">Final</span>
                      ) : (
                        <select
                          defaultValue=""
                          disabled={busyId === inquiry.id}
                          onChange={(event) => {
                            const value = event.target.value;
                            event.target.value = "";
                            if (value) apply(inquiry, value);
                          }}
                          className="h-8 w-full rounded-lg border border-ag-line px-1.5 text-[11.5px]"
                        >
                          <option value="">Pilih status…</option>
                          {options.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABEL[status]}
                            </option>
                          ))}
                        </select>
                      )}
                      {ACTIVE.includes(inquiry.status) ? (
                        <button
                          type="button"
                          onClick={() => setReassigning(inquiry)}
                          className="text-[11.5px] font-semibold text-ag-forest hover:underline"
                        >
                          Reassign
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {reassigning ? (
        <ReassignDialog
          key={reassigning.id}
          inquiry={reassigning}
          agents={agents}
          onClose={() => setReassigning(null)}
          onDone={() => {
            setReassigning(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

function ReassignDialog({ inquiry, agents, onClose, onDone }) {
  const [agentId, setAgentId] = useState(inquiry.assignment?.agentId ?? "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!agentId) {
      setError("Pilih agen tujuan.");
      return;
    }
    if (note.trim().length < 5) {
      setError("Tulis alasan reassign minimal 5 karakter.");
      return;
    }

    setBusy(true);
    setError("");
    const response = await reassignInquiryAction(inquiry.id, { agentId, note });
    setBusy(false);
    if (!response.ok) {
      setError(response.formError ?? "Gagal reassign pengajuan.");
      return;
    }
    onDone();
  }

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title="Reassign pengajuan"
      description={`${inquiry.buyer.fullName} · ${inquiry.property.title}`}
      footer={
        <>
          <ActionButton variant="outline" size="md" onClick={onClose} disabled={busy}>
            Batal
          </ActionButton>
          <ActionButton variant="primary" size="md" onClick={save} pending={busy}>
            Simpan reassign
          </ActionButton>
        </>
      }
    >
      <div className="space-y-3">
        <p className="rounded-lg bg-ag-surface-low px-3 py-2 text-[12px] leading-relaxed text-ag-slate-secondary">
          Status akan kembali ke <strong className="font-semibold text-ag-slate">Menunggu</strong>{" "}
          dan agen baru menerima notifikasi. Alasan tercatat di riwayat pengajuan.
        </p>

        <div>
          <label htmlFor="reassign-agent" className="mb-1 block text-[13px] font-semibold text-ag-slate">
            Agen tujuan
          </label>
          <select
            id="reassign-agent"
            value={agentId}
            onChange={(event) => {
              setAgentId(event.target.value);
              setError("");
            }}
            className="h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate outline-none hover:border-ag-slate-muted focus:border-ag-gold-base"
          >
            <option value="">Pilih agen…</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="reassign-note" className="mb-1 block text-[13px] font-semibold text-ag-slate">
            Alasan reassign
          </label>
          <textarea
            id="reassign-note"
            rows={3}
            maxLength={400}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setError("");
            }}
            placeholder="Contoh: agen sebelumnya sedang cuti panjang."
            className={`w-full resize-y rounded-lg border px-3 py-2.5 text-[13px] leading-relaxed text-ag-slate outline-none ${
              error
                ? "border-red-400 focus:border-red-500"
                : "border-ag-line hover:border-ag-slate-muted focus:border-ag-gold-base"
            }`}
          />
        </div>

        {error ? (
          <p role="alert" className="text-[11.5px] font-semibold text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
