"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import MasterplanMap from "@/components/gis/MasterplanMap";
import ActionButton from "@/components/dashboard/ActionButton";
import InfoNotice from "@/components/dashboard/InfoNotice";
import PageHeader from "@/components/dashboard/PageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { useToast } from "@/components/dashboard/Toast";
import {
  IconBuilding,
  IconSearch,
  IconSliders,
} from "@/components/dashboard/icons";
import { formatRupiah } from "@/lib/dashboard/format";
import { SALE_STATUS } from "@/lib/dashboard/status-labels";

const PIN_HEX = {
  AVAILABLE: "#10b981",
  BOOKED: "#f59e0b",
  SOLD: "#64748b",
};

const DOT_TONE = {
  AVAILABLE: "bg-ag-available",
  BOOKED: "bg-ag-booked",
  SOLD: "bg-slate-500",
};

/**
 * Halaman Masterplan GIS agen.
 *
 * Susunan mengikuti docs/agen/masterplan_gis_sang_group_semarang: filter di
 * atas, peta sebaran unit di kiri, dan daftar unit di kanan. Peta memakai
 * Leaflet dengan ubin OpenStreetMap, sehingga bisa digeser dan diperbesar
 * langsung.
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

  const hasFilter = Boolean(query.trim() || cluster || priceBand || sale);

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
          <div className="relative overflow-hidden rounded-dash border border-ag-line bg-[#F7F8F9] shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
            <MasterplanMap
              points={filtered}
              selectedId={selectedId}
              onSelect={setSelectedId}
              pinColor={(point) => PIN_HEX[point.saleStatus] ?? PIN_HEX.AVAILABLE}
              ringColor={(point) => PIN_HEX[point.saleStatus] ?? PIN_HEX.AVAILABLE}
              renderPopup={(point) => <MapPopup point={point} />}
            />

            <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-ag-line bg-white/95 px-3 py-2 text-[11px] text-ag-slate shadow-sm backdrop-blur">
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

            {filtered.length === 0 ? (
              <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center bg-[#F7F8F9]/85 px-6 text-center">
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
                    onClick={resetFilters}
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

function MapPopup({ point }) {
  const status = SALE_STATUS[point.saleStatus] ?? SALE_STATUS.AVAILABLE;

  return (
    <div className="w-[250px]">
      <div className="flex items-start gap-2.5">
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

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-ag-line/70 pt-2">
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
  );
}
