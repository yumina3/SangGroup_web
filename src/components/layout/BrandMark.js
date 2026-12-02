import Link from "next/link";

/**
 * Wordmark brand. Logo resmi (`public/logo_sang.png`) selalu dipakai, bukan
 * lambang gambar ulang. Dua varian tetap dipertahankan:
 *  - `stacked` (default): logo + "SANG GROUP" dengan "ESTATE SYSTEM" di bawahnya.
 *  - `inline`: logo + "SANG GROUP" satu baris untuk navbar publik.
 * Dipusatkan di sini supaya tidak ada salinan kedua.
 */
export default function BrandMark({
  tone = "light",
  href = "/",
  size = "md",
  variant = "stacked",
}) {
  const isLight = tone === "light";
  const logoClass = size === "lg" ? "h-12" : "h-9";

  if (variant === "inline") {
    return (
      <Link
        href={href}
        className="inline-flex items-center gap-2.5 no-underline"
        aria-label="Sang Group — beranda"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo_sang.png"
          alt=""
          width={359}
          height={412}
          className={`${logoClass} w-auto shrink-0 object-contain`}
        />
        <span className="text-[15px] font-semibold tracking-[0.12em] text-brand-cream">
          SANG GROUP
        </span>
      </Link>
    );
  }

  const nameClass =
    size === "lg"
      ? "text-2xl font-bold tracking-[0.18em]"
      : "text-lg font-bold tracking-[0.16em]";

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-3 no-underline"
      aria-label="Sang Group — beranda"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo_sang.png"
        alt=""
        width={359}
        height={412}
        className={`${logoClass} w-auto shrink-0 object-contain`}
      />
      <span className="flex flex-col gap-0.5">
        <span
          className={`${nameClass} ${isLight ? "text-brand-cream" : "text-brand-ink"}`}
        >
          SANG GROUP
        </span>
        <span
          className={`text-[10px] font-medium tracking-[0.32em] ${
            isLight ? "text-brand-gold" : "text-muted"
          }`}
        >
          ESTATE SYSTEM
        </span>
      </span>
    </Link>
  );
}
