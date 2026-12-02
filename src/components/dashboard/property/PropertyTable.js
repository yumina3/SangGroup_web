import Link from "next/link";

import { EmptyState } from "@/components/dashboard/States";
import StatusBadge from "@/components/dashboard/StatusBadge";
import { formatRupiah } from "@/lib/dashboard/format";
import { LISTING_STATUS, SALE_STATUS } from "@/lib/dashboard/status-labels";
import PropertyRowActions from "./PropertyRowActions";

/**
 * Tabel listing milik agen (SRS-F-SEL-02).
 *
 * Tabel memakai lebar tetap dengan kolom sekunder yang disembunyikan pada
 * layar sempit, jadi tidak ada geser kiri-kanan di dalam panel — sama seperti
 * tabel halaman admin. Baris yang ditolak diberi latar berbeda dan alasannya
 * ditampilkan di bawah judul (FR-SEL-06).
 */
export default function PropertyTable({ items }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Tidak ada properti yang cocok"
        description="Ubah kata kunci atau filter, atau tambahkan listing baru."
      />
    );
  }

  return (
    <div>
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Daftar properti milik Anda</caption>
        <thead>
          <tr className="h-11 border-b border-ag-line bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-ag-slate-secondary">
            <th scope="col" className="w-[38%] px-3 text-left sm:w-[33%] sm:px-4">
              Properti
            </th>
            <th scope="col" className="hidden w-[14%] px-4 text-left lg:table-cell">
              Lokasi
            </th>
            <th scope="col" className="w-[22%] px-2 text-left sm:w-[17%] sm:px-4">
              Harga
            </th>
            <th scope="col" className="hidden w-[13%] px-4 text-left md:table-cell">
              Ketersediaan
            </th>
            <th scope="col" className="hidden w-[12%] px-4 text-left md:table-cell">
              Verifikasi
            </th>
            <th scope="col" className="w-[16%] px-2 text-left sm:w-[12%] sm:px-4">
              Pengajuan
            </th>
            <th scope="col" className="w-[24%] px-2 text-right sm:w-[13%] sm:px-4">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-[13px]">
          {items.map((property) => {
            const rejected = property.listingStatus === "REJECTED";

            return (
              <tr
                key={property.id}
                className={
                  rejected
                    ? "bg-red-50/40 hover:bg-red-50/70"
                    : "hover:bg-ag-ivory-surface/70"
                }
              >
                <th
                  scope="row"
                  className="px-3 py-3 text-left align-middle font-normal sm:px-4"
                >
                  <div className="flex items-center gap-3">
                    <PropertyThumb property={property} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold text-ag-slate">
                        <Link
                          href={`/dashboard/penjual/properti/${property.id}/ubah`}
                          className="hover:text-ag-forest hover:underline"
                        >
                          {property.title}
                        </Link>
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-ag-slate-muted">
                        {property.cluster} · Unit {property.unit}
                      </p>
                      {/* Kolom Lokasi/Verifikasi disembunyikan di layar sempit;
                          ringkasannya ikut di bawah judul agar tetap terbaca. */}
                      <p className="mt-0.5 truncate text-[11.5px] text-ag-slate-muted lg:hidden">
                        {property.city}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 md:hidden">
                        <StatusBadge
                          label={SALE_STATUS[property.saleStatus].label}
                          tone={SALE_STATUS[property.saleStatus].tone}
                          dot
                        />
                        <StatusBadge
                          label={LISTING_STATUS[property.listingStatus].label}
                          tone={LISTING_STATUS[property.listingStatus].tone}
                        />
                      </div>
                      {rejected && property.rejectionReason ? (
                        <p className="mt-1 text-[11.5px] font-medium leading-relaxed text-red-600">
                          Alasan admin: {property.rejectionReason}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </th>

                <td className="hidden px-4 py-3 align-middle font-medium text-slate-700 lg:table-cell">
                  <span className="block truncate">{property.city}</span>
                </td>
                <td className="px-2 py-3 align-middle font-bold text-ag-slate sm:px-4">
                  <span className="block truncate text-[12.5px]">
                    {formatRupiah(property.price)}
                  </span>
                </td>
                <td className="hidden px-4 py-3 align-middle md:table-cell">
                  <StatusBadge
                    label={SALE_STATUS[property.saleStatus].label}
                    tone={SALE_STATUS[property.saleStatus].tone}
                    dot
                  />
                </td>
                <td className="hidden px-4 py-3 align-middle md:table-cell">
                  <StatusBadge
                    label={LISTING_STATUS[property.listingStatus].label}
                    tone={LISTING_STATUS[property.listingStatus].tone}
                  />
                </td>
                <td className="px-2 py-3 align-middle sm:px-4">
                  {property.activeInquiries > 0 ? (
                    <Link
                      href={`/dashboard/penjual/pengajuan?q=${encodeURIComponent(property.title)}`}
                      className="inline-flex items-center rounded-tag border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      {property.activeInquiries} aktif
                    </Link>
                  ) : (
                    <span className="text-[12px] text-ag-slate-muted">–</span>
                  )}
                </td>
                <td className="px-2 py-2 align-middle sm:px-4">
                  <PropertyRowActions property={property} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Foto utama listing. Bila belum ada foto di Storage, tampilkan blok netral
 * berisi singkatan tipe bangunan/tanah — bukan gambar contoh dari desain
 * (SRS-D-03).
 */
function PropertyThumb({ property }) {
  if (property.primaryPhotoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={property.primaryPhotoUrl}
        alt=""
        className="h-12 w-16 shrink-0 rounded-tag border border-ag-line object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-16 shrink-0 items-center justify-center rounded-tag border border-ag-line bg-ag-surface-low text-[11px] font-semibold text-ag-slate-secondary"
    >
      {property.buildingArea}/{property.landArea}
    </span>
  );
}
