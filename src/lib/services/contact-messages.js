import "server-only";

import { getDb } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { createNotificationsFor, enqueueAll, NOTIFICATION_TYPES } from "@/lib/services/notifications";

export async function createContactMessage(input) {
  const db = getDb();
  const admins = await db.profile.findMany({ where: { role: "admin", isActive: true }, select: { id: true } });
  const { message, notificationIds } = await db.$transaction(async (tx) => {
    const created = await tx.contactMessage.create({ data: input });
    const ids = await createNotificationsFor(tx, admins.map((admin) => admin.id), (userId) => ({
      userId,
      type: NOTIFICATION_TYPES.CONTACT_RECEIVED,
      title: "Pesan kontak baru",
      body: `${created.name} mengirim pesan tentang ${created.projectName}.`,
      url: "/dashboard/admin/pesan-kontak",
      dedupeKey: `contact:${created.id}:received:${userId}`,
    }));
    return { message: created, notificationIds: ids };
  });
  await enqueueAll(notificationIds);
  return { id: message.id, status: message.status, createdAt: message.createdAt.toISOString() };
}

export async function listContactMessages({ page = 1, pageSize = 25, status = "" } = {}) {
  const db = getDb();
  const where = status ? { status } : {};
  const [items, total] = await Promise.all([
    db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    db.contactMessage.count({ where }),
  ]);
  return { items: items.map((item) => ({ ...item, createdAt: item.createdAt.toISOString(), updatedAt: item.updatedAt.toISOString() })), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function updateContactMessage(id, { status, adminNote = "" }) {
  const db = getDb();
  const existing = await db.contactMessage.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError(ERROR_CODES.NOT_FOUND, "Pesan kontak tidak ditemukan.", { status: 404 });
  const updated = await db.contactMessage.update({ where: { id }, data: { status, adminNote: adminNote || null } });
  return { id: updated.id, status: updated.status, adminNote: updated.adminNote, updatedAt: updated.updatedAt.toISOString() };
}
