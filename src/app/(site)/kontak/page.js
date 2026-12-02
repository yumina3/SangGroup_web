import { KONTAK } from "@/lib/site/kontak";
import ContactMessageForm from "@/components/site/ContactMessageForm";

export const metadata = {
  title: "Kontak",
  description:
    "Hubungi SANG Group Semarang untuk konsultasi hunian: telepon, WhatsApp, email, atau kunjungi kantor pemasaran di Jl. Diponegoro No. 88.",
};

/**
 * Halaman Kontak (/kontak).
 *
 * Sumber: docs/site/kontak_sang_group_semarang/code.html — dua section:
 * 1. Hero + kanal kontak + form pesan
 * 2. Kantor & gallery
 *
 * Navbar dan footer dipasang oleh layout grup (site), bukan di sini.
 */
export default function KontakPage() {


  return (
    <>
      {/* ============ 1. HERO + FORM ============ */}
      <section className="relative w-full overflow-hidden bg-[#0f4c3a]">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={KONTAK.hero.image}
            alt={KONTAK.hero.alt}
            className="h-full w-full object-cover brightness-[0.45]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#0f4c3a]/95 via-[#0f4c3a]/85 to-[#0f4c3a]/60"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-6 py-20 lg:px-16 lg:py-24">
          <span className="block font-sans text-[10px] font-bold uppercase tracking-[0.24em] text-[#e6c875]">
            {KONTAK.hero.eyebrow}
          </span>
          <h1 className="mt-4 max-w-2xl font-serif text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
            {KONTAK.hero.title}
          </h1>
          <p className="mt-4 font-sans text-sm text-white/75">{KONTAK.hero.body}</p>

          <div className="mt-12 grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Kanal kontak */}
            <ul className="flex flex-col gap-3">
              {KONTAK.channels.map((channel) => (
                <li key={channel.id}>
                  <a
                    href={channel.href}
                    className="flex flex-col rounded-lg border border-white/15 bg-white/5 px-5 py-4 no-underline backdrop-blur-sm transition-colors hover:border-[#c5a869]/50 hover:bg-white/10"
                  >
                    <span className="font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-[#c5a869]">
                      {channel.label}
                    </span>
                    <span className="mt-1 font-sans text-[13px] font-medium text-white">
                      {channel.value}
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            {/* Form */}
            <div className="rounded-xl bg-white p-6 shadow-2xl sm:p-8">
              <h2 className="font-sans text-xl font-bold text-[#0d3b2e]">
                {KONTAK.form.title}
              </h2>

              <ContactMessageForm form={KONTAK.form} />
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. KANTOR ============ */}
      <section id="kantor" className="w-full bg-[#f5f5f2] px-6 py-20 lg:px-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="font-sans text-3xl font-bold tracking-tight text-[#0d3b2e] md:text-4xl">
            {KONTAK.office.title}
          </h2>
          <p className="mt-4 max-w-2xl font-sans text-[13px] leading-relaxed text-stone-600">
            {KONTAK.office.body}
          </p>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#b39556]">
                {KONTAK.office.addressLabel}
              </p>
              <p className="mt-2 font-sans text-[13px] leading-relaxed text-[#1b2a22]">
                {KONTAK.office.address}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-[#b39556]">
                {KONTAK.office.hoursLabel}
              </p>
              <p className="mt-2 font-sans text-[13px] leading-relaxed text-[#1b2a22]">
                {KONTAK.office.hours}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
