"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import FavoriteButton from "@/components/site/FavoriteButton";
import { formatRupiahShort } from "@/lib/dashboard/format";
import { businessStatusMeta } from "@/lib/properties/labels";

const SangGroupMap = dynamic(() => import("@/components/gis/SangGroupMap"), {
  ssr: false,
  loading: () => <div className="flex h-full min-h-[360px] items-center justify-center bg-[#edf1ed] text-sm text-[#52635a]">Memuat peta...</div>,
});

export default function PropertyCatalogView({
  properties = [], categories = [], viewer = {}, favoriteIds = [],
  page = 1, totalPages = 1, total = 0, filters = {},
}) {
  const [selectedId, setSelectedId] = useState(null);
  const favorites = new Set(favoriteIds);
  const loginHref = `/login?next=${encodeURIComponent("/properti")}&reason=unauth`;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== "" && value != null) query.set(key, String(value));
  const pageHref = (nextPage) => {
    const next = new URLSearchParams(query);
    next.set("page", String(nextPage));
    return `/properti?${next.toString()}`;
  };

  return (
    <div className="bg-[#faf8f5] px-5 py-12 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#b39556]">Katalog properti</p>
          <h1 className="mt-2 text-3xl font-bold text-[#0d3b2e]">Temukan Hunian Anda</h1>
          <p className="mt-2 text-sm text-gray-600">Jelajahi properti terverifikasi melalui daftar dan peta lokasi.</p>
        </header>

        <form method="get" action="/properti" className="mb-7 grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-3 lg:grid-cols-6">
          <input name="q" defaultValue={filters.q ?? ""} placeholder="Cari nama / lokasi" className="rounded-md border border-gray-200 px-3 py-2 text-sm lg:col-span-2" />
          <select name="category" defaultValue={filters.category ?? ""} className="rounded-md border border-gray-200 px-3 py-2 text-sm">
            <option value="">Semua tipe</option>
            {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
          </select>
          <input name="minPrice" type="number" min="1" defaultValue={filters.minPrice ?? ""} placeholder="Harga minimum" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <input name="maxPrice" type="number" min="1" defaultValue={filters.maxPrice ?? ""} placeholder="Harga maksimum" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <input name="minLand" type="number" min="1" defaultValue={filters.minLand ?? ""} placeholder="LT min (m²)" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <input name="maxLand" type="number" min="1" defaultValue={filters.maxLand ?? ""} placeholder="LT maks (m²)" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <input name="minBuilding" type="number" min="1" defaultValue={filters.minBuilding ?? ""} placeholder="LB min (m²)" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <input name="maxBuilding" type="number" min="1" defaultValue={filters.maxBuilding ?? ""} placeholder="LB maks (m²)" className="rounded-md border border-gray-200 px-3 py-2 text-sm" />
          <select name="status" defaultValue={filters.status ?? ""} className="rounded-md border border-gray-200 px-3 py-2 text-sm">
            <option value="">Semua status</option><option value="tersedia">Tersedia</option><option value="dipesan">Dipesan</option><option value="terjual">Terjual</option>
          </select>
          <input type="hidden" name="page" value="1" />
          <div className="flex gap-2 md:col-span-3 lg:col-span-6">
            <button className="rounded-md bg-[#0d3b2e] px-5 py-2 text-xs font-bold uppercase tracking-wide text-white">Terapkan Filter</button>
            <Link href="/properti" className="rounded-md border border-gray-300 px-5 py-2 text-xs font-bold uppercase tracking-wide text-gray-600 no-underline">Reset</Link>
          </div>
        </form>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-gray-600"><strong className="text-[#0d3b2e]">{total}</strong> properti ditemukan</p>
          <p className="text-xs text-gray-500">Daftar dan marker menggunakan hasil filter yang sama</p>
        </div>

        <div className="mb-8 overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="h-[380px] sm:h-[460px]"><SangGroupMap properties={properties} selectedId={selectedId ?? "all"} onSelect={setSelectedId} /></div>
        </div>

        {properties.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <h2 className="font-semibold text-[#0d3b2e]">Properti tidak ditemukan</h2>
            <p className="mt-2 text-sm text-gray-500">Coba ubah kata kunci atau rentang filter Anda.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => {
              const status = businessStatusMeta(property.businessStatus);
              const image = property.images?.find((item) => item.isPrimary) ?? property.images?.[0];
              return (
                <article key={property.id} className={`overflow-hidden rounded-xl border bg-white shadow-sm ${selectedId === property.id ? "border-[#c5a059] ring-2 ring-[#c5a059]/30" : "border-gray-200"}`}>
                  <div className="relative h-48 bg-[#edf1ed]">
                    {image?.url ? <img src={image.url} alt={image.altText || property.title} className="h-full w-full object-cover" loading="lazy" /> : <div className="flex h-full items-center justify-center text-xs text-gray-400">Foto belum tersedia</div>}
                    <span className="absolute left-3 top-3 rounded bg-[#0d3b2e] px-2.5 py-1 text-[10px] font-semibold text-white">{status.label}</span>
                    <FavoriteButton propertyId={property.id} initialFavorite={favorites.has(property.id)} isAuthenticated={Boolean(viewer.isAuthenticated)} isBuyer={Boolean(viewer.isBuyer)} isActive={viewer.isActive !== false} accountStatus={viewer.status ?? null} loginHref={loginHref} compact className="absolute bottom-3 right-3" />
                  </div>
                  <div className="p-5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#b39556]">{property.project?.name}</p>
                    <h2 className="mt-1 text-lg font-bold text-[#0d3b2e]">{property.title}</h2>
                    <p className="mt-2 line-clamp-2 text-xs text-gray-500">{property.address}</p>
                    <p className="mt-3 text-base font-bold text-[#0d3b2e]">{formatRupiahShort(property.price)}</p>
                    <p className="mt-1 text-xs text-gray-500">LT {property.landArea} m² · LB {property.buildingArea} m² · {property.bedrooms} KT</p>
                    <div className="mt-4 flex gap-2">
                      <Link href={`/properti/${property.slug}`} className="flex-1 rounded-md bg-[#0d3b2e] px-3 py-2 text-center text-xs font-bold text-white no-underline">Lihat Detail</Link>
                      <button type="button" onClick={() => setSelectedId(property.id)} className="rounded-md border border-[#0d3b2e] px-3 py-2 text-xs font-semibold text-[#0d3b2e]">Lihat Peta</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {totalPages > 1 ? <nav aria-label="Pagination katalog" className="mt-8 flex items-center justify-center gap-3">
          {page > 1 ? <Link href={pageHref(page - 1)} className="rounded border border-gray-300 bg-white px-4 py-2 text-sm no-underline">Sebelumnya</Link> : null}
          <span className="text-sm text-gray-600">Halaman {page} dari {totalPages}</span>
          {page < totalPages ? <Link href={pageHref(page + 1)} className="rounded border border-gray-300 bg-white px-4 py-2 text-sm no-underline">Berikutnya</Link> : null}
        </nav> : null}
      </div>
    </div>
  );
}
