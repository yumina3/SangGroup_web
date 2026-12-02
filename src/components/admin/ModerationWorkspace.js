"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { moderatePropertyAction } from "@/app/admin/actions";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";
import PageHeader from "@/components/dashboard/PageHeader";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconBuilding,
  IconEye,
  IconEyeOff,
  IconSearch,
  IconSliders,
} from "@/components/dashboard/icons";
import { formatDateTime, formatRupiah } from "@/lib/dashboard/format";
import TablePagination from "./TablePagination";

const PAGE_SIZE = 10;
const FORM_ID = "moderation-form";
const NOTE_MAX = 500;
const NOTE_MIN = 5;

const TABS = [
  { value: "all", label: "Semua" },
  { value: "approved", label: "Tayang" },
  { value: "hidden", label: "Disembunyikan" },
];

const BUSINESS_LABEL = {
  tersedia: "Tersedia",
  dipesan: "Dipesan",
  terjual: "Terjual",
};

function statusMeta(status) {
  return status === "hidden"
    ? { label: "Disembunyikan", className: "bg-slate-100 text-slate-700" }
    : { label: "Tayang", className: "bg-emerald-50 text-emerald-700" };
}

/**
 * Moderasi data listing (SRS-F-ADM-06).
 *
 * Admin dapat menyembunyikan listing yang sudah tayang dengan alasan wajib,
 * lalu menampilkannya kembali. Setiap tindakan tercatat di log moderasi dan
 * dikirim sebagai notifikasi ke agen pemilik listing.
 */
export default function ModerationWorkspace({ items }) {
  const router = useRouter();
  const toast = useToast();

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldError, setFieldError] = useState("");

  const counts = useMemo(
    () => ({
      all: items.length,
      approved: items.filter((item) => item.verificationStatus === "approved").length,
      hidden: items.filter((item) => item.verificationStatus === "hidden").length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((item) => {
      if (tab !== "all" && item.verificationStatus !== tab) return false;
      if (!term) return true;

      return [item.title, item.unit, item.cluster, item.category, item.agent]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [items, tab, search]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const hasFilter = Boolean(search.trim()) || tab !== "all";

  function changeTab(nextTab) {
    setTab(nextTab);
    setPage(1);
  }

  function changeSearch(value) {
    setSearch(value);
    setPage(1);
  }

  function resetFilters() {
    setTab("all");
    setSearch("");
    setPage(1);
  }

  function openModeration(property, action) {
    setModal({ property, action });
    setNote("");
    setFormError("");
    setFieldError("");
  }

  function closeModal() {
    if (!busy) setModal(null);
  }

  async function submitModeration(event) {
    event.preventDefault();
    if (!modal || busy) return;

    const trimmed = note.trim();
    if (modal.action === "hide" && trimmed.length < NOTE_MIN) {
      setFieldError(`Alasan wajib diisi minimal ${NOTE_MIN} karakter.`);
      return;
    }
    if (trimmed.length > NOTE_MAX) {
      setFieldError(`Alasan maksimal ${NOTE_MAX} karakter.`);
      return;
    }

    setBusy(true);
    setFormError("");
    setFieldError("");

    const response = await moderatePropertyAction(modal.property.id, {
      action: modal.action,
      note: trimmed,
    });
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan tindakan moderasi.";
      setFormError(message);
      setFieldError(response.fieldErrors?.note ?? "");
      toast.push(message, "danger");
      return;
    }

    toast.push(
      modal.action === "hide"
        ? `“${modal.property.title}” disembunyikan dari katalog.`
        : `“${modal.property.title}” tayang kembali di katalog.`,
      "success",
    );
    setModal(null);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={["Portal Admin", "Moderasi Data"]}
        title="Moderasi Data"
        description="Sembunyikan listing yang melanggar aturan katalog atau tampilkan kembali listing yang sudah diperbaiki. Alasan penyembunyian wajib diisi agar agen tahu langkah perbaikannya."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          label="Listing Tayang"
          value={counts.approved}
          unit="Listing"
          footnote="Tampil di katalog publik."
        />
        <SummaryCard
          label="Disembunyikan"
          value={counts.hidden}
          unit="Listing"
          footnote="Tidak tampil sampai dipulihkan."
        />
        <SummaryCard
          label="Total Dimoderasi"
          value={counts.all}
          unit="Listing"
          footnote="Seluruh listing pada daftar moderasi."
        />
      </div>

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div
          role="tablist"
          aria-label="Kelompok status moderasi"
          className="flex items-center gap-8 border-b border-ag-line px-5 pt-4"
        >
          {TABS.map((item) => {
            const selected = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => changeTab(item.value)}
                className={[
                  "relative pb-3 text-[13.5px] transition-colors",
                  selected
                    ? "font-bold text-ag-slate"
                    : "font-medium text-ag-slate-secondary hover:text-ag-slate",
                ].join(" ")}
              >
                {item.label}
                <span className="ml-1.5 text-[11px] font-semibold text-ag-slate-muted">
                  {counts[item.value]}
                </span>
                {selected ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-ag-gold-muted"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 bg-ag-surface-low/60 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <IconSearch
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ag-slate-secondary"
            />
            <label htmlFor="moderation-search" className="sr-only">
              Cari listing, agen, atau cluster
            </label>
            <input
              id="moderation-search"
              type="search"
              value={search}
              onChange={(event) => changeSearch(event.target.value)}
              placeholder="Cari listing, unit, agen, atau cluster..."
              className="h-10 w-full rounded-lg border border-transparent bg-white pl-10 pr-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilter}
              title="Reset filter"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-white px-3 text-[12.5px] font-medium text-ag-slate-secondary transition-colors hover:text-ag-slate disabled:cursor-not-allowed disabled:opacity-45"
            >
              <IconSliders size={17} />
              Reset
            </button>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] text-left">
            <caption className="sr-only">
              Daftar listing yang tayang atau disembunyikan admin
            </caption>
            <thead>
              <tr className="bg-white">
                {["Listing", "Agen", "Status", "Moderasi", "Aksi"].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className={[
                      "px-6 py-3.5 text-[10px] font-bold uppercase tracking-wider text-ag-slate-secondary",
                      label === "Aksi" ? "text-right" : "",
                    ].join(" ")}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((property) => {
                const meta = statusMeta(property.verificationStatus);
                return (
                  <tr
                    key={property.id}
                    className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                  >
                    <td className="px-6 py-4 align-top">
                      <PropertySummary property={property} />
                    </td>
                    <td className="px-6 py-4 align-top">
                      <p className="text-[13px] font-semibold text-ag-slate">{property.agent}</p>
                      <p className="mt-0.5 text-[11.5px] text-ag-slate-secondary">
                        {BUSINESS_LABEL[property.businessStatus] ?? property.businessStatus}
                      </p>
                    </td>
                    <td className="px-6 py-4 align-top">
                      <span
                        className={`inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                    </td>
                    <td className="max-w-[260px] px-6 py-4 align-top">
                      <ModerationInfo property={property} />
                    </td>
                    <td className="px-6 py-4 align-top text-right">
                      <ModerationButton
                        property={property}
                        onModerate={openModeration}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="divide-y divide-ag-line/70 md:hidden">
          {rows.map((property) => {
            const meta = statusMeta(property.verificationStatus);
            return (
              <article key={property.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <PropertySummary property={property} />
                  <span
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                  <div>
                    <dt className="text-ag-slate-muted">Agen</dt>
                    <dd className="font-semibold text-ag-slate">{property.agent}</dd>
                  </div>
                  <div>
                    <dt className="text-ag-slate-muted">Status unit</dt>
                    <dd className="font-semibold text-ag-slate">
                      {BUSINESS_LABEL[property.businessStatus] ?? property.businessStatus}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 rounded-lg bg-ag-surface-low/60 p-3">
                  <ModerationInfo property={property} />
                </div>
                <div className="mt-3 flex justify-end">
                  <ModerationButton property={property} onModerate={openModeration} />
                </div>
              </article>
            );
          })}
        </div>

        {rows.length === 0 ? (
          <div className="border-t border-ag-line px-6 py-12 text-center">
            <p className="text-[13px] font-semibold text-ag-slate">
              {hasFilter ? "Tidak ada listing yang cocok" : "Belum ada listing tayang"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
              {hasFilter
                ? "Coba kata kunci lain atau reset filter untuk melihat semua listing."
                : "Listing akan muncul di sini setelah disetujui admin melalui antrean verifikasi."}
            </p>
            {hasFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 text-[12px] font-semibold text-ag-forest hover:underline"
              >
                Reset filter
              </button>
            ) : null}
          </div>
        ) : null}

        <TablePagination
          page={currentPage}
          pageCount={pageCount}
          total={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="listing"
        />
      </section>

      <aside className="flex flex-col gap-5 rounded-dash bg-ag-surface-low p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-[14px] font-bold text-ag-slate">
            Listing tersembunyi tidak tampil di katalog publik
          </h2>
          <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ag-slate-secondary">
            Katalog hanya membaca listing berstatus tayang. Setiap tindakan moderasi
            tercatat pada log audit dan dikirim sebagai notifikasi ke agen pemilik
            listing, sehingga keputusan dapat ditelusuri.
          </p>
        </div>
        <p className="shrink-0 text-[11.5px] text-ag-slate-secondary">
          Status Sistem:{" "}
          <strong className="font-semibold text-ag-forest">Tercatat &amp; Terlacak</strong>
        </p>
      </aside>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={
          modal?.action === "hide"
            ? `Sembunyikan: ${modal?.property?.title ?? ""}`
            : `Tampilkan kembali: ${modal?.property?.title ?? ""}`
        }
        description={
          modal?.action === "hide"
            ? "Listing akan hilang dari katalog publik sampai ditampilkan kembali oleh admin."
            : "Listing akan kembali tayang di katalog publik dan bisa menerima pengajuan."
        }
        footer={
          <>
            <ActionButton variant="outline" onClick={closeModal} disabled={busy}>
              Batal
            </ActionButton>
            <ActionButton
              type="submit"
              form={FORM_ID}
              variant={modal?.action === "hide" ? "danger" : "primary"}
              pending={busy}
            >
              {modal?.action === "hide" ? "Sembunyikan listing" : "Tampilkan kembali"}
            </ActionButton>
          </>
        }
      >
        {modal ? (
          <form id={FORM_ID} onSubmit={submitModeration} className="space-y-4">
            {formError ? (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] leading-relaxed text-red-700"
              >
                {formError}
              </p>
            ) : null}

            <div className="rounded-lg bg-ag-surface-low px-3.5 py-3 text-[12px] leading-relaxed text-ag-slate-secondary">
              <p>
                <span className="font-semibold text-ag-slate">Unit:</span>{" "}
                {modal.property.unit || "—"} · {modal.property.cluster}
              </p>
              <p>
                <span className="font-semibold text-ag-slate">Agen:</span>{" "}
                {modal.property.agent}
              </p>
            </div>

            <ModerationNoteField
              action={modal.action}
              value={note}
              onChange={(value) => {
                setNote(value);
                setFieldError("");
              }}
              error={fieldError}
            />
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

function PropertySummary({ property }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {property.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL publik Supabase Storage
        <img
          src={property.imageUrl}
          alt=""
          className="h-12 w-12 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-ag-surface-low text-ag-slate-muted"
        >
          <IconBuilding size={20} />
        </span>
      )}
      <div className="min-w-0">
        <p className="line-clamp-2 text-[13.5px] font-semibold text-ag-slate">
          {property.title}
        </p>
        <p className="mt-0.5 text-[11.5px] text-ag-slate-secondary">
          {property.unit || "Tanpa unit"} · {property.cluster} · {property.category}
        </p>
        <p className="mt-0.5 text-[11.5px] font-semibold text-ag-forest">
          {formatRupiah(property.price)}
        </p>
      </div>
    </div>
  );
}

function ModerationInfo({ property }) {
  if (property.verificationStatus === "hidden") {
    return (
      <>
        <p className="text-[12px] leading-relaxed text-ag-slate">
          {property.moderationNote ?? "Tanpa alasan tercatat."}
        </p>
        <p className="mt-1 text-[11px] text-ag-slate-secondary">
          Oleh {property.moderatedBy ?? "admin"} ·{" "}
          {formatDateTime(property.moderatedAt)}
        </p>
      </>
    );
  }

  if (property.moderatedAt) {
    return (
      <p className="text-[11.5px] leading-relaxed text-ag-slate-secondary">
        Ditampilkan kembali oleh {property.moderatedBy ?? "admin"} ·{" "}
        {formatDateTime(property.moderatedAt)}
      </p>
    );
  }

  return <p className="text-[11.5px] text-ag-slate-muted">Belum ada tindakan moderasi.</p>;
}

function ModerationButton({ property, onModerate }) {
  const hide = property.verificationStatus === "approved";

  return (
    <button
      type="button"
      onClick={() => onModerate(property, hide ? "hide" : "restore")}
      aria-label={`${hide ? "Sembunyikan" : "Tampilkan kembali"} ${property.title}`}
      className={[
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
        hide
          ? "bg-red-50 text-red-700 hover:bg-red-100"
          : "bg-ag-surface-low text-ag-forest hover:bg-emerald-50",
      ].join(" ")}
    >
      {hide ? <IconEyeOff size={15} /> : <IconEye size={15} />}
      {hide ? "Sembunyikan" : "Tampilkan"}
    </button>
  );
}

function ModerationNoteField({ action, value, onChange, error }) {
  const generatedId = useId();
  const id = `moderation-note-${generatedId}`;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[12.5px] font-semibold text-ag-slate">
          {action === "hide" ? "Alasan penyembunyian" : "Catatan (opsional)"}
          {action === "hide" ? <span className="text-red-600"> *</span> : null}
        </label>
        <span className="text-[11px] text-ag-slate-muted">
          {value.length}/{NOTE_MAX}
        </span>
      </div>
      <textarea
        id={id}
        data-autofocus
        rows={4}
        maxLength={NOTE_MAX}
        required={action === "hide"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={
          action === "hide"
            ? "Contoh: Harga dan foto tidak sesuai dengan unit yang dipasarkan."
            : "Contoh: Data sudah diperbaiki dan siap tayang kembali."
        }
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={[
          "w-full resize-y rounded-lg border px-3 py-2.5 text-[13px] leading-relaxed text-ag-slate outline-none",
          error
            ? "border-red-400 focus:border-red-500"
            : "border-ag-line hover:border-ag-slate-muted focus:border-ag-gold-base",
        ].join(" ")}
      />
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-[11.5px] font-semibold text-red-600"
        >
          {error}
        </p>
      ) : (
        <p className="mt-1 text-[11px] leading-relaxed text-ag-slate-secondary">
          {action === "hide"
            ? "Alasan ikut dikirim ke agen dan tercatat di log moderasi."
            : "Catatan ini hanya disimpan di log audit moderasi."}
        </p>
      )}
    </div>
  );
}
