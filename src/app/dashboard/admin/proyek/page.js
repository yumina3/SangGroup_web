import ProjectManager from "@/components/admin/ProjectManager";
import SummaryCard from "@/components/admin/SummaryCard";
import ActionButton from "@/components/dashboard/ActionButton";
import {
  IconBuilding,
  IconCheckCircle,
  IconEyeOff,
  IconPlus,
} from "@/components/dashboard/icons";
import { requireRole } from "@/lib/auth/session";
import { listAllProjects } from "@/lib/services/projects";

export const metadata = { title: "Proyek" };
export const instant = false;

/** Kelola proyek yang menjadi identitas listing dan halaman portofolio publik. */
export default async function AdminProjectsPage() {
  await requireRole("admin", "/dashboard/admin/proyek");

  const projects = await listAllProjects();
  const activeCount = projects.filter((project) => project.isActive).length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-bold leading-tight tracking-tight text-ag-slate md:text-[26px]">
              Proyek
            </h1>
            <span className="rounded-lg bg-ag-surface-low px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ag-forest">
              Konten Publik
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ag-slate-secondary">
            Kelola proyek yang menjadi identitas listing dan halaman portofolio
            publik SANG Group.
          </p>
        </div>

        <ActionButton as="link" href="#project-form" variant="primary">
          <IconPlus size={18} />
          Tambah Proyek
        </ActionButton>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total Proyek"
          value={projects.length}
          unit="Proyek"
          icon={<IconBuilding size={20} />}
          tone="forest"
        />
        <SummaryCard
          label="Aktif"
          value={activeCount}
          unit="Proyek"
          icon={<IconCheckCircle size={20} />}
          tone="available"
        />
        <SummaryCard
          label="Nonaktif"
          value={projects.length - activeCount}
          unit="Proyek"
          icon={<IconEyeOff size={20} />}
          tone="slate"
        />
      </div>

      <ProjectManager projects={projects} />
    </div>
  );
}
