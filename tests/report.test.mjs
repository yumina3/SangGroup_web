import assert from "node:assert/strict";
import test from "node:test";

import { reportHeader, reportStamp } from "../src/lib/dashboard/report.js";

const sample = new Date("2026-11-30T09:05:00.000Z"); // 16.05 WIB

test("reportStamp memakai tanggal dan jam WIB", () => {
  assert.equal(reportStamp(sample), "2026-11-30-1605");
});

test("reportHeader selalu membawa judul dan waktu dibuat", () => {
  const rows = reportHeader({ title: "Laporan Uji", generatedAt: sample });
  assert.deepEqual(rows[0], ["Laporan Uji"]);
  assert.equal(rows[1][0], "Digenerate");
  assert.match(rows[1][1], /30 Nov 2026/);
  assert.match(rows[1][1], /16\.05 WIB/);
  assert.equal(rows[2][0], "Tanggal laporan");
  assert.deepEqual(rows.at(-1), []);
});

test("reportHeader menambahkan filter hanya bila diisi", () => {
  const denganFilter = reportHeader({
    title: "Laporan",
    generatedAt: sample,
    filterLabel: "Periode: Bulan Ini",
  });
  assert.deepEqual(denganFilter[3], ["Filter", "Periode: Bulan Ini"]);

  const tanpaFilter = reportHeader({ title: "Laporan", generatedAt: sample });
  assert.equal(
    tanpaFilter.some((row) => row[0] === "Filter"),
    false,
  );
});
