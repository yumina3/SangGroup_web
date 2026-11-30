import { formatDateTime, formatLongDate, formatTime, jakartaDayKey } from "./format.js";

/**
 * Kepala laporan ber-tanggal untuk berkas ekspor.
 *
 * Setiap CSV admin diawali jejak waktu pembuatan supaya pemilik data tahu
 * kapan angka itu diambil, dan nama berkas ikut memuat stempel waktu lokal
 * (server dan browser dipatok ke WIB oleh `format.js`).
 */

/** "2026-11-30 16.05 WIB" — dipakai sebagai cap waktu di nama berkas. */
export function reportStamp(value = new Date()) {
  const stamp = formatTime(value).replace(" WIB", "");
  // `formatTime` memakai titik sebagai pemisah jam ("16.05").
  return `${jakartaDayKey(value)}-${stamp.replace(".", "")}`;
}

/**
 * Baris-baris pembuka laporan: judul, waktu dibuat, dan keterangan filter.
 *
 * @param {{ title: string, generatedAt?: Date|string, filterLabel?: string }} input
 * @returns {Array<Array<string>>}
 */
export function reportHeader({ title, generatedAt = new Date(), filterLabel = "" }) {
  const rows = [
    [title],
    ["Digenerate", formatDateTime(generatedAt)],
    ["Tanggal laporan", formatLongDate(generatedAt)],
  ];
  if (filterLabel) rows.push(["Filter", filterLabel]);
  rows.push([]);
  return rows;
}
