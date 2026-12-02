import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCsv,
  csvCell,
  csvFilename,
  csvNumber,
  csvRupiah,
  csvText,
} from "../src/lib/dashboard/csv.js";

const sample = new Date("2026-11-30T09:05:00.000Z"); // 16.05 WIB

test("csvCell mengutip teks dan meng-escape kutip ganda", () => {
  assert.equal(csvCell('Rumah "Tipe" 45'), '"Rumah ""Tipe"" 45"');
});

test("csvCell membiarkan angka tanpa kutip agar bisa dijumlahkan", () => {
  assert.equal(csvCell(750000000), "750000000");
  assert.equal(csvCell("750000000"), '"750000000"');
});

test("csvCell mengosongkan nilai kosong, bukan menulis undefined", () => {
  assert.equal(csvCell(undefined), '""');
  assert.equal(csvCell(null), '""');
});

test("sel yang diawali = + - @ tidak dieksekusi sebagai rumus", () => {
  assert.equal(csvText("=HYPERLINK(1)"), "'=HYPERLINK(1)");
  assert.equal(csvText("-1 unit"), "'-1 unit");
  assert.equal(csvText("@SUM(A1)"), "'@SUM(A1)");
});

test("sel yang diawali wildcard Excel tetap utuh", () => {
  assert.equal(csvText("*A-12"), "'*A-12");
});

test("csvNumber hanya mengembalikan angka atau sel kosong", () => {
  assert.equal(csvNumber("750000000"), 750000000);
  assert.equal(csvNumber(""), "");
  assert.equal(csvNumber(null), "");
  assert.equal(csvNumber("bukan angka"), "");
});

test("csvRupiah mengirim angka utuh, bukan teks berformat", () => {
  assert.equal(csvRupiah(750000000), 750000000);
});

test("buildCsv diawali sep=, agar Excel tidak menumpuk satu kolom", () => {
  const csv = buildCsv("Laporan Uji", [["Nama", "Harga"], ["Sang Dipa", 750000000]], {
    generatedAt: sample,
  });
  const lines = csv.split("\r\n");

  assert.equal(lines[0], '"sep=,"');
  assert.equal(lines[1], '"Laporan Uji"');
  assert.match(lines[2], /Digenerate/);
  assert.equal(lines.at(-1), '"Sang Dipa",750000000');
  assert.ok(!csv.includes("\n\n"));
});

test("buildCsv tetap memberi isi saat tidak ada baris data", () => {
  const csv = buildCsv("Laporan Kosong", [], { generatedAt: sample });
  assert.match(csv, /Tidak ada data/);
});

test("csvFilename rapi, huruf kecil, dan berstempel waktu", () => {
  assert.equal(
    csvFilename("Rekap Properti", "2026-11-30-1605"),
    "rekap-properti-2026-11-30-1605.csv",
  );
  assert.equal(
    csvFilename("laporan", "2026-11-30-1605", { extension: "xls" }),
    "laporan-2026-11-30-1605.xls",
  );
});
