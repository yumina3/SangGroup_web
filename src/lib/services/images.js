import "server-only";

import { getDb } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { createNotificationsFor, enqueueAll, NOTIFICATION_TYPES } from "@/lib/services/notifications";
import {
  createPropertySignedUploadUrl,
  deletePropertyImageFile,
  MAX_IMAGES_PER_PROPERTY,
  publicImageUrl,
  uploadPropertyImage,
  validateImageFile,
  verifyUploadedPropertyObject,
} from "@/lib/storage/supabase-storage";

/**
 * Foto properti: satu baris `property_images` per berkas, isi di Supabase
 * Storage. Semua perubahan foto pada listing approved mengembalikannya ke
 * antrean verifikasi (BR-22).
 */

async function requireOwnedProperty(agentId, propertyId, select = { id: true, ownerId: true, verificationStatus: true }) {
  const db = getDb();
  const property = await db.property.findFirst({
    where: { id: propertyId, ownerId: agentId },
    select,
  });
  if (!property) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Listing tidak ditemukan.", { status: 404 });
  }
  return property;
}

async function notifyAdminsForImageChange(tx, db, property, propertyId) {
  if (property.verificationStatus !== "approved") return [];
  await tx.property.update({
    where: { id: propertyId },
    data: { verificationStatus: "pending", verificationNote: null, verifiedAt: null, verifiedById: null },
  });
  const admins = await db.profile.findMany({ where: { role: "admin", isActive: true }, select: { id: true } });
  return createNotificationsFor(tx, admins.map((admin) => admin.id), (userId) => ({
    userId,
    type: NOTIFICATION_TYPES.PROPERTY_SUBMITTED,
    title: "Listing menunggu verifikasi ulang",
    body: "Foto listing diubah oleh penjual dan perlu diperiksa kembali.",
    url: "/dashboard/admin/properti",
    dedupeKey: `property:${propertyId}:photo-update:${Date.now()}:${userId}`,
  }));
}

function serializeImage(image) {
  return {
    id: image.id,
    storagePath: image.storagePath,
    url: publicImageUrl(image.storagePath),
    altText: image.altText,
    sortOrder: image.sortOrder,
    isPrimary: image.isPrimary,
    createdAt: image.createdAt.toISOString(),
  };
}

export async function listPropertyImages(agentId, propertyId) {
  const db = getDb();
  await requireOwnedProperty(agentId, propertyId);

  const images = await db.propertyImage.findMany({
    where: { propertyId },
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
  });

  return images.map(serializeImage);
}

/**
 * Unggah satu foto. Input berasal dari multipart Route Handler.
 * @param {string} agentId
 * @param {string} propertyId
 * @param {{ contentType: string, sizeBytes: number, buffer: Buffer, altText?: string }} file
 */
export async function addPropertyImage(agentId, propertyId, file) {
  const db = getDb();
  const property = await requireOwnedProperty(agentId, propertyId, {
    id: true,
    ownerId: true,
    verificationStatus: true,
    _count: { select: { images: true } },
  });

  if (property._count.images >= MAX_IMAGES_PER_PROPERTY) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      `Maksimal ${MAX_IMAGES_PER_PROPERTY} foto per listing.`,
      { status: 409 },
    );
  }

  validateImageFile(file);
  const storagePath = await uploadPropertyImage({
    propertyId,
    contentType: file.contentType,
    buffer: file.buffer,
  });

  try {
    const { created, notificationIds } = await db.$transaction(async (tx) => {
      const images = await tx.propertyImage.findMany({
        where: { propertyId },
        select: { sortOrder: true },
        orderBy: { sortOrder: "asc" },
      });

      const used = new Set(images.map((image) => image.sortOrder));
      let sortOrder = 0;
      while (used.has(sortOrder)) sortOrder += 1;

      const created = await tx.propertyImage.create({
        data: {
          propertyId,
          storagePath,
          altText: (file.altText ?? "").slice(0, 300),
          sortOrder,
          isPrimary: images.length === 0,
        },
      });

      const notificationIds = await notifyAdminsForImageChange(tx, db, property, propertyId);
      return { created, notificationIds };
    });
    await enqueueAll(notificationIds);
    return serializeImage(created);
  } catch (error) {
    await deletePropertyImageFile(storagePath).catch(() => {});
    throw error;
  }
}

export async function removePropertyImage(agentId, propertyId, imageId) {
  const db = getDb();
  const property = await requireOwnedProperty(agentId, propertyId, {
    id: true,
    verificationStatus: true,
  });

  const image = await db.propertyImage.findFirst({
    where: { id: imageId, propertyId },
    select: { id: true, storagePath: true, isPrimary: true },
  });
  if (!image) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Foto tidak ditemukan.", { status: 404 });
  }

  const notificationIds = await db.$transaction(async (tx) => {
    await tx.propertyImage.delete({ where: { id: image.id } });

    if (image.isPrimary) {
      const next = await tx.propertyImage.findFirst({
        where: { propertyId },
        orderBy: { sortOrder: "asc" },
        select: { id: true },
      });
      if (next) {
        await tx.propertyImage.update({ where: { id: next.id }, data: { isPrimary: true } });
      }
    }

    return notifyAdminsForImageChange(tx, db, property, propertyId);
  });
  await enqueueAll(notificationIds);

  await deletePropertyImageFile(image.storagePath).catch(() => {});
}

export async function setPrimaryImage(agentId, propertyId, imageId) {
  const db = getDb();
  const property = await requireOwnedProperty(agentId, propertyId, {
    id: true,
    verificationStatus: true,
  });

  const image = await db.propertyImage.findFirst({
    where: { id: imageId, propertyId },
    select: { id: true },
  });
  if (!image) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Foto tidak ditemukan.", { status: 404 });
  }

  const notificationIds = await db.$transaction(async (tx) => {
    await tx.propertyImage.updateMany({
      where: { propertyId, isPrimary: true, id: { not: imageId } },
      data: { isPrimary: false },
    });
    await tx.propertyImage.update({ where: { id: imageId }, data: { isPrimary: true } });

    return notifyAdminsForImageChange(tx, db, property, propertyId);
  });
  await enqueueAll(notificationIds);
}


/** Atur urutan foto listing; daftar ID harus tepat sama dengan foto milik listing. */
export async function reorderPropertyImages(agentId, propertyId, imageIds) {
  const db = getDb();
  await requireOwnedProperty(agentId, propertyId);
  if (new Set(imageIds).size !== imageIds.length) {
    throw new AppError(ERROR_CODES.VALIDATION, "Daftar foto mengandung ID duplikat.", { status: 422 });
  }
  const current = await db.propertyImage.findMany({ where: { propertyId }, select: { id: true } });
  const currentIds = new Set(current.map((image) => image.id));
  if (currentIds.size !== imageIds.length || imageIds.some((id) => !currentIds.has(id))) {
    throw new AppError(ERROR_CODES.VALIDATION, "Daftar foto tidak sesuai dengan foto listing ini.", { status: 422 });
  }
  await db.$transaction(async (tx) => {
    for (let index = 0; index < imageIds.length; index += 1) {
      // Sort order 10–17 menjadi slot sementara yang masih berada dalam CHECK 0–19.
      await tx.propertyImage.update({ where: { id: imageIds[index] }, data: { sortOrder: 10 + index } });
    }
    for (let index = 0; index < imageIds.length; index += 1) {
      await tx.propertyImage.update({ where: { id: imageIds[index] }, data: { sortOrder: index } });
    }
  });
  return listPropertyImages(agentId, propertyId);
}


/** Signed upload URL hanya untuk pemilik listing; metadata file divalidasi sebelum URL dibuat. */
export async function createImageUploadUrl(agentId, propertyId, file) {
  const db = getDb();
  const property = await requireOwnedProperty(agentId, propertyId, {
    id: true,
    verificationStatus: true,
    _count: { select: { images: true } },
  });
  if (property._count.images >= MAX_IMAGES_PER_PROPERTY) {
    throw new AppError(ERROR_CODES.CONFLICT, `Maksimal ${MAX_IMAGES_PER_PROPERTY} foto per listing.`, { status: 409 });
  }
  validateImageFile(file);
  return createPropertySignedUploadUrl({ propertyId, contentType: file.contentType, sizeBytes: file.sizeBytes });
}

/** Daftarkan metadata foto setelah browser selesai mengunggah melalui signed URL. */
export async function registerUploadedPropertyImage(agentId, propertyId, file) {
  const db = getDb();
  const property = await requireOwnedProperty(agentId, propertyId, {
    id: true, verificationStatus: true, _count: { select: { images: true } },
  });
  if (property._count.images >= MAX_IMAGES_PER_PROPERTY) {
    throw new AppError(ERROR_CODES.CONFLICT, `Maksimal ${MAX_IMAGES_PER_PROPERTY} foto per listing.`, { status: 409 });
  }
  const expectedPrefix = `properties/${propertyId}/`;
  if (!file.storagePath?.startsWith(expectedPrefix)) {
    throw new AppError(ERROR_CODES.FORBIDDEN, "Path foto bukan milik listing ini.", { status: 403 });
  }
  await verifyUploadedPropertyObject(file);
  try {
    const { image, notificationIds } = await db.$transaction(async (tx) => {
      const images = await tx.propertyImage.findMany({ where: { propertyId }, select: { sortOrder: true }, orderBy: { sortOrder: "asc" } });
      const used = new Set(images.map((item) => item.sortOrder));
      let sortOrder = 0;
      while (used.has(sortOrder)) sortOrder += 1;
      const created = await tx.propertyImage.create({
        data: { propertyId, storagePath: file.storagePath, altText: (file.altText ?? "").slice(0, 300), sortOrder, isPrimary: images.length === 0 },
      });
      const notifications = await notifyAdminsForImageChange(tx, db, property, propertyId);
      return { image: created, notificationIds: notifications };
    });
    await enqueueAll(notificationIds);
    return serializeImage(image);
  } catch (error) {
    await deletePropertyImageFile(file.storagePath).catch(() => {});
    throw error;
  }
}
