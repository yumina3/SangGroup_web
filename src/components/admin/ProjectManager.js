"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  deleteProjectAction,
  saveProjectAction,
} from "@/app/admin/actions";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconBuilding,
  IconCheckCircle,
  IconEye,
  IconPlus,
} from "@/components/dashboard/icons";

const FORM_ID = "project-form";

const fieldClass =
  "h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";
const areaClass =
  "w-full rounded-lg border border-ag-line bg-white px-3 py-2 text-[13px] leading-relaxed text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";

/**
 * Pengelola data proyek (FR-40).
 *
 * Proyek menjadi identitas listing properti sekaligus halaman portofolio
 * publik (/sang-dipa, /sang-wira, /sang-naya). Proyek yang masih memiliki
 * listing tidak dapat dihapus; nonaktifkan agar hilang dari publik tanpa
 * kehilangan data properti.
 */
export default function ProjectManager({ projects }) {
  const router = useRouter();
  const toast = useToast();

  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const counts = useMemo(
    () => ({
      total: projects.length,
      active: projects.filter((project) => project.isActive).length,
      listings: projects.reduce(
        (total, project) => total + (project.propertyCount ?? 0),
        0,
      ),
    }),
    [projects],
  );

  function openCreate() {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "create" });
  }

  function openEdit(project) {
    setFormError("");
    setFieldErrors({});
    setModal({ mode: "edit", project });
  }

  function closeModal() {
    if (!busy) setModal(null);
  }

  async function submit(payload) {
    setBusy(true);
    setFormError("");
    setFieldErrors({});

    const response = await saveProjectAction(payload);
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan proyek.";
      setFormError(message);
      setFieldErrors(response.fieldErrors ?? {});
      toast.push(message, "danger");
      return;
    }

    toast.push(
      payload.id ? "Proyek berhasil diperbarui." : "Proyek berhasil ditambahkan.",
      "success",
    );
    setModal(null);
    router.refresh();
  }

  async function toggleActive(project) {
    setBusyId(project.id);
    const response = await saveProjectAction({
      id: project.id,
      isActive: !project.isActive,
    });
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal mengubah status proyek.", "danger");
      return;
    }
    toast.push(
      project.isActive
        ? "Proyek disembunyikan dari halaman publik."
        : "Proyek ditampilkan pada halaman publik.",
      "success",
    );
    router.refresh();
  }

  async function remove(project) {
    const confirmed = window.confirm(
      `Hapus proyek "${project.name}"? Tindakan tidak bisa dibatalkan.`,
    );
    if (!confirmed) return;

    setBusyId(project.id);
    const response = await deleteProjectAction(project.id);
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal menghapus proyek.", "danger");
      return;
    }
    toast.push("Proyek dihapus.", "success");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ag-slate md:text-[26px]">
              Proyek
            </h1>
            <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
              Konten Publik
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ag-slate-secondary">
            Kelola identitas kawasan yang dipakai listing dan halaman portofolio
            publik. Proyek nonaktif tetap tersimpan tetapi tidak tampil di situs.
          </p>
        </div>

        <ActionButton variant="primary" onClick={openCreate}>
          <IconPlus size={18} />
          Tambah Proyek
        </ActionButton>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total Proyek"
          value={counts.total}
          unit="Kawasan"
          icon={<IconBuilding size={20} />}
          tone="forest"
        />
        <SummaryCard
          label="Proyek Aktif"
          value={counts.active}
          unit="Tampil"
          icon={<IconCheckCircle size={20} />}
          tone="available"
        />
        <SummaryCard
          label="Listing Terhubung"
          value={counts.listings}
          unit="Properti"
          icon={<IconEye size={20} />}
          tone="slate"
        />
      </div>

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-ag-line px-5 py-3">
          <span className="text-[11.5px] font-semibold text-ag-slate">
            Daftar Proyek
          </span>
          <span className="ml-auto text-[11.5px] text-ag-slate-secondary">
            {projects.length} proyek
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <caption className="sr-only">
              Daftar proyek perumahan SANG Group
            </caption>
            <thead>
              <tr className="bg-white">
                {["Proyek", "Slug", "Listing", "Status", "Aksi"].map(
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
              {projects.map((project) => (
                <tr
                  key={project.id}
                  className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                >
                  <td className="px-6 py-4 align-top">
                    <div className="flex items-center gap-3">
                      {project.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={project.coverImageUrl}
                          alt=""
                          className="h-12 w-16 shrink-0 rounded-lg object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-ag-surface-low text-ag-slate-muted"
                        >
                          <IconBuilding size={20} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-ag-slate">
                          {project.name}
                        </p>
                        <p className="mt-0.5 max-w-[280px] truncate text-[11.5px] text-ag-slate-secondary">
                          {project.address || "—"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span className="font-mono text-[11.5px] text-ag-slate-secondary">
                      /{project.slug}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-[12.5px] font-semibold text-ag-slate">
                    {project.propertyCount ?? 0}
                  </td>
                  <td className="px-6 py-4 align-top">
                    <span
                      className={[
                        "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                        project.isActive
                          ? "bg-ag-surface-low text-ag-available"
                          : "bg-ag-surface-low text-ag-slate-secondary",
                      ].join(" ")}
                    >
                      {project.isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="px-6 py-4 align-top text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(project)}
                        className="text-[11.5px] font-semibold text-ag-gold-muted transition-colors hover:text-ag-gold-base"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleActive(project)}
                        disabled={busyId === project.id}
                        className={[
                          "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                          project.isActive
                            ? "text-red-600 hover:underline"
                            : "text-ag-forest hover:underline",
                        ].join(" ")}
                      >
                        {busyId === project.id
                          ? "Menyimpan…"
                          : project.isActive
                            ? "Sembunyikan"
                            : "Tampilkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(project)}
                        disabled={busyId === project.id}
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

          {projects.length === 0 ? (
            <div className="border-t border-ag-line px-6 py-12 text-center">
              <p className="text-[13px] font-semibold text-ag-slate">
                Belum ada proyek
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
                Tambahkan proyek pertama agar listing properti dan halaman
                portofolio publik punya identitas kawasan.
              </p>
              <ActionButton
                variant="primary"
                size="sm"
                className="mt-4"
                onClick={openCreate}
              >
                <IconPlus size={16} />
                Tambah Proyek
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
              Cara Kerja Data Proyek
            </h2>
            <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ag-slate-secondary">
              Proyek aktif muncul sebagai identitas kawasan pada listing dan
              tautan portofolio publik. Slug menentukan alamat halaman detail
              dan tidak berubah otomatis saat nama diubah. Proyek yang masih
              memiliki listing tidak bisa dihapus — gunakan{" "}
              <strong>Nonaktif</strong> sebagai gantinya.
            </p>
          </div>
        </div>
        <p className="shrink-0 text-[11.5px] text-ag-slate-secondary">
          Nonaktif:{" "}
          <strong className="font-semibold text-ag-forest">
            {counts.total - counts.active}
          </strong>{" "}
          proyek
        </p>
      </aside>

      <Modal
        open={Boolean(modal)}
        onClose={closeModal}
        title={modal?.mode === "edit" ? "Edit Proyek" : "Tambah Proyek"}
        description="Data ini dipakai listing properti dan halaman portofolio publik."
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
              Simpan Proyek
            </ActionButton>
          </>
        }
      >
        {modal ? (
          <ProjectForm
            key={modal.project?.id ?? "new"}
            project={modal.project}
            formError={formError}
            fieldErrors={fieldErrors}
            onSubmit={submit}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function ProjectForm({ project, formError, fieldErrors, onSubmit }) {
  const generatedId = useId();
  const [name, setName] = useState(project?.name ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [address, setAddress] = useState(project?.address ?? "");
  const [latitude, setLatitude] = useState(
    project?.latitude === null || project?.latitude === undefined
      ? ""
      : String(project.latitude),
  );
  const [longitude, setLongitude] = useState(
    project?.longitude === null || project?.longitude === undefined
      ? ""
      : String(project.longitude),
  );
  const [coverImagePath, setCoverImagePath] = useState(
    project?.coverImagePath ?? "",
  );
  const [isActive, setIsActive] = useState(project?.isActive ?? true);
  const [previewError, setPreviewError] = useState(false);

  const preview = coverImagePath.trim();

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      ...(project ? { id: project.id } : {}),
      ...(project ? {} : { ...(slug.trim() ? { slug: slug.trim() } : {}) }),
      name: name.trim(),
      description: description.trim(),
      address: address.trim(),
      latitude: latitude.trim() === "" ? null : Number(latitude),
      longitude: longitude.trim() === "" ? null : Number(longitude),
      coverImagePath: coverImagePath.trim(),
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

      <div>
        <label
          htmlFor={`${generatedId}-name`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Nama Proyek <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-name`}
          data-autofocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          required
          placeholder="Sang Naya Residence"
          className={fieldClass}
        />
        {fieldErrors.name ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.name}</p>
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
          placeholder="otomatis dari nama"
          readOnly={Boolean(project)}
          className={[
            fieldClass,
            project ? "cursor-not-allowed bg-ag-surface-low text-ag-slate-secondary" : "",
          ].join(" ")}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          {project
            ? "Slug tidak diubah agar alamat halaman publik tetap stabil."
            : "Huruf kecil, angka, dan tanda hubung. Kosongkan untuk dibuat otomatis."}
        </p>
        {fieldErrors.slug ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.slug}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-address`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Alamat
        </label>
        <input
          id={`${generatedId}-address`}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          maxLength={250}
          placeholder="Kec. Sambiroto, Kota Semarang, Jawa Tengah"
          className={fieldClass}
        />
        {fieldErrors.address ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.address}
          </p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-description`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Deskripsi
        </label>
        <textarea
          id={`${generatedId}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={4}
          maxLength={3000}
          placeholder="Ringkasan kawasan untuk kartu dan halaman proyek."
          className={areaClass}
        />
        {fieldErrors.description ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.description}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${generatedId}-lat`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Latitude
          </label>
          <input
            id={`${generatedId}-lat`}
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            inputMode="decimal"
            placeholder="-7.061280"
            className={fieldClass}
          />
          {fieldErrors.latitude ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.latitude}
            </p>
          ) : null}
        </div>
        <div>
          <label
            htmlFor={`${generatedId}-lng`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Longitude
          </label>
          <input
            id={`${generatedId}-lng`}
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            inputMode="decimal"
            placeholder="110.441060"
            className={fieldClass}
          />
          {fieldErrors.longitude ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.longitude}
            </p>
          ) : null}
        </div>
      </div>
      <p className="-mt-2 text-[11.5px] leading-relaxed text-ag-slate-secondary">
        Isi kedua koordinat atau kosongkan keduanya. Marker peta hanya tampil
        bila koordinat tersedia.
      </p>

      <div>
        <label
          htmlFor={`${generatedId}-cover`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Gambar Sampul
        </label>
        <input
          id={`${generatedId}-cover`}
          value={coverImagePath}
          onChange={(event) => {
            setCoverImagePath(event.target.value);
            setPreviewError(false);
          }}
          maxLength={300}
          placeholder="https://... atau properties/cover.jpg"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          URL eksternal (http/https) dipakai langsung; path lain dibaca dari
          Supabase Storage pada bucket gambar.
        </p>
        {fieldErrors.coverImagePath ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.coverImagePath}
          </p>
        ) : null}
      </div>

      {preview && !previewError ? (
        <div className="overflow-hidden rounded-lg border border-ag-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Pratinjau gambar sampul proyek"
            className="h-32 w-full object-cover"
            onError={() => setPreviewError(true)}
          />
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-4 rounded-lg bg-ag-surface-low p-3.5">
        <div>
          <p className="text-[12.5px] font-semibold text-ag-slate">
            Status proyek
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-ag-slate-secondary">
            {isActive
              ? "Aktif — tampil di katalog dan halaman portofolio publik."
              : "Nonaktif — disimpan tetapi tidak ditampilkan di publik."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label="Status proyek aktif"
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
