import { formatDate, jakartaDayKey } from "@/lib/dashboard/format";
import { getAgentDashboard } from "./agent-data";
import { TASK_TYPES } from "./ui-constants";

export { TASK_TYPES } from "./ui-constants";

/**
 * Tugas tindak lanjut (hanya-baca, diturunkan dari pengajuan nyata).
 *
 * SRS/PRD belum punya entitas tugas, jadi daftar ini dibentuk dari pengajuan
 * milik agen yang sedang login — bukan data contoh. Tanggal jatuh tempo
 * dihitung sebagai offset hari pada request time supaya label "Hari ini",
 * "Besok", dan "Terlambat" tetap benar. Tidak ada aksi tulis di halaman ini.
 */

const ZONE = "Asia/Jakarta";

function jakartaParts(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const pick = (type) => parts.find((part) => part.type === type)?.value;
  return {
    year: Number(pick("year")),
    month: Number(pick("month")),
    day: Number(pick("day")),
  };
}

/** ISO dengan offset Jakarta untuk "hari ini + offset" pada jam tertentu. */
function isoAtOffset(now, dayOffset, time) {
  const { year, month, day } = jakartaParts(now);
  const base = new Date(Date.UTC(year, month - 1, day));
  base.setUTCDate(base.getUTCDate() + dayOffset);

  const yyyy = base.getUTCFullYear();
  const mm = String(base.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(base.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${String(time).padStart(5, "0")}:00+07:00`;
}

function jakartaMonthKey(value) {
  const key = jakartaDayKey(value);
  return key ? key.slice(0, 7) : null;
}

/** "Selasa, 3 November 2026" untuk chip tanggal di kepala halaman. */
export function taskHeaderDate(now = new Date()) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: ZONE,
  }).format(now);
}

/** Label tanggal relatif terhadap request time, mis. "Besok, 09.00 WIB". */
export function taskDueLabel(dueAt, now = new Date(), done = false) {
  if (done) return `Selesai ${formatDate(dueAt)}`;

  const dueKey = jakartaDayKey(dueAt);
  const todayKey = jakartaDayKey(now);
  if (!dueKey || !todayKey) return formatDate(dueAt);

  const time = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: ZONE,
  })
    .format(new Date(dueAt))
    .replace(":", ".");

  const base = new Date(`${dueKey}T00:00:00+07:00`);
  const today = new Date(`${todayKey}T00:00:00+07:00`);
  const dayDiff = Math.round((base.getTime() - today.getTime()) / 86_400_000);

  if (dayDiff === 0) return `Hari ini, ${time} WIB`;
  if (dayDiff === 1) return `Besok, ${time} WIB`;
  if (dayDiff === -1) return `Kemarin, ${time} WIB`;

  if (dayDiff > 1 && dayDiff <= 7) {
    const weekday = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      timeZone: ZONE,
    }).format(new Date(dueAt));
    const dayMonth = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: ZONE,
    }).format(new Date(dueAt));
    return `${weekday}, ${dayMonth} · ${time} WIB`;
  }

  return `${formatDate(dueAt)} · ${time} WIB`;
}

/**
 * Susun tugas untuk request ini.
 *
 * `bucket` menentukan tab: "today" (termasuk yang terlambat), "upcoming",
 * atau "done". Semua tanggal sudah diformat di server supaya klien tidak
 * perlu membaca jam saat render (menghindari hydration mismatch).
 *
 * @param {Date} now
 */
function buildTasks(definitions, now) {
  const todayKey = jakartaDayKey(now);
  const currentMonth = jakartaMonthKey(now);

  const tasks = definitions.map((task) => {
    const dueAt =
      task.dueAt ?? isoAtOffset(now, task.dueOffsetDays ?? 0, task.dueTime ?? "09:00");
    const done = task.status === "DONE";
    const completedAt = done
      ? (task.completedAt ??
        (typeof task.completedOffsetDays === "number"
          ? isoAtOffset(now, task.completedOffsetDays, task.completedTime ?? "09:00")
          : null))
      : null;
    const dueKey = jakartaDayKey(dueAt);
    const overdue = !done && new Date(dueAt).getTime() < now.getTime();

    return {
      ...task,
      dueAt,
      completedAt,
      dueLabel: taskDueLabel(dueAt, now, done),
      completedLabel: completedAt ? formatDate(completedAt) : null,
      overdue,
      bucket: done ? "done" : (dueKey ?? "") <= (todayKey ?? "") ? "today" : "upcoming",
    };
  });

  const open = tasks.filter((task) => task.status === "OPEN");
  const counts = {
    today: open.filter((task) => task.bucket === "today").length,
    overdue: open.filter((task) => task.overdue).length,
    upcomingWeek: open.filter((task) => {
      if (task.bucket !== "upcoming") return false;
      const diff = new Date(task.dueAt).getTime() - now.getTime();
      return diff <= 7 * 86_400_000;
    }).length,
    doneThisMonth: tasks.filter(
      (task) => task.status === "DONE" && jakartaMonthKey(task.completedAt) === currentMonth,
    ).length,
    done: tasks.filter((task) => task.status === "DONE").length,
    upcoming: open.filter((task) => task.bucket === "upcoming").length,
  };

  const sorted = [...tasks].sort((a, b) => {
    if (a.status !== b.status) return a.status === "OPEN" ? -1 : 1;
    if (a.status === "DONE") {
      return new Date(b.completedAt ?? b.dueAt) - new Date(a.completedAt ?? a.dueAt);
    }
    return new Date(a.dueAt) - new Date(b.dueAt);
  });

  return { tasks: sorted, counts };
}

const DAY = 86_400_000;

/** Tugas dibuat dari pengajuan nyata milik agen yang sedang login. */
export async function getAgentTasks(now = new Date()) {
  const { inquiries } = await getAgentDashboard();

  // Tugas SELALU diturunkan dari pengajuan nyata milik agen yang login.
  // (Dulu, saat daftar kosong, data contoh ditampilkan sehingga seolah-olah
  // ada tugas padahal database kosong.)
  const definitions = inquiries.map((inquiry, index) => {
    const done = ["COMPLETED", "CANCELLED", "REJECTED"].includes(inquiry.status);
    const created = new Date(inquiry.createdAt).getTime();
    const dueAt = new Date(created + 2 * DAY).toISOString();
    const type = inquiry.type === "VISIT" ? "VISIT" : index % 2 === 0 ? "CONTACT" : "DOCUMENT";

    return {
      id: `tsk-${inquiry.id}`,
      title:
        type === "VISIT"
          ? `Siapkan kunjungan ${inquiry.buyer.name}`
          : `Tindak lanjut ${inquiry.buyer.name}`,
      type,
      buyerName: inquiry.buyer.name,
      propertyTitle: inquiry.property.title,
      unit: [inquiry.property.cluster, inquiry.property.unit].filter(Boolean).join(" · ") || "—",
      inquiryId: inquiry.id,
      dueAt,
      completedAt: done ? new Date(created + DAY).toISOString() : null,
      status: done ? "DONE" : "OPEN",
      note: inquiry.sellerNote || inquiry.message || "Periksa detail pengajuan.",
    };
  });

  return buildTasks(definitions, now);
}
