import "server-only";

import { getDb } from "@/lib/db/client";
import {
  pickNextAssignee,
  responseDeadline,
  RESPONSE_WINDOW_MS,
} from "@/lib/domain/inquiry-assignment";
import {
  ACTIVE_INQUIRY_STATUSES,
  INQUIRY_TRANSITIONS,
} from "@/lib/domain/inquiry-status";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { logger } from "@/lib/logging/logger";
import {
  createNotification,
  createNotificationsFor,
  enqueueAll,
  NOTIFICATION_TYPES,
} from "@/lib/services/notifications";
import { publicImageUrl } from "@/lib/storage/supabase-storage";

/**
 * Pengajuan kunjungan/minat beli (SRS §3.5, §7, VL-13..VL-18).
 */

export { ACTIVE_INQUIRY_STATUSES, INQUIRY_TRANSITIONS };


const INQUIRY_INCLUDE = {
  property: {
    include: {
      project: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
    },
  },
  buyer: { select: { id: true, fullName: true, phone: true } },
  assignee: { select: { id: true, fullName: true } },
  updates: {
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      oldStatus: true,
      newStatus: true,
      note: true,
      createdAt: true,
      actor: { select: { id: true, fullName: true } },
    },
  },
};

/**
 * Tandai transaksi sebagai perubahan penugasan.
 *
 * Trigger `guard_inquiry_status` hanya mengizinkan status aktif kembali ke
 * `menunggu` (reassign/pengalihan) di transaksi yang membawa penanda ini,
 * sehingga matriks transisi normal tetap terjaga.
 */
async function markAssignmentChange(tx) {
  await tx.$executeRawUnsafe(`SELECT set_config('app.inquiry_assignment', 'on', true)`);
}

/** Daftar agen yang ikut giliran round-robin (aktif saja). */
async function activeAgents(tx) {
  return tx.profile.findMany({
    where: { role: "agent", isActive: true },
    select: { id: true, fullName: true },
    orderBy: { id: "asc" },
  });
}

/** Agen aktif untuk pilihan reassign di halaman admin. */
export async function listAssignableAgents() {
  const db = getDb();
  return db.profile.findMany({
    where: { role: "agent", isActive: true },
    select: { id: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
}

/**
 * Tentukan agen penerima berikutnya dan perbarui cursor giliran.
 *
 * Pemilik listing diprioritaskan sekali (K1); `ownerAlreadyTried` dipakai saat
 * mengalihkan pengajuan yang sebelumnya sudah diterima pemilik. Bila tidak ada
 * agen aktif, hasilnya `null` dan admin yang harus menangani.
 *
 * @returns {Promise<{ agent: { id: string, fullName?: string } | null, source: string }>}
 */
async function assignNext(
  tx,
  { ownerId = null, ownerAlreadyTried = false, lastAgentId = null, excludeId = null } = {},
) {
  let agents = await activeAgents(tx);
  if (excludeId) agents = agents.filter((agent) => agent.id !== excludeId);

  const { agent, source } = pickNextAssignee({
    agents,
    ownerId,
    lastAgentId,
    ownerAlreadyTried,
  });

  if (agent) {
    await tx.inquiryAssignmentCursor.upsert({
      where: { id: "global" },
      update: { lastAgentId: agent.id },
      create: { id: "global", lastAgentId: agent.id },
    });
  }

  return { agent, source };
}

/** Semua admin aktif — penerima notifikasi ketika tidak ada agen tersedia. */
async function adminIds(tx) {
  const rows = await tx.profile.findMany({
    where: { role: "admin", isActive: true },
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/**
 * Notifikasi penugasan. Dipakai saat pengajuan dibuat maupun dialihkan.
 * @returns {Promise<string[]>} id notifikasi untuk di-enqueue setelah commit
 */
async function notifyAssignment(tx, { inquiryId, agent, source, title, body }) {
  if (agent) {
    const row = await createNotification(tx, {
      userId: agent.id,
      type:
        source === "reassign" || source === "round_robin_transfer"
          ? NOTIFICATION_TYPES.INQUIRY_REASSIGNED
          : NOTIFICATION_TYPES.INQUIRY_CREATED,
      title,
      body,
      url: "/dashboard/penjual/pengajuan",
      dedupeKey: `inquiry:${inquiryId}:assigned:${source}:${Date.now()}`,
    });
    return row ? [row.id] : [];
  }

  return createNotificationsFor(tx, await adminIds(tx), () => ({
    type: NOTIFICATION_TYPES.INQUIRY_UNASSIGNED,
    title: "Kunjungan tanpa agen",
    body,
    url: "/admin/pengajuan",
    dedupeKey: `inquiry:${inquiryId}:unassigned:${Date.now()}`,
  }));
}

/** Kontak pembeli hanya untuk admin, atau agen penerima setelah merespons (K4). */
function maySeeBuyerContact(user, inquiry) {
  if (user.role === "admin") return true;
  if (user.role !== "agent") return false;
  return inquiry.assignedById === user.id && inquiry.status !== "menunggu";
}

function serializeInquiry(
  inquiry,
  { includeBuyerContact = false, includeAgentName = true, includeInternalNotes = true } = {},
) {
  const primary = inquiry.property.images?.[0] ?? null;
  const updates = includeInternalNotes
    ? inquiry.updates
    : inquiry.updates.filter((update) => !update.note?.startsWith("[sistem]"));
  return {
    id: inquiry.id,
    inquiryType: inquiry.inquiryType,
    message: inquiry.message,
    status: inquiry.status,
    createdAt: inquiry.createdAt.toISOString(),
    updatedAt: inquiry.updatedAt.toISOString(),
    preferredAt: inquiry.preferredAt?.toISOString() ?? null,
    scheduledAt: inquiry.scheduledAt?.toISOString() ?? null,
    property: {
      id: inquiry.property.id,
      slug: inquiry.property.slug,
      title: inquiry.property.title,
      price: Number(inquiry.property.price),
      businessStatus: inquiry.property.businessStatus,
      project: inquiry.property.project,
      primaryImageUrl: primary ? publicImageUrl(primary.storagePath) : null,
    },
    buyer: {
      id: inquiry.buyer.id,
      fullName: inquiry.buyer.fullName,
      ...(includeBuyerContact ? { phone: inquiry.buyer.phone } : {}),
    },
    assignment: {
      agentId: inquiry.assignedById ?? null,
      // K4: nama agen hanya dibuka untuk pembeli setelah kunjungan dikonfirmasi.
      agentName: includeAgentName ? (inquiry.assignee?.fullName ?? null) : null,
      source: inquiry.assignmentSource ?? null,
      assignedAt: inquiry.assignedAt?.toISOString() ?? null,
      claimedAt: inquiry.claimedAt?.toISOString() ?? null,
      responseDueAt: inquiry.assignedById
        ? new Date(
            (inquiry.assignedAt ?? inquiry.createdAt).getTime() + RESPONSE_WINDOW_MS,
          ).toISOString()
        : null,
    },
    updates: updates.map((update) => ({
      id: update.id,
      oldStatus: update.oldStatus,
      newStatus: update.newStatus,
      note: update.note,
      actorName: update.actor?.fullName ?? null,
      createdAt: update.createdAt.toISOString(),
    })),
  };
}

/**
 * Pembeli mengirim pengajuan (FR-27, FR-30).
 * @param {string} buyerId
 * @param {{ propertyId: string, inquiryType: "kunjungan"|"minat_beli", message?: string, preferredAt?: string|null }} input
 */
export async function createInquiry(buyerId, input) {
  const db = getDb();
  const property = await db.property.findFirst({
    where: { id: input.propertyId, verificationStatus: "approved" },
    select: {
      id: true,
      title: true,
      ownerId: true,
      businessStatus: true,
    },
  });

  if (!property) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Properti tidak ditemukan di katalog.", {
      status: 404,
    });
  }
  if (property.businessStatus === "terjual") {
    throw new AppError(ERROR_CODES.CONFLICT, "Properti ini sudah terjual.", { status: 409 });
  }
  if (property.ownerId === buyerId) {
    throw new AppError(ERROR_CODES.FORBIDDEN, "Anda tidak bisa mengajukan properti sendiri.", {
      status: 403,
    });
  }

  const preferredAt = input.preferredAt ? new Date(input.preferredAt) : null;
  if (input.inquiryType === "kunjungan" && !preferredAt) {
    throw new AppError(ERROR_CODES.VALIDATION, "Jadwal kunjungan wajib diisi.", {
      status: 422,
      fieldErrors: { preferredAt: "Pilih tanggal kunjungan yang diusulkan" },
    });
  }
  if (preferredAt && Number.isNaN(preferredAt.getTime())) {
    throw new AppError(ERROR_CODES.VALIDATION, "Jadwal usulan tidak valid.", {
      status: 422,
      fieldErrors: { preferredAt: "Jadwal usulan tidak valid" },
    });
  }
  if (preferredAt && preferredAt.getTime() < Date.now()) {
    throw new AppError(ERROR_CODES.VALIDATION, "Jadwal usulan tidak boleh di masa lalu.", {
      status: 422,
      fieldErrors: { preferredAt: "Pilih tanggal kunjungan yang akan datang" },
    });
  }

  try {
    const { inquiryId, notificationIds } = await db.$transaction(async (tx) => {
      // Pemilik listing mendapat giliran pertama (K1), lalu round-robin.
      const { agent, source } = await assignNext(tx, { ownerId: property.ownerId });

      const inquiry = await tx.propertyInquiry.create({
        data: {
          buyerId,
          propertyId: input.propertyId,
          inquiryType: input.inquiryType,
          message: input.message ? input.message : null,
          preferredAt,
          // Constraint `property_inquiries_visit_schedule_required` membaca
          // kolom ini untuk pengajuan bertipe kunjungan.
          proposedVisitAt: preferredAt,
          status: "menunggu",
          assignedById: agent?.id ?? null,
          assignedAt: agent ? new Date() : null,
          assignmentSource: agent ? source : null,
        },
        select: { id: true },
      });

      await tx.inquiryUpdate.create({
        data: {
          inquiryId: inquiry.id,
          actorId: buyerId,
          oldStatus: null,
          newStatus: "menunggu",
          note: agent
            ? `[sistem] Ditugaskan ke ${agent.fullName ?? "agen"} (${
                source === "owner" ? "pemilik listing" : "round-robin"
              }).`
            : "[sistem] Belum ada agen aktif; menunggu penugasan admin.",
        },
      });

      const scheduleLabel = preferredAt
        ? ` Usulan kunjungan ${preferredAt.toLocaleString("id-ID", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Jakarta",
          })} WIB.`
        : "";

      const ids = await notifyAssignment(tx, {
        inquiryId: inquiry.id,
        agent,
        source,
        title:
          input.inquiryType === "kunjungan"
            ? "Permintaan kunjungan baru"
            : "Minat beli baru",
        body: agent
          ? `${property.title}.${scheduleLabel} Segera tindak lanjuti di dashboard.`
          : `${property.title}.${scheduleLabel} Tidak ada agen aktif; tugaskan manual di halaman pengajuan.`,
      });

      return { inquiryId: inquiry.id, notificationIds: ids };
    });

    await enqueueAll(notificationIds);
    logger.info(
      { event: "inquiry.created", inquiryId, ownerId: property.ownerId },
      "Pengajuan baru",
    );

    return getInquiryForUser({ id: buyerId, role: "buyer" }, inquiryId);
  } catch (error) {
    if (error?.code === "P2002") {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "Sudah ada pengajuan aktif untuk properti ini. Tunggu tanggapan agen.",
        { status: 409 },
      );
    }
    throw error;
  }
}

/** Ambil pengajuan yang boleh dilihat pengguna (FR-29, BH-23). */
export async function getInquiryForUser(user, inquiryId) {
  const db = getDb();
  const inquiry = await db.propertyInquiry.findFirst({
    where: {
      id: inquiryId,
      ...(user.role === "admin"
        ? {}
        : user.role === "agent"
          ? { assignedById: user.id }
          : { buyerId: user.id }),
    },
    include: INQUIRY_INCLUDE,
  });

  if (!inquiry) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Pengajuan tidak ditemukan.", { status: 404 });
  }

  const isBuyer = user.role === "buyer";
  return serializeInquiry(inquiry, {
    includeBuyerContact: maySeeBuyerContact(user, inquiry),
    // K4: pembeli baru melihat nama agen setelah kunjungan dikonfirmasi.
    includeAgentName: !isBuyer || Boolean(inquiry.scheduledAt),
    includeInternalNotes: !isBuyer,
  });
}

/** Daftar pengajuan milik pembeli. */
export async function listBuyerInquiries(buyerId, { page = 1, pageSize = 20 } = {}) {
  const db = getDb();
  const where = { buyerId };

  // Daftar + hitungan dibaca paralel, bukan `$transaction([...])`: transaksi
  // interaktif di pooler Supabase sering melewati batas 5 detik (P2028),
  // sementara pembacaan halaman tidak perlu atomik.
  const [total, rows] = await Promise.all([
    db.propertyInquiry.count({ where }),
    db.propertyInquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: INQUIRY_INCLUDE,
    }),
  ]);

  return {
    items: rows.map((row) =>
      serializeInquiry(row, {
        includeAgentName: Boolean(row.scheduledAt),
        includeInternalNotes: false,
      }),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Daftar pengajuan yang ditugaskan ke agen (FR-35). */
export async function listAgentInquiries(
  agentId,
  { page = 1, pageSize = 20, status = "", inquiryType = "" } = {},
) {
  const db = getDb();
  const where = {
    assignedById: agentId,
    ...(status ? { status } : {}),
    ...(inquiryType ? { inquiryType } : {}),
  };

  const [total, rows] = await Promise.all([
    db.propertyInquiry.count({ where }),
    db.propertyInquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: INQUIRY_INCLUDE,
    }),
  ]);

  return {
    items: rows.map((row) =>
      serializeInquiry(row, {
        includeBuyerContact: maySeeBuyerContact({ id: agentId, role: "agent" }, row),
      }),
    ),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** Rekap pengajuan untuk admin (FR-42). */
export async function listAllInquiries({
  page = 1,
  pageSize = 20,
  status = "",
  assignment = "",
} = {}) {
  const db = getDb();
  const where = {
    ...(status ? { status } : {}),
    ...(assignment === "unassigned" ? { assignedById: null } : {}),
  };
  const [total, rows] = await Promise.all([
    db.propertyInquiry.count({ where }),
    db.propertyInquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: INQUIRY_INCLUDE,
    }),
  ]);

  return {
    items: rows.map((row) => serializeInquiry(row, { includeBuyerContact: true })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/**
 * Alihkan pengajuan ke agen berikutnya (round-robin).
 * Dipakai saat agen menolak dan oleh sweep batas waktu 24 jam.
 *
 * @returns {Promise<{ agent: object | null, notificationIds: string[] }>}
 */
async function transferToNextAgent(tx, { inquiry, actorId, note, title }) {
  const { agent } = await assignNext(tx, {
    ownerId: inquiry.property.ownerId,
    ownerAlreadyTried: true,
    excludeId: inquiry.assignedById,
  });

  await markAssignmentChange(tx);
  const updated = await tx.propertyInquiry.updateMany({
    where: {
      id: inquiry.id,
      status: inquiry.status,
      assignedById: inquiry.assignedById,
    },
    data: {
      status: "menunggu",
      assignedById: agent?.id ?? null,
      assignedAt: agent ? new Date() : null,
      assignmentSource: agent ? "round_robin_transfer" : null,
      claimedAt: null,
      // Jadwal lama batal; agen baru harus mengonfirmasi ulang.
      scheduledAt: null,
    },
  });
  if (updated.count === 0) {
    throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan sudah berubah. Muat ulang halaman.", {
      status: 409,
    });
  }

  await tx.inquiryUpdate.create({
    data: {
      inquiryId: inquiry.id,
      actorId,
      oldStatus: inquiry.status,
      newStatus: "menunggu",
      note: agent
        ? `[sistem] ${note} Dialihkan ke ${agent.fullName ?? "agen"} (round-robin).`
        : `[sistem] ${note} Tidak ada agen lain; menunggu penugasan admin.`,
    },
  });

  const notificationIds = await notifyAssignment(tx, {
    inquiryId: inquiry.id,
    agent,
    source: "round_robin_transfer",
    title,
    body: agent
      ? `${inquiry.property.title}. Pengajuan dialihkan kepada Anda; segera tindak lanjuti di dashboard.`
      : `${inquiry.property.title}. Tidak ada agen aktif; tugaskan manual di halaman pengajuan.`,
  });

  return { agent, notificationIds };
}

/**
 * Agen/admin memperbarui status pengajuan (FR-36, VL-17).
 * @param {{ id: string, role: string }} actor
 */
export async function updateInquiryStatus(actor, inquiryId, { status, note = "", scheduledAt = null }) {
  const db = getDb();

  const inquiry = await db.propertyInquiry.findFirst({
    where: {
      id: inquiryId,
      ...(actor.role === "admin" ? {} : { assignedById: actor.id }),
    },
    include: {
      property: { select: { title: true, ownerId: true } },
    },
  });
  if (!inquiry) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Pengajuan tidak ditemukan.", { status: 404 });
  }

  // Penolakan oleh agen bukan status final: pengajuan dialihkan ke agen
  // berikutnya agar lead tidak hilang. Penolakan oleh admin tetap final.
  if (actor.role === "agent" && status === "ditolak") {
    if (!ACTIVE_INQUIRY_STATUSES.includes(inquiry.status)) {
      throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan ini sudah final.", { status: 409 });
    }
    const { notificationIds } = await db.$transaction((tx) =>
      transferToNextAgent(tx, {
        inquiry,
        actorId: actor.id,
        note: note?.trim() ? note.trim().slice(0, 400) : "Agen penerima menolak pengajuan.",
        title: "Pengajuan dialihkan ke Anda",
      }),
    );
    await enqueueAll(notificationIds);
    logger.info(
      { event: "inquiry.transferred", inquiryId, actorId: actor.id },
      "Pengajuan dialihkan",
    );

    const fresh = await db.propertyInquiry.findUnique({
      where: { id: inquiryId },
      include: INQUIRY_INCLUDE,
    });
    return serializeInquiry(fresh, { includeBuyerContact: false });
  }

  const allowed = INQUIRY_TRANSITIONS[inquiry.status] ?? [];
  if (!allowed.includes(status) || status === "dibatalkan") {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      `Status ${inquiry.status} tidak bisa diubah menjadi ${status}.`,
      { status: 409 },
    );
  }

  // Jadwal pasti hanya disimpan saat kunjungan benar-benar dijadwalkan.
  // Bila agen tidak mengisi tanggal baru, usulan pembeli dipakai sebagai
  // fallback agar jadwal yang sudah disepakati tidak hilang.
  let resolvedSchedule = inquiry.scheduledAt ?? null;
  if (status === "kunjungan_dijadwalkan") {
    const candidate = scheduledAt ?? inquiry.preferredAt ?? null;
    const date = candidate ? new Date(candidate) : null;
    if (!date || Number.isNaN(date.getTime())) {
      throw new AppError(ERROR_CODES.VALIDATION, "Jadwal kunjungan wajib diisi.", {
        status: 422,
        fieldErrors: { scheduledAt: "Pilih tanggal dan jam kunjungan" },
      });
    }
    if (date.getTime() < Date.now()) {
      throw new AppError(ERROR_CODES.VALIDATION, "Jadwal kunjungan tidak boleh di masa lalu.", {
        status: 422,
        fieldErrors: { scheduledAt: "Pilih jadwal kunjungan yang akan datang" },
      });
    }
    resolvedSchedule = date;
  }

  const scheduleLabel =
    status === "kunjungan_dijadwalkan" && resolvedSchedule
      ? ` Jadwal kunjungan: ${resolvedSchedule.toLocaleString("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Jakarta",
        })} WIB.`
      : "";

  // K4: nama agen baru boleh terlihat pembeli setelah kunjungan dikonfirmasi.
  const actorProfile =
    actor.role === "agent" && (status === "kunjungan_dijadwalkan" || status === "selesai")
      ? await db.profile.findUnique({ where: { id: actor.id }, select: { fullName: true } })
      : null;
  const agentLabel = actorProfile?.fullName ? ` Ditangani oleh ${actorProfile.fullName}.` : "";

  // Agen yang merespons pertama kali dianggap mengklaim pengajuan.
  const claimedAt =
    actor.role === "agent" && inquiry.status === "menunggu"
      ? (inquiry.claimedAt ?? new Date())
      : null;

  const notificationId = await db.$transaction(async (tx) => {
    const updated = await tx.propertyInquiry.updateMany({
      where: {
        id: inquiryId,
        status: inquiry.status,
        ...(actor.role === "agent" ? { assignedById: actor.id } : {}),
      },
      data: {
        status,
        ...(status === "kunjungan_dijadwalkan" ? { scheduledAt: resolvedSchedule } : {}),
        ...(claimedAt ? { claimedAt } : {}),
      },
    });
    if (updated.count === 0) {
      throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan sudah berubah. Muat ulang halaman.", {
        status: 409,
      });
    }

    const event = await tx.inquiryUpdate.create({
      data: {
        inquiryId,
        actorId: actor.id,
        oldStatus: inquiry.status,
        newStatus: status,
        note: note ? note.slice(0, 500) : null,
      },
      select: { id: true },
    });

    const notification = await tx.notification.create({
      data: {
        userId: inquiry.buyerId,
        type: NOTIFICATION_TYPES.INQUIRY_STATUS,
        title:
          status === "selesai"
            ? "Pengajuan Anda selesai"
            : status === "ditolak"
              ? "Pengajuan Anda ditolak"
              : "Ada kabar dari agen",
        body: `${inquiry.property.title} — status pengajuan kini ${status.replaceAll("_", " ")}.${scheduleLabel}${agentLabel}`,
        url: "/akun",
        dedupeKey: `inquiry:${inquiryId}:event:${event.id}`,
      },
      select: { id: true },
    });

    return notification.id;
  });

  await enqueueAll([notificationId]);
  logger.info(
    { event: "inquiry.status", inquiryId, status, actorId: actor.id },
    "Status pengajuan",
  );

  return getInquiryForUser(actor, inquiryId);
}

/**
 * Admin memindahkan pengajuan ke agen lain (K3).
 * Status aktif dikembalikan ke `menunggu` agar agen baru mulai dari awal.
 */
export async function reassignInquiry(actor, inquiryId, { agentId, note = "" } = {}) {
  if (actor.role !== "admin") {
    throw new AppError(ERROR_CODES.FORBIDDEN, "Hanya admin yang bisa reassign.", { status: 403 });
  }

  const trimmed = String(note ?? "").trim();
  if (trimmed.length < 5) {
    throw new AppError(ERROR_CODES.VALIDATION, "Alasan reassign wajib diisi (min. 5 karakter).", {
      status: 422,
      fieldErrors: { note: "Tulis alasan reassign minimal 5 karakter" },
    });
  }

  const db = getDb();
  const [inquiry, agent] = await Promise.all([
    db.propertyInquiry.findUnique({
      where: { id: inquiryId },
      include: { property: { select: { title: true } } },
    }),
    db.profile.findFirst({
      where: { id: agentId, role: "agent", isActive: true },
      select: { id: true, fullName: true },
    }),
  ]);

  if (!inquiry) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Pengajuan tidak ditemukan.", { status: 404 });
  }
  if (!agent) {
    throw new AppError(ERROR_CODES.VALIDATION, "Agen tujuan tidak ditemukan atau tidak aktif.", {
      status: 422,
      fieldErrors: { agentId: "Pilih agen aktif" },
    });
  }
  if (!ACTIVE_INQUIRY_STATUSES.includes(inquiry.status)) {
    throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan sudah final dan tidak bisa di-reassign.", {
      status: 409,
    });
  }

  const oldSchedule = inquiry.scheduledAt
    ? ` Jadwal lama ${inquiry.scheduledAt.toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      })} WIB dibatalkan.`
    : "";

  const notificationIds = await db.$transaction(async (tx) => {
    await markAssignmentChange(tx);
    const updated = await tx.propertyInquiry.updateMany({
      where: {
        id: inquiryId,
        status: inquiry.status,
        assignedById: inquiry.assignedById,
      },
      data: {
        assignedById: agent.id,
        assignedAt: new Date(),
        assignmentSource: "reassign",
        claimedAt: null,
        status: "menunggu",
        scheduledAt: null,
      },
    });
    if (updated.count === 0) {
      throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan sudah diubah admin lain. Muat ulang.", {
        status: 409,
      });
    }

    await tx.inquiryAssignmentCursor.upsert({
      where: { id: "global" },
      update: { lastAgentId: agent.id },
      create: { id: "global", lastAgentId: agent.id },
    });

    await tx.inquiryUpdate.create({
      data: {
        inquiryId,
        actorId: actor.id,
        oldStatus: inquiry.status,
        newStatus: "menunggu",
        note: `[sistem] Reassign admin ke ${agent.fullName ?? "agen"}: ${trimmed}${oldSchedule}`.slice(
          0,
          500,
        ),
      },
    });

    return notifyAssignment(tx, {
      inquiryId,
      agent,
      source: "reassign",
      title: "Pengajuan dialihkan ke Anda",
      body: `${inquiry.property.title}. Admin menugaskan pengajuan ini kepada Anda; segera tindak lanjuti.`,
    });
  });

  await enqueueAll(notificationIds);
  logger.info(
    { event: "inquiry.reassigned", inquiryId, agentId: agent.id, actorId: actor.id },
    "Pengajuan di-reassign",
  );

  return getInquiryForUser(actor, inquiryId);
}

/**
 * Sapu pengajuan `menunggu` yang melewati batas respons 24 jam (K2).
 * Dipanggil dari rute cron; aman dijalankan berulang karena setiap
 * pemindahan memakai lock status + assignedById.
 */
export async function sweepOverdueInquiries({ now = new Date(), limit = 50 } = {}) {
  const db = getDb();
  const rows = await db.propertyInquiry.findMany({
    where: {
      status: "menunggu",
      assignedById: { not: null },
      assignedAt: { lt: responseDeadline(now) },
    },
    include: { property: { select: { title: true, ownerId: true } } },
    orderBy: { assignedAt: "asc" },
    take: limit,
  });

  let transferred = 0;
  let escalated = 0;

  for (const inquiry of rows) {
    try {
      const { agent, notificationIds } = await db.$transaction((tx) =>
        transferToNextAgent(tx, {
          inquiry,
          actorId: inquiry.assignedById,
          note: "Tidak direspons dalam 24 jam.",
          title: "Pengajuan dialihkan ke Anda",
        }),
      );
      await enqueueAll(notificationIds);
      if (agent) transferred += 1;
      else escalated += 1;
    } catch (error) {
      // 409 = admin/agen lain sudah mengubah pengajuan ini lebih dulu.
      if (error?.code === ERROR_CODES.CONFLICT || error?.status === 409) {
        logger.warn({ event: "inquiry.sweep.skip", inquiryId: inquiry.id }, "Pengajuan berubah");
        continue;
      }
      throw error;
    }
  }

  return { scanned: rows.length, transferred, escalated };
}

/** Pembeli membatalkan pengajuan aktif (BR-29). */
export async function cancelInquiry(buyerId, inquiryId, reason = "") {
  const db = getDb();
  const inquiry = await db.propertyInquiry.findFirst({
    where: { id: inquiryId, buyerId },
    include: { property: { select: { title: true, ownerId: true } } },
  });
  if (!inquiry) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Pengajuan tidak ditemukan.", { status: 404 });
  }
  if (!ACTIVE_INQUIRY_STATUSES.includes(inquiry.status)) {
    throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan ini sudah final.", { status: 409 });
  }

  const notificationIds = await db.$transaction(async (tx) => {
    const updated = await tx.propertyInquiry.updateMany({
      where: { id: inquiryId, status: inquiry.status },
      data: { status: "dibatalkan" },
    });
    if (updated.count === 0) {
      throw new AppError(ERROR_CODES.CONFLICT, "Pengajuan sudah berubah.", { status: 409 });
    }

    const event = await tx.inquiryUpdate.create({
      data: {
        inquiryId,
        actorId: buyerId,
        oldStatus: inquiry.status,
        newStatus: "dibatalkan",
        note: reason ? reason.slice(0, 500) : null,
      },
      select: { id: true },
    });

    // Penerima pembatalan adalah agen yang ditugaskan; bila belum ada agen,
    // seluruh admin diberi tahu agar lead tidak menggantung.
    const recipients = inquiry.assignedById
      ? [inquiry.assignedById]
      : await adminIds(tx);
    return createNotificationsFor(tx, recipients, (userId) => ({
      type: NOTIFICATION_TYPES.INQUIRY_CANCELLED,
      title: "Pengajuan dibatalkan pembeli",
      body: inquiry.property.title,
      url: inquiry.assignedById ? "/dashboard/penjual/pengajuan" : "/admin/pengajuan",
      dedupeKey: `inquiry:${inquiryId}:event:${event.id}:${userId}`,
    }));
  });

  await enqueueAll(notificationIds);
  return getInquiryForUser({ id: buyerId, role: "buyer" }, inquiryId);
}

// --- Adapter status lama untuk UI dashboard (sementara) -----------------

const LEGACY_TO_SRS = {
  CONFIRMED: "dihubungi",
  RESCHEDULED: "kunjungan_dijadwalkan",
  REJECTED: "ditolak",
  COMPLETED: "selesai",
};

/** Dipakai Server Action pengajuan versi UI lama. */
export async function sellerTransition(agentId, inquiryId, input) {
  const status = LEGACY_TO_SRS[input.next];
  if (!status) {
    throw new AppError(ERROR_CODES.VALIDATION, "Status tindak lanjut tidak dikenal.", {
      status: 422,
    });
  }
  return updateInquiryStatus({ id: agentId, role: "agent" }, inquiryId, {
    status,
    note: input.note ?? "",
    scheduledAt: input.scheduledAt ?? null,
  });
}
