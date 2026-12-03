"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import MasterplanMap from "@/components/gis/MasterplanMap";
import PageHeader from "@/components/dashboard/PageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import {
  IconBuilding,
  IconPin,
  IconSearch,
  IconSliders,
} from "@/components/dashboard/icons";
import { formatNumber, formatRupiah } from "@/lib/dashboard/format";

const SALE_META = {
  tersedia: { label: "Tersedia", tone: "success", pin: "bg-ag-available", hex: "#10b981" },
  dipesan: { label: "Dipesan", tone: "warning", pin: "bg-ag-booked", hex: "#f59e0b" },
  terjual: { label: "Terjual", tone: "neutral", pin: "bg-slate-500", hex: "#64748b" },
};

const VERIF_META = {
  approved: { label: "Terverifikasi", tone: "success", pin: "bg-emerald-600", hex: "#059669" },
  pending: { label: "Menunggu", tone: "warning", pin: "bg-amber-500", hex: "#f59e0b" },
  rejected: { label: "Ditolak", tone: "danger", pin: "bg-red-500", hex: "#ef4444" },
  hidden: { label: "Disembunyikan", tone: "neutral", pin: "bg-slate-400", hex: "#94a3b8" },
};

const LEGEND_GROUPS = [
  { title: "Ketersediaan", Anthropic: SALE_META, keys: ["tersedia", "dipesan", "terjual"] },
  { title: "Verifikasi", Anthropic: VERIF_META, keys: ["approved", "pending", "rejected"] },
];

/**
 * Masterplan GIS admin: sebaran SEMUA listing lintas agen.
 *
 * Filter memakai proyeksi yang sama dengan desain
 * docs/admin/masterplan_gis_sang_group_semarang — cluster, kategori,
 * ketersediaan, dan status verifikasi. Peta memakai Leaflet dengan ubin
 * OpenStreetMap; warna marka mengikuti ketersediaan, cincinnya status
 * verifikasi.
 */
export default function AdminMasterplanWorkspace({ points, projects, categories, totals }) {
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [category, setCategory] = useState("");
  const [sale, setSale] = useState("");
  const [verification, setVerification] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const hasFilter = Boolean(query.trim() || project || category || sale || verification);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return points.filter((point) => {
      if (project && point.cluster !== project) return false;
      if (category && point.category !== category) return false;
      if (sale && point.saleStatus !== sale) return false;
      if (verification && point.verificationStatus !== verification) return false;
      if (!keyword) return true;

      return [point.title, point.unit, point.cluster, point.city, point.agent, point.category]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword));
    });
  }, [points, query, project, category, sale, verification]);

  function resetFilters() {
    setQuery("");
    setProject("");
    setCategory("");
    setSale("");
    setVerification("");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={["Portal Admin", "Laporan & GIS"]}
        title="Masterplan GIS"
        description="Sebaran semua properti lintas agen di peta, termasuk yang menunggu verifikasi dan ditolak."
        Anthropic={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-ag-slate">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ag-available" />
              {formatNumber(totals.total)} unit terplot
            </span>
            <span aria-hidden="true" className="text-ag-slate-muted">
              |
            </span>
            <span>{formatNumber(totals.pending)} menunggu verifikasi</span>
          </span>
        }
      />

      <div className="flex flex-col gap-3 rounded-dash border border-ag-line bg-white p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.03)] lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <IconSearch
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ag-slate-secondary"
          />
          <label htmlFor="admin-gis-search" className="sr-only">
            Cari nama unit, cluster, agen, atau lokasi
          </label>
          <input
            id="admin-gis-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari unit, cluster, agen, atau lokasi..."
            className="h-9 w-full rounded-lg border border-transparent bg-ag-ivory-surface pl-9 pr-3 text-[12.5px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            aria-label="Filter cluster"
            value={project}
            onChange={(event) => setProject(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua cluster</option>
            {projects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter kategori"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua kategori</option>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter ketersediaan"
            value={sale}
            onChange={(event) => setSale(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua ketersediaan</option>
            <option value="tersedia">Tersedia</option>
            <option value="dipesan">Dipesan</option>
            <option value="terjual">Terjual</option>
          </select>

          <select
            aria-label="Filter verifikasi"
            value={verification}
            onChange={(event) => setVerification(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua verifikasi</option>
            <option value="approved">Terverifikasi</option>
            <option value="pending">Menunggu</option>
            <option value="rejected">Ditolak</option>
            <option value="hidden">Disembunyikan</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilter}
            className="col-span-2 flex h-9 items-center justify-center gap-1.5 rounded-lg border border-ag-line px-2.5 text-[12px] font-medium text-ag-slate-secondary transition-colors hover:bg-ag-surface-low hover:text-ag-slate disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-1"
          >
            <IconSliders size={15} />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <div className="relative overflow-hidden rounded-dash border border-ag-line bg-[#F7F8F9] shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
            <MasterplanMap
              points={filtered}
              selectedId={selectedId}
              onSelect={setSelectedId}
              pinColor={(point) => (SALE_META[point.saleStatus] ?? SALE_META.tersedia).hex}
              ringColor={(point) =>
                (VERIF_META[point.verificationStatus] ?? VERIF_META.pending).hex
              }
              renderPopup={(point) => <MapPopup point={point} />}
            />

            <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-1.5rem)] rounded-lg border border-ag-line bg-white/95 px-3 py-2 text-[11px] text-ag-slate shadow-sm backdrop-blur">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                {LEGEND_GROUPS.map((group) => (
                  <span key={group.title} className="inline-flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ag-slate-muted">
                      {group.title}
                    </span>
                    {group.keys.map((key) => (
                      <span key={key} className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${group.Anthropic[key].pin}`}
                        />
                        {group.Anthropic[key].label}
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center bg-[#F7F8F9]/85 px-6 text-center">
                <p className="text-[14px] font-semibold text-ag-slate">
                  Tidak ada properti yang sesuai filter
                </p>
                <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ag-slate-secondary">
                  Coba ubah kata kunci, cluster, kategori, atau status.
                </p>
                {hasFilter ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-3 rounded-lg bg-ag-forest px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-ag-forest-medium"
                  >
                    Reset filter
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>

        <section className="lg:col-span-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between rounded-dash border border-ag-line bg-white px-4 py-3 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
              <p className="text-[12.5px] text-ag-slate-secondary">
                <span className="text-[15px] font-bold text-ag-slate">
                  {formatNumber(filtered.length)}
                </span>{" "}
                properti ditemukan
              </p>
              <Link
                href="/dashboard/admin/rekap"
                className="text-[11.5px] font-semibold text-ag-forest hover:underline"
              >
                Rekap properti
              </Link>
            </div>

            <div className="flex max-h-[560px] flex-col gap-2.5 overflow-y-auto pr-0.5">
              {filtered.map((point) => (
                <PropertyCard
                  key={point.id}
                  point={point}
                  active={point.id === selectedId}
                  onSelect={() => setSelectedId(point.id)}
                />
              ))}
            </div>

            {totals.approximate > 0 ? (
              <p className="rounded-dash border border-ag-line bg-ag-surface-low/60 px-3 py-2.5 text-[11px] leading-relaxed text-ag-slate-secondary">
                {totals.approximate} unit belum punya koordinat asli sehingga
                digambar di sekitar cluster. Titik tetap bisa dilihat, tetapi tidak
                presisi.
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}

function PropertyCard({ point, active, onSelect }) {
  const saleMeta = SALE_META[point.saleStatus] ?? SALE_META.tersedia;
  const verifMeta = VERIF_META[point.verificationStatus] ?? VERIF_META.pending;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={[
        "w-full rounded-dash border bg-white p-3 text-left shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-colors",
        active
          ? "border-ag-gold/50 bg-gradient-to-r from-ag-ivory-surface to-white ring-1 ring-ag-gold/30"
          : "border-ag-line hover:bg-ag-ivory-surface/60",
      ].join(" ")}
    >
      <div className="flex gap-3">
        <PropertyThumb point={point} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[12.5px] font-bold leading-snug text-ag-slate">
              {point.title}
            </p>
            <StatusBadge label={verifMeta.label} tone={verifMeta.tone} className="shrink-0" />
          </div>
          <p className="mt-0.5 truncate text-[11.5px] text-ag-slate-secondary">
            {point.cluster} • {point.agent}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[12.5px] font-bold text-ag-slate">
              {formatRupiah(point.price)}
            </span>
            <StatusBadge label={saleMeta.label} tone={saleMeta.tone} dot />
          </div>
        </div>
      </div>
    </button>
  );
}

function PropertyThumb({ point }) {
  if (point.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={point.imageUrl}
        alt=""
        className="h-[68px] w-[68px] shrink-0 rounded-lg border border-ag-line object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-lg border border-ag-line bg-ag-surface-low text-ag-forest"
    >
      <IconBuilding size={24} />
    </span>
  );
}

function MapPopup({ point }) {
  const saleMeta = SALE_META[point.saleStatus] ?? SALE_META.tersedia;
  const verifMeta = VERIF_META[point.verificationStatus] ?? VERIF_META.pending;

  return (
    <div className="w-[250px]">
      <div className="flex items-start gap-2.5">
        <PropertyThumb point={point} />
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold leading-tight text-ag-forest">
            {point.title}
          </p>
          <p className="truncate text-[11.5px] text-ag-slate-secondary">
            {point.cluster}
            {point.unit ? ` • ${point.unit}` : ""}
          </p>
          <p className="mt-0.5 truncate text-[10.5px] text-ag-slate-muted">
            {point.approximate ? "Posisi perkiraan • " : ""}
            {point.city}
          </p>
          <p className="mt-1 text-[13px] font-bold text-ag-slate">
            {formatRupiah(point.price)}
          </p>
        </div>
      </div>

      <dl className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-ag-surface-low px-2 py-1.5 text-center">
        <div>
          <dt className="text-[9.5px] uppercase tracking-wider text-ag-slate-muted">Tanah</dt>
          <dd className="text-[11.5px] font-bold text-ag-slate">{point.landArea ?? "—"} m²</dd>
        </div>
        <div>
          <dt className="text-[9.5px] uppercase tracking-wider text-ag-slate-muted">Bangunan</dt>
          <dd className="text-[11.5px] font-bold text-ag-slate">
            {point.buildingArea ?? "—"} m²
          </dd>
        </div>
        <div>
          <dt className="text-[9.5px] uppercase tracking-wider text-ag-slate-muted">KT/KM</dt>
          <dd className="text-[11.5px] font-bold text-ag-slate">
            {point.bedrooms}/{point.bathrooms}
          </dd>
        </div>
      </dl>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
        <StatusBadge label={verifMeta.label} tone={verifMeta.tone} />
        <StatusBadge label={saleMeta.label} tone={saleMeta.tone} dot />
      </div>

      <p className="mt-2 truncate text-[11px] text-ag-slate-secondary">
        Agen: <span className="font-semibold text-ag-slate">{point.agent}</span>
      </p>

      <div className="mt-2.5 border-t border-ag-line/70 pt-2">
        <Link
          href={`/dashboard/admin/verifikasi?q=${encodeURIComponent(point.title)}`}
          className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ag-forest transition-colors hover:text-ag-gold-muted"
        >
          <IconPin size={12} />
          Tinjau listing
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
