import "server-only";

import { listAdminProperties } from "@/lib/services/properties";

/**
 * Data halaman Masterplan GIS admin.
 *
 * Berbeda dari versi agen yang hanya menampilkan listing milik sendiri,
 * halaman admin memuat SEMUA listing lintas agen (`listAdminProperties`),
 * termasuk yang menunggu verifikasi dan yang ditolak, supaya admin bisa
 * melihat sebaran kawasan secara keseluruhan (SRS-F-ADM-05, FR-42).
 *
 * Listing tanpa koordinat diletakkan deterministik di sekitar pusat cluster
 * dan ditandai `approximate` agar peta tetap jujur.
 */

/** Titik pusat per cluster SANG Group (Semarang). */
const CLUSTER_CENTERS = {
  "Sang Dipa": { lat: -7.0505, lng: 110.4181, area: "Candisari Hills" },
  "Sang Wira": { lat: -7.0523, lng: 110.4384, area: "Tembalang" },
  "Sang Naya": { lat: -7.0436, lng: 110.4489, area: "Sambiroto" },
};

const FALLBACK_CENTER = { lat: -7.0481, lng: 110.4332, area: "Semarang" };

/** Sebaran deterministik (bunga matahari) agar pin tidak menumpuk. */
function approximatePoint(center, seed) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) | 0;
  }

  const golden = Math.PI * (3 - Math.sqrt(5));
  const order = Math.abs(hash) % 97;
  const radius = 0.0013 * Math.sqrt(order / 97);

  return {
    lat: center.lat + Math.sin(order * golden) * radius,
    lng: center.lng + Math.cos(order * golden) * radius * 1.6,
  };
}

/**
 * Nama kategori aman dari dua bentuk: objek relasi (`{ id, name, slug }`) dari
 * `serializePublicProperty`, atau string yang sudah jadi.
 */
function categoryName(category) {
  if (!category) return "—";
  if (typeof category === "string") return category;
  return category.name ?? "—";
}

function centerOf(cluster) {
  return CLUSTER_CENTERS[cluster] ?? { ...FALLBACK_CENTER, area: cluster || "Semarang" };
}

function resolvePoint(property, index) {
  if (Number.isFinite(property.latitude) && Number.isFinite(property.longitude)) {
    return { lat: property.latitude, lng: property.longitude, approximate: false };
  }
  return {
    ...approximatePoint(centerOf(property.cluster), property.id ?? `unit-${index}`),
    approximate: true,
  };
}

export async function getAdminMasterplan() {
  const { items } = await listAdminProperties({ page: 1, pageSize: 1000 });

  const plotted = items.map((property, index) => ({ property, index }));
  const coordinates = plotted.map(({ property, index }) => resolvePoint(property, index));

  const lats = coordinates.map((point) => point.lat);
  const lngs = coordinates.map((point) => point.lng);
  const padLat = 0.004;
  const padLng = 0.004;
  const maxLat = Math.max(...lats) + padLat;
  const minLat = Math.min(...lats) - padLat;
  const minLng = Math.min(...lngs) - padLng;
  const spanLat = maxLat - minLat;
  const spanLng = Math.max(...lngs) + padLng - minLng;

  const points = plotted.map(({ property, index }) => {
    const point = coordinates[index];
    const center = centerOf(property.cluster);
    const x = ((point.lng - minLng) / Math.max(spanLng, 1e-6)) * 100;
    const y = ((maxLat - point.lat) / Math.max(spanLat, 1e-6)) * 100;

    return {
      id: property.id,
      title: property.title,
      unit: property.unit ?? "",
      cluster: property.cluster,
      area: center.area,
      city: property.city || center.area,
      agent: property.owner?.fullName ?? "—",
      // `serializePublicProperty` mengoper objek relasi utuh
      // (`{ id, name, slug }`), bukan string — jangan pakai `.name` di sini.
      category: categoryName(property.category),
      saleStatus: property.businessStatus,
      verificationStatus: property.verificationStatus,
      price: property.price,
      bedrooms: property.bedrooms ?? 0,
      bathrooms: property.bathrooms ?? 0,
      landArea: property.landArea ?? null,
      buildingArea: property.buildingArea ?? null,
      imageUrl: property.primaryImageUrl ?? property.primaryPhotoUrl ?? null,
      approximate: point.approximate,
      x: Math.min(92, Math.max(8, x)),
      y: Math.min(90, Math.max(10, y)),
    };
  });

  const counts = (key, value) => points.filter((point) => point[key] === value).length;

  return {
    points,
    projects: Array.from(
      new Set(points.map((point) => point.cluster).filter((name) => name && name !== "—")),
    ).sort((a, b) => a.localeCompare(b, "id")),
    // Diambil dari `points` supaya selalu berupa string dan konsisten dengan
    // nilai yang dipakai filter kategori (`point.category`).
    categories: Array.from(
      new Set(points.map((point) => point.category).filter((name) => name && name !== "—")),
    ).sort((a, b) => a.localeCompare(b, "id")),
    totals: {
      total: points.length,
      available: counts("saleStatus", "tersedia"),
      booked: counts("saleStatus", "dipesan"),
      sold: counts("saleStatus", "terjual"),
      approved: counts("verificationStatus", "approved"),
      pending: counts("verificationStatus", "pending"),
      rejected: counts("verificationStatus", "rejected"),
      hidden: counts("verificationStatus", "hidden"),
      approximate: points.filter((point) => point.approximate).length,
    },
  };
}
