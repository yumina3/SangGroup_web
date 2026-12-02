import { reportHeader, reportStamp } from "./report.js";
import { jakartaDayKey, formatDate, formatRupiah } from "./format.js";

/**
 * Pembantu ekspor CSV.
 *
 * Semua tombol ekspor dashboard memakai fungsi ini supaya format sel, BOM
 * UTF-8, nama berkas, dan pembersihan object URL konsisten.
 *
 * Berkas sengaja "rapi saat dibuka": sel selalu dikutip, baris memakai CRLF,
 * dan setiap berkas diawali blok laporan (judul, waktu dibuat, filter) plus
 * hedging `sep=,`. Baris `sep=,` adalah petunjuk resmi Excel (Microsoft) agar
 * pemisah kolom tetap koma walau pengaturan format Windows memakai titik koma —
 * tanpa ini seluruh baris bisa menumpuk di kolom A.
 *
 * Bagian teks/purwarupa fungsi di berkas ini tidak memakai API browser sehingga
 * dapat diuji langsung lewat `node:test` (tests/csv.test.mjs).
 */

/**
 * Aturan Excel untuk sel 32-bit: `*` # ? [ ] di awal sel diperlakukan sebagai
 * wildcard/filter. Contohnya kavling `*A-12` akan hilang karakternya.
 */
const EXCEL_WILDCARD = /^[*#?[\]>]/;

/**
 * Sel berisi `=`/`+`/`-`/`@` di awal dijalankan Excel sebagai rumus. Nilai dari
 * database (mis. nama pembeli atau catatan agen) tidak boleh dieksekusi, jadi
 * diawali apostrof — tampilannya tetap sama di Excel/LibreOffice.
 */
const FORMULA_LEADING = /^[=+\-@\t\r]/;

/** Teks sel yang sudah aman untuk dibuka di Excel. */
export function csvText(value) {
  let text = String(value ?? "");
  if (FORMULA_LEADING.test(text)) text = `'${text}`;
  else if (EXCEL_WILDCARD.test(text)) text = `'${text}`;
  return text;
}

/**
 * Bungkus satu sel dengan tanda kutip dan escape kutip ganda.
 *
 * Angka ditulis apa adanya (tanpa kutip) agar Excel menghitungnya sebagai
 * angka, bukan teks.
 */
export function csvCell(value) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return `"${csvText(value).replace(/"/g, '""')}"`;
}

/**
 * Angka murni untuk kolom yang dijumlahkan di Excel (harga, jumlah).
 * `null`/`undefined` menjadi sel kosong, bukan teks "undefined".
 */
export function csvNumber(value) {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) ? number : "";
}

/** Tanggal ISO `YYYY-MM-DD` untuk hari ini di zona WIB. */
export function csvDate(value = new Date()) {
  return jakartaDayKey(value) ?? "";
}

/** Rupiah sebagai angka utuh supaya bisa di-SUM di Excel. */
export function csvRupiah(value) {
  return csvNumber(value);
}

/** Teks rupiah berformat ("Rp 750.000.000") untuk kolom keterangan. */
export function csvRupiahText(value) {
  return typeof value === "number" && Number.isFinite(value) ? formatRupiah(value) : "";
}

/**
 * Susun isi berkas CSV.
 *
 * @param {string} title judul laporan di baris pertama
 * @param {Array<Array<string|number|null>>} rows baris pertama adalah header
 * @param {{ generatedAt?: Date|string, filterLabel?: string, emptyLabel?: string }} [options]
 * @returns {string} teks CSV (tanpa BOM)
 */
export function buildCsv(title, rows, { generatedAt = new Date(), filterLabel = "", emptyLabel = "Tidak ada data" } = {}) {
  const body = rows.length > 0 ? rows : [[emptyLabel]];
  const all = [["sep=,"], ...reportHeader({ title, generatedAt, filterLabel }), ...body];
  return all.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/**
 * Nama berkas yang enak dibaca: `rekap-properti-2026-11-30-1605.csv`.
 *
 * @param {string} filename nama dasar tanpa ekstensi
 * @param {string} [stamp] hasil `reportStamp()`
 * @param {{ extension?: "csv" | "xls" }} [options]
 */
export function csvFilename(filename, stamp, { extension = "csv" } = {}) {
  const safe = String(filename ?? "laporan")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const time = stamp || reportStamp(new Date());
  return `${safe || "laporan"}-${time}.${extension}`;
}

/**
 * Unduh baris CSV sebagai berkas (browser saja).
 *
 * @param {string} filename nama berkas tanpa ekstensi
 * @param {Array<Array<string|number>>} rows baris pertama adalah header
 * @param {{ stamp?: string, title?: string, generatedAt?: Date|string, filterLabel?: string }} [options]
 *   `stamp` mengisi cap waktu (`<filename>-<stamp>.csv`); tanpa `stamp` dipakai
 *   waktu unduhan supaya dua ekspor pada hari yang sama tidak menimpa berkas
 *   yang sudah diunduh.
 * @returns {boolean} true bila unduhan dibuat
 */
export function downloadCsv(filename, rows, options = {}) {
  if (typeof document === "undefined") return false;

  const { stamp, title, generatedAt, filterLabel, emptyLabel } = options;
  const at = generatedAt ? new Date(generatedAt) : new Date();
  // Tanpa `title`, pemanggil sudah menyusun kepala laporannya sendiri
  // (`reportHeader`), jadi di sini cukup menambah petunjuk pemisah Excel.
  const csv = title
    ? buildCsv(title, rows, { generatedAt: at, filterLabel, emptyLabel })
    : [["sep=,"], ...(rows.length > 0 ? rows : [[emptyLabel ?? "Tidak ada data"]])]
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = csvFilename(filename, stamp || reportStamp(at));
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);

  return true;
}

/**
 * Unduh berkas `.xls` bergaya HTML. Ini cadangan untuk pengguna yang Excel-nya
 * tetap menggabungkan kolom walaupun ada `sep=,` (format Windows titik koma).
 * Excel membaca layout tabel HTML apa adanya: kolom rapi, header tebal, dan
 * baris filter di atas tabel.
 *
 * @param {string} filename nama berkas tanpa ekstensi
 * @param {{ title: string, subtitle?: string, filterLabel?: string, generatedAt?: Date|string, header: string[], rows: Array<Array<string|number|null>>, emptyLabel?: string }} input
 * @returns {boolean}
 */
export function downloadExcelSheet(filename, input) {
  if (typeof document === "undefined") return false;

  const { title, subtitle = "", filterLabel = "", generatedAt = new Date(), header, rows, emptyLabel = "Tidak ada data" } = input;
  const body = rows.length > 0 ? rows : [[""]];

  const escape = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const metaRows = [
    ["Digenerate", formatDate(generatedAt)],
    filterLabel ? ["Filter", filterLabel] : null,
  ].filter(Boolean);

  const head = header.map((cell) => `<th>${escape(cell)}</th>`).join("");
  const cells = body
    .map((row) => `<tr>${row.map((cell) => `<td>${escape(typeof cell === "number" ? cell.toLocaleString("id-ID") : cell)}</td>`).join("")}</tr>`)
    .join("");

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>${escape(title)}</title></head><body>
<table border="0" cellspacing="0" cellpadding="4">
<tr><td colspan="${header.length}"><b>${escape(title)}</b>${subtitle ? ` — ${escape(subtitle)}` : ""}</td></tr>
${metaRows.map((row) => `<tr><td>${escape(row[0])}</td><td colspan="${Math.max(1, header.length - 1)}">${escape(row[1])}</td></tr>`).join("")}
<tr><td colspan="${header.length}"></td></tr>
<tr bgcolor="#0d3b2e" style="color:#ffffff">${head}</tr>
${cells || `<tr><td colspan="${header.length}">${escape(emptyLabel)}</td></tr>`}
</table>
</body></html>`;

  const blob = new Blob([`\uFEFF${html}`], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = csvFilename(filename, reportStamp(generatedAt), { extension: "xls" });
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);

  return true;
}
