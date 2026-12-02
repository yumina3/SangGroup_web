import "server-only";

import { getDb, isDatabaseConfigured } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";

/**
 * Slide latar hero beranda.
 *
 * Hero publik hanya membaca slide aktif, diurutkan berdasarkan `sortOrder`.
 * Penulisan dilakukan dari server action admin setelah sesi diperiksa.
 */

/** URL publik gambar slide: URL luar dipakai apa adanya, path dibaca Storage. */
function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;

  const bucket =
    process.env.NEXT_PUBLIC_SUPABASE_HERO_BUCKET ||
    process.env.SUPABASE_STORAGE_BUCKET ||
    "property_images";
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path.replace(/^\/+/, "")}`;
}

function serializeSlide(slide) {
  return {
    id: slide.id,
    imagePath: slide.imagePath,
    image: imageUrl(slide.imagePath) ?? "",
    alt: slide.imageAlt,
    sortOrder: slide.sortOrder,
    isActive: slide.isActive,
    createdAt: slide.createdAt.toISOString(),
  };
}

/** Slide aktif untuk hero beranda. Gagal DB dikembalikan sebagai status. */
export async function listPublicHeroSlides() {
  if (!isDatabaseConfigured()) {
    return { ok: false, code: "db_not_configured" };
  }

  try {
    const slides = await getDb().heroSlide.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    return { ok: true, slides: slides.map(serializeSlide) };
  } catch {
    return { ok: false, code: "db_unavailable" };
  }
}

/** Semua slide untuk pengelolaan admin, termasuk yang nonaktif. */
export async function listAdminHeroSlides() {
  const slides = await getDb().heroSlide.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return slides.map(serializeSlide);
}

function conflictError() {
  return new AppError(
    ERROR_CODES.CONFLICT,
    "Gambar ini sudah dipakai pada slide lain. Gunakan gambar berbeda.",
    { status: 409, fieldErrors: { imagePath: "Gambar sudah dipakai" } },
  );
}

export async function createHeroSlide(input) {
  try {
    const created = await getDb().heroSlide.create({
      data: {
        imagePath: input.imagePath,
        imageAlt: input.imageAlt ?? "",
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      },
    });
    return serializeSlide(created);
  } catch (error) {
    if (error?.code === "P2002") throw conflictError();
    throw error;
  }
}

export async function updateHeroSlide(slideId, input) {
  const db = getDb();
  const existing = await db.heroSlide.findUnique({
    where: { id: slideId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Slide hero tidak ditemukan.", {
      status: 404,
    });
  }

  try {
    const updated = await db.heroSlide.update({
      where: { id: slideId },
      data: {
        ...(input.imagePath !== undefined ? { imagePath: input.imagePath } : {}),
        ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return serializeSlide(updated);
  } catch (error) {
    if (error?.code === "P2002") throw conflictError();
    throw error;
  }
}

export async function deleteHeroSlide(slideId) {
  const db = getDb();
  const existing = await db.heroSlide.findUnique({
    where: { id: slideId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Slide hero tidak ditemukan.", {
      status: 404,
    });
  }
  await db.heroSlide.delete({ where: { id: slideId } });
}
