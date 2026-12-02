import HeroSite from "@/components/site/HeroSite";
import { ExploreBand, NatureSection } from "@/components/site/HomeSections";
import GisSection from "@/components/site/GisSection";
import PortfolioSection from "@/components/site/PortfolioSection";
import { getSessionProfile } from "@/lib/auth/session";
import {
  listFavoriteIds,
  listPublicProperties,
} from "@/lib/properties/catalog";
import { favoriteViewer } from "@/lib/properties/viewer";

export const metadata = {
  title: "Sang Group — Residential & Lifestyle Community",
  description:
    "Kawasan hunian terpadu dan arsitektur tropis terbaik di Semarang: Sang Dipa Candisari, Sang Wira Tembalang, dan Sang Naya Sambiroto.",
};

/** Beranda membaca sesi dan katalog properti pada setiap request. */
export const instant = false;

/**
 * Beranda situs publik.
 *
 * Kartu portofolio dan marker GIS menggunakan listing terverifikasi dari
 * database agar katalog dan peta tidak memakai koordinat statis.
 */
export default async function BerandaPage() {
  const [propertiesResult, profile] = await Promise.all([
    listPublicProperties(),
    getSessionProfile(),
  ]);

  const viewer = favoriteViewer(profile);
  const favoriteIds =
    viewer.isBuyer && viewer.isActive
      ? await listFavoriteIds(profile.id)
      : new Set();

  return (
    <>
      <HeroSite />
      <ExploreBand />
      <NatureSection />
      <PortfolioSection
        properties={propertiesResult.ok ? propertiesResult.properties : []}
        viewer={viewer}
        favoriteIds={[...favoriteIds]}
      />
      <GisSection properties={propertiesResult.ok ? propertiesResult.properties : []} />
    </>
  );
}
