import assert from "node:assert/strict";
import test from "node:test";

import { validateFollowUp } from "../src/lib/dashboard/inquiry-rules.js";
import { SELLER_INQUIRY_ACTIONS } from "../src/lib/dashboard/status-labels.js";
import { INQUIRY_TRANSITIONS } from "../src/lib/domain/inquiry-status.js";
import { slugify } from "../src/lib/slug.js";

test("matriks transisi pengajuan SRS", () => {
  assert.deepEqual(INQUIRY_TRANSITIONS.menunggu, [
    "dihubungi",
    "kunjungan_dijadwalkan",
    "ditolak",
    "dibatalkan",
  ]);
  assert.deepEqual(INQUIRY_TRANSITIONS.dihubungi, [
    "kunjungan_dijadwalkan",
    "selesai",
    "ditolak",
    "dibatalkan",
  ]);
  assert.deepEqual(INQUIRY_TRANSITIONS.selesai, []);
  assert.deepEqual(INQUIRY_TRANSITIONS.dibatalkan, []);
  assert.deepEqual(INQUIRY_TRANSITIONS.ditolak, []);
});

test("tindakan penjual mengikuti transisi database", () => {
  assert.deepEqual(SELLER_INQUIRY_ACTIONS.PENDING, [
    "CONFIRMED",
    "RESCHEDULED",
    "REJECTED",
  ]);
  assert.deepEqual(SELLER_INQUIRY_ACTIONS.CONFIRMED, [
    "COMPLETED",
    "RESCHEDULED",
    "REJECTED",
  ]);
  // Jadwal yang sudah dikonfirmasi tidak bisa kembali ke "dihubungi".
  assert.deepEqual(SELLER_INQUIRY_ACTIONS.RESCHEDULED, ["COMPLETED", "REJECTED"]);
});

test("jadwal ulang wajib tanggal mendatang dan catatan minimal", () => {
  assert.equal(validateFollowUp({ next: "RESCHEDULED", note: "Oke" }).ok, false);
  assert.equal(
    validateFollowUp({
      next: "RESCHEDULED",
      note: "Jadwal baru disepakati.",
      scheduledAt: "2020-01-01T09:00:00+07:00",
    }).ok,
    false,
  );
  assert.equal(
    validateFollowUp({
      next: "RESCHEDULED",
      note: "Jadwal baru disepakati.",
      scheduledAt: "2099-01-01T09:00:00+07:00",
    }).ok,
    true,
  );
  assert.equal(validateFollowUp({ next: "COMPLETED", note: "Kunjungan selesai." }).ok, true);
});

test("slugify menghasilkan slug URL-friendly", () => {
  assert.equal(slugify("Rumah Tipe 45 — Sang Dipa"), "rumah-tipe-45-sang-dipa");
  assert.equal(slugify("  Kavling 120 m²  "), "kavling-120-m2");
  assert.equal(slugify(""), "properti");
});
