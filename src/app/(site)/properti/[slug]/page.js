import { notFound } from "next/navigation";
import Link from "next/link";
import FavoriteButton from "@/components/site/FavoriteButton";
import PropertyInquiryForm from "@/components/site/PropertyInquiryForm";
import PropertyLocationMap from "@/components/site/PropertyLocationMap";
import { getSessionProfile } from "@/lib/auth/session";
import { favoriteViewer } from "@/lib/properties/viewer";
import { isFavorite } from "@/lib/properties/catalog";
import { getPublicPropertyBySlug } from "@/lib/services/properties";
import { formatRupiahShort } from "@/lib/dashboard/format";

export const instant = false;

export default async function PropertyDetailPage({ params }) {
  const { slug } = await params;
  const [property, profile] = await Promise.all([getPublicPropertyBySlug(slug), getSessionProfile()]);
  if (!property) notFound();
  const viewer = favoriteViewer(profile);
  const favorite = profile?.role === "buyer" ? await isFavorite(profile.id, property.id) : false;
  const loginHref = `/login?next=${encodeURIComponent(`/properti/${slug}`)}&reason=unauth`;
  const images = property.images ?? [];

  return (
    <div className="bg-[#faf8f5] px-5 py-12 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <Link href="/properti" className="text-sm font-semibold text-[#0d3b2e] no-underline">← Kembali ke katalog</Link>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1.3fr_.7fr]">
          <div>
            <div className="grid gap-3 sm:grid-cols-2">
              {images.length ? images.map((image) => <div key={image.id} className="h-64 overflow-hidden rounded-xl bg-[#e9eee9]"><img src={image.url || ""} alt={image.altText || property.title} className="h-full w-full object-cover" /></div>) : <div className="flex h-64 items-center justify-center rounded-xl bg-[#e9eee9] text-sm text-gray-500">Foto properti belum tersedia</div>}
            </div>
            <section className="mt-7 rounded-xl border border-gray-200 bg-white p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#b39556]">{property.project?.name} · {property.category?.name}</p>
              <h1 className="mt-2 text-2xl font-bold text-[#0d3b2e]">{property.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">{property.description}</p>
              <h2 className="mt-6 text-sm font-bold text-[#0d3b2e]">Spesifikasi</h2>
              <dl className="mt-3 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div><dt className="text-gray-500">Luas tanah</dt><dd className="font-semibold">{property.landArea} m²</dd></div>
                <div><dt className="text-gray-500">Luas bangunan</dt><dd className="font-semibold">{property.buildingArea} m²</dd></div>
                <div><dt className="text-gray-500">Kamar tidur</dt><dd className="font-semibold">{property.bedrooms}</dd></div>
                <div><dt className="text-gray-500">Kamar mandi</dt><dd className="font-semibold">{property.bathrooms}</dd></div>
                <div><dt className="text-gray-500">Lantai</dt><dd className="font-semibold">{property.floors}</dd></div>
                <div><dt className="text-gray-500">Status</dt><dd className="font-semibold">{property.businessStatus}</dd></div>
              </dl>
              <p className="mt-5 border-t border-gray-100 pt-4 text-sm text-gray-600">{property.address}, {property.city}</p>
              {property.latitude != null && property.longitude != null ? <><p className="mt-1 text-xs text-gray-500">Koordinat: {property.latitude}, {property.longitude}</p><h2 className="mt-6 mb-3 text-sm font-bold text-[#0d3b2e]">Peta lokasi properti</h2><PropertyLocationMap property={property} /></> : <p className="mt-4 text-sm text-amber-700">Lokasi peta belum tersedia untuk properti ini.</p>}
            </section>
          </div>
          <aside className="space-y-5">
            <section className="rounded-xl border border-gray-200 bg-white p-6">
              <p className="text-xs text-gray-500">Harga properti</p>
              <p className="mt-1 text-2xl font-extrabold text-[#0d3b2e]">{formatRupiahShort(property.price)}</p>
              <div className="mt-4"><FavoriteButton propertyId={property.id} initialFavorite={favorite} isAuthenticated={Boolean(viewer.isAuthenticated)} isBuyer={Boolean(viewer.isBuyer)} isActive={viewer.isActive !== false} accountStatus={viewer.status ?? null} loginHref={loginHref} showLabel /></div>
            </section>
            <PropertyInquiryForm
              propertyId={property.id}
              canSubmit={viewer.isBuyer && viewer.isActive}
              isAuthenticated={viewer.isAuthenticated}
              isAvailable={property.businessStatus === "tersedia"}
              loginHref={loginHref}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
