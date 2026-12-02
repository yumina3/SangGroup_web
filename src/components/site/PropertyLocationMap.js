"use client";

import dynamic from "next/dynamic";

const SangGroupMap = dynamic(
  () => import("@/components/gis/SangGroupMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[360px] w-full items-center justify-center rounded-xl bg-gray-100 text-sm text-gray-500">
        Memuat peta lokasi...
      </div>
    ),
  }
);

export default function PropertyLocationMap({ property }) {
  if (
    !property ||
    property.latitude == null ||
    property.longitude == null
  ) {
    return (
      <div className="rounded-xl bg-gray-100 p-5 text-sm text-gray-500">
        Lokasi properti belum tersedia.
      </div>
    );
  }

  return (
    <div className="h-[360px] w-full overflow-hidden rounded-xl border border-gray-200">
      <SangGroupMap
        properties={[property]}
        selectedId="all"
      />
    </div>
  );
}