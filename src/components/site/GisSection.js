"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { GIS } from "@/lib/site/data";

// Memuat peta hanya di sisi browser
const SangGroupMap = dynamic(
  () => import("@/components/gis/SangGroupMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center text-white">
        Memuat peta kawasan...
      </div>
    ),
  }
);

export default function GisSection({ properties = [] }) {
  const [activeTab, setActiveTab] = useState(GIS.tabs[0].id);

  const panel = GIS.panels[activeTab] ?? GIS.panels.all;

  return (
    <section
      id="gis"
      className="bg-[#faf8f5] px-6 py-20 lg:px-16"
    >
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="block font-sans text-xs font-bold uppercase tracking-[0.2em] text-[#c5a059]">
            {GIS.eyebrow}
          </span>

          <h2 className="mt-2 font-sans text-3xl font-bold tracking-tight text-[#0d3b2e] md:text-4xl">
            {GIS.heading}
          </h2>

          <p className="mt-3 font-sans text-xs text-gray-500 sm:text-sm">
            {GIS.body}
          </p>
        </div>

        {/* Tab pilihan kawasan */}
        <div
          role="tablist"
          aria-label="Pilih kawasan pada peta"
          className="mb-8 mt-8 flex flex-wrap justify-center gap-2"
        >
          {GIS.tabs.map((tab) => {
            const selected = tab.id === activeTab;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full border px-4 py-2 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
                  selected
                    ? "border-[#c5a869] bg-[#c5a869] text-[#0d3b2e]"
                    : "border-gray-300 text-gray-600 hover:border-[#0d3b2e] hover:text-[#0d3b2e]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Peta dan panel informasi */}
        <div className="grid overflow-hidden rounded-xl border border-[#0d3b2e]/15 md:grid-cols-[1.15fr_0.85fr]">

          {/* Bagian peta */}
          <div className="relative min-h-[360px] overflow-hidden bg-[#07231a] sm:min-h-[440px]">

            {/* Informasi bagian atas peta */}
            <div className="pointer-events-none absolute left-5 right-5 top-5 z-[500] flex justify-between gap-4">
              <p className="rounded bg-[#07231a]/80 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-[#c5a869]">
                {GIS.mapTopLeft}
              </p>

              <p className="rounded bg-[#07231a]/80 px-2 py-1 text-[9px] font-semibold uppercase tracking-wider text-white">
                {GIS.mapTopRight}
              </p>
            </div>

            {/* Leaflet Map */}
            <SangGroupMap
              properties={properties}
              selectedId={activeTab}
            />

            {/* Label OpenStreetMap */}
            <div className="absolute bottom-4 left-5 z-[500]">
              <span className="rounded-full bg-[#c5a869] px-3 py-1.5 text-[9px] font-bold text-[#0d3b2e]">
                OPENSTREETMAP
              </span>
            </div>

          </div>

          {/* Panel informasi kawasan */}
          <div className="bg-[#0d3b2e] p-6 sm:p-8">

            {/* Label kawasan */}
            <div className="flex items-center gap-2">
              <span className="font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-[#c5a869]">
                {panel.eyebrow}
              </span>

              <span className="rounded-full border border-[#c5a869]/40 px-2 py-0.5 font-sans text-[8.5px] font-semibold uppercase tracking-[0.06em] text-[#c5a869]">
                {panel.chip}
              </span>
            </div>

            {/* Nama kawasan */}
            <h3 className="mt-3 font-sans text-2xl font-bold leading-tight text-white">
              {panel.title}
            </h3>

            {/* Deskripsi */}
            <p className="mt-3 font-sans text-[11.5px] leading-relaxed text-white/65">
              {panel.description}
            </p>

            {/* Informasi tambahan */}
            <dl className="mt-5 divide-y divide-white/10 border-t border-white/10">
              {panel.facts.map((fact) => (
                <div
                  key={fact.label}
                  className="flex items-start justify-between gap-4 py-2.5"
                >
                  <dt className="font-sans text-[10px] uppercase tracking-[0.05em] text-white/45">
                    {fact.label}
                  </dt>

                  <dd
                    className={`text-right font-sans text-[11px] font-semibold tabular-nums ${
                      fact.highlight
                        ? "text-[#e6c875]"
                        : "text-white"
                    }`}
                  >
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Tombol CTA */}
            <div className="mt-5 flex flex-col gap-2">
              <a
                href="/kontak"
                className="inline-flex h-11 items-center justify-center rounded-md bg-[#c5a869] font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-[#0d3b2e] no-underline transition-colors hover:bg-[#d4af37]"
              >
                {GIS.ctaPrimary}
              </a>

              <a
                href="/kontak"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-white/30 font-sans text-[10px] font-bold uppercase tracking-[0.12em] text-white no-underline transition-colors hover:border-white hover:bg-white/10"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 2a10 10 0 0 0-8.7 15L2 22l5.2-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1-1-.3-2.4-1-3.7-2.3-1.3-1.3-2-2.7-2.3-3.7-.2-.7-.2-1.2-.1-1.7.1-.5.7-1.5 1.2-1.7.3-.1.7-.1.9.1l1 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.1.4 0 .5.4.7 1 1.4 1.7 1.9.2.1.3.1.5 0l.7-.5c.2-.1.4-.1.6 0l1.9 1c.2.2.2.5.1.9Z" />
                </svg>

                {GIS.ctaSecondary}
              </a>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
