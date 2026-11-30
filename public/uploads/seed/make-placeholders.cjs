/**
 * Membuat gambar contoh (SVG) untuk listing seed yang fotonya rusak.
 *
 * Jalankan: node public/uploads/seed/make-placeholders.cjs
 *
 * Latar: seed awal menulis `storage_path = 'seed/placeholder.png'` ke bucket
 * Supabase yang kosong, sehingga 10 dari 13 listing tampil tanpa foto.
 * Berkas ini membuat gambar lokal yang benar-benar ada agar UI foto dan
 * halaman katalog bisa dipraktikkan tanpa Supabase Storage.
 */

const fs = require("node:fs");
const path = require("node:path");

const OUT_DIR = __dirname;

const THEMES = [
  { file: "tipe-36.svg", label: "Rumah Tipe 36", accent: "#0d3b2e", tint: "#e8efe9" },
  { file: "tipe-45.svg", label: "Rumah Tipe 45", accent: "#1b4d3e", tint: "#eaf1ec" },
  { file: "tipe-50.svg", label: "Rumah Tipe 50", accent: "#265c4a", tint: "#ecf2ee" },
  { file: "tipe-54.svg", label: "Rumah Tipe 54", accent: "#2f6b55", tint: "#eef4f0" },
  { file: "tipe-60.svg", label: "Rumah Tipe 60", accent: "#387a60", tint: "#f0f5f2" },
  { file: "tipe-72.svg", label: "Rumah Tipe 72", accent: "#41896b", tint: "#f2f6f3" },
  { file: "tipe-75.svg", label: "Rumah Tipe 75", accent: "#4a9876", tint: "#f4f7f5" },
  { file: "ruko.svg", label: "Ruko Dua Lantai", accent: "#5a4a3a", tint: "#f5f2ee" },
  { file: "kavling.svg", label: "Kavling Siap Bangun", accent: "#3d5a3d", tint: "#f1f4f0" },
];

function svg({ label, accent, tint }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800" role="img" aria-label="${label}">
  <rect width="1200" height="800" fill="${tint}"/>
  <circle cx="980" cy="150" r="70" fill="#c5a869" opacity="0.35"/>
  <path d="M0 640 L1200 640 L1200 800 L0 800 Z" fill="#d8e2da"/>
  <path d="M120 640 L120 400 L600 220 L1080 400 L1080 640 Z" fill="#ffffff" opacity="0.9"/>
  <path d="M120 400 L600 220 L1080 400" fill="none" stroke="${accent}" stroke-width="18" stroke-linejoin="round"/>
  <rect x="320" y="470" width="180" height="170" fill="${accent}" opacity="0.18"/>
  <rect x="700" y="470" width="180" height="170" fill="${accent}" opacity="0.18"/>
  <rect x="560" y="500" width="80" height="140" fill="${accent}" opacity="0.35"/>
  <text x="600" y="745" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="46" font-weight="700" fill="${accent}">${label}</text>
  <text x="600" y="790" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="24" letter-spacing="3" fill="${accent}" opacity="0.65">SANG GROUP</text>
</svg>
`;
}

for (const theme of THEMES) {
  const target = path.join(OUT_DIR, theme.file);
  fs.writeFileSync(target, svg(theme), "utf8");
  console.log("dibuat:", theme.file);
}
