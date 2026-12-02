import assert from "node:assert/strict";
import test from "node:test";

import {
  categorySchema,
  inquiryCreateSchema,
  inquiryStatusSchema,
  moderationSchema,
  projectSchema,
  propertyCreateSchema,
  verificationSchema,
} from "../src/lib/validators/domain.js";

const baseProperty = {
  projectId: "11111111-1111-4111-8111-111111111111",
  categoryId: "22222222-2222-4222-8222-222222222222",
  title: "Rumah Tipe 45 — Sang Dipa",
  description: "Unit contoh untuk pengujian validasi backend.",
  price: 750_000_000,
  landArea: 84,
  buildingArea: 45,
  bedrooms: 3,
  bathrooms: 2,
  unit: "A-12",
  floors: 2,
  city: "Semarang",
  address: "Jl. Ngesrep Timur V No. 25, Semarang",
  latitude: -7.0535,
  longitude: 110.438,
};

test("listing valid lolos skema", () => {
  const parsed = propertyCreateSchema.safeParse(baseProperty);
  assert.equal(parsed.success, true);
});

test("koordinat hanya salah satu ditolak", () => {
  const parsed = propertyCreateSchema.safeParse({ ...baseProperty, longitude: undefined });
  assert.equal(parsed.success, false);
});

test("koordinat di luar rentang ditolak", () => {
  assert.equal(propertyCreateSchema.safeParse({ ...baseProperty, latitude: -91 }).success, false);
  assert.equal(propertyCreateSchema.safeParse({ ...baseProperty, longitude: 181 }).success, false);
});

test("harga nol/negatif dan luas nol ditolak", () => {
  assert.equal(propertyCreateSchema.safeParse({ ...baseProperty, price: -1 }).success, false);
  assert.equal(propertyCreateSchema.safeParse({ ...baseProperty, price: 0 }).success, false);
  assert.equal(propertyCreateSchema.safeParse({ ...baseProperty, landArea: 0 }).success, false);
});

test("pengajuan kunjungan wajib memiliki jadwal masa depan", () => {
  const base = {
    propertyId: "11111111-1111-4111-8111-111111111111",
    inquiryType: "kunjungan",
  };
  assert.equal(inquiryCreateSchema.safeParse(base).success, false);
  assert.equal(inquiryCreateSchema.safeParse({ ...base, proposedVisitAt: new Date(Date.now() + 86_400_000).toISOString() }).success, true);
  assert.equal(inquiryCreateSchema.safeParse({ ...base, proposedVisitAt: new Date(Date.now() - 86_400_000).toISOString() }).success, false);
});

test("pengajuan minat beli menerima tawaran harga opsional yang positif", () => {
  const base = {
    propertyId: "11111111-1111-4111-8111-111111111111",
    inquiryType: "minat_beli",
  };
  assert.equal(inquiryCreateSchema.safeParse(base).success, true);
  assert.equal(inquiryCreateSchema.safeParse({ ...base, offerPrice: 0 }).success, false);
  assert.equal(inquiryCreateSchema.safeParse({ ...base, offerPrice: 500_000_000 }).success, true);
});

test("jenis pengajuan tidak dikenal ditolak", () => {
  assert.equal(inquiryCreateSchema.safeParse({
    propertyId: "11111111-1111-4111-8111-111111111111",
    inquiryType: "chat",
  }).success, false);
});

test("pengajuan kunjungan wajib membawa jadwal usulan", () => {
  // Constraint `property_inquiries_visit_schedule_required` membutuhkan
  // proposed_visit_at, jadi jadwal divalidasi lebih awal dengan pesan lapangan.
  const result = inquiryCreateSchema.safeParse({
    propertyId: "11111111-1111-4111-8111-111111111111",
    inquiryType: "kunjungan",
  });
  assert.equal(result.success, false);
  assert.equal(result.error.issues[0]?.path[0], "proposedVisitAt");

  // Minat beli tetap boleh tanpa jadwal.
  assert.equal(
    inquiryCreateSchema.safeParse({
      propertyId: "11111111-1111-4111-8111-111111111111",
      inquiryType: "minat_beli",
    }).success,
    true,
  );
});

test("status tindak lanjut hanya nilai yang diizinkan", () => {
  assert.equal(inquiryStatusSchema.safeParse({ status: "dihubungi", note: "Pembeli sudah dihubungi agen." }).success, true);
  assert.equal(inquiryStatusSchema.safeParse({ status: "dihubungi", note: "no" }).success, false);
  assert.equal(inquiryStatusSchema.safeParse({ status: "menunggu", note: "Catatan valid." }).success, false);
  assert.equal(inquiryStatusSchema.safeParse({ status: "kunjungan_dijadwalkan", note: "Jadwal dikonfirmasi agen." }).success, false);
  assert.equal(inquiryStatusSchema.safeParse({ status: "kunjungan_dijadwalkan", note: "Jadwal dikonfirmasi agen.", scheduledAt: new Date(Date.now() + 86_400_000).toISOString() }).success, true);
});

test("penolakan verifikasi wajib alasan", () => {
  assert.equal(verificationSchema.safeParse({ decision: "rejected" }).success, false);
  assert.equal(
    verificationSchema.safeParse({ decision: "rejected", note: "Koordinat tidak sesuai." }).success,
    true,
  );
  assert.equal(verificationSchema.safeParse({ decision: "approved" }).success, true);
});

test("penyembunyian listing wajib alasan, pemulihan boleh tanpa alasan", () => {
  assert.equal(moderationSchema.safeParse({ action: "hide" }).success, false);
  assert.equal(moderationSchema.safeParse({ action: "hide", note: "   " }).success, false);
  assert.equal(
    moderationSchema.safeParse({ action: "hide", note: "Foto tidak sesuai unit." }).success,
    true,
  );
  assert.equal(moderationSchema.safeParse({ action: "restore" }).success, true);
  assert.equal(moderationSchema.safeParse({ action: "delete" }).success, false);
});

test("jadwal pengajuan memakai ISO 8601 dengan offset zona", () => {
  // Tanggal dinamis: tanggal tetap akan kedaluwarsa dan membuat tes gagal
  // walau validasi benar.
  const besok = new Date(Date.now() + 86_400_000).toISOString();
  assert.equal(
    inquiryCreateSchema.safeParse({
      propertyId: "11111111-1111-4111-8111-111111111111",
      inquiryType: "kunjungan",
      proposedVisitAt: besok,
    }).success,
    true,
  );
  assert.equal(
    inquiryCreateSchema.safeParse({
      propertyId: "11111111-1111-4111-8111-111111111111",
      inquiryType: "kunjungan",
      proposedVisitAt: "5 Desember 2026",
    }).success,
    false,
  );
  assert.equal(
    inquiryStatusSchema.safeParse({
      status: "kunjungan_dijadwalkan",
      note: "Pembeli sudah dikonfirmasi via telepon.",
      scheduledAt: besok,
    }).success,
    true,
  );
});

test("slug proyek harus URL-friendly", () => {
  assert.equal(projectSchema.safeParse({ name: "Sang Dipa", slug: "sang-dipa" }).success, true);
  assert.equal(projectSchema.safeParse({ name: "Sang Dipa", slug: "Sang Dipa" }).success, false);
  assert.equal(categorySchema.safeParse({ name: "Rumah" }).success, true);
});
