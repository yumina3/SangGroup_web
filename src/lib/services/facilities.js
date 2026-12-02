import "server-only";

import { getDb, isDatabaseConfigured } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { slugify } from "@/lib/slug";

/**
 * Butir halaman fasilitas.
 *
 * Satu tabel menampung delapan blok fasilitas (`kind = "facility"`) dan empat
 * kartu klub olahraga (`kind = "sport"`). Halaman /fasilitas hanya membaca
 * butir aktif; penulisan dilakukan dari server action admin.
 */

/** URL publik gambar: URL luar dipakai apa adanya, path dibaca Storage. */
function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;

  const bucket =
    process.env.NEXT_PUBLIC_SUPABASE_FACILITY_BUCKET ||
    process.env.SUPABASE_STORAGE_BUCKET ||
    "property_images";
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path.replace(/^\/+/, "")}`;
}

/**
 * Bentuk data yang dipakai halaman publik.
 * `index` diturunkan dari posisi fasilitas agar penomoran tetap 01..08 dan
 * section tetap berselang-seling saat admin menambah/menghapus butir.
 */
function serializeItem(item, position) {
  return {
    id: item.id,
    kind: item.kind,
    slug: item.slug,
    index:
      item.kind === "facility" && position
        ? String(position).padStart(2, "0")
        : "",
    category: item.category,
    title: item.title,
    body: item.body,
    badge: item.badge,
    tag: item.badge,
    imagePath: item.imagePath,
    image: imageUrl(item.imagePath) ?? "",
    alt: item.imageAlt || item.title,
    imageAlt: item.imageAlt,
    tone: item.tone,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
    createdAt: item.createdAt.toISOString(),
  };
}

/** Butir aktif untuk halaman /fasilitas. Gagal DB dikembalikan sebagai status. */
export async function listPublicFacilities() {
  if (!isDatabaseConfigured()) {
    return { ok: false, code: "db_not_configured" };
  }

  try {
    const rows = await getDb().facilityItem.findMany({
      where: { isActive: true },
      orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
    });

    let facilityPosition = 0;
    const facilities = [];
    const sports = [];

    for (const row of rows) {
      if (row.kind === "sport") {
        sports.push(serializeItem(row));
      } else {
        facilityPosition += 1;
        facilities.push(serializeItem(row, facilityPosition));
      }
    }

    return { ok: true, facilities, sports };
  } catch {
    return { ok: false, code: "db_unavailable" };
  }
}

/** Semua butir untuk pengelolaan admin, termasuk yang nonaktif. */
export async function listAdminFacilityItems() {
  const rows = await getDb().facilityItem.findMany({
    orderBy: [{ kind: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
  });

  let facilityPosition = 0;
  return rows.map((row) => {
    if (row.kind !== "sport") facilityPosition += 1;
    return serializeItem(row, row.kind === "sport" ? 0 : facilityPosition);
  });
}

function conflictError(field, message) {
  return new AppError(ERROR_CODES.CONFLICT, message, {
    status: 409,
    fieldErrors: { [field]: message },
  });
}

/** Path gambar fasilitas boleh sama antar butir, jadi cukup slug unik. */
function uniqueSlug(input, fallbackTitle) {
  return input.slug || slugify(input.title || fallbackTitle, "fasilitas");
}

export async function createFacilityItem(input) {
  try {
    const created = await getDb().facilityItem.create({
      data: {
        kind: input.kind,
        slug: uniqueSlug(input, "fasilitas"),
        category: input.category ?? "",
        title: input.title,
        body: input.body,
        badge: input.badge ?? "",
        imagePath: input.imagePath,
        imageAlt: input.imageAlt ?? "",
        tone: input.tone ?? "cream",
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
    });
    return serializeItem(created);
  } catch (error) {
    if (error?.code === "P2002") {
      throw conflictError(
        "slug",
        "Slug ini sudah dipakai butir fasilitas lain. Gunakan slug berbeda.",
      );
    }
    throw error;
  }
}

export async function updateFacilityItem(itemId, input) {
  const db = getDb();
  const existing = await db.facilityItem.findUnique({
    where: { id: itemId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Butir fasilitas tidak ditemukan.", {
      status: 404,
    });
  }

  try {
    const updated = await db.facilityItem.update({
      where: { id: itemId },
      data: {
        ...(input.kind !== undefined ? { kind: input.kind } : {}),
        ...(input.slug !== undefined ? { slug: input.slug } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
        ...(input.badge !== undefined ? { badge: input.badge } : {}),
        ...(input.imagePath !== undefined ? { imagePath: input.imagePath } : {}),
        ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt } : {}),
        ...(input.tone !== undefined ? { tone: input.tone } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return serializeItem(updated);
  } catch (error) {
    if (error?.code === "P2002") {
      throw conflictError(
        "slug",
        "Slug ini sudah dipakai butir fasilitas lain. Gunakan slug berbeda.",
      );
    }
    throw error;
  }
}

export async function deleteFacilityItem(itemId) {
  const db = getDb();
  const existing = await db.facilityItem.findUnique({
    where: { id: itemId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Butir fasilitas tidak ditemukan.", {
      status: 404,
    });
  }
  await db.facilityItem.delete({ where: { id: itemId } });
}
