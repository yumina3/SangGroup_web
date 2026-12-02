"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  deleteHeroSlideAction,
  saveHeroSlideAction,
} from "@/app/admin/actions";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconCheckCircle,
  IconEye,
  IconEyeOff,
  IconPlus,
  IconSparkles,
} from "@/components/dashboard/icons";

const FORM_ID = "hero-slide-form";

const fieldClass =
  "h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";

/**
 * Pengelola slide latar hero beranda.
 *
 * Hero publik merotasi slide aktif setiap beberapa detik. Gambar boleh berupa
 * URL eksternal (http/https) atau path berkas pada Supabase Storage.
 */
export default function HeroManager({ slides }) {
  const router = useRouter();
  const toast = useToast();

  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const activeCount = useMemo(
    () => slides.filter((slide) => slide.isActive).length,
    [slides],
  );

  function openCreate() {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "create" });
  }

  function openEdit(slide) {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "edit", slide });
  }

  function closeModal() {
    if (!busy) setModal(null);
  }

  async function submit(payload) {
    setBusy(true);
    setFormError("");
    setFieldErrors({});

    const response = await saveHeroSlideAction(payload);
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan slide hero.";
      setFormError(message);
      setFieldErrors(response.fieldErrors ?? {});
      toast.push(message, "danger");
      return;
    }

    toast.push(
      payload.id
        ? "Slide hero berhasil diperbarui."
        : "Slide hero berhasil ditambahkan.",
      "success",
    );
    setModal(null);
    router.refresh();
  }

  async function toggleActive(slide) {
    setBusyId(slide.id);
    const response = await saveHeroSlideAction({
      id: slide.id,
      isActive: !slide.isActive,
    });
    setBusyId(null);

    if (!response.ok) {
      toast.push(
        response.formError ?? "Gagal mengubah status slide.",
        "danger",
      );
      return;
    }
    toast.push(
      slide.isActive
        ? "Slide dinonaktifkan dari hero beranda."
        : "Slide diaktifkan pada hero beranda.",
      "success",
    );
    router.refresh();
  }

  async function remove(slide) {
    const confirmed = window.confirm(
      "Hapus slide hero ini? Tindakan tidak bisa dibatalkan.",
    );
    if (!confirmed) return;

    setBusyId(slide.id);
    const response = await deleteHeroSlideAction(slide.id);
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal menghapus slide.", "danger");
      return;
    }
    toast.push("Slide hero dihapus.", "success");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ag-slate md:text-[26px]">
              Hero Beranda
            </h1>
            <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
              Konten Publik
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ag-slate-secondary">
            Kelola gambar latar hero yang tampil bergantian di halaman utama.
            Slide aktif dirotasi otomatis setiap 6 detik.
          </p>
        </div>

        <ActionButton variant="primary" onClick={openCreate}>
          <IconPlus size={18} />
          Tambah Slide
        </ActionButton>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total Slide"
          value={slides.length}
          unit="Gambar"
          icon={<IconSparkles size={20} />}
          tone="forest"
        />
        <SummaryCard
          label="Slide Aktif"
          value={activeCount}
          unit="Gambar"
          icon={<IconEye size={20} />}
          tone="available"
        />
        <SummaryCard
          label="Nonaktif"
          value={slides.length - activeCount}
          unit="Gambar"
          icon={<IconEyeOff size={20} />}
          tone="slate"
        />
      </div>

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <caption className="sr-only">
              Daftar slide latar hero beranda SANG Group
            </caption>
            <thead>
              <tr className="bg-white">
                {[
                  "Gambar",
                  "Teks Alternatif",
                  "Urutan",
                  "Status",
                  "Aksi",
                ].map((label) => (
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
              {slides.map((slide) => (
                <tr
                  key={slide.id}
                  className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                >
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={slide.image}
                        alt=""
                        className="h-12 w-20 shrink-0 rounded-lg object-cover"
                        loading="lazy"
                      />
                      <span className="block max-w-[260px] truncate text-[12px] text-ag-slate-secondary">
                        {slide.imagePath}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span className="block max-w-[260px] truncate text-[12.5px] text-ag-slate-secondary">
                      {slide.alt || "—"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-[12.5px] font-semibold text-ag-slate">
                    {slide.sortOrder}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span
                      className={[
                        "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                        slide.isActive
                          ? "bg-ag-surface-low text-ag-available"
                          : "bg-ag-surface-low text-ag-slate-secondary",
                      ].join(" ")}
                    >
                      {slide.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(slide)}
                        className="text-[11.5px] font-semibold text-ag-gold-muted transition-colors hover:text-ag-gold-base"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(slide)}
                        disabled={busyId === slide.id}
                        className={[
                          "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                          slide.isActive
                            ? "text-red-600 hover:underline"
                            : "text-ag-forest hover:underline",
                        ].join(" ")}
                      >
                        {busyId === slide.id
                          ? "Menyimpan…"
                          : slide.isActive
                            ? "Nonaktifkan"
                            : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(slide)}
                        disabled={busyId === slide.id}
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

          {slides.length === 0 ? (
            <div className="border-t border-ag-line px-6 py-12 text-center">
              <p className="text-[13px] font-semibold text-ag-slate">
                Belum ada slide hero
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
                Tambahkan gambar agar hero beranda berganti otomatis. Selama
                kosong, hero memakai gambar bawaan situs.
              </p>
              <ActionButton
                variant="primary"
                size="sm"
                className="mt-4"
                onClick={openCreate}
              >
                <IconPlus size={16} />
                Tambah Slide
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
            <IconCheckCircle size={22} />
          </span>
          <div>
            <h2 className="text-[14px] font-bold text-ag-slate">
              Cara Kerja Slide Hero
            </h2>
            <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ag-slate-secondary">
              Slide diurutkan dari angka <strong>Urutan</strong> terkecil. Hanya
              slide <strong>Aktif</strong> yang tampil, berganti otomatis setiap
              6 detik. Isi gambar dengan URL lengkap (http/https) atau path
              berkas pada Supabase Storage, misalnya{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                hero/gerbang.jpg
              </code>
              .
            </p>
          </div>
        </div>
        <p className="shrink-0 text-[11.5px] text-ag-slate-secondary">
          Slide aktif:{" "}
          <strong className="font-semibold text-ag-forest">{activeCount}</strong>
        </p>
      </aside>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={
          modal?.mode === "edit" ? "Edit Slide Hero" : "Tambah Slide Hero"
        }
        description="Gambar ini menjadi latar hero beranda dan tampil bergantian dengan slide lain."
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
              Simpan Slide
            </ActionButton>
          </>
        }
      >
        {modal ? (
          <HeroSlideForm
            key={modal.slide?.id ?? "new-slide"}
            slide={modal.slide}
            formError={formError}
            fieldErrors={fieldErrors}
            onSubmit={submit}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function HeroSlideForm({ slide, formError, fieldErrors, onSubmit }) {
  const generatedId = useId();
  const [imagePath, setImagePath] = useState(slide?.imagePath ?? "");
  const [imageAlt, setImageAlt] = useState(slide?.alt ?? "");
  const [sortOrder, setSortOrder] = useState(String(slide?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(slide?.isActive ?? true);
  const [previewError, setPreviewError] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      ...(slide ? { id: slide.id } : {}),
      imagePath: imagePath.trim(),
      imageAlt: imageAlt.trim(),
      sortOrder: Number(sortOrder) || 0,
      isActive,
    });
  }

  const preview = imagePath.trim();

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

      <div>
        <label
          htmlFor={`${generatedId}-image`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          URL / Path Gambar <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-image`}
          data-autofocus
          value={imagePath}
          onChange={(event) => {
            setImagePath(event.target.value);
            setPreviewError(false);
          }}
          maxLength={1000}
          required
          placeholder="https://... atau hero/gerbang.jpg"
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
            alt="Pratinjau slide"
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
          placeholder="Deskripsi singkat isi gambar untuk pembaca layar"
          className={fieldClass}
        />
        {fieldErrors.imageAlt ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.imageAlt}
          </p>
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
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          Angka lebih kecil tampil lebih dulu.
        </p>
        {fieldErrors.sortOrder ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.sortOrder}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg bg-ag-surface-low p-3.5">
        <div>
          <p className="text-[12.5px] font-semibold text-ag-slate">
            Status slide
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-ag-slate-secondary">
            {isActive
              ? "Aktif — ikut dirotasi pada hero beranda."
              : "Nonaktif — disimpan tetapi tidak ditampilkan."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label="Status slide hero aktif"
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
