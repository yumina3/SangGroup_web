"use client";

import dynamic from "next/dynamic";

const MasterplanMapCanvas = dynamic(() => import("./MasterplanMapCanvas"), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="flex h-[480px] w-full items-center justify-center bg-[#eae8e1] text-[13px] text-ag-slate-secondary sm:h-[560px] lg:h-[640px]"
    >
      Memuat peta…
    </div>
  ),
});

/**
 * Peta Leaflet untuk Masterplan GIS (agen & admin).
 *
 * Leaflet membutuhkan `window`, jadi kanvas dimuat lewat `next/dynamic`
 * tanpa SSR. Props popup tetap berupa fungsi React karena seluruh pemakaian
 * berada di sisi klien.
 */
export default function MasterplanMap(props) {
  return <MasterplanMapCanvas {...props} />;
}
