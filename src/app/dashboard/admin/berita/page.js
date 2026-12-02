import NewsManager from "@/components/admin/NewsManager";
import { requireRole } from "@/lib/auth/session";
import { listAdminNews, listAdminNewsCategories } from "@/lib/services/news";
import { listAllProjects } from "@/lib/services/projects";

export const metadata = { title: "Berita" };
export const instant = false;

/** Kelola artikel berita dan kategorinya di dalam shell dashboard admin. */
export default async function AdminNewsPage() {
  await requireRole("admin", "/dashboard/admin/berita");

  const [posts, categories, projects] = await Promise.all([
    listAdminNews(),
    listAdminNewsCategories(),
    listAllProjects(),
  ]);

  return (
    <NewsManager posts={posts} categories={categories} projects={projects} />
  );
}
