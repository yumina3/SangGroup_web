"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  deleteFacilityItemAction,
  saveFacilityItemAction,
} from "@/app/admin/actions";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconCheckCircle,
  IconEye,
  IconEyeOff,
  IconMap,
  IconPlus,
} from "@/components/dashboard/icons";

const FORM_ID = "facility-form";

const fieldClass =
  "h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";
const areaClass =
  "w-full rounded-lg border border-ag-line bg-white px-3 py-2 text-[13px] leading-relaxed text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";

const KIND_LABEL = { facility: "Fasilitas", sport: "Olahraga" };

const FILTERS = [
  { value: "all", label: "Semua" },
  { value: "facility", label: "Fasilitas" },
  { value: "sport", label: "Olahraga" },
];

/**
 * Pengelola konten halaman /fasilitas.
 *
 * Satu daftar menampung delapan blok fasilitas dan empat kartu klub olahraga.
 * Halaman publik hanya menampilkan butir aktif sesuai urutan.
 */
export default function FacilityManager({ items }) {
  const router = useRouter();
  const toast = useToast();

  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const counts = useMemo(
    () => ({
      facility: items.filter((item) => item.kind === "facility").length,
      sport: items.filter((item) => item.kind === "sport").length,
      active: items.filter((item) => item.isActive).length,
    }),
    [items],
  );

  const visible = useMemo(
    () =>
      filter === "all"
        ? items
        : items.filter((item) => item.kind === filter),
    [items, filter],
  );

  function openCreate() {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "create", kind: filter === "sport" ? "sport" : "facility" });
  }

  function openEdit(item) {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "edit", item });
  }

  function closeModal() {
    if (!busy) setModal(null);
  }

  async function submit(payload) {
    setBusy(true);
    setFormError("");
    setFieldErrors({});

    const response = await saveFacilityItemAction(payload);
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan butir fasilitas.";
      setFormError(message);
      setFieldErrors(response.fieldErrors ?? {});
      toast.push(message, "danger");
      return;
    }

    toast.push(
      payload.id
        ? "Butir fasilitas berhasil diperbarui."
        : "Butir fasilitas berhasil ditambahkan.",
      "success",
    );
    setModal(null);
    router.refresh();
  }

  async function toggleActive(item) {
    setBusyId(item.id);
    const response = await saveFacilityItemAction({
      id: item.id,
      isActive: !item.isActive,
    });
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal mengubah status.", "danger");
      return;
    }
    toast.push(
      item.isActive
        ? "Butir disembunyikan dari halaman fasilitas."
        : "Butir ditampilkan pada halaman fasilitas.",
      "success",
    );
    router.refresh();
  }

  async function remove(item) {
    const confirmed = window.confirm(
      `Hapus "${item.title}" dari halaman fasilitas? Tindakan tidak bisa dibatalkan.`,
    );
    if (!confirmed) return;

    setBusyId(item.id);
    const response = await deleteFacilityItemAction(item.id);
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal menghapus butir.", "danger");
      return;
    }
    toast.push("Butir fasilitas dihapus.", "success");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ag-slate md:text-[26px]">
              Fasilitas
            </h1>
            <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
              Konten Publik
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ag-slate-secondary">
            Kelola blok fasilitas kawasan dan kartu klub olahraga yang tampil di
            halaman /fasilitas. Butir nonaktif tetap tersimpan tetapi tidak
            ditampilkan.
          </p>
        </div>

        <ActionButton variant="primary" onClick={openCreate}>
          <IconPlus size={18} />
          Tambah Butir
        </ActionButton>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Fasilitas"
          value={counts.facility}
          unit="Blok"
          icon={<IconMap size={20} />}
          tone="forest"
        />
        <SummaryCard
          label="Olahraga"
          value={counts.sport}
          unit="Kartu"
          icon={<IconCheckCircle size={20} />}
          tone="available"
        />
        <SummaryCard
          label="Nonaktif"
          value={items.length - counts.active}
          unit="Butir"
          icon={<IconEyeOff size={20} />}
          tone="slate"
        />
      </div>

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-ag-line px-5 py-3">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={[
                "rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                filter === option.value
                  ? "bg-ag-forest text-white"
                  : "bg-ag-surface-low text-ag-slate-secondary hover:text-ag-slate",
              ].join(" ")}
            >
              {option.label}
            </button>
          ))}
          <span className="ml-auto text-[11.5px] text-ag-slate-secondary">
            {visible.length} butir
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <caption className="sr-only">
              Daftar butir halaman fasilitas SANG Group
            </caption>
            <thead>
              <tr className="bg-white">
                {["Gambar", "Judul", "Jenis", "Urutan", "Status", "Aksi"].map(
                  (label) => (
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
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr
                  key={item.id}
                  className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                >
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image}
                        alt=""
                        className="h-12 w-20 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                      />
                      <span className="block max-w-[220px] truncate text-[12px] text-ag-slate-secondary">
                        {item.imagePath}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <p className="text-[12.5px] font-semibold text-ag-slate">
                      {item.title}
                    </p>
                    <p className="mt-0.5 max-w-[260px] truncate text-[11.5px] text-ag-slate-secondary">
                      {item.kind === "sport"
                        ? item.badge || "—"
                        : [item.index, item.category].filter(Boolean).join(" / ")}
                    </p>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span
                      className={[
                        "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                        item.kind === "sport"
                          ? "bg-ag-surface-low text-ag-gold-muted"
                          : "bg-ag-surface-low text-ag-forest",
                      ].join(" ")}
                    >
                      {KIND_LABEL[item.kind] ?? item.kind}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-[12.5px] font-semibold text-ag-slate">
                    {item.sortOrder}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span
                      className={[
                        "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                        item.isActive
                          ? "bg-ag-surface-low text-ag-available"
                          : "bg-ag-surface-low text-ag-slate-secondary",
                      ].join(" ")}
                    >
                      {item.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="text-[11.5px] font-semibold text-ag-gold-muted transition-colors hover:text-ag-gold-base"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(item)}
                        disabled={busyId === item.id}
                        className={[
                          "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                          item.isActive
                            ? "text-red-600 hover:underline"
                            : "text-ag-forest hover:underline",
                        ].join(" ")}
                      >
                        {busyId === item.id
                          ? "Menyimpan…"
                          : item.isActive
                            ? "Sembunyikan"
                            : "Tampilkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        disabled={busyId === item.id}
                        className="text-[11.5px] font-semibold text-red-600 transition-colors hover:underline disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {visible.length === 0 ? (
            <div className="border-t border-ag-line px-6 py-12 text-center">
              <p className="text-[13px] font-semibold text-ag-slate">
                Belum ada butir pada filter ini
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
                Tambahkan butir baru atau ubah filter untuk melihat konten lain.
                Selama belum ada data, halaman fasilitas memakai konten bawaan
                situs.
              </p>
              <ActionButton
                variant="primary"
                size="sm"
                className="mt-4"
                onClick={openCreate}
              >
                <IconPlus size={16} />
                Tambah Butir
              </ActionButton>
            </div>
          ) : null}
        </div>
      </section>

      <aside className="flex flex-col gap-5 rounded-dash bg-ag-surface-low p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ag-forest text-ag-gold-base"
          >
            <IconEye size={22} />
          </span>
          <div>
            <h2 className="text-[14px] font-bold text-ag-slate">
              Cara Kerja Halaman Fasilitas
            </h2>
            <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ag-slate-secondary">
              Blok fasilitas ditampilkan berurutan dari angka{" "}
              <strong>Urutan</strong> terkecil dan otomatis berselang-seling
              krem/hijau. Kartu olahraga tampil pada section hijau di antara
              fasilitas kedua dan ketiga. Hanya butir <strong>Aktif</strong>{" "}
              yang tampil di publik.
            </p>
          </div>
        </div>
        <p className="shrink-0 text-[11.5px] text-ag-slate-secondary">
          Total:{" "}
          <strong className="font-semibold text-ag-forest">{items.length}</strong>{" "}
          butir
        </p>
      </aside>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={
          modal?.mode === "edit" ? "Edit Butir Fasilitas" : "Tambah Butir Fasilitas"
        }
        description="Konten ini tampil di halaman /fasilitas publik."
        footer={
          <>
            <ActionButton variant="outline" onClick={closeModal} disabled={busy}>
              Batal
            </ActionButton>
            <ActionButton
              type="submit"
              form={FORM_ID}
              variant="primary"
              pending={busy}
            >
              Simpan Butir
            </ActionButton>
          </>
        }
      >
        {modal ? (
          <FacilityForm
            key={modal.item?.id ?? `new-${modal.kind}`}
            item={modal.item}
            initialKind={modal.kind}
            formError={formError}
            fieldErrors={fieldErrors}
            onSubmit={submit}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function FacilityForm({ item, initialKind, formError, fieldErrors, onSubmit }) {
  const generatedId = useId();
  const [kind, setKind] = useState(item?.kind ?? initialKind ?? "facility");
  const [title, setTitle] = useState(item?.title ?? "");
  const [slug, setSlug] = useState(item?.slug ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [body, setBody] = useState(item?.body ?? "");
  const [badge, setBadge] = useState(item?.badge ?? "");
  const [imagePath, setImagePath] = useState(item?.imagePath ?? "");
  const [imageAlt, setImageAlt] = useState(item?.imageAlt ?? "");
  const [tone, setTone] = useState(item?.tone ?? "cream");
  const [sortOrder, setSortOrder] = useState(String(item?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [previewError, setPreviewError] = useState(false);

  const isSport = kind === "sport";
  const preview = imagePath.trim();

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      ...(item ? { id: item.id } : {}),
      kind,
      ...(slug.trim() ? { slug: slug.trim() } : {}),
      ...(isSport ? {} : { category: category.trim(), tone }),
      title: title.trim(),
      body: body.trim(),
      badge: badge.trim(),
      imagePath: imagePath.trim(),
      imageAlt: imageAlt.trim(),
      sortOrder: Number(sortOrder) || 0,
      isActive,
    });
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4">
      {formError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] leading-relaxed text-red-700"
        >
          {formError}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${generatedId}-kind`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Jenis Konten <span className="text-red-600">*</span>
          </label>
          <select
            id={`${generatedId}-kind`}
            data-autofocus
            value={kind}
            onChange={(event) => setKind(event.target.value)}
            className={fieldClass}
          >
            <option value="facility">Fasilitas (blok berselang-seling)</option>
            <option value="sport">Olahraga (kartu klub)</option>
          </select>
          {fieldErrors.kind ? (
            <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.kind}</p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${generatedId}-sort`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Urutan Tampil
          </label>
          <input
            id={`${generatedId}-sort`}
            type="number"
            min={0}
            max={999}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className={fieldClass}
          />
          <p className="mt-1 text-[11.5px] text-ag-slate-secondary">
            Angka lebih kecil tampil lebih dulu.
          </p>
          {fieldErrors.sortOrder ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.sortOrder}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-title`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Judul <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          required
          placeholder={isSport ? "Lapangan Tenis Outdoor" : "Taman & Danau"}
          className={fieldClass}
        />
        {fieldErrors.title ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.title}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-slug`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Slug
        </label>
        <input
          id={`${generatedId}-slug`}
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          maxLength={80}
          placeholder="otomatis dari judul"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] text-ag-slate-secondary">
          Huruf kecil, angka, dan tanda hubung. Kosongkan untuk dibuat otomatis.
        </p>
        {fieldErrors.slug ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.slug}</p>
        ) : null}
      </div>

      {!isSport ? (
        <div>
          <label
            htmlFor={`${generatedId}-category`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Kategori
          </label>
          <input
            id={`${generatedId}-category`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            maxLength={80}
            placeholder="Ekowisata Alami"
            className={fieldClass}
          />
          {fieldErrors.category ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.category}
            </p>
          ) : null}
        </div>
      ) : null}

      <div>
        <label
          htmlFor={`${generatedId}-badge`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          {isSport ? "Tag Kartu" : "Badge Gambar"}
        </label>
        <input
          id={`${generatedId}-badge`}
          value={badge}
          onChange={(event) => setBadge(event.target.value)}
          maxLength={80}
          placeholder={isSport ? "ITF Regulation" : "Danau Alami & Suaka Botani"}
          className={fieldClass}
        />
        {fieldErrors.badge ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.badge}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-body`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Deskripsi <span className="text-red-600">*</span>
        </label>
        <textarea
          id={`${generatedId}-body`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={4}
          maxLength={5000}
          required
          placeholder="Deskripsi singkat yang tampil di halaman fasilitas."
          className={areaClass}
        />
        {fieldErrors.body ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.body}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-image`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          URL / Path Gambar <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-image`}
          value={imagePath}
          onChange={(event) => {
            setImagePath(event.target.value);
            setPreviewError(false);
          }}
          maxLength={1000}
          required
          placeholder="https://... atau fasilitas/danau.jpg"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          URL eksternal (http/https) dipakai langsung; path lain dibaca dari
          Supabase Storage pada bucket gambar.
        </p>
        {fieldErrors.imagePath ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.imagePath}
          </p>
        ) : null}
      </div>

      {preview && !previewError ? (
        <div className="overflow-hidden rounded-lg border border-ag-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Pratinjau gambar fasilitas"
            className="h-32 w-full object-cover"
            onError={() => setPreviewError(true)}
          />
        </div>
      ) : null}

      <div>
        <label
          htmlFor={`${generatedId}-alt`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Teks Alternatif Gambar
        </label>
        <input
          id={`${generatedId}-alt`}
          value={imageAlt}
          onChange={(event) => setImageAlt(event.target.value)}
          maxLength={200}
          placeholder="Deskripsi gambar untuk pembaca layar"
          className={fieldClass}
        />
        {fieldErrors.imageAlt ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.imageAlt}
          </p>
        ) : null}
      </div>

      {!isSport ? (
        <div>
          <label
            htmlFor={`${generatedId}-tone`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Warna Section
          </label>
          <select
            id={`${generatedId}-tone`}
            value={tone}
            onChange={(event) => setTone(event.target.value)}
            className={fieldClass}
          >
            <option value="cream">Krem (ivory)</option>
            <option value="dark">Hijau gelap (brand-dark)</option>
          </select>
          {fieldErrors.tone ? (
            <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.tone}</p>
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-4 rounded-lg bg-ag-surface-low p-3.5">
        <div>
          <p className="text-[12.5px] font-semibold text-ag-slate">
            Status butir
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-ag-slate-secondary">
            {isActive
              ? "Aktif — tampil di halaman fasilitas publik."
              : "Nonaktif — disimpan tetapi tidak ditampilkan."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label="Status butir fasilitas aktif"
          onClick={() => setIsActive((value) => !value)}
          className={[
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            isActive ? "bg-ag-available" : "bg-slate-300",
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className={[
              "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
              isActive ? "translate-x-[22px]" : "translate-x-0.5",
            ].join(" ")}
          />
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        {previewError ? "Pratinjau gambar tidak dapat dimuat." : ""}
      </p>
    </form>
  );
}
