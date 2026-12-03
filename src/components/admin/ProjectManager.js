"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { saveProjectAction } from "@/app/admin/actions";
import ActionButton from "@/components/dashboard/ActionButton";

const FORM_ID = "project-form";
const EMPTY = {
  name: "",
  description: "",
  address: "",
  latitude: "",
  longitude: "",
};

const fieldClass =
  "h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";
const areaClass =
  "w-full rounded-lg border border-ag-line bg-white px-3 py-2 text-[13px] leading-relaxed text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";

/** Kelola data proyek (FR-40). */
export default function ProjectManager({ projects }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function setField(name) {
    return (value) => setForm((current) => ({ ...current, [name]: value }));
  }

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await saveProjectAction({
      name: form.name,
      description: form.description,
      address: form.address,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
    });
    setBusy(false);
    if (!response.ok) {
      setError(response.formError ?? "Gagal menyimpan proyek.");
      return;
    }
    setForm(EMPTY);
    router.refresh();
  }

  async function toggle(project) {
    setBusy(true);
    setError("");
    const response = await saveProjectAction({
      id: project.id,
      isActive: !project.isActive,
    });
    setBusy(false);
    if (!response.ok) {
      setError(response.formError ?? "Gagal mengubah proyek.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section
        id={FORM_ID}
        className="scroll-mt-24 overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
      >
        <div className="border-b border-ag-line px-5 py-4">
          <h2 className="text-[14px] font-bold text-ag-slate">Tambah Proyek</h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ag-slate-secondary">
            Proyek baru langsung tersedia sebagai pilihan pada listing properti
            dan halaman portofolio publik.
          </p>
        </div>

        <form onSubmit={create} className="grid gap-4 p-5 md:grid-cols-2">
          <label className="text-[12px] font-semibold text-ag-slate md:col-span-2">
            <span className="mb-1.5 block">
              Nama proyek <span className="text-red-600">*</span>
            </span>
            <input
              id="project-name"
              name="name"
              value={form.name}
              onChange={(event) => setField("name")(event.target.value)}
              placeholder="Contoh: Sang Naya Residence"
              className={fieldClass}
            />
          </label>

          <label className="text-[12px] font-semibold text-ag-slate md:col-span-2">
            <span className="mb-1.5 block">Alamat</span>
            <input
              id="project-address"
              name="address"
              value={form.address}
              onChange={(event) => setField("address")(event.target.value)}
              placeholder="Kecamatan, kota, provinsi"
              className={fieldClass}
            />
          </label>

          <label className="text-[12px] font-semibold text-ag-slate md:col-span-2">
            <span className="mb-1.5 block">Deskripsi</span>
            <textarea
              id="project-description"
              name="description"
              value={form.description}
              onChange={(event) => setField("description")(event.target.value)}
              rows={3}
              placeholder="Ceritakan konsep dan keunggulan proyek"
              className={areaClass}
            />
          </label>

          <label className="text-[12px] font-semibold text-ag-slate">
            <span className="mb-1.5 block">Latitude (opsional)</span>
            <input
              id="project-latitude"
              name="latitude"
              value={form.latitude}
              onChange={(event) => setField("latitude")(event.target.value)}
              placeholder="-7.0051"
              className={fieldClass}
            />
          </label>

          <label className="text-[12px] font-semibold text-ag-slate">
            <span className="mb-1.5 block">Longitude (opsional)</span>
            <input
              id="project-longitude"
              name="longitude"
              value={form.longitude}
              onChange={(event) => setField("longitude")(event.target.value)}
              placeholder="110.4381"
              className={fieldClass}
            />
          </label>

          <div className="md:col-span-2">
            <ActionButton
              type="submit"
              variant="primary"
              pending={busy}
              disabled={form.name.trim().length < 2}
            >
              Tambah Proyek
            </ActionButton>
          </div>
        </form>
      </section>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] leading-relaxed text-red-700"
        >
          {error}
        </p>
      ) : null}

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ag-line px-5 py-4">
          <div>
            <h2 className="text-[14px] font-bold text-ag-slate">
              Daftar Proyek
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ag-slate-secondary">
              Proyek nonaktif tetap tersimpan tetapi tidak ditampilkan di publik.
            </p>
          </div>
          <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
            {projects.length} proyek
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <caption className="sr-only">Daftar proyek SANG Group</caption>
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
                    <p className="text-[13px] font-semibold text-ag-slate">
                      {project.name}
                    </p>
                    <p className="mt-0.5 max-w-[320px] truncate text-[11.5px] text-ag-slate-muted">
                      {project.address || "—"}
                    </p>
                  </td>
                  <td className="px-6 py-4 align-top text-[12.5px] text-ag-slate-secondary">
                    {project.slug}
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
                    <button
                      type="button"
                      onClick={() => toggle(project)}
                      disabled={busy}
                      className={[
                        "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                        project.isActive
                          ? "text-red-600 hover:underline"
                          : "text-ag-forest hover:underline",
                      ].join(" ")}
                    >
                      {project.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </td>
                </tr>
              ))}

              {projects.length === 0 ? (
                <tr className="border-t border-ag-line/70">
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-[12.5px] text-ag-slate-secondary"
                  >
                    Belum ada proyek. Tambahkan proyek pertama melalui formulir di
                    atas.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
