"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import ActionButton from "@/components/dashboard/ActionButton";
import InfoNotice from "@/components/dashboard/InfoNotice";
import PageHeader from "@/components/dashboard/PageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconBuilding,
  IconClose,
  IconPlus,
  IconSearch,
  IconSliders,
} from "@/components/dashboard/icons";
import { formatRupiah } from "@/lib/dashboard/format";
import { SALE_STATUS } from "@/lib/dashboard/status-labels";

const PIN_TONE = {
  AVAILABLE: "bg-ag-available",
  BOOKED: "bg-ag-booked",
  SOLD: "bg-slate-500",
};

const DOT_TONE = {
  AVAILABLE: "bg-ag-available",
  BOOKED: "bg-ag-booked",
  SOLD: "bg-slate-500",
};

/** Zoom peta dalam persen; pin ikut membesar di sekitar pusat peta. */
const ZOOM_STEPS = [100, 125, 150, 175];

/**
 * Halaman Masterplan GIS agen.
 *
 * Susunan mengikuti docs/agen/masterplan_gis_sang_group_semarang: filter di
 * atas, peta sebaran unit di kiri, dan daftar unit di kanan. Peta adalah
 * kanvas kartografi bergaya (bukan citra satelit berlisensi), jadi pemilih
 * "Peta/Satelit" dan tombol berbagi tidak disediakan — tidak dibuat tombol
 * yang tidak melakukan apa pun.
 *
 * Data unit berasal dari listing agen yang login; titik tanpa koordinat asli
 * ditandai "posisi perkiraan" agar tidak menyesatkan.
 */
export default function MasterplanWorkspace({
  points,
  clusters,
  priceBands,
  totals,
  zones,
}) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [cluster, setCluster] = useState("");
  const [priceBand, setPriceBand] = useState("");
  const [sale, setSale] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [zoomIndex, setZoomIndex] = useState(0);

  const hasFilter = Boolean(query.trim() || cluster || priceBand || sale);
  const zoom = ZOOM_STEPS[zoomIndex];

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();

    return points.filter((point) => {
      if (cluster && point.cluster !== cluster) return false;
      if (sale && point.saleStatus !== sale) return false;
      if (priceBand && point.priceBand !== priceBand) return false;
      if (!keyword) return true;

      return [point.title, point.unit, point.cluster, point.area, point.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(keyword));
    });
  }, [points, query, cluster, sale, priceBand]);

  const selected = filtered.find((point) => point.id === selectedId) ?? null;

  function resetFilters() {
    setQuery("");
    setCluster("");
    setPriceBand("");
    setSale("");
  }

  function shareLocation() {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.push("Tautan masterplan disalin.", "success"))
        .catch(() => toast.push(`Salin tautan: ${url}`, "info"));
      return;
    }
    toast.push(`Salin tautan: ${url}`, "info");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={["Portal Agen", "Intelligence & GIS"]}
        title="Masterplan GIS"
        description="Sebaran properti Anda di peta Semarang beserta status ketersediaan dan pengajuan aktif."
        Anthropic={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-ag-slate">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ag-available" />
              {totals.total} unit terplot
            </span>
            <span aria-hidden="true" className="text-ag-slate-muted">
              |
            </span>
            <span>Zona: {zones || "Belum ada unit terplot"}</span>
          </span>
        }
        actions={
          <ActionButton type="button" variant="outline" onClick={shareLocation}>
            Bagikan Tautan
          </ActionButton>
        }
      />

      {totals.approximate > 0 ? (
        <InfoNotice tone="info" title="Sebagian unit belum punya titik peta">
          {totals.approximate} dari {totals.total} unit belum memiliki koordinat
          latitude/longitude, jadi pinnya ditempatkan di sekitar cluster dengan
          tanda “posisi perkiraan”. Lengkapi koordinat di form ubah listing agar
          peta menampilkan lokasi sebenarnya.
        </InfoNotice>
      ) : null}

      <div className="flex flex-col gap-3 rounded-dash border border-ag-line bg-white p-3.5 shadow-[0_1px_4px_rgba(0,0,0,0.03)] md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <IconSearch
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ag-slate-secondary"
          />
          <label htmlFor="gis-search" className="sr-only">
            Cari nama unit, alamat, atau kode kavling
          </label>
          <input
            id="gis-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama unit, cluster, atau lokasi..."
            className="h-9 w-full rounded-lg border border-transparent bg-ag-ivory-surface pl-9 pr-3 text-[12.5px] text-ag-slate placeholder:text-ag-slate-muted focus:border-ag-gold-base focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <select
            aria-label="Filter cluster"
            value={cluster}
            onChange={(event) => setCluster(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua cluster</option>
            {clusters.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter harga"
            value={priceBand}
            onChange={(event) => setPriceBand(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            {priceBands.map((band) => (
              <option key={band.value || "all"} value={band.value}>
                {band.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter status ketersediaan"
            value={sale}
            onChange={(event) => setSale(event.target.value)}
            className="h-9 min-w-0 cursor-pointer rounded-lg border border-ag-line bg-white px-2.5 text-[12px] font-medium text-ag-slate focus:border-ag-gold-base focus:outline-none"
          >
            <option value="">Semua status</option>
            <option value="AVAILABLE">Tersedia</option>
            <option value="BOOKED">Dipesan</option>
            <option value="SOLD">Terjual</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilter}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-ag-line px-2.5 text-[12px] font-medium text-ag-slate-secondary transition-colors hover:bg-ag-surface-low hover:text-ag-slate disabled:cursor-not-allowed disabled:opacity-40"
          >
            <IconSliders size={15} />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <GisMap
            points={filtered}
            selected={selected}
            zoom={zoom}
            onZoomIn={() => setZoomIndex((index) => Math.min(ZOOM_STEPS.length - 1, index + 1))}
            onZoomOut={() => setZoomIndex((index) => Math.max(0, index - 1))}
            onSelect={setSelectedId}
            onClose={() => setSelectedId(null)}
            totals={totals}
            hasFilter={hasFilter}
            onReset={resetFilters}
          />
        </section>

        <section className="lg:col-span-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between rounded-dash border border-ag-line bg-white px-4 py-3 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
              <p className="text-[12.5px] text-ag-slate-secondary">
                <span className="text-[15px] font-bold text-ag-slate">{filtered.length}</span>{" "}
                properti ditemukan
              </p>
              <Link
                href="/dashboard/penjual/properti"
                className="text-[11.5px] font-semibold text-ag-forest hover:underline"
              >
                Kelola listing
              </Link>
            </div>

            <div className="flex max-h-[560px] flex-col gap-2.5 overflow-y-auto pr-0.5">
              {filtered.length === 0 ? (
                <div className="rounded-dash border border-ag-line bg-white px-4 py-10 text-center shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
                  <p className="text-[13px] font-semibold text-ag-slate">
                    Tidak ada properti yang sesuai filter
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-[12px] leading-relaxed text-ag-slate-secondary">
                    Coba ubah kata kunci, cluster, atau status ketersediaan.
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
              ) : (
                filtered.map((point) => (
                  <MapPointCard
                    key={point.id}
                    point={point}
                    active={point.id === selectedId}
                    onSelect={() => setSelectedId(point.id)}
                  />
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Kartu unit di kolom kanan; memilih kartu memilih pin yang sama di peta. */
function MapPointCard({ point, active, onSelect }) {
  const status = SALE_STATUS[point.saleStatus] ?? SALE_STATUS.AVAILABLE;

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
        <MapPointThumb point={point} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[12.5px] font-bold leading-snug text-ag-slate">
              {point.title}
            </p>
            <StatusBadge label={status.label} tone={status.tone} className="shrink-0" />
          </div>
          <p className="mt-0.5 truncate text-[11.5px] text-ag-slate-secondary">
            {point.cluster} • {point.area}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
            <span className="text-[12.5px] font-bold text-ag-slate">
              {formatRupiah(point.price)}
            </span>
            {point.activeInquiries > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10.5px] font-semibold text-blue-700">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                {point.activeInquiries} pengajuan
              </span>
            ) : (
              <span className="text-[10.5px] text-ag-slate-muted">Belum ada pengajuan</span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}

function MapPointThumb({ point }) {
  if (point.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={point.imageUrl}
        alt=""
        className={`h-[68px] w-[68px] shrink-0 rounded-lg border border-ag-line object-cover ${
          point.saleStatus === "SOLD" ? "grayscale" : ""
        }`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-lg border border-ag-line bg-ag-surface-low ${
        point.saleStatus === "SOLD" ? "text-ag-slate-muted" : "text-ag-forest"
      }`}
    >
      <IconBuilding size={24} />
    </span>
  );
}

/**
 * Kanvas peta. Latar kartografi bergaya (grid, jalan, kawasan hijau) dengan
 * pin HTML yang posisinya dihitung dari koordinat listing.
 */
function GisMap({
  points,
  selected,
  zoom,
  onZoomIn,
  onZoomOut,
  onSelect,
  onClose,
  totals,
  hasFilter,
  onReset,
}) {
  return (
    <div className="relative min-h-[640px] overflow-hidden rounded-dash border border-ag-line bg-[#F7F8F9] shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div
        className="absolute inset-0 origin-center transition-transform duration-300"
        style={{ transform: `scale(${zoom / 100})` }}
      >
        <MapBackdrop />

        {points.map((point) => {
          const isSelected = point.id === selected?.id;
          return (
            <button
              key={point.id}
              type="button"
              onClick={() => onSelect(point.id)}
              style={{ left: `${point.x}%`, top: `${point.y}%` }}
              aria-label={`${point.title} (${SALE_STATUS[point.saleStatus]?.label ?? "Unit"})`}
              aria-pressed={isSelected}
              className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
            >
              {point.activeInquiries > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -inset-1.5 rounded-full bg-blue-500/20"
                />
              ) : null}
              {isSelected ? (
                <span
                  aria-hidden="true"
                  className={`absolute -inset-2.5 rounded-full opacity-25 ${
                    PIN_TONE[point.saleStatus] ?? PIN_TONE.AVAILABLE
                  }`}
                />
              ) : null}
              <span
                className={`relative flex items-center justify-center rounded-full text-white shadow-md transition-transform ${
                  PIN_TONE[point.saleStatus] ?? PIN_TONE.AVAILABLE
                } ${isSelected ? "h-8 w-8" : "h-6 w-6"} group-hover:scale-110`}
              >
                <IconBuilding size={isSelected ? 16 : 13} />
              </span>
              {point.activeInquiries > 0 ? (
                <span
                  aria-hidden="true"
                  className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white shadow"
                >
                  {point.activeInquiries}
                </span>
              ) : null}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ag-forest px-1.5 py-1 text-[10.5px] font-medium text-white shadow-md group-hover:block group-focus-visible:block"
              >
                {point.title}
              </span>
            </button>
          );
        })}

        {selected ? (
          <div
            style={{
              left: `${Math.min(88, Math.max(12, selected.x))}%`,
              top: `${Math.max(6, selected.y - 2)}%`,
            }}
            className="absolute z-40 w-72 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-full"
          >
            <MapPopup point={selected} onClose={onClose} />
          </div>
        ) : null}
      </div>

      {/* Kontrol zoom — di luar transform supaya ukurannya tetap. */}
      <div className="absolute right-3 top-3 z-30 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
          aria-label="Perbesar peta"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-ag-line bg-white text-ag-slate shadow-sm transition-colors hover:bg-ag-surface-low disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconPlus size={16} />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= ZOOM_STEPS[0]}
          aria-label="Perkecil peta"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-ag-line bg-white text-ag-slate shadow-sm transition-colors hover:bg-ag-surface-low disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span aria-hidden="true" className="text-[16px] font-bold leading-none">
            −
          </span>
        </button>
      </div>

      {/* Legenda */}
      <div className="absolute bottom-3 left-3 z-30 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-ag-line bg-white/95 px-3 py-2 text-[11px] text-ag-slate shadow-sm backdrop-blur">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT_TONE.AVAILABLE}`} />
          Tersedia ({totals.available})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT_TONE.BOOKED}`} />
          Dipesan ({totals.booked})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT_TONE.SOLD}`} />
          Terjual ({totals.sold})
        </span>
        <span className="inline-flex items-center gap-1.5 border-l border-ag-line pl-3 text-ag-slate-secondary">
          <span aria-hidden="true" className="h-3 w-3 rounded-full border border-blue-400 bg-blue-50" />
          Pengajuan aktif
        </span>
      </div>

      {points.length === 0 ? (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#F7F8F9]/85 px-6 text-center">
          <p className="text-[14px] font-semibold text-ag-slate">
            {hasFilter ? "Tidak ada unit yang sesuai filter" : "Belum ada unit terplot"}
          </p>
          <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ag-slate-secondary">
            {hasFilter
              ? "Coba ubah kata kunci, cluster, atau status ketersediaan."
              : "Tambahkan listing properti agar unit muncul di peta masterplan."}
          </p>
          {hasFilter ? (
            <button
              type="button"
              onClick={onReset}
              className="mt-3 rounded-lg bg-ag-forest px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-ag-forest-medium"
            >
              Reset filter
            </button>
          ) : (
            <Link
              href="/dashboard/penjual/properti/baru"
              className="mt-3 rounded-lg bg-ag-forest px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-ag-forest-medium"
            >
              + Tambah listing
            </Link>
          )}
        </div>
      ) : null}
    </div>
  );
}

function MapPopup({ point, onClose }) {
  const status = SALE_STATUS[point.saleStatus] ?? SALE_STATUS.AVAILABLE;

  return (
    <div className="overflow-hidden rounded-dash border border-ag-line bg-white shadow-xl">
      <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${DOT_TONE[point.saleStatus] ?? DOT_TONE.AVAILABLE}`}
          />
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
          <MapPointThumb point={point} />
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

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-ag-surface-low px-2 py-1.5">
          <StatusBadge label={status.label} tone={status.tone} />
          <span
            className={
              point.activeInquiries > 0
                ? "rounded-md bg-blue-50 px-2 py-0.5 text-[10.5px] font-semibold text-blue-700"
                : "text-[10.5px] text-ag-slate-muted"
            }
          >
            {point.activeInquiries > 0
              ? `Pengajuan: ${point.activeInquiries} aktif`
              : "Belum ada pengajuan"}
          </span>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 pt-1">
          <Link
            href={`/dashboard/penjual/properti/${point.id}/ubah`}
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-ag-forest transition-colors hover:text-ag-gold-muted"
          >
            Lihat detail
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href={`/dashboard/penjual/pengajuan?q=${encodeURIComponent(point.title)}`}
            className="text-[11.5px] font-semibold text-blue-700 transition-colors hover:text-blue-900"
          >
            Lihat pengajuan →
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Latar kartografi bergaya Semarang: garis pantai utara, kawasan hijau per
 * cluster, dan jalan arteri. Sengaja bukan citra satelit — hanya ilustrasi
 * posisi relatif, dengan label cluster asli.
 */
function MapBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
      viewBox="0 0 1000 700"
    >
      <defs>
        <pattern id="gis-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ECEFF1" strokeWidth="0.75" />
        </pattern>
      </defs>
      <rect width="1000" height="700" fill="url(#gis-grid)" />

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
        Sang Dipa • Elevasi +180 mdpl
      </text>
      <text x="570" y="525" fill="#0D3B2E" fontSize="12" fontWeight="700" letterSpacing="1">
        TEMBALANG
      </text>
      <text x="570" y="540" fill="#64748B" fontSize="9" fontWeight="500">
        Sang Wira • Undip Academic Precinct
      </text>
      <text x="790" y="360" fill="#0D3B2E" fontSize="12" fontWeight="700" letterSpacing="1">
        SAMBIROTO
      </text>
      <text x="790" y="375" fill="#64748B" fontSize="9" fontWeight="500">
        Sang Naya • Koridor Timur
      </text>
    </svg>
  );
}
