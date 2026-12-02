/**
 * Data halaman Kontak dashboard agen.
 *
 * Satu baris kontak berisi identitas calon pembeli, properti terakhir yang
 * diminati, status interaksi, dan riwayat aktivitas. Halaman Kontak dan Pesan
 * sama-sama membaca kontak dari sini supaya nama, nomor, dan properti tidak
 * berbeda antarhalaman.
 *
 * Kontak diturunkan dari `property_inquiries` milik agen yang sedang login;
 * tidak ada tabel kontak tersendiri dan tidak ada data contoh. Bila agen
 * belum punya pengajuan, daftar memang kosong.
 */

import { getAgentDashboard } from "./agent-data";
import { CONTACT_STATUS } from "./ui-constants";

export {
  CONTACT_STATUS,
  CONTACT_STATUS_OPTIONS,
  CONTACT_LAST_SYNC,
} from "./ui-constants";

/**
 * @typedef {object} AgentContact
 * @property {string} id
 * @property {string} buyerId
 * @property {string} name
 * @property {string} phone
 * @property {string} email
 * @property {string} city
 * @property {string} source
 * @property {string} score
 * @property {"gold"|"info"|"success"|"neutral"|"danger"} scoreTone
 * @property {keyof typeof CONTACT_STATUS} status
 * @property {string} lastInteractionAt
 * @property {{ id: string, title: string, cluster: string, unit: string, price: number }} property
 * @property {Array<{ id: string, at: string, status: keyof typeof CONTACT_STATUS, title: string, propertyLabel: string, note: string }>} history
 */

/** Pemetaan status pengajuan SRS ke status kontak yang dipakai UI. */
const INQUIRY_TO_CONTACT_STATUS = {
  PENDING: "BARU",
  CONFIRMED: "DIJADWALKAN",
  RESCHEDULED: "KONSULTASI",
  COMPLETED: "DEAL",
  CANCELLED: "BATAL",
  REJECTED: "BATAL",
};

/**
 * Daftar kontak, terbaru lebih dulu.
 *
 * Kontak tidak punya tabel tersendiri: satu kontak adalah pengelompokan
 * pengajuan per pembeli atas listing milik agen yang sedang login.
 *
 * @returns {Promise<AgentContact[]>}
 */
export async function getAgentContacts() {
  const { inquiries } = await getAgentDashboard();

  const groups = new Map();
  for (const inquiry of inquiries) {
    const key = inquiry.buyer.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(inquiry);
  }

  const contacts = [...groups.entries()].map(([buyerId, items]) => {
    const latest = items[0];
    const status = INQUIRY_TO_CONTACT_STATUS[latest.status] ?? "BARU";
    const scoreValue = Math.min(99, 55 + items.length * 12);

    return {
      id: `ctc-${buyerId}`,
      buyerId,
      name: latest.buyer.name,
      phone: latest.contactLocked ? "Terkunci — terima pengajuan" : latest.buyer.phone || "-",
      email: latest.buyer.email || "-",
      city: latest.property.cluster || "Semarang",
      source: "Portal Web GIS SANG Group",
      score: `${status === "DEAL" ? "Tinggi" : "Sedang"} (${scoreValue}%)`,
      scoreTone: status === "DEAL" ? "gold" : "info",
      status,
      lastInteractionAt: latest.createdAt,
      property: {
        id: latest.property.id,
        title: latest.property.title,
        cluster: latest.property.cluster || "-",
        unit: latest.property.unit || "-",
        price: latest.property.price,
      },
      history: items.map((item) => ({
        id: `act-${item.id}`,
        at: item.createdAt,
        status: INQUIRY_TO_CONTACT_STATUS[item.status] ?? "BARU",
        title:
          item.type === "VISIT" ? "Pengajuan Kunjungan Lapangan" : "Pengajuan Minat Beli",
        propertyLabel: `${item.property.title} (${item.property.cluster || "-"} - Unit ${item.property.unit || "-"})`,
        note: item.message || item.sellerNote || "",
      })),
    };
  });

  return contacts.sort(
    (a, b) => new Date(b.lastInteractionAt) - new Date(a.lastInteractionAt),
  );
}

/** @param {string|null|undefined} id */
export async function getAgentContactById(id) {
  if (!id) return null;
  const contacts = await getAgentContacts();
  return contacts.find((contact) => contact.id === id) ?? null;
}
