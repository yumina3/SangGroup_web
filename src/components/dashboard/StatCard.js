/**
 * Kartu angka ringkasan. Satu label, satu nilai besar, satu catatan kaki.
 * Tanpa ikon dekoratif supaya seluruh kartu ringkasan dashboard tampil sama.
 */
export default function StatCard({ label, value, unit, footnote }) {
  return (
    <div className="flex h-full flex-col rounded-dash border border-ag-line bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <p className="text-[11px] font-bold uppercase tracking-wider text-ag-slate-secondary">
        {label}
      </p>

      <p className="mb-3 mt-2 flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-[28px] font-bold leading-none text-ag-slate">{value}</span>
        {unit ? (
          <span className="text-[12.5px] font-medium text-ag-slate-secondary">{unit}</span>
        ) : null}
      </p>

      {footnote ? (
        <p className="mt-auto border-t border-ag-line pt-2 text-[12px] leading-snug text-ag-slate-secondary">
          {footnote}
        </p>
      ) : null}
    </div>
  );
}
