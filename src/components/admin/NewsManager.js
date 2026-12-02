"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  deleteNewsAction,
  saveNewsAction,
  saveNewsCategoryAction,
} from "@/app/admin/actions";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import Modal from "@/components/dashboard/Modal";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconBuilding,
  IconCheckCircle,
  IconClock,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconList,
  IconPlus,
  IconSearch,
  IconSliders,
  IconSparkles,
} from "@/components/dashboard/icons";
import TablePagination from "./TablePagination";

const PAGE_SIZE = 8;
const POST_FORM_ID = "news-form";
const CATEGORY_FORM_ID = "news-category-form";

const STATUS_FILTERS = [
  { value: "all", label: "Semua Status" },
  { value: "published", label: "Terbit" },
  { value: "draft", label: "Draf" },
  { value: "featured", label: "Artikel Utama" },
  { value: "homepage", label: "Tampil di Beranda" },
];

const fieldClass =
  "h-10 w-full rounded-lg border border-ag-line bg-white px-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";
const areaClass =
  "w-full rounded-lg border border-ag-line bg-white px-3 py-2 text-[13px] leading-relaxed text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none";

function todayInput() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Pengelola berita (FR-PUB-04).
 *
 * Satu artikel wajib punya kategori dan boleh dihubungkan ke proyek
 * perumahan. Dua penanda terbit tambahan: artikel utama pada halaman /berita
 * dan kartu beranda. Daftar publik hanya membaca artikel yang berstatus terbit.
 */
export default function NewsManager({ posts, categories, projects }) {
  const router = useRouter();
  const toast = useToast();

  const [tab, setTab] = useState("posts");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const publishedCount = useMemo(
    () => posts.filter((post) => post.isPublished).length,
    [posts],
  );
  const draftCount = posts.length - publishedCount;
  const homepageCount = useMemo(
    () => posts.filter((post) => post.isHomepageFeatured).length,
    [posts],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSearch =
        !term ||
        post.title.toLowerCase().includes(term) ||
        post.slug.toLowerCase().includes(term) ||
        post.category.toLowerCase().includes(term) ||
        (post.projectName ?? "").toLowerCase().includes(term);
      const matchesCategory =
        categoryFilter === "all" || post.categoryId === categoryFilter;
      const matchesStatus =
        status === "all" ||
        (status === "published" && post.isPublished) ||
        (status === "draft" && !post.isPublished) ||
        (status === "featured" && post.isFeatured) ||
        (status === "homepage" && post.isHomepageFeatured);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [posts, search, categoryFilter, status]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setCategoryFilter("all");
    setPage(1);
  }

  function openCreatePost() {
    setFormError("");
    setFieldErrors({});
    setModal({ type: "post", mode: "create" });
  }

  function openEditPost(post) {
    setFormError("");
    setFieldErrors({});
    setModal({ type: "post", mode: "edit", post });
  }

  function openCreateCategory() {
    setFormError("");
    setFieldErrors({});
    setModal({ type: "category", mode: "create" });
  }

  function openEditCategory(category) {
    setFormError("");
    setFieldErrors({});
    setModal({ type: "category", mode: "edit", category });
  }

  function closeModal() {
    if (!busy) setModal(null);
  }

  async function submitPost(payload) {
    setBusy(true);
    setFormError("");
    setFieldErrors({});

    const response = await saveNewsAction(payload);
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan berita.";
      setFormError(message);
      setFieldErrors(response.fieldErrors ?? {});
      toast.push(message, "danger");
      return;
    }

    toast.push(
      payload.id
        ? `Berita “${payload.title}” berhasil diperbarui.`
        : `Berita “${payload.title}” berhasil ditambahkan.`,
      "success",
    );
    setModal(null);
    router.refresh();
  }

  async function submitCategory(payload) {
    setBusy(true);
    setFormError("");
    setFieldErrors({});

    const response = await saveNewsCategoryAction(payload);
    setBusy(false);

    if (!response.ok) {
      const message = response.formError ?? "Gagal menyimpan kategori berita.";
      setFormError(message);
      setFieldErrors(response.fieldErrors ?? {});
      toast.push(message, "danger");
      return;
    }

    toast.push(
      payload.id
        ? `Kategori “${payload.name}” berhasil diperbarui.`
        : `Kategori “${payload.name}” berhasil ditambahkan.`,
      "success",
    );
    setModal(null);
    router.refresh();
  }

  async function togglePublished(post) {
    setBusyId(post.id);
    const response = await saveNewsAction({
      id: post.id,
      isPublished: !post.isPublished,
    });
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal mengubah status berita.", "danger");
      return;
    }
    toast.push(
      post.isPublished
        ? `“${post.title}” dipindahkan ke draf.`
        : `“${post.title}” berhasil diterbitkan.`,
      "success",
    );
    router.refresh();
  }

  async function toggleCategory(category) {
    setBusyId(category.id);
    const response = await saveNewsCategoryAction({
      id: category.id,
      isActive: !category.isActive,
    });
    setBusyId(null);

    if (!response.ok) {
      toast.push(
        response.formError ?? "Gagal mengubah status kategori.",
        "danger",
      );
      return;
    }
    toast.push(
      category.isActive
        ? `Kategori “${category.name}” dinonaktifkan.`
        : `Kategori “${category.name}” diaktifkan kembali.`,
      "success",
    );
    router.refresh();
  }

  async function removePost(post) {
    const confirmed = window.confirm(
      `Hapus berita “${post.title}”? Tindakan ini tidak bisa dibatalkan.`,
    );
    if (!confirmed) return;

    setBusyId(post.id);
    const response = await deleteNewsAction(post.id);
    setBusyId(null);

    if (!response.ok) {
      toast.push(response.formError ?? "Gagal menghapus berita.", "danger");
      return;
    }
    toast.push(`Berita “${post.title}” dihapus.`, "success");
    router.refresh();
  }

  const hasFilter =
    Boolean(search.trim()) || status !== "all" || categoryFilter !== "all";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ag-slate md:text-[26px]">
              Berita
            </h1>
            <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
              Konten Publik
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ag-slate-secondary">
            Kelola artikel berita, kategori, dan keterkaitannya dengan kawasan
            perumahan SANG Group Semarang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ActionButton variant="outline" onClick={openCreateCategory}>
            <IconList size={17} />
            Kategori Baru
          </ActionButton>
          <ActionButton variant="primary" onClick={openCreatePost}>
            <IconPlus size={18} />
            Tulis Berita
          </ActionButton>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Berita"
          value={posts.length}
          unit="Artikel"
          icon={<IconFileText size={20} />}
          tone="forest"
        />
        <SummaryCard
          label="Sudah Terbit"
          value={publishedCount}
          unit="Artikel"
          icon={<IconEye size={20} />}
          tone="available"
        />
        <SummaryCard
          label="Draf"
          value={draftCount}
          unit="Artikel"
          icon={<IconEyeOff size={20} />}
          tone="slate"
        />
        <SummaryCard
          label="Tampil di Beranda"
          value={homepageCount}
          unit="Artikel"
          icon={<IconSparkles size={20} />}
          tone="gold"
        />
      </div>

      <section className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
        <div
          role="tablist"
          aria-label="Kelompok pengelolaan berita"
          className="flex items-center gap-8 border-b border-ag-line px-5 pt-4"
        >
          {[
            { value: "posts", label: "Daftar Berita", count: posts.length },
            {
              value: "categories",
              label: "Kategori Berita",
              count: categories.length,
            },
          ].map((item) => {
            const selected = tab === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(item.value)}
                className={[
                  "relative pb-3 text-[13.5px] transition-colors",
                  selected
                    ? "font-bold text-ag-slate"
                    : "font-medium text-ag-slate-secondary hover:text-ag-slate",
                ].join(" ")}
              >
                {item.label}
                <span className="ml-1.5 text-[11px] font-semibold text-ag-slate-muted">
                  {item.count}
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

        {tab === "posts" ? (
          <>
            <div className="flex flex-col gap-3 bg-ag-surface-low/60 p-4 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:max-w-sm">
                <IconSearch
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ag-slate-secondary"
                />
                <label htmlFor="news-search" className="sr-only">
                  Cari berita
                </label>
                <input
                  id="news-search"
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari judul, slug, kategori, atau proyek..."
                  className="h-10 w-full rounded-lg border border-transparent bg-white pl-10 pr-3 text-[13px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label htmlFor="news-category" className="sr-only">
                  Filter kategori
                </label>
                <select
                  id="news-category"
                  value={categoryFilter}
                  onChange={(event) => {
                    setCategoryFilter(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-lg border border-transparent bg-white px-3 text-[12.5px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
                >
                  <option value="all">Semua Kategori</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <label htmlFor="news-status" className="sr-only">
                  Filter status
                </label>
                <select
                  id="news-status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-lg border border-transparent bg-white px-3 text-[12.5px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
                >
                  {STATUS_FILTERS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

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

            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <caption className="sr-only">
                  Daftar berita SANG Group
                </caption>
                <thead>
                  <tr className="bg-white">
                    {[
                      "Berita",
                      "Kategori",
                      "Proyek",
                      "Tanggal",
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
                  {rows.map((post) => (
                    <tr
                      key={post.id}
                      className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                    >
                      <td className="px-6 py-4 align-top">
                        <div className="flex items-start gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.image}
                            alt=""
                            className="h-11 w-16 shrink-0 rounded-lg object-cover"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <span className="block max-w-[300px] truncate text-[13.5px] font-semibold text-ag-slate">
                              {post.title}
                            </span>
                            <span className="mt-0.5 block max-w-[300px] truncate text-[11.5px] text-ag-slate-secondary">
                              {post.slug}
                            </span>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {post.isFeatured ? (
                                <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700">
                                  Utama
                                </span>
                              ) : null}
                              {post.isHomepageFeatured ? (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-700">
                                  Beranda
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <span className="inline-flex rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-ag-forest">
                          {post.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top text-[12.5px] text-ag-slate-secondary">
                        {post.projectName ? (
                          <span className="inline-flex items-center gap-1.5">
                            <IconBuilding size={15} />
                            {post.projectName}
                          </span>
                        ) : (
                          <span className="text-ag-slate-muted">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 align-top text-[12px] text-ag-slate-secondary">
                        <span className="inline-flex items-center gap-1.5">
                          <IconClock size={14} />
                          {post.dateText}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <span
                          className={[
                            "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                            post.isPublished
                              ? "bg-ag-surface-low text-ag-available"
                              : "bg-amber-50 text-amber-700",
                          ].join(" ")}
                        >
                          {post.isPublished ? "Terbit" : "Draf"}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => openEditPost(post)}
                            className="text-[11.5px] font-semibold text-ag-gold-muted transition-colors hover:text-ag-gold-base"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePublished(post)}
                            disabled={busyId === post.id}
                            className={[
                              "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                              post.isPublished
                                ? "text-ag-slate-secondary hover:underline"
                                : "text-ag-forest hover:underline",
                            ].join(" ")}
                          >
                            {busyId === post.id
                              ? "Menyimpan…"
                              : post.isPublished
                                ? "Jadikan Draf"
                                : "Terbitkan"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removePost(post)}
                            disabled={busyId === post.id}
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

              {rows.length === 0 ? (
                <div className="border-t border-ag-line px-6 py-12 text-center">
                  <p className="text-[13px] font-semibold text-ag-slate">
                    {hasFilter
                      ? "Tidak ada berita yang cocok"
                      : "Belum ada berita"}
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
                    {hasFilter
                      ? "Coba kata kunci lain atau reset filter untuk melihat semua berita."
                      : "Tulis berita pertama agar halaman publik dan beranda terisi otomatis."}
                  </p>
                  {hasFilter ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-3 text-[12px] font-semibold text-ag-forest hover:underline"
                    >
                      Reset filter
                    </button>
                  ) : (
                    <ActionButton
                      variant="primary"
                      size="sm"
                      className="mt-4"
                      onClick={openCreatePost}
                    >
                      <IconPlus size={16} />
                      Tulis Berita
                    </ActionButton>
                  )}
                </div>
              ) : null}
            </div>

            <TablePagination
              page={currentPage}
              pageCount={pageCount}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
              itemLabel="berita"
            />
          </>
        ) : (
          <>
            <div className="flex flex-col gap-3 bg-ag-surface-low/60 p-4 md:flex-row md:items-center md:justify-between">
              <p className="text-[12.5px] leading-relaxed text-ag-slate-secondary">
                Kategori dipakai sebagai chip filter di halaman berita publik.
                Kategori yang masih memiliki artikel tidak dihapus, hanya
                dinonaktifkan.
              </p>
              <ActionButton variant="outline" size="sm" onClick={openCreateCategory}>
                <IconPlus size={16} />
                Tambah Kategori
              </ActionButton>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <caption className="sr-only">
                  Daftar kategori berita SANG Group
                </caption>
                <thead>
                  <tr className="bg-white">
                    {[
                      "Nama Kategori",
                      "Slug",
                      "Jumlah Artikel",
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
                  {categories.map((category) => (
                    <tr
                      key={category.id}
                      className="border-t border-ag-line/70 transition-colors hover:bg-ag-surface-low/40"
                    >
                      <td className="px-6 py-4 align-top">
                        <span className="block text-[13.5px] font-semibold text-ag-slate">
                          {category.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <span className="inline-block max-w-[160px] truncate rounded-lg bg-ag-surface-low px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-ag-forest">
                          {category.slug}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top">
                        <span className="inline-flex rounded-lg bg-ag-surface-low px-2.5 py-1 text-[11.5px] font-semibold text-ag-slate">
                          {category.postCount} Artikel
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top text-[12.5px] text-ag-slate-secondary">
                        {category.sortOrder}
                      </td>
                      <td className="px-6 py-4 align-top">
                        <span
                          className={[
                            "inline-flex rounded-lg px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                            category.isActive
                              ? "bg-ag-surface-low text-ag-available"
                              : "bg-ag-surface-low text-ag-slate-secondary",
                          ].join(" ")}
                        >
                          {category.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-top text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => openEditCategory(category)}
                            className="text-[11.5px] font-semibold text-ag-gold-muted transition-colors hover:text-ag-gold-base"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCategory(category)}
                            disabled={busyId === category.id}
                            className={[
                              "text-[11.5px] font-semibold transition-colors disabled:opacity-50",
                              category.isActive
                                ? "text-red-600 hover:underline"
                                : "text-ag-forest hover:underline",
                            ].join(" ")}
                          >
                            {busyId === category.id
                              ? "Menyimpan…"
                              : category.isActive
                                ? "Nonaktifkan"
                                : "Aktifkan"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {categories.length === 0 ? (
                <div className="border-t border-ag-line px-6 py-12 text-center">
                  <p className="text-[13px] font-semibold text-ag-slate">
                    Belum ada kategori berita
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-ag-slate-secondary">
                    Tambahkan kategori seperti nama kawasan atau program promo
                    sebelum menulis berita.
                  </p>
                </div>
              ) : null}
            </div>
          </>
        )}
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
              Alur Terbit Berita
            </h2>
            <p className="mt-1 max-w-3xl text-[12.5px] leading-relaxed text-ag-slate-secondary">
              Artikel berstatus <strong className="font-semibold text-ag-slate">Terbit</strong>{" "}
              langsung muncul di halaman <em>/berita</em>. Tandai satu artikel
              sebagai <strong className="font-semibold text-ag-slate">Artikel Utama</strong>{" "}
              untuk mengisi hero, dan centang{" "}
              <strong className="font-semibold text-ag-slate">Tampil di Beranda</strong>{" "}
              agar kartunya muncul di section berita beranda.
            </p>
          </div>
        </div>
        <p className="shrink-0 text-[11.5px] text-ag-slate-secondary">
          Status Sistem:{" "}
          <strong className="font-semibold text-ag-forest">Terhubung</strong>
        </p>
      </aside>

      <Modal
        open={modal?.type === "post"}
        onClose={closeModal}
        title={
          modal?.mode === "edit"
            ? `Edit Berita${modal.post ? `: ${modal.post.title}` : ""}`
            : "Tulis Berita Baru"
        }
        description={
          modal?.mode === "edit"
            ? "Perbarui isi, kategori, proyek, dan status terbit berita."
            : "Artikel akan tampil di halaman berita sesuai status terbit yang dipilih."
        }
        footer={
          <>
            <ActionButton variant="outline" onClick={closeModal} disabled={busy}>
              Batal
            </ActionButton>
            <ActionButton
              type="submit"
              form={POST_FORM_ID}
              variant="primary"
              pending={busy}
            >
              Simpan Berita
            </ActionButton>
          </>
        }
      >
        {modal?.type === "post" ? (
          <NewsPostForm
            key={modal.post?.id ?? "new-post"}
            post={modal.post}
            categories={categories}
            projects={projects}
            busy={busy}
            formError={formError}
            fieldErrors={fieldErrors}
            onSubmit={submitPost}
          />
        ) : null}
      </Modal>

      <Modal
        open={modal?.type === "category"}
        onClose={closeModal}
        title={
          modal?.mode === "edit"
            ? `Edit Kategori${modal.category ? `: ${modal.category.name}` : ""}`
            : "Tambah Kategori Berita"
        }
        description={
          modal?.mode === "edit"
            ? "Perbarui nama, slug, urutan, atau status kategori."
            : "Kategori baru langsung tersedia pada formulir berita."
        }
        footer={
          <>
            <ActionButton variant="outline" onClick={closeModal} disabled={busy}>
              Batal
            </ActionButton>
            <ActionButton
              type="submit"
              form={CATEGORY_FORM_ID}
              variant="primary"
              pending={busy}
            >
              Simpan Kategori
            </ActionButton>
          </>
        }
      >
        {modal?.type === "category" ? (
          <NewsCategoryForm
            key={modal.category?.id ?? "new-category"}
            category={modal.category}
            busy={busy}
            formError={formError}
            fieldErrors={fieldErrors}
            onSubmit={submitCategory}
          />
        ) : null}
      </Modal>
    </div>
  );
}

function NewsPostForm({
  post,
  categories,
  projects,
  busy,
  formError,
  fieldErrors,
  onSubmit,
}) {
  const generatedId = useId();
  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [categoryId, setCategoryId] = useState(
    post?.categoryId ?? categories[0]?.id ?? "",
  );
  const [projectId, setProjectId] = useState(post?.projectId ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImagePath, setCoverImagePath] = useState(
    post?.coverImagePath ?? "",
  );
  const [imageAlt, setImageAlt] = useState(post?.imageAlt ?? "");
  const [readingMinutes, setReadingMinutes] = useState(
    String(post?.readingMinutes ?? 3),
  );
  const [publishedDate, setPublishedDate] = useState(
    post?.publishedDate ?? todayInput(),
  );
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? true);
  const [isFeatured, setIsFeatured] = useState(post?.isFeatured ?? false);
  const [isHomepageFeatured, setIsHomepageFeatured] = useState(
    post?.isHomepageFeatured ?? false,
  );

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      ...(post ? { id: post.id } : {}),
      title: title.trim(),
      slug: slug.trim() || undefined,
      categoryId,
      projectId: projectId || null,
      excerpt: excerpt.trim(),
      content: content.trim(),
      coverImagePath: coverImagePath.trim(),
      imageAlt: imageAlt.trim(),
      readingMinutes: Number(readingMinutes) || 3,
      isPublished,
      isFeatured,
      isHomepageFeatured,
      ...(publishedDate ? { publishedAt: publishedDate } : {}),
    });
  }

  return (
    <form id={POST_FORM_ID} onSubmit={handleSubmit} className="space-y-4">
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
          htmlFor={`${generatedId}-title`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Judul Berita <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-title`}
          data-autofocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          required
          placeholder="Contoh: Progres Konstruksi Klaster Sang Dipa"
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
          placeholder="progres-klaster-sang-dipa"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          Kosongkan untuk dibuat otomatis dari judul. Hanya huruf kecil, angka,
          dan tanda hubung.
        </p>
        {fieldErrors.slug ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.slug}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${generatedId}-category`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Kategori <span className="text-red-600">*</span>
          </label>
          <select
            id={`${generatedId}-category`}
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
            className={fieldClass}
          >
            <option value="" disabled>
              Pilih kategori
            </option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {category.isActive ? "" : " (nonaktif)"}
              </option>
            ))}
          </select>
          {fieldErrors.categoryId ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.categoryId}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${generatedId}-project`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Proyek Perumahan
          </label>
          <select
            id={`${generatedId}-project`}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className={fieldClass}
          >
            <option value="">Tidak terkait proyek</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          {fieldErrors.projectId ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.projectId}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-excerpt`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Ringkasan
        </label>
        <textarea
          id={`${generatedId}-excerpt`}
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          rows={2}
          maxLength={600}
          placeholder="Ringkasan singkat yang tampil pada kartu berita."
          className={areaClass}
        />
        {fieldErrors.excerpt ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.excerpt}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-content`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Isi Berita
        </label>
        <textarea
          id={`${generatedId}-content`}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={5}
          maxLength={20000}
          placeholder="Isi lengkap berita (opsional)."
          className={areaClass}
        />
        {fieldErrors.content ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.content}</p>
        ) : null}
      </div>

      <div>
        <label
          htmlFor={`${generatedId}-image`}
          className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
        >
          Gambar Cover
        </label>
        <input
          id={`${generatedId}-image`}
          value={coverImagePath}
          onChange={(event) => setCoverImagePath(event.target.value)}
          placeholder="https://... atau path penyimpanan berita/cover.jpg"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          URL eksternal (http/https) dipakai langsung; path lain dibaca dari
          Supabase Storage.
        </p>
        {fieldErrors.coverImagePath ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.coverImagePath}
          </p>
        ) : null}
      </div>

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
          placeholder="Deskripsi singkat isi gambar"
          className={fieldClass}
        />
        {fieldErrors.imageAlt ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.imageAlt}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${generatedId}-reading`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Estimasi Waktu Baca (menit)
          </label>
          <input
            id={`${generatedId}-reading`}
            type="number"
            min={1}
            max={60}
            value={readingMinutes}
            onChange={(event) => setReadingMinutes(event.target.value)}
            className={fieldClass}
          />
          {fieldErrors.readingMinutes ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.readingMinutes}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${generatedId}-date`}
            className="mb-1.5 block text-[12px] font-semibold text-ag-slate"
          >
            Tanggal Terbit
          </label>
          <input
            id={`${generatedId}-date`}
            type="date"
            value={publishedDate}
            onChange={(event) => setPublishedDate(event.target.value)}
            className={fieldClass}
          />
          {fieldErrors.publishedAt ? (
            <p className="mt-1 text-[11.5px] text-red-600">
              {fieldErrors.publishedAt}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2.5 rounded-lg bg-ag-surface-low p-3.5">
        <ToggleRow
          label="Terbitkan berita"
          description="Tampil di halaman /berita dan dapat dibaca publik."
          checked={isPublished}
          onChange={setIsPublished}
        />
        <ToggleRow
          label="Jadikan artikel utama"
          description="Mengisi kartu hero besar di halaman /berita."
          checked={isFeatured}
          onChange={setIsFeatured}
        />
        <ToggleRow
          label="Tampil di beranda"
          description="Muncul pada section berita di halaman utama."
          checked={isHomepageFeatured}
          onChange={setIsHomepageFeatured}
        />
      </div>
    </form>
  );
}

function NewsCategoryForm({
  category,
  busy,
  formError,
  fieldErrors,
  onSubmit,
}) {
  const generatedId = useId();
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(category?.isActive ?? true);

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      ...(category ? { id: category.id } : {}),
      name: name.trim(),
      slug: slug.trim() || undefined,
      sortOrder: Number(sortOrder) || 0,
      isActive,
    });
  }

  return (
    <form id={CATEGORY_FORM_ID} onSubmit={handleSubmit} className="space-y-4">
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
          Nama Kategori <span className="text-red-600">*</span>
        </label>
        <input
          id={`${generatedId}-name`}
          data-autofocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          placeholder="Contoh: Sang Dipa"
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
          placeholder="sang-dipa"
          className={fieldClass}
        />
        <p className="mt-1 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          Kosongkan untuk dibuat otomatis dari nama.
        </p>
        {fieldErrors.slug ? (
          <p className="mt-1 text-[11.5px] text-red-600">{fieldErrors.slug}</p>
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
        {fieldErrors.sortOrder ? (
          <p className="mt-1 text-[11.5px] text-red-600">
            {fieldErrors.sortOrder}
          </p>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg bg-ag-surface-low p-3.5">
        <div>
          <p className="text-[12.5px] font-semibold text-ag-slate">
            Status kategori
          </p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-ag-slate-secondary">
            {isActive
              ? "Aktif — tersedia pada formulir berita dan filter publik."
              : "Nonaktif — tetap menyimpan artikel lama, tidak dipakai untuk berita baru."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          aria-label="Status kategori berita aktif"
          onClick={() => setIsActive((value) => !value)}
          disabled={busy}
          className={[
            "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60",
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
    </form>
  );
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[12.5px] font-semibold text-ag-slate">{label}</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-ag-slate-secondary">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={[
          "relative h-6 w-11 shrink-0 rounded-full transition-colors",
          checked ? "bg-ag-available" : "bg-slate-300",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-0.5",
          ].join(" ")}
        />
      </button>
    </div>
  );
}
