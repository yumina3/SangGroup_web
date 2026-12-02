"use client";

import dynamic from "next/dynamic";
const SangGroupMap = dynamic(() => import("@/components/gis/SangGroupMap"), { ssr: false, loading: () => <div className="h-72 rounded-lg bg-slate-100" /> });

export default function AdminPropertyMap({ property }) {
  return <div className="h-72 overflow-hidden rounded-lg border border-slate-200"><SangGroupMap properties={[property]} selectedId="all" /></div>;
}
