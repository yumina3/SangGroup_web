import ProjectDetail from "@/components/site/ProjectDetail";
import { loadProjectPageData } from "@/lib/projects/page-data";
import { getProjectPageContent } from "@/lib/site/projects";

const content = getProjectPageContent("sang-wira");

export const metadata = {
  title: content.meta.title,
  description: content.meta.description,
};

/** Halaman ini membaca sesi dan katalog properti pada setiap request. */
export const instant = false;

/**
 * Halaman Sang Wira (/sang-wira).
 *
 * Memakai template yang sama dengan /sang-dipa: hero, ambience, taman,
 * clubhouse, spesifikasi, dan galeri. Tipe hunian dibaca dari katalog
 * properti agar tombol favorit bekerja seperti di halaman proyek lain.
 */
export default async function SangWiraPage() {
  const { properties, viewer, favoriteIds } = await loadProjectPageData();

  return (
    <ProjectDetail
      content={content}
      properties={properties}
      viewer={viewer}
      favoriteIds={[...favoriteIds]}
    />
  );
}
