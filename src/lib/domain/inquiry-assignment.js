/**
 * Aturan penugasan kunjungan (round-robin) — modul murni.
 *
 * Dipisah dari service supaya urutan giliran bisa diuji tanpa database.
 * Semua keputusan bisnis ada di sini; service hanya menyuplai daftar agen
 * dan membaca/menulis cursor.
 */

/** Batas waktu respons agen sebelum pengajuan dialihkan otomatis. */
export const RESPONSE_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Pengajuan yang belum direspons setelah batas waktu.
 * Hanya `menunggu` yang dihitung: status lain berarti agen sudah merespons.
 *
 * @param {Date} now
 * @returns {Date}
 */
export function responseDeadline(now = new Date()) {
  return new Date(now.getTime() - RESPONSE_WINDOW_MS);
}

/**
 * Pilih agen berikutnya.
 *
 * Urutan:
 *   1. Pemilik listing (K1) — hanya jika `ownerId` ada di daftar agen aktif
 *      dan belum pernah menerima pengajuan ini (`excludeOwner`).
 *   2. Giliran setelah `lastAgentId` dalam daftar agen aktif.
 *
 * @param {{
 *   agents: Array<{ id: string, fullName?: string }>,
 *   ownerId?: string | null,
 *   lastAgentId?: string | null,
 *   ownerAlreadyTried?: boolean,
 * }} input
 * @returns {{ agent: { id: string, fullName?: string } | null, source: "owner" | "round_robin" }}
 */
export function pickNextAssignee({
  agents,
  ownerId = null,
  lastAgentId = null,
  ownerAlreadyTried = false,
}) {
  const candidates = Array.isArray(agents) ? agents : [];

  const owner = ownerId ? candidates.find((agent) => agent.id === ownerId) : null;
  if (owner && !ownerAlreadyTried) {
    return { agent: owner, source: "owner" };
  }

  if (candidates.length === 0) {
    return { agent: null, source: "round_robin" };
  }

  const lastIndex = lastAgentId
    ? candidates.findIndex((agent) => agent.id === lastAgentId)
    : -1;
  const nextIndex = (lastIndex + 1) % candidates.length;

  return { agent: candidates[nextIndex], source: "round_robin" };
}

/**
 * Kalender giliran untuk kebutuhan uji / simulasi.
 * @param {Array<{ id: string }>} agents
 * @param {number} count
 * @param {string | null} startAfterId
 */
export function roundRobinSequence(agents, count, startAfterId = null) {
  const result = [];
  let last = startAfterId;
  for (let index = 0; index < count; index += 1) {
    const { agent } = pickNextAssignee({ agents, lastAgentId: last });
    if (!agent) break;
    result.push(agent.id);
    last = agent.id;
  }
  return result;
}
