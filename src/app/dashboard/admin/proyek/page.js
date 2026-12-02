import ProjectManager from "@/components/admin/ProjectManager";
import { requireRole } from "@/lib/auth/session";
import { listAllProjects } from "@/lib/services/projects";

export const metadata = { title: "Proyek" };
export const instant = false;

/** Kelola proyek yang menjadi identitas listing dan halaman portofolio publik. */
export default async function AdminProjectsPage() {
  await requireRole("admin", "/dashboard/admin/proyek");

  const projects = await listAllProjects();

  return <ProjectManager projects={projects} />;
}
