"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import PageHeader from "@/components/dashboard/PageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import {
  IconBuilding,
  IconClose,
  IconPin,
  IconPlus,
  IconSearch,
  IconSliders,
} from "@/components/dashboard/icons";
import { formatNumber, formatRupiah } from "@/lib/dashboard/format";

const SALE_META = {
  tersedia: { label: "Tersedia", tone: "success", pin: "bg-ag-available" },
  dipesan: { label: "Dipesan", tone: "warning", pin: "bg-ag-booked" },
  terjual: { label: "Terjual", tone: "neutral", pin: "bg-slate-500" },
};

const VERIF_META = {
  approved: { label: "Terverifikasi", tone: "success", pin: "bg-emerald-600" },
  pending: { label: "Menunggu", tone: "warning", pin: "bg-amber-500" },
  rejected: { label: "Ditolak", tone: "danger", pin: "bg-red-500" },
  hidden: { label: "Disembunyikan", tone: "neutral", pin: "bg-slate-400" },
};

const LEGEND_GROUPS = [
  { title: "Ketersediaan", Anthropic: SALE_META, keys: ["tersedia", "dipesan", "terjual"] },
  { title: "Verifikasi", Anthropic: VERIF_META, keys: ["approved", "pending", "rejected"] },
];

const ZOOM_STEPS = [100, 125, 150, 175];

/**
 * Masterplan GIS admin: sebaran SEMUA listing lintas agen.
 *
 * Filter memakai proyeksi yang sama dengan desain
 * docs/admin/masterplan_gis_sang_group_semarang — cluster, kategori,
 * ketersediaan, dan status verifikasi. Peta adalah kanvas kartografi bergaya
 * (bukan citra satelit berlisensi), jadi tidak ada pemilih Peta/Satelit.
 */
export default function AdminMasterplanWorkspace({ points, projects, categories, totals }) {
  const [query, setQuery] = useState("");
  const [project, setProject] = useState("");
  const [category, setCategory] = useState("");
  const [sale, setSale] = useState("");
  const [verification, setVerification] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [zoomIndex, setZoomIndex] = useState(0);

  const hasFilter = Boolean(query.trim() || project || category || sale || verification);
  const zoom = ZOOM_STEPS[zoomIndex];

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

  const selected = filtered.find((point) => point.id === selectedId) ?? null;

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
          <div className="relative min-h-[640px] overflow-hidden rounded-dash border border-ag-line bg-[#F7F8F9] shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
            <div
              className="absolute inset-0 origin-center transition-transform duration-300"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <MapBackdrop />

              {filtered.map((point) => {
                const saleMeta = SALE_META[point.saleStatus] ?? SALE_META.tersedia;
                const verifMeta = VERIF_META[point.verificationStatus] ?? VERIF_META.pending;
                const isSelected = point.id === selected?.id;

                return (
                  <button
                    key={point.id}
                    type="button"
                    onClick={() => setSelectedId(point.id)}
                    style={{ left: `${point.x}%`, top: `${point.y}%` }}
                    aria-label={`${point.title} — ${saleMeta.label}, ${verifMeta.label}`}
                    aria-pressed={isSelected}
                    className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -inset-1 rounded-full opacity-25 ${verifMeta.pin}`}
                    />
                    <span
                      className={`relative flex items-center justify-center rounded-full border-2 border-white text-white shadow-md transition-transform group-hover:scale-110 ${
                        saleMeta.pin
                      } ${isSelected ? "h-8 w-8" : "h-6 w-6"}`}
                    >
                      <IconBuilding size={isSelected ? 16 : 12} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -right-1.5 -top-1 h-3 w-3 rounded-full border-2 border-white"
                      style={{}}
                      data-verif={point.verificationStatus}
                    >
                      <span className={`block h-full w-full rounded-full ${verifMeta.pin}`} />
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ag-forest px-1.5 py-1 text-[10.5px] font-medium text-white shadow-md group-hover:block group-focus-visible:block"
                    >
                      {point.title}
                    </span>
                  </button>
                );
              })}

              {selected ? (
                <div
                  style={{
                    left: `${Math.min(86, Math.max(14, selected.x))}%`,
                    top: `${Math.max(6, selected.y - 2)}%`,
                  }}
                  className="absolute z-40 w-72 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-full"
                >
                  <MapPopup point={selected} onClose={() => setSelectedId(null)} />
                </div>
              ) : null}
            </div>

            <div className="absolute right-3 top-3 z-30 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setZoomIndex((index) => Math.min(ZOOM_STEPS.length - 1, index + 1))}
                disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
                aria-label="Perbesar peta"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ag-line bg-white text-ag-slate shadow-sm transition-colors hover:bg-ag-surface-low disabled:cursor-not-allowed disabled:opacity-40"
              >
                <IconPlus size={16} />
              </button>
              <button
                type="button"
                onClick={() => setZoomIndex((index) => Math.max(0, index - 1))}
                disabled={zoom <= ZOOM_STEPS[0]}
                aria-label="Perkecil peta"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-ag-line bg-white text-ag-slate shadow-sm transition-colors hover:bg-ag-surface-low disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden="true" className="text-[16px] font-bold leading-none">
                  −
                </span>
              </button>
            </div>

            <div className="absolute bottom-3 left-3 z-30 max-w-[calc(100%-1.5rem)] rounded-lg border border-ag-line bg-white/95 px-3 py-2 text-[11px] text-ag-slate shadow-sm backdrop-blur">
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
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#F7F8F9]/85 px-6 text-center">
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

function MapPopup({ point, onClose }) {
  const saleMeta = SALE_META[point.saleStatus] ?? SALE_META.tersedia;
  const verifMeta = VERIF_META[point.verificationStatus] ?? VERIF_META.pending;

  return (
    <div className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-xl">
      <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
          <IconPin size={12} />
          Unit terpilih
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail unit"
          className="flex h-6 w-6 items-center justify-center rounded-md text-ag-slate-muted transition-colors hover:bg-ag-surface-low hover:text-ag-slate"
        >
          <IconClose size={14} />
        </button>
      </div>

      <div className="p-3 pt-1">
        <div className="flex gap-2.5">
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
          {/* Antrean verifikasi berada di dashboard admin, bukan rute sendiri. */}
          <Link
            href={`/dashboard/admin?q=${encodeURIComponent(point.title)}#antrean-verifikasi`}
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ag-forest transition-colors hover:text-ag-gold-muted"
          >
            Tinjau listing
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Latar kartografi bergaya Semarang; bukan citra satelit berlisensi. */
function MapBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
      viewBox="0 0 1000 700"
    >
      <defs>
        <pattern id="admin-gis-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ECEFF1" strokeWidth="0.75" />
        </pattern>
      </defs>
      <rect width="1000" height="700" fill="url(#admin-gis-grid)" />

      <path d="M 0,0 L 1000,0 L 1000,80 Q 750,110 520,70 T 0,95 Z" fill="#E0F2FE" />
      <path d="M 0,70 Q 300,95 620,60 T 1000,75" fill="none" stroke="#BAE6FD" strokeWidth="2" />
      <text
        x="500"
        y="42"
        fill="#0284C7"
        fontSize="12"
        fontWeight="600"
        letterSpacing="4"
        textAnchor="middle"
        opacity="0.7"
      >
        LAUT JAWA • PESISIR SEMARANG UTARA
      </text>

      <path d="M 120,260 Q 220,230 320,280 T 430,390 Q 340,460 210,430 T 90,340 Z" fill="#E2EBD8" opacity="0.85" />
      <path d="M 160,290 Q 230,270 300,310 T 380,380 Q 310,430 200,410 T 130,340 Z" fill="#D8E5CF" opacity="0.9" />
      <path d="M 420,380 Q 560,350 710,420 T 780,590 Q 640,650 490,610 T 380,480 Z" fill="#E2EBD8" opacity="0.85" />
      <path d="M 480,420 Q 590,390 680,450 T 730,560 Q 610,610 490,570 T 440,480 Z" fill="#D8E5CF" opacity="0.95" />
      <path d="M 680,260 Q 820,240 930,310 T 960,490 Q 840,530 730,470 T 650,340 Z" fill="#E2EBD8" opacity="0.75" />

      <path
        d="M 0,220 Q 280,290 410,340 T 620,490 T 920,680"
        fill="none"
        stroke="#D1D5DB"
        strokeLinecap="round"
        strokeWidth="6"
      />
      <path
        d="M 0,220 Q 280,290 410,340 T 620,490 T 920,680"
        fill="none"
        stroke="#FFFFFF"
        strokeDasharray="8 6"
        strokeWidth="2.5"
      />
      <path d="M 410,340 L 590,440 L 670,550 L 710,690" fill="none" stroke="#E5E7EB" strokeWidth="4.5" />
      <path d="M 280,110 L 350,210 L 410,340" fill="none" stroke="#E5E7EB" strokeWidth="4" />
      <path d="M 120,210 L 350,210 L 680,210 L 980,240" fill="none" stroke="#E5E7EB" strokeWidth="3.5" />
      <path d="M 620,210 L 730,290 L 840,430" fill="none" stroke="#E5E7EB" strokeWidth="3" />

      <ellipse cx="350" cy="210" rx="14" ry="10" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="2" />
      <text x="350" y="235" fill="#475569" fontSize="11" fontWeight="700" textAnchor="middle">
        Simpang Lima
      </text>

      <text x="210" y="360" fill="#0D3B2E" fontSize="12" fontWeight="700" letterSpacing="1">
        CANDISARI HILLS
      </text>
      <text x="210" y="375" fill="#64748B" fontSize="9" fontWeight="500">
        Sang Dipa
      </text>
      <text x="570" y="525" fill="#0D3B2E" fontSize="12" fontWeight="700" letterSpacing="1">
        TEMBALANG
      </text>
      <text x="570" y="540" fill="#64748B" fontSize="9" fontWeight="500">
        Sang Wira
      </text>
      <text x="790" y="360" fill="#0D3B2E" fontSize="12" fontWeight="700" letterSpacing="1">
        SAMBIROTO
      </text>
      <text x="790" y="375" fill="#64748B" fontSize="9" fontWeight="500">
        Sang Naya
      </text>
    </svg>
  );
}
