import Panel from "@/components/dashboard/Panel";

/**
 * Umpan aktivitas lintas pengguna. Isinya berasal dari pengajuan terbaru yang
 * dibaca halaman induk dari database.
 */
export default function RecentActivity({ items }) {
  return (
    <Panel title="Aktivitas Terbaru" className="h-full">
      {items.length === 0 ? (
        <p className="rounded-dash border border-dashed border-ag-line px-4 py-6 text-center text-[12.5px] text-ag-slate-secondary">
          Belum ada aktivitas terbaru.
        </p>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id}>
              <p className="text-[12.5px] leading-snug text-ag-slate">
                <span className="font-semibold">{item.actor}</span>{" "}
                {item.action} ·{" "}
                <span className="text-ag-slate-secondary">{item.timeLabel}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
