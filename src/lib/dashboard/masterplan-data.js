import "server-only";

import { getAgentDashboard } from "@/lib/dashboard/agent-data";

/**
 * Data halaman Masterplan GIS agen.
 *
 * Daftar unit dan jumlah pengajuan berasal dari listing milik agen yang
 * sedang login (`getAgentDashboard`). Koordinat asli listing dipakai bila ada;
 * listing lama yang belum punya latitude/longitude diletakkan deterministik di
 * sekitar pusat cluster-nya supaya tetap bisa dilihat di peta tahap pengerjaan
 * frontend, dengan penanda `approximate: true` dan peringatan di UI.
 */

/** Titik pusat per cluster SANG Group (Semarang). */
const CLUSTER_CENTERS = {
  "Sang Dipa": { lat: -7.0505, lng: 110.4181, area: "Candisari Hills" },
  "Sang Wira": { lat: -7.0523, lng: 110.4384, area: "Tembalang" },
  "Sang Naya": { lat: -7.0436, lng: 110.4489, area: "Sambiroto" },
};


const PRICE_BANDS = [
  { value: "", label: "Semua harga" },
  { value: "under-2m", label: "< Rp 2 Miliar" },
  { value: "2-3m", label: "Rp 2 - 3 Miliar" },
  { value: "above-3m", label: "> Rp 3 Miliar" },
];

/**
 * Sebaran titik deterministik di sekitar pusat cluster. Diturunkan dari id
 * listing supaya posisi tidak berubah setiap render (server dan browser sama).
 */
function approximatePoint(center, seed) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) | 0;
  }

  // Bunga matahari: sebaran titik paling merata di dalam lingkaran — varian
  // sudut acak murni cenderung menggumpal dan membuat pin saling menimpa.
  const golden = Math.PI * (3 - Math.sqrt(5));
  const order = Math.abs(hash) % 97;
  const radius = 0.0011 * Math.sqrt(order / 97);

  return {
    lat: center.lat + Math.sin(order * golden) * radius,
    lng: center.lng + Math.cos(order * golden) * radius * 1.6,
  };
}

/** Cluster yang belum dikenal tetap mendapat area yang wajar, bukan "Semarang". */
function centerOf(cluster) {
  return (
    CLUSTER_CENTERS[cluster] ?? {
      lat: -7.0481,
      lng: 110.4332,
      area: cluster || "Semarang",
    }
  );
}

export function priceBandOf(price) {
  if (price < 2_000_000_000) return "under-2m";
  if (price <= 3_000_000_000) return "2-3m";
  return "above-3m";
}

/** Bentuk satu listing menjadi titik peta. */
function toMapPoint(property, index, bounds) {
  const center = centerOf(property.cluster);
  const hasCoordinate =
    Number.isFinite(property.latitude) && Number.isFinite(property.longitude);

  const point = hasCoordinate
    ? { lat: property.latitude, lng: property.longitude }
    : approximatePoint(center, property.id ?? `unit-${index}`);

  // Proyeksi linear ke persen peta; bounds dihitung dari titik yang ada.
  const x = ((point.lng - bounds.minLng) / Math.max(bounds.spanLng, 1e-6)) * 100;
  const y = ((bounds.maxLat - point.lat) / Math.max(bounds.spanLat, 1e-6)) * 100;

  return {
    id: property.id,
    title: property.title,
    unit: property.unit ?? "",
    cluster: property.cluster,
    area: center.area,
    city: property.city || center.area,
    saleStatus: property.saleStatus,
    listingStatus: property.listingStatus,
    price: property.price,
    activeInquiries: property.activeInquiries ?? 0,
    imageUrl: property.primaryPhotoUrl ?? null,
    latitude: point.lat,
    longitude: point.lng,
    approximate: !hasCoordinate,
    priceBand: priceBandOf(property.price),
    // Ditahan dalam 8–92% / 10–90% agar pin tidak menempel di tepi peta.
    x: Math.min(92, Math.max(8, x)),
    y: Math.min(90, Math.max(10, y)),
  };
}

/** Satu titik per listing: koordinat asli bila ada, selain itu perkiraan. */
function resolvePoint(property, index) {
  const hasCoordinate =
    Number.isFinite(property.latitude) && Number.isFinite(property.longitude);

  if (hasCoordinate) return { lat: property.latitude, lng: property.longitude };
  return approximatePoint(centerOf(property.cluster), property.id ?? `unit-${index}`);
}

export async function getAgentMasterplan() {
  const { properties } = await getAgentDashboard();

  const visible = properties.filter((property) => property.listingStatus !== "DRAFT");
  const plotted = visible.map((property, index) => ({ property, index }));

  // Bounds dihitung dari titik yang benar-benar ada. `Math.max(...[], fallback)`
  // tetap aman untuk agen yang belum punya listing.
  const coordinates = plotted.map(({ property, index }) => resolvePoint(property, index));
  const lats = coordinates.map((point) => point.lat);
  const lngs = coordinates.map((point) => point.lng);
  const padLat = 0.004;
  const padLng = 0.004;
  const bounds = {
    maxLat: Math.max(...lats) + padLat,
    minLat: Math.min(...lats) - padLat,
    minLng: Math.min(...lngs) - padLng,
  };
  bounds.spanLat = bounds.maxLat - bounds.minLat;
  bounds.spanLng = Math.max(...lngs) + padLng - bounds.minLng;

  const points = plotted.map(({ property, index }) =>
    toMapPoint(property, index, bounds),
  );

  const clusters = Array.from(
    new Set(visible.map((property) => property.cluster).filter(Boolean)),
  ).sort();

  const totals = {
    total: points.length,
    available: points.filter((point) => point.saleStatus === "AVAILABLE").length,
    booked: points.filter((point) => point.saleStatus === "BOOKED").length,
    sold: points.filter((point) => point.saleStatus === "SOLD").length,
    withInquiry: points.filter((point) => point.activeInquiries > 0).length,
    approximate: points.filter((point) => point.approximate).length,
  };

  return {
    points,
    clusters,
    priceBands: PRICE_BANDS,
    totals,
    zones: clusters.map((cluster) => centerOf(cluster).area).join(" & "),
  };
}
