import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { getDb } from "@/lib/db/client";
import { RESPONSE_WINDOW_MS } from "@/lib/domain/inquiry-assignment";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { logger } from "@/lib/logging/logger";
import { createNotificationsFor, enqueueAll, NOTIFICATION_TYPES } from "@/lib/services/notifications";
import { deletePropertyImageFile, publicImageUrl } from "@/lib/storage/supabase-storage";
import { slugify } from "@/lib/slug";

/**
 * Modul properti sesuai SRS §7.
 *
 * Aturan penting:
 * - listing baru selalu `pending` dan tidak tampil publik (BR-19);
 * - agen hanya mengelola listing miliknya (BR-18, FR-37);
 * - perubahan harga/koordinat/proyek/kategori/alamat pada listing approved
 *   mengembalikannya ke `pending` (BR-22);
 * - status bisnis `terjual` final (dijaga trigger database);
 * - publik hanya melihat `verification_status = approved` (FR-06).
 */

export const ACTIVE_INQUIRY_STATUSES = ["menunggu", "dihubungi", "kunjungan_dijadwalkan"];

const LISTING_INCLUDE = {
  project: {
  select: {
    id: true,
    name: true,
    slug: true,
    address: true,
    latitude: true,
    longitude: true
  },
},
  category: { select: { id: true, name: true, slug: true } },
  owner: { select: { id: true, fullName: true } },
  moderator: { select: { id: true, fullName: true } },
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
};

const CARD_INCLUDE = {
  project: { select: { id: true, name: true, slug: true, latitude: true, longitude: true } },
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
  _count: {
    select: { inquiries: { where: { status: { in: ACTIVE_INQUIRY_STATUSES } } } },
  },
};

export function serializeImage(image) {
  return {
    id: image.id,
    storagePath: image.storagePath,
    url: publicImageUrl(image.storagePath),
    altText: image.altText,
    sortOrder: image.sortOrder,
    isPrimary: image.isPrimary,
  };
}

/**
 * Prisma mengembalikan kolom `Decimal` sebagai objek Decimal, yang tidak bisa
 * dioper dari Server Component ke Client Component. Ubah ke `number`; `null`
 * tetap `null` agar properti tanpa koordinat tidak tampil sebagai 0.
 */
function decimalToNumber(value) {
  if (value === null || value === undefined) return null;
  return Number(value);
}

/** Proyek ikut membawa koordinat `Decimal`, jadi dinormalkan juga. */
function serializeProject(project) {
  if (!project) return null;
  return {
    ...project,
    latitude: decimalToNumber(project.latitude),
    longitude: decimalToNumber(project.longitude),
  };
}

/** Bentuk data publik: tanpa kontak agen (NF-14). */
export function serializePublicProperty(property) {
  const images = property.images ?? [];
  const primary = images.find((image) => image.isPrimary) ?? images[0] ?? null;
  return {
    id: property.id,
    slug: property.slug,
    title: property.title,
    description: property.description,
    price: Number(property.price),
    landArea: property.landArea,
    buildingArea: property.buildingArea,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    unit: property.unit,
    floors: property.floors,
    city: property.city,
    address: property.address,
    latitude: decimalToNumber(property.latitude),
    longitude: decimalToNumber(property.longitude),
    businessStatus: property.businessStatus,
    verificationStatus: property.verificationStatus,
    project: serializeProject(property.project),
    category: property.category,
    primaryImageUrl: primary ? publicImageUrl(primary.storagePath) : null,
    images: images.map(serializeImage),
    activeInquiries: property._count?.inquiries ?? 0,
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
  };
}

function serializeAgentProperty(property) {
  return {
    ...serializePublicProperty(property),
    owner: property.owner,
    verificationNote: property.verificationNote,
    moderationNote: property.moderationNote ?? null,
    moderatedAt: property.moderatedAt?.toISOString() ?? null,
    moderatedBy: property.moderator?.fullName ?? null,
    verifiedAt: property.verifiedAt?.toISOString() ?? null,
  };
}

async function uniquePropertySlug(base, excludeId = null) {
  const db = getDb();
  const normalized = slugify(base, "properti");
  let candidate = normalized;
  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const existing = await db.property.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${normalized}-${suffix}`;
  }
  throw new AppError(ERROR_CODES.CONFLICT, "Slug listing tidak bisa dibuat unik.", { status: 409 });
}

function decimalOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(6) : null;
}

function propertyWriteData(input) {
  const data = {};
  if (input.projectId !== undefined) data.projectId = input.projectId;
  if (input.categoryId !== undefined) data.categoryId = input.categoryId;
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.price !== undefined) data.price = BigInt(Math.round(input.price));
  if (input.landArea !== undefined) data.landArea = input.landArea;
  if (input.buildingArea !== undefined) data.buildingArea = input.buildingArea;
  if (input.bedrooms !== undefined) data.bedrooms = input.bedrooms;
  if (input.bathrooms !== undefined) data.bathrooms = input.bathrooms;
  if (input.unit !== undefined) data.unit = input.unit;
  if (input.floors !== undefined) data.floors = input.floors;
  if (input.city !== undefined) data.city = input.city;
  if (input.address !== undefined) data.address = input.address;
  if (input.latitude !== undefined) data.latitude = decimalOrNull(input.latitude);
  if (input.longitude !== undefined) data.longitude = decimalOrNull(input.longitude);
  return data;
}

const KEY_FIELDS = [
  "price",
  "latitude",
  "longitude",
  "projectId",
  "categoryId",
  "address",
  "unit",
  "floors",
  "city",
];

// --- Publik -------------------------------------------------------------

/**
 * Katalog publik: hanya listing approved, dengan filter dan pagination.
 * Filter katalog dan peta memakai query yang sama (FR-11).
 */
export async function listPublicProperties({
  page = 1,
  pageSize = 12,
  q = "",
  project = "",
  category = "",
  minPrice = null,
  maxPrice = null,
  minLand = null,
  maxLand = null,
  minBuilding = null,
  maxBuilding = null,
  businessStatus = "",
} = {}) {
  const db = getDb();
  const where = {
    verificationStatus: "approved",
    ...(project ? { project: { slug: project } } : {}),
    ...(category ? { category: { slug: category } } : {}),
    ...(businessStatus ? { businessStatus } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(minPrice !== null || maxPrice !== null
      ? {
          price: {
            ...(minPrice !== null ? { gte: BigInt(Math.round(minPrice)) } : {}),
            ...(maxPrice !== null ? { lte: BigInt(Math.round(maxPrice)) } : {}),
          },
        }
      : {}),
    ...(minLand !== null || maxLand !== null
      ? {
          landArea: {
            ...(minLand !== null ? { gte: minLand } : {}),
            ...(maxLand !== null ? { lte: maxLand } : {}),
          },
        }
      : {}),
    ...(minBuilding !== null || maxBuilding !== null
      ? {
          buildingArea: {
            ...(minBuilding !== null ? { gte: minBuilding } : {}),
            ...(maxBuilding !== null ? { lte: maxBuilding } : {}),
          },
        }
      : {}),
  };

  // Berurutan, bukan `$transaction([...])`: statement transaksi dikirim lewat
  // satu koneksi tanpa await sehingga memicu DeprecationWarning `client.query()`
  // di pg. Hitungan dan daftar tidak perlu atomik.
  const total = await db.property.count({ where });
  const rows = await db.property.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: CARD_INCLUDE,
  });

  return {
    items: rows.map(serializePublicProperty),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Detail publik berdasarkan slug (FR-15, FR-19). */
export async function getPublicPropertyBySlug(slug) {
  const db = getDb();
  const property = await db.property.findFirst({
    where: { slug, verificationStatus: "approved" },
    include: LISTING_INCLUDE,
  });

  return property ? serializePublicProperty(property) : null;
}

// --- Agen ---------------------------------------------------------------

export async function listAgentProperties(
  agentId,
  { page = 1, pageSize = 12, q = "", verificationStatus = "" } = {},
) {
  const db = getDb();
  const where = {
    ownerId: agentId,
    ...(verificationStatus ? { verificationStatus } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  // Berurutan, bukan `$transaction([...])` — lihat catatan di listPublicProperties.
  const total = await db.property.count({ where });
  const rows = await db.property.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { ...CARD_INCLUDE, owner: { select: { id: true, fullName: true } } },
  });

  return {
    items: rows.map(serializeAgentProperty),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAgentProperty(agentId, propertyId) {
  const db = getDb();
  const property = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    include: {
      ...LISTING_INCLUDE,
      _count: {
        select: { inquiries: { where: { status: { in: ACTIVE_INQUIRY_STATUSES } } } },
      },
    },
  });

  return property ? serializeAgentProperty(property) : null;
}

/** Buat listing baru; selalu `pending` (BR-19). */
export async function createProperty(ownerId, input) {
  const db = getDb();

  const [project, category] = await Promise.all([
    db.project.findFirst({ where: { id: input.projectId, isActive: true }, select: { id: true } }),
    db.propertyCategory.findFirst({
      where: { id: input.categoryId, isActive: true },
      select: { id: true },
    }),
  ]);
  if (!project) {
    throw new AppError(ERROR_CODES.VALIDATION, "Proyek tidak ditemukan atau nonaktif.", {
      status: 422,
      fieldErrors: { projectId: "Pilih proyek yang aktif" },
    });
  }
  if (!category) {
    throw new AppError(ERROR_CODES.VALIDATION, "Kategori tidak ditemukan atau nonaktif.", {
      status: 422,
      fieldErrors: { categoryId: "Pilih kategori yang aktif" },
    });
  }

  const slug = await uniquePropertySlug(input.title);

  const adminIds = await db.profile.findMany({
    where: { role: "admin", isActive: true },
    select: { id: true },
  });

  const { created, notificationIds } = await db.$transaction(async (tx) => {
    const verificationStatus = input.submitForVerification === false ? "draft" : "pending";
    const property = await tx.property.create({
      data: {
        ...propertyWriteData(input),
        ownerId,
        projectId: input.projectId,
        categoryId: input.categoryId,
        slug,
        verificationStatus,
        businessStatus: "tersedia",
      },
      select: { id: true, title: true },
    });

    const notifications = verificationStatus === "pending"
      ? await createNotificationsFor(tx, adminIds.map((admin) => admin.id), (userId) => ({
          userId,
          type: NOTIFICATION_TYPES.PROPERTY_SUBMITTED,
          title: "Listing baru menunggu verifikasi",
          body: `${property.title} dikirim untuk diperiksa oleh admin.`,
          url: "/dashboard/admin/properti",
          dedupeKey: `property:${property.id}:submitted:${userId}`,
        }))
      : [];

    return { created: property, notificationIds: notifications };
  });

  await enqueueAll(notificationIds);
  logger.info({ event: "property.created", propertyId: created.id, ownerId }, "Listing dibuat");
  return getAgentProperty(ownerId, created.id);
}

/**
 * Ubah listing milik agen. Field kunci pada listing approved mengembalikan
 * status ke pending (BR-22).
 */
export async function updateProperty(agentId, propertyId, input) {
  const db = getDb();
  const current = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    select: {
      id: true,
      verificationStatus: true,
      price: true,
      latitude: true,
      longitude: true,
      projectId: true,
      categoryId: true,
      address: true,
      unit: true,
      floors: true,
      city: true,
    },
  });
  if (!current) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (current.verificationStatus === "pending") {
    throw new AppError(ERROR_CODES.CONFLICT, "Listing sedang dalam antrean verifikasi dan tidak dapat diubah.", { status: 409 });
  }

  const data = propertyWriteData(input);

  const keyChanged = KEY_FIELDS.some((field) => {
    if (input[field] === undefined) return false;
    if (field === "price") return Number(current.price) !== Number(input.price);
    if (field === "latitude" || field === "longitude") {
      const currentValue = current[field] === null ? null : Number(current[field]).toFixed(6);
      const nextValue = decimalOrNull(input[field]);
      return currentValue !== nextValue;
    }
    return String(current[field] ?? "") !== String(input[field] ?? "");
  });

  const resubmitting = ["draft", "rejected", "hidden"].includes(current.verificationStatus)
    && input.submitForVerification === true;
  const backToVerification = current.verificationStatus === "approved" && keyChanged;
  const nextVerificationStatus = backToVerification || resubmitting
    ? "pending"
    : current.verificationStatus;
  const adminIds = nextVerificationStatus === "pending" && current.verificationStatus !== "pending"
    ? await db.profile.findMany({ where: { role: "admin", isActive: true }, select: { id: true } })
    : [];

  const notificationIds = await db.$transaction(async (tx) => {
    await tx.property.update({
      where: { id: propertyId },
      data: {
        ...data,
        ...(backToVerification || resubmitting
          ? {
              verificationStatus: "pending",
              verificationNote: null,
              verifiedAt: null,
              verifiedById: null,
            }
          : {}),
      },
    });
    if (!adminIds.length) return [];
    return createNotificationsFor(tx, adminIds.map((admin) => admin.id), (userId) => ({
      userId,
      type: NOTIFICATION_TYPES.PROPERTY_SUBMITTED,
      title: "Listing menunggu verifikasi ulang",
      body: "Perubahan listing dikirim untuk diperiksa oleh admin.",
      url: "/dashboard/admin/properti",
      dedupeKey: `property:${propertyId}:resubmitted:${Date.now()}:${userId}`,
    }));
  });
  await enqueueAll(notificationIds);

  return getAgentProperty(agentId, propertyId);
}

/** Kirim ulang listing yang ditolak/diubah ke antrean verifikasi. */
export async function resubmitProperty(agentId, propertyId) {
  const db = getDb();
  const current = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    select: { id: true, verificationStatus: true },
  });
  if (!current) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (!["draft", "rejected", "hidden"].includes(current.verificationStatus)) {
    throw new AppError(ERROR_CODES.CONFLICT, "Hanya draft, listing ditolak, atau listing disembunyikan yang dapat dikirim untuk verifikasi.", { status: 409 });
  }
  if (current.verificationStatus === "hidden") {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Listing ini disembunyikan admin dan hanya admin yang dapat menampilkannya kembali.",
      { status: 409 },
    );
  }

  const admins = await db.profile.findMany({ where: { role: "admin", isActive: true }, select: { id: true } });
  const notificationIds = await db.$transaction(async (tx) => {
    await tx.property.update({
      where: { id: propertyId },
      data: { verificationStatus: "pending", verificationNote: null, verifiedAt: null, verifiedById: null },
    });
    return createNotificationsFor(tx, admins.map((admin) => admin.id), (userId) => ({
      userId,
      type: NOTIFICATION_TYPES.PROPERTY_SUBMITTED,
      title: "Listing menunggu verifikasi",
      body: "Listing dikirim ulang untuk diperiksa oleh admin.",
      url: "/dashboard/admin/properti",
      dedupeKey: `property:${propertyId}:resubmitted:${Date.now()}:${userId}`,
    }));
  });
  await enqueueAll(notificationIds);

  return getAgentProperty(agentId, propertyId);
}

const BUSINESS_TRANSITIONS = {
  tersedia: ["dipesan", "terjual"],
  dipesan: ["tersedia", "terjual"],
  terjual: [],
};

/** Ubah status bisnis unit (FR-32, PRD §7.4). */
export async function updateBusinessStatus(agentId, propertyId, businessStatus) {
  const db = getDb();
  const current = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    select: { id: true, businessStatus: true, verificationStatus: true },
  });
  if (!current) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (current.verificationStatus !== "approved") {
    throw new AppError(ERROR_CODES.CONFLICT, "Status ketersediaan hanya dapat diubah pada listing yang sudah terverifikasi.", { status: 409 });
  }
  if (!(BUSINESS_TRANSITIONS[current.businessStatus] ?? []).includes(businessStatus)) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      `Status ${current.businessStatus} tidak bisa langsung diubah ke ${businessStatus}.`,
      { status: 409 },
    );
  }

  // Update bersyarat mencegah dua request bersamaan memakai status lama.
  const changed = await db.property.updateMany({
    where: {
      id: propertyId,
      ownerId: agentId,
      verificationStatus: "approved",
      businessStatus: current.businessStatus,
    },
    data: { businessStatus },
  });
  if (changed.count !== 1) {
    throw new AppError(ERROR_CODES.CONFLICT, "Status properti sudah berubah. Muat ulang halaman.", { status: 409 });
  }
  return getAgentProperty(agentId, propertyId);
}

/** Hapus listing; hanya pending/rejected dan belum punya pengajuan. */
export async function deleteProperty(agentId, propertyId) {
  const db = getDb();
  const current = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    select: {
      id: true,
      verificationStatus: true,
      images: { select: { storagePath: true } },
      _count: { select: { inquiries: true } },
    },
  });
  if (!current) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (!["draft", "pending", "rejected"].includes(current.verificationStatus)) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Hanya listing draft, pending, atau rejected yang bisa dihapus.",
      { status: 409 },
    );
  }
  if (current._count.inquiries > 0) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Listing sudah memiliki pengajuan sehingga tidak bisa dihapus.",
      { status: 409 },
    );
  }

  await db.property.delete({ where: { id: propertyId } });
  for (const image of current.images) {
    await deletePropertyImageFile(image.storagePath).catch(() => {});
  }

  logger.info({ event: "property.deleted", propertyId, agentId }, "Listing dihapus");
}

// --- Admin --------------------------------------------------------------

/** Detail listing untuk pemeriksaan admin, termasuk foto, koordinat, pemilik, dan riwayat keputusan. */
export async function getAdminPropertyDetail(propertyId) {
  const db = getDb();
  const property = await db.property.findUnique({
    where: { id: propertyId },
    include: {
      project: true,
      category: true,
      owner: { select: { id: true, fullName: true, phone: true } },
      verifier: { select: { id: true, fullName: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      verificationLogs: {
        orderBy: { createdAt: "desc" },
        include: { admin: { select: { fullName: true } } },
      },
      _count: { select: { inquiries: true, favorites: true } },
    },
  });
  if (!property) return null;
  return {
    ...legacyProperty(property),
    project: serializeProject(property.project),
    category: property.category?.name ?? "—",
    categoryInfo: property.category,
    owner: property.owner,
    verifier: property.verifier,
    images: property.images.map((image) => ({
      id: image.id,
      url: publicImageUrl(image.storagePath),
      altText: image.altText,
      isPrimary: image.isPrimary,
      sortOrder: image.sortOrder,
    })),
    verificationLogs: property.verificationLogs.map((log) => ({
      id: log.id,
      decision: log.decision,
      note: log.note,
      adminName: log.admin.fullName,
      createdAt: log.createdAt.toISOString(),
    })),
    inquiryCount: property._count.inquiries,
    favoriteCount: property._count.favorites,
  };
}

export async function listAdminProperties({
  page = 1,
  pageSize = 20,
  verificationStatus = "",
  projectId = "",
  ownerId = "",
  businessStatus = "",
} = {}) {
  const db = getDb();
  const where = {
    ...(verificationStatus ? { verificationStatus } : {}),
    ...(projectId ? { projectId } : {}),
    ...(ownerId ? { ownerId } : {}),
    ...(businessStatus ? { businessStatus } : {}),
  };

  // Berurutan, bukan `$transaction([...])` — lihat catatan di listPublicProperties.
  const total = await db.property.count({ where });
  const rows = await db.property.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      ...CARD_INCLUDE,
      owner: { select: { id: true, fullName: true } },
    },
  });

  return {
    items: rows.map(serializeAgentProperty),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/**
 * Keputusan admin atas listing pending (FR-39, BR-20).
 * @param {{ decision: "approved"|"rejected", note?: string }} input
 */
export async function verifyProperty(adminId, propertyId, { decision, note }) {
  const db = getDb();
  const property = await db.property.findUnique({
    where: { id: propertyId },
    select: {
      id: true,
      title: true,
      ownerId: true,
      verificationStatus: true,
      businessStatus: true,
    },
  });
  if (!property) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (property.verificationStatus !== "pending") {
    throw new AppError(ERROR_CODES.CONFLICT, "Listing ini tidak sedang menunggu verifikasi.", {
      status: 409,
    });
  }
  if (decision === "rejected" && (note ?? "").trim().length < 5) {
    throw new AppError(ERROR_CODES.VALIDATION, "Alasan penolakan wajib diisi minimal 5 karakter.", {
      status: 422,
      fieldErrors: { note: "Alasan penolakan wajib diisi" },
    });
  }
  if (decision === "rejected" && property.businessStatus !== "tersedia") {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Listing yang sudah dipesan/terjual tidak bisa ditolak.",
      { status: 409 },
    );
  }

  const notificationId = await db.$transaction(async (tx) => {
    await tx.property.update({
      where: { id: propertyId },
      data: {
        verificationStatus: decision,
        verificationNote: decision === "rejected" ? note.trim() : null,
        verifiedById: adminId,
        verifiedAt: new Date(),
      },
    });
    await tx.verificationLog.create({
      data: {
        propertyId,
        adminId,
        decision,
        note: decision === "rejected" ? note.trim() : null,
      },
    });

    const notification = await tx.notification.create({
      data: {
        userId: property.ownerId,
        type:
          decision === "approved"
            ? NOTIFICATION_TYPES.PROPERTY_VERIFIED
            : NOTIFICATION_TYPES.PROPERTY_REJECTED,
        title: decision === "approved" ? "Listing Anda disetujui" : "Listing Anda ditolak",
        body:
          decision === "approved"
            ? `${property.title} sudah tayang di katalog.`
            : `${property.title} ditolak: ${note}`,
        url: `/dashboard/penjual/properti/${propertyId}/ubah`,
        dedupeKey: `property:${propertyId}:review:${decision}:${Date.now()}`,
      },
      select: { id: true },
    });

    return notification.id;
  });

  
  void enqueueAll([notificationId]).catch((error) => {
    logger.warn(
      {
        event: "notification.enqueue_background_failed",
        notificationId,
        err: error?.message,
      },
      "Gagal memasukkan notifikasi ke antrean"
    );
  });

  logger.info(
    { event: "property.verified", propertyId, decision, adminId },
    "Verifikasi listing"
  );

}

/**
 * Jalankan tugas async dengan konkurensi terbatas.
 *
 * Pool `pg` hanya 10 koneksi. Menjalankan lebih banyak query sekaligus membuat
 * Prisma adapter memakai koneksi yang sedang sibuk, sehingga pg mencatat
 * `DeprecationWarning: Calling client.query() when the client is already
 * executing a query`. Urutan hasil dipertahankan.
 */
async function mapLimit(tasks, limit) {
  const results = new Array(tasks.length);
  let next = 0;
  const worker = async () => {
    while (next < tasks.length) {
      const index = next;
      next += 1;
      results[index] = await tasks[index]();
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, tasks.length) }, worker),
  );
  return results;
}

/** Batas query paralel: di bawah jumlah koneksi pool agar aman. */
const RECAP_QUERY_CONCURRENCY = 4;

/** Rekap admin dari database, bukan angka hard-coded (FR-42, FR-43). */
export async function getAdminRecap() {
  const db = getDb();

  // Sengaja independen, bukan `$transaction([...])`: statement transaksi dikirim
  // lewat satu koneksi tanpa await sehingga memicu DeprecationWarning pg.
  // Query hitungan ini tidak perlu atomik, cukup dibatasi konkurensi-nya.
  const [
    totalProperties,
    byVerification,
    byBusiness,
    byProject,
    inquiriesByStatus,
    totalInquiries,
    usersByRole,
    totalFavorites,
    projects,
  ] = await mapLimit(
    [
      () => db.property.count(),
      () => db.property.groupBy({ by: ["verificationStatus"], _count: { _all: true } }),
      () => db.property.groupBy({ by: ["businessStatus"], _count: { _all: true } }),
      () => db.property.groupBy({ by: ["projectId"], _count: { _all: true } }),
      () => db.propertyInquiry.groupBy({ by: ["status"], _count: { _all: true } }),
      () => db.propertyInquiry.count(),
      () => db.profile.groupBy({ by: ["role"], _count: { _all: true } }),
      () => db.favorite.count(),
      () =>
        db.project.findMany({
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        }),
    ],
    RECAP_QUERY_CONCURRENCY,
  );

  const projectName = new Map(projects.map((project) => [project.id, project.name]));

  return {
    totalProperties,
    totalInquiries,
    totalFavorites,
    byVerification: Object.fromEntries(
      byVerification.map((row) => [row.verificationStatus, row._count._all]),
    ),
    byBusiness: Object.fromEntries(byBusiness.map((row) => [row.businessStatus, row._count._all])),
    byProject: byProject.map((row) => ({
      projectId: row.projectId,
      projectName: projectName.get(row.projectId) ?? "—",
      count: row._count._all,
    })),
    inquiriesByStatus: Object.fromEntries(
      inquiriesByStatus.map((row) => [row.status, row._count._all]),
    ),
    usersByRole: Object.fromEntries(usersByRole.map((row) => [row.role, row._count._all])),
  };
}

const MODERATION_STATUSES = ["approved", "hidden"];

/**
 * Daftar listing untuk layar Moderasi Data (SRS-F-ADM-06).
 *
 * Hanya listing yang sudah tayang (approved) atau sedang disembunyikan
 * (hidden) yang relevan; listing pending tetap ditangani di antrean
 * verifikasi. Data moderasi ikut disertakan agar tabel bisa menampilkan
 * alasan dan waktu tindakan terakhir.
 */
export async function listModerationProperties() {
  const db = getDb();
  const rows = await db.property.findMany({
    where: { verificationStatus: { in: MODERATION_STATUSES } },
    orderBy: [{ moderatedAt: "desc" }, { updatedAt: "desc" }],
    include: {
      ...CARD_INCLUDE,
      owner: { select: { id: true, fullName: true } },
      moderator: { select: { id: true, fullName: true } },
    },
  });

  return rows.map((property) => ({
    id: property.id,
    title: property.title,
    slug: property.slug,
    unit: property.unit ?? "",
    cluster: property.project?.name ?? "—",
    category: property.category?.name ?? "—",
    agent: property.owner?.fullName ?? "—",
    price: Number(property.price),
    businessStatus: property.businessStatus,
    verificationStatus: property.verificationStatus,
    moderationNote: property.moderationNote ?? null,
    moderatedAt: property.moderatedAt?.toISOString() ?? null,
    moderatedBy: property.moderator?.fullName ?? null,
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
    imageUrl: property.images[0] ? publicImageUrl(property.images[0].storagePath) : null,
  }));
}

const MODERATION_ACTIONS = {
  hide: {
    from: "approved",
    to: "hidden",
    type: NOTIFICATION_TYPES.PROPERTY_HIDDEN,
    title: "Listing Anda disembunyikan admin",
  },
  restore: {
    from: "hidden",
    to: "approved",
    type: NOTIFICATION_TYPES.PROPERTY_RESTORED,
    title: "Listing Anda tayang kembali",
  },
};

/**
 * Sembunyikan listing tayang atau tampilkan kembali listing tersembunyi
 * (SRS-F-ADM-06).
 *
 * Setiap tindakan menulis satu baris audit `property_moderation_logs` dan
 * mengirim notifikasi ke pemilik listing. Alasan wajib saat menyembunyikan
 * agar agen tahu apa yang harus diperbaiki; saat menampilkan kembali alasan
 * opsional dan dipakai sebagai catatan audit.
 *
 * @param {string} adminId
 * @param {string} propertyId
 * @param {{ action: "hide"|"restore", note?: string }} input
 */
export async function moderateProperty(adminId, propertyId, { action, note = "" }) {
  const db = getDb();
  const config = MODERATION_ACTIONS[action];
  if (!config) {
    throw new AppError(ERROR_CODES.VALIDATION, "Tindakan moderasi tidak dikenal.", {
      status: 422,
      fieldErrors: { action: "Pilih sembunyikan atau tampilkan kembali" },
    });
  }

  const trimmed = String(note ?? "").trim();
  if (action === "hide" && trimmed.length < 5) {
    throw new AppError(ERROR_CODES.VALIDATION, "Alasan penyembunyian wajib diisi minimal 5 karakter.", {
      status: 422,
      fieldErrors: { note: "Alasan wajib diisi minimal 5 karakter" },
    });
  }
  if (trimmed.length > 500) {
    throw new AppError(ERROR_CODES.VALIDATION, "Alasan moderasi maksimal 500 karakter.", {
      status: 422,
      fieldErrors: { note: "Alasan maksimal 500 karakter" },
    });
  }

  const property = await db.property.findUnique({
    where: { id: propertyId },
    select: { id: true, title: true, ownerId: true, verificationStatus: true },
  });
  if (!property) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  if (property.verificationStatus !== config.from) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      action === "hide"
        ? "Hanya listing yang sedang tayang yang bisa disembunyikan."
        : "Hanya listing yang disembunyikan yang bisa ditampilkan kembali.",
      { status: 409 },
    );
  }

  const logNote =
    action === "hide" ? trimmed : trimmed || "Listing ditampilkan kembali oleh admin.";
  const now = new Date();

  const notificationId = await db.$transaction(async (tx) => {
    const updated = await tx.property.updateMany({
      where: { id: propertyId, verificationStatus: config.from },
      data: {
        verificationStatus: config.to,
        moderationNote: action === "hide" ? trimmed : null,
        moderatedById: adminId,
        moderatedAt: now,
      },
    });
    if (updated.count === 0) {
      throw new AppError(ERROR_CODES.CONFLICT, "Listing sudah berubah. Muat ulang halaman.", {
        status: 409,
      });
    }

    await tx.propertyModerationLog.create({
      data: { propertyId, adminId, action, note: logNote },
    });

    const notification = await tx.notification.create({
      data: {
        userId: property.ownerId,
        type: config.type,
        title: config.title,
        body:
          action === "hide"
            ? `${property.title} disembunyikan dari katalog: ${trimmed}`
            : `${property.title} sudah tayang kembali di katalog.`,
        url: `/dashboard/penjual/properti/${propertyId}/ubah`,
        dedupeKey: `property:${propertyId}:moderation:${action}:${now.getTime()}`,
      },
      select: { id: true },
    });

    return notification.id;
  });

  void enqueueAll([notificationId]).catch((error) => {
    logger.warn(
      {
        event: "notification.enqueue_background_failed",
        notificationId,
        err: error?.message,
      },
      "Gagal memasukkan notifikasi ke antrean",
    );
  });

  logger.info(
    { event: "property.moderated", propertyId, action, adminId },
    "Moderasi listing",
  );

  return { propertyId, action, verificationStatus: config.to };
}

// --- Rekap Properti (halaman admin) -------------------------------------

const EMPTY_STATUS_COUNT = { tersedia: 0, dipesan: 0, terjual: 0 };
const EMPTY_VERIFICATION_COUNT = { draft: 0, pending: 0, approved: 0, rejected: 0, hidden: 0 };

/**
 * Semua angka halaman Rekap Properti dalam satu query.
 *
 * Satu `$queryRaw` dengan subquery agregat menghindari belasan round-trip
 * sekaligus; filter halaman (periode/cluster/kategori/agen/status) diterapkan
 * di dalam setiap subquery agar kartu, chart, dan tabel selalu konsisten.
 *
 * @param {{ since?: Date | null, projectId?: string, categoryId?: string, ownerId?: string, businessStatus?: string }} filters
 */
export async function getPropertyRecap({
  since = null,
  projectId = "",
  categoryId = "",
  ownerId = "",
  businessStatus = "",
} = {}) {
  const db = getDb();
  const propertyFilter = Prisma.sql`
    ${since ? Prisma.sql`AND p.created_at >= ${since}` : Prisma.empty}
    ${projectId ? Prisma.sql`AND p.project_id = ${projectId}::uuid` : Prisma.empty}
    ${categoryId ? Prisma.sql`AND p.category_id = ${categoryId}::uuid` : Prisma.empty}
    ${ownerId ? Prisma.sql`AND p.owner_id = ${ownerId}::uuid` : Prisma.empty}
    ${
      businessStatus
        ? Prisma.sql`AND p.business_status = ${businessStatus}::"BusinessStatus"`
        : Prisma.empty
    }
  `;

  const rows = await db.$queryRaw`
    WITH filtered AS (
      SELECT p.id, p.project_id, p.category_id, p.owner_id, p.price,
             p.business_status, p.verification_status, p.latitude, p.longitude
      FROM properties p
      WHERE true ${propertyFilter}
    )
    SELECT
      (SELECT count(*) FROM filtered) AS total,
      (SELECT coalesce(sum(price), 0) FROM filtered) AS total_value,
      (SELECT count(*) FROM filtered WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS geotagged,
      (SELECT count(*) FROM properties WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS total_geotagged,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT business_status AS key, count(*) AS "count" FROM filtered GROUP BY 1
      ) t) AS by_business,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT verification_status AS key, count(*) AS "count" FROM filtered GROUP BY 1
      ) t) AS by_verification,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT f.project_id, pj.name, count(*) AS "count",
               count(*) FILTER (WHERE f.business_status = 'tersedia') AS tersedia,
               count(*) FILTER (WHERE f.business_status = 'dipesan') AS dipesan,
               count(*) FILTER (WHERE f.business_status = 'terjual') AS terjual
        FROM filtered f
        JOIN projects pj ON pj.id = f.project_id
        GROUP BY 1, 2
        ORDER BY 2
      ) t) AS by_project,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT f.category_id, c.name, count(*) AS "count", coalesce(sum(f.price), 0) AS value
        FROM filtered f
        JOIN property_categories c ON c.id = f.category_id
        GROUP BY 1, 2
        ORDER BY 3 DESC, 2
      ) t) AS by_category,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT f.owner_id, pr.full_name,
               count(*) AS total,
               count(*) FILTER (WHERE f.verification_status = 'approved') AS verified,
               count(*) FILTER (WHERE f.business_status = 'tersedia') AS tersedia,
               count(*) FILTER (WHERE f.business_status = 'dipesan') AS dipesan,
               count(*) FILTER (WHERE f.business_status = 'terjual') AS terjual,
               coalesce(sum(f.price), 0) AS value
        FROM filtered f
        JOIN profiles pr ON pr.id = f.owner_id
        GROUP BY 1, 2
        ORDER BY 3 DESC, 2
      ) t) AS by_agent,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT pj.id, pj.name FROM projects pj ORDER BY pj.name
      ) t) AS projects,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT c.id, c.name FROM property_categories c ORDER BY c.name
      ) t) AS categories,
      (SELECT coalesce(json_agg(row_to_json(t)), '[]'::json) FROM (
        SELECT pr.id, pr.full_name FROM profiles pr WHERE pr.role = 'agent' ORDER BY pr.full_name
      ) t) AS agents
  `;

  const row = rows[0] ?? {};
  const byBusiness = { ...EMPTY_STATUS_COUNT };
  for (const item of row.by_business ?? []) byBusiness[item.key] = Number(item.count);

  const byVerification = { ...EMPTY_VERIFICATION_COUNT };
  for (const item of row.by_verification ?? []) {
    byVerification[item.key] = Number(item.count);
  }

  return {
    total: Number(row.total ?? 0),
    totalValue: Number(row.total_value ?? 0),
    geotagged: Number(row.geotagged ?? 0),
    totalGeotagged: Number(row.total_geotagged ?? 0),
    byBusiness,
    byVerification,
    byProject: (row.by_project ?? []).map((item) => ({
      projectId: item.project_id,
      name: item.name,
      total: Number(item.count),
      tersedia: Number(item.tersedia),
      dipesan: Number(item.dipesan),
      terjual: Number(item.terjual),
    })),
    byCategory: (row.by_category ?? []).map((item) => ({
      categoryId: item.category_id,
      name: item.name,
      total: Number(item.count),
      value: Number(item.value),
    })),
    byAgent: (row.by_agent ?? []).map((item) => ({
      agentId: item.owner_id,
      name: item.full_name,
      total: Number(item.total),
      verified: Number(item.verified),
      tersedia: Number(item.tersedia),
      dipesan: Number(item.dipesan),
      terjual: Number(item.terjual),
      value: Number(item.value),
    })),
    options: {
      projects: row.projects ?? [],
      categories: row.categories ?? [],
      agents: row.agents ?? [],
    },
  };
}

/** Daftar properti untuk tabel Rekap Properti (sudah difilter). */
export async function listRecapProperties({
  since = null,
  projectId = "",
  categoryId = "",
  ownerId = "",
  businessStatus = "",
} = {}) {
  const db = getDb();
  const where = {
    ...(since ? { createdAt: { gte: since } } : {}),
    ...(projectId ? { projectId } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(ownerId ? { ownerId } : {}),
    ...(businessStatus ? { businessStatus } : {}),
  };

  const rows = await db.property.findMany({
    where,
    include: {
      project: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      owner: { select: { id: true, fullName: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
    },
  });

  const items = rows.map((property) => ({
    id: property.id,
    title: property.title,
    unit: property.unit ?? "",
    cluster: property.project?.name ?? "—",
    category: property.category?.name ?? "—",
    agent: property.owner?.fullName ?? "—",
    // BigInt tidak bisa diangkut sebagai props Server → Client Component.
    price: Number(property.price),
    businessStatus: property.businessStatus,
    verificationStatus: property.verificationStatus,
    // ISO string agar aman melintasi batas Server → Client Component.
    createdAt: property.createdAt.toISOString(),
    imageUrl: property.images[0] ? publicImageUrl(property.images[0].storagePath) : null,
  }));

  // Urutan cluster → kavling. `localeCompare` bernilai numerik agar "A-2"
  // tetap berada sebelum "A-10".
  return items.sort(
    (a, b) =>
      a.cluster.localeCompare(b.cluster, "id") ||
      a.unit.localeCompare(b.unit, "id", { numeric: true }) ||
      a.title.localeCompare(b.title, "id"),
  );
}

// --- Email dari auth.users (tidak ada di schema public) -----------------

export async function getEmailsByIds(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  try {
    const rows = await getDb().$queryRawUnsafe(
      "select id, email from auth.users where id = any($1::uuid[])",
      unique,
    );
    return new Map(rows.map((row) => [row.id, row.email]));
  } catch {
    return new Map();
  }
}

// --- Adapter untuk UI dashboard lama (frontend SRS menyusul) ------------

const LEGACY_LISTING = { draft: "DRAFT", pending: "PENDING", approved: "VERIFIED", rejected: "REJECTED", hidden: "HIDDEN" };
const LEGACY_SALE = { tersedia: "AVAILABLE", dipesan: "BOOKED", terjual: "SOLD" };

function legacyProperty(property) {
  const primary = property.images?.[0] ?? null;

  return {
    id: property.id,
    title: property.title,
    // Relasi database
    projectId: property.projectId,
    categoryId: property.categoryId,
    cluster: property.project?.name ?? "—",
    category: property.category?.name ?? "—",
    // Informasi properti dari database
    unit: property.unit,
    floors: property.floors,
    city: property.city,
    price: Number(property.price),
    address: property.address,
    landArea: property.landArea,
    buildingArea: property.buildingArea,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    latitude: property.latitude == null ? null : Number(property.latitude),
    longitude: property.longitude == null ? null : Number(property.longitude),
    description: property.description,
    listingStatus: LEGACY_LISTING[property.verificationStatus] ?? "PENDING",
    saleStatus: LEGACY_SALE[property.businessStatus] ?? "AVAILABLE",
    rejectionReason: property.verificationNote,
    moderationNote: property.moderationNote ?? null,
    moderatedAt: property.moderatedAt?.toISOString() ?? null,
    moderatedBy: property.moderator?.fullName ?? null,
    activeInquiries: property._count?.inquiries ?? 0,
    primaryPhotoUrl: primary ? publicImageUrl(primary.storagePath) : null,
    // Dipakai formulir ubah agar foto lama bisa diurutkan, dijadikan utama,
    // atau dihapus tanpa perlu memuat ulang dari API.
    images: (property.images ?? []).map(serializeImage),
    version: 0,
    createdAt: property.createdAt.toISOString(),
    updatedAt: property.updatedAt.toISOString(),
  };
}

/** Profil agen untuk navbar/pengaturan. */
export async function getAgentProfileView(agentId) {
  const db = getDb();
  const profile = await db.profile.findUnique({
    where: { id: agentId },
    select: { id: true, fullName: true, phone: true },
  });
  if (!profile) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Profil agen tidak ditemukan.", { status: 404 });
  }
  const emails = await getEmailsByIds([agentId]);
  const avatarRows = await db.$queryRaw`
    SELECT raw_user_meta_data->>'avatar_path' AS "avatarPath"
    FROM auth.users WHERE id = ${agentId}::uuid LIMIT 1
  `.catch(() => []);

  return {
    id: profile.id,
    name: profile.fullName,
    email: emails.get(agentId) ?? "",
    phone: profile.phone ?? "",
    agencyName: "SANG Group",
    agentCode: `AGT-${profile.id.slice(0, 8).toUpperCase()}`,
    avatarUrl: avatarUrlFromPath(avatarRows[0]?.avatarPath),
  };
}

/** Path metadata avatar → URL publik yang bisa dirender <img>. */
function avatarUrlFromPath(path) {
  if (!path) return null;
  return publicImageUrl(path);
}

/** Data dashboard versi lama; dipakai UI sampai halaman SRS selesai. */
export async function getAgentDashboard(agentId) {
  const db = getDb();
  const [profile, properties, inquiries, avatarRows] = await Promise.all([
    db.profile.findUnique({
      where: { id: agentId },
      select: { id: true, fullName: true, phone: true },
    }),
    db.property.findMany({
      where: { ownerId: agentId },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        project: true,
        category: true,
        moderator: { select: { id: true, fullName: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        _count: {
          select: {
            inquiries: {
              where: {
                status: { in: ACTIVE_INQUIRY_STATUSES },
                assignedById: agentId,
              },
            },
          },
        },
      },
    }),
    db.propertyInquiry.findMany({
      where: { assignedById: agentId },
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        buyer: { select: { id: true, fullName: true, phone: true } },
        updates: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { note: true, createdAt: true },
        },
        property: {
          select: {
            id: true,
            title: true,
            price: true,
            slug: true,
            project: { select: { name: true } },
          },
        },
      },
    }),
    db
      .$queryRaw`
        SELECT raw_user_meta_data->>'avatar_path' AS "avatarPath"
        FROM auth.users WHERE id = ${agentId}::uuid LIMIT 1
      `
      .catch(() => []),
  ]);

  if (!profile) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Profil agen tidak ditemukan.", { status: 404 });
  }

  const emails = await getEmailsByIds([
    profile.id,
    ...inquiries.map((inquiry) => inquiry.buyerId),
  ]);

  const legacyProperties = properties.map(legacyProperty);
  const sold = legacyProperties.filter((property) => property.saleStatus === "SOLD");

  const summary = {
    totalProperties: legacyProperties.length,
    pendingVerification: legacyProperties.filter((p) => p.listingStatus === "PENDING").length,
    activeInquiries: legacyProperties.reduce((sum, p) => sum + p.activeInquiries, 0),
    soldProperties: sold.length,
    soldValue: sold.reduce((sum, p) => sum + p.price, 0),
    availableCount: legacyProperties.filter((p) => p.saleStatus === "AVAILABLE").length,
    bookedCount: legacyProperties.filter((p) => p.saleStatus === "BOOKED").length,
    activeListingValue: legacyProperties
      .filter((p) => p.listingStatus === "VERIFIED" && p.saleStatus !== "SOLD")
      .reduce((sum, p) => sum + p.price, 0),
  };

  return {
    agent: {
      id: profile.id,
      name: profile.fullName,
      email: emails.get(profile.id) ?? "",
      phone: profile.phone ?? "",
      agencyName: "SANG Group",
      agentCode: `AGT-${profile.id.slice(0, 8).toUpperCase()}`,
      avatarUrl: avatarUrlFromPath(avatarRows[0]?.avatarPath),
    },
    summary,
    properties: legacyProperties,
    inquiries: inquiries.map((inquiry) => ({
      id: inquiry.id,
      ticket: `#INQ-${inquiry.createdAt.getUTCFullYear()}-${inquiry.id.slice(0, 4).toUpperCase()}`,
      type: inquiry.inquiryType === "kunjungan" ? "VISIT" : "INTEREST",
      status:
        {
          menunggu: "PENDING",
          dihubungi: "CONFIRMED",
          kunjungan_dijadwalkan: "RESCHEDULED",
          selesai: "COMPLETED",
          dibatalkan: "CANCELLED",
          ditolak: "REJECTED",
        }[inquiry.status] ?? "PENDING",
      createdAt: inquiry.createdAt.toISOString(),
      scheduledAt: inquiry.scheduledAt?.toISOString() ?? inquiry.proposedVisitAt?.toISOString() ?? null,
      message: inquiry.message,
      offerPrice: inquiry.offerPrice == null ? null : Number(inquiry.offerPrice),
      sellerNote: inquiry.updates[0]?.note ?? null,
      buyer: {
        id: inquiry.buyer.id,
        name: inquiry.buyer.fullName,
        phone: inquiry.status === "menunggu" ? "" : (inquiry.buyer.phone ?? ""),
        email: emails.get(inquiry.buyerId) ?? "",
      },
      property: {
        id: inquiry.property.id,
        title: inquiry.property.title,
        price: Number(inquiry.property.price),
        unit: inquiry.property.slug,
        cluster: inquiry.property.project?.name ?? "—",
      },
    })),
  };
}

/** Antrean verifikasi versi lama (dipakai halaman /admin saat ini). */
export async function listPendingVerifications({ page = 1, pageSize = 20 } = {}) {
  const result = await listAdminProperties({ page, pageSize, verificationStatus: "pending" });
  const emails = await getEmailsByIds(result.items.map((item) => item.owner?.id));

  return {
    ...result,
    items: result.items.map((item) => ({
      ...item,
      cluster: item.project?.name ?? "—",
      unit: item.slug,
      category: item.category?.name ?? "—",
      city: item.project?.name ?? "—",
      photoCount: item.images?.length ?? 0,
      listingStatus: "PENDING",
      saleStatus: { tersedia: "AVAILABLE", dipesan: "BOOKED", terjual: "SOLD" }[item.businessStatus],
      agent: {
        id: item.owner?.id,
        fullName: item.owner?.fullName,
        email: emails.get(item.owner?.id) ?? "",
      },
    })),
  };
}
