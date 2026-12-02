import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/dashboard/PageHeader";
import ListingVerifyButtons from "@/components/admin/ListingVerifyButtons";
import AdminPropertyMap from "@/components/admin/AdminPropertyMap";
import { getAdminPropertyDetail } from "@/lib/services/properties";
import { formatRupiah } from "@/lib/dashboard/format";

export const metadata = { title: "Detail Listing" };

export default async function AdminListingDetailPage({ params }) {
  const { id } = await params;
  const property = await getAdminPropertyDetail(id);
  if (!property) notFound();
  return <div className="space-y-5">
    <PageHeader eyebrow={["Portal Admin", "Detail Listing"]} title={property.title} description="Periksa spesifikasi, foto, koordinat, pemilik, dan riwayat keputusan sebelum memproses listing." actions={<Link href="/dashboard/admin" className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 no-underline">Kembali ke antrean</Link>} />
    <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="font-bold text-[#0d3b2e]">Foto properti</h2>
        {property.images.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{property.images.map((image) => <div key={image.id} className="overflow-hidden rounded-lg bg-slate-100"><img src={image.url || ""} alt={image.altText || property.title} className="h-48 w-full object-cover" /><p className="px-3 py-2 text-xs text-gray-500">{image.isPrimary ? "Foto utama" : "Foto galeri"}</p></div>)}</div> : <p className="mt-3 text-sm text-gray-500">Belum ada foto tersimpan.</p>}
        <h2 className="mt-6 font-bold text-[#0d3b2e]">Lokasi GIS</h2>
        {property.latitude != null && property.longitude != null ? <div className="mt-3"><AdminPropertyMap property={{ id: property.id, slug: property.slug, title: property.title, address: property.address, latitude: property.latitude, longitude: property.longitude, project: property.project }} /></div> : <p className="mt-3 text-sm text-amber-700">Koordinat belum diisi; listing ini tidak dapat ditampilkan pada peta.</p>}
      </section>
      <div className="space-y-5">
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-start justify-between gap-3"><h2 className="font-bold text-[#0d3b2e]">Informasi listing</h2><span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{property.listingStatus}</span></div>
          <p className="mt-3 text-xl font-extrabold text-[#0d3b2e]">{formatRupiah(property.price)}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">{[["Proyek", property.cluster], ["Kategori", property.category], ["Unit", property.unit], ["Luas tanah", `${property.landArea} m²`], ["Luas bangunan", `${property.buildingArea} m²`], ["Kamar tidur", property.bedrooms], ["Kamar mandi", property.bathrooms], ["Lantai", property.floors], ["Status unit", property.saleStatus], ["Alamat", property.address], ["Kota", property.city], ["Koordinat", `${property.latitude ?? "—"}, ${property.longitude ?? "—"}`]].map(([label, value]) => <div key={label}><dt className="text-xs text-gray-500">{label}</dt><dd className="mt-0.5 font-semibold text-gray-800">{value}</dd></div>)}</dl>
          <p className="mt-4 border-t border-gray-100 pt-3 text-sm leading-relaxed text-gray-600">{property.description}</p>
        </section>
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-[#0d3b2e]">Informasi penjual</h2>
          <p className="mt-2 text-sm font-semibold">{property.owner?.fullName}</p><p className="text-sm text-gray-500">{property.owner?.phone || "Nomor telepon tidak tersedia"}</p>
          <p className="mt-3 text-xs text-gray-500">{property.inquiryCount} pengajuan · {property.favoriteCount} favorit</p>
        </section>
        {property.listingStatus === "PENDING" ? <section className="rounded-xl border border-gray-200 bg-white p-5"><h2 className="mb-3 font-bold text-[#0d3b2e]">Keputusan verifikasi</h2><ListingVerifyButtons propertyId={property.id} /></section> : null}
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="font-bold text-[#0d3b2e]">Riwayat verifikasi dan moderasi</h2>
          {property.verificationLogs.length ? <ol className="mt-3 space-y-3">{property.verificationLogs.map((log) => <li key={log.id} className="border-l-2 border-[#c5a869] pl-3"><p className="text-sm font-semibold">{log.decision} · {log.adminName}</p><p className="text-xs text-gray-500">{new Date(log.createdAt).toLocaleString("id-ID")}</p>{log.note ? <p className="mt-1 text-sm text-gray-600">{log.note}</p> : null}</li>)}</ol> : <p className="mt-2 text-sm text-gray-500">Belum ada keputusan admin.</p>}
        </section>
      </div>
    </div>
  </div>;
}
