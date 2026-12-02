import { z } from "zod";

/**
 * Skema validasi domain (lapisan backend) sesuai SRS §4.
 * Constraint database pada migrasi baseline adalah lapisan ketiga.
 */

export const BUSINESS_STATUSES = ["tersedia", "dipesan", "terjual"];
export const VERIFICATION_STATUSES = ["draft", "pending", "approved", "rejected", "hidden"];
export const INQUIRY_TYPES = ["kunjungan", "minat_beli"];
export const INQUIRY_STATUSES = [
  "menunggu",
  "dihubungi",
  "kunjungan_dijadwalkan",
  "selesai",
  "dibatalkan",
  "ditolak",
];
export const USER_ROLES = ["buyer", "agent", "admin"];

const text = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, { error: `${label} minimal ${min} karakter` })
    .max(max, { error: `${label} maksimal ${max} karakter` });

const wholeNumber = (label, min, max) =>
  z.coerce
    .number({ error: `${label} harus berupa angka` })
    .int({ error: `${label} harus bilangan bulat` })
    .min(min, { error: `${label} minimal ${min}` })
    .max(max, { error: `${label} maksimal ${max}` });

/** Koordinat opsional; null berarti listing tanpa marker (FR-12). */
const coordinate = (label, min, max) =>
  z
    .union([
      z.coerce.number({ error: `${label} harus berupa angka` }).min(min).max(max),
      z.null(),
    ])
    .optional();

const slugField = z
  .string()
  .trim()
  .min(2, { error: "Slug minimal 2 karakter" })
  .max(80, { error: "Slug maksimal 80 karakter" })
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    error: "Slug hanya huruf kecil, angka, dan tanda hubung",
  });

// --- Properti -----------------------------------------------------------

const propertyFields = {
  projectId: z.string().uuid({ error: "Pilih proyek" }),
  categoryId: z.string().uuid({ error: "Pilih kategori" }),
  title: text("Nama listing", 3, 160),
  description: z
    .string()
    .trim()
    .max(5000, { error: "Deskripsi maksimal 5000 karakter" })
    .default(""),
  price: wholeNumber("Harga", 1, 500_000_000_000),
  landArea: wholeNumber("Luas tanah", 1, 1_000_000),
  buildingArea: wholeNumber("Luas bangunan", 1, 1_000_000),
  bedrooms: wholeNumber("Kamar tidur", 0, 20).default(0),
  bathrooms: wholeNumber("Kamar mandi", 0, 20).default(0),
  unit: text("Nomor unit", 1, 30),
  floors: wholeNumber("Jumlah lantai", 1, 5),
  city: text("Kota / kabupaten", 2, 80),
  address: text("Alamat", 5, 250),
  latitude: coordinate("Latitude", -90, 90),
  longitude: coordinate("Longitude", -180, 180),
  submitForVerification: z.boolean().optional().default(true),
};

const coordinatePair = (value) => {
  if (value.latitude === undefined && value.longitude === undefined) return true;
  const hasLat = value.latitude !== undefined && value.latitude !== null;
  const hasLng = value.longitude !== undefined && value.longitude !== null;
  return hasLat === hasLng;
};

export const propertyCreateSchema = z.object(propertyFields).refine(coordinatePair, {
  error: "Latitude dan longitude harus diisi bersama atau dikosongkan bersama",
  path: ["latitude"],
});

export const propertyUpdateSchema = z.object(propertyFields).partial().refine(coordinatePair, {
  error: "Latitude dan longitude harus diisi bersama atau dikosongkan bersama",
  path: ["latitude"],
});

export const businessStatusSchema = z.object({
  businessStatus: z.enum(BUSINESS_STATUSES, { error: "Status bisnis tidak dikenal" }),
});

export const contactMessageSchema = z.object({
  name: text("Nama", 3, 120),
  phone: z.string().trim().min(8, { error: "Nomor WhatsApp tidak valid" }).max(30),
  email: z.string().trim().email({ error: "Alamat email tidak valid" }).max(254),
  projectName: text("Perumahan", 2, 160),
  message: text("Pesan", 5, 2000),
});

export const contactMessageUpdateSchema = z.object({
  status: z.enum(["new", "read", "follow_up", "done"], { error: "Status pesan tidak dikenal" }),
  adminNote: z.string().trim().max(1000).optional().default(""),
});

export const verificationSchema = z
  .object({
    decision: z.enum(["approved", "rejected"], { error: "Keputusan tidak dikenal" }),
    note: z.string().trim().max(500, { error: "Catatan maksimal 500 karakter" }).optional(),
  })
  .refine((value) => value.decision !== "rejected" || (value.note ?? "").trim().length >= 5, {
    error: "Alasan penolakan wajib diisi minimal 5 karakter",
    path: ["note"],
  });

/** Moderasi listing tayang (SRS-F-ADM-06). */
export const moderationSchema = z
  .object({
    action: z.enum(["hide", "restore"], { error: "Tindakan moderasi tidak dikenal" }),
    note: z.string().trim().max(500, { error: "Catatan maksimal 500 karakter" }).optional(),
  })
  .refine((value) => value.action !== "hide" || (value.note ?? "").trim().length >= 5, {
    error: "Alasan penyembunyian wajib diisi minimal 5 karakter",
    path: ["note"],
  });

// --- Pengajuan ----------------------------------------------------------

export const inquiryCreateSchema = z
  .object({
    propertyId: z.string().uuid({ error: "Properti tidak valid" }),
    inquiryType: z.enum(INQUIRY_TYPES, { error: "Jenis pengajuan harus kunjungan atau minat_beli" }),
    message: z
      .string()
      .trim()
      .max(1000, { error: "Pesan maksimal 1000 karakter" })
      .optional()
      .default(""),
    proposedVisitAt: z.coerce.date().optional(),
    offerPrice: z.coerce.number().int().positive({ error: "Tawaran harga harus lebih dari 0" }).max(500_000_000_000).optional(),
  })
  .superRefine((value, context) => {
    if (value.inquiryType === "kunjungan") {
      if (!value.proposedVisitAt) {
        context.addIssue({ code: "custom", path: ["proposedVisitAt"], message: "Tanggal dan jam kunjungan wajib diisi" });
      } else if (value.proposedVisitAt.getTime() <= Date.now()) {
        context.addIssue({ code: "custom", path: ["proposedVisitAt"], message: "Jadwal kunjungan harus di masa mendatang" });
      }
      if (value.offerPrice !== undefined) {
        context.addIssue({ code: "custom", path: ["offerPrice"], message: "Tawaran harga hanya untuk pengajuan minat beli" });
      }
    }
  });

export const inquiryStatusSchema = z
  .object({
    status: z.enum(["dihubungi", "kunjungan_dijadwalkan", "selesai", "ditolak"], {
      error: "Status tujuan tidak dikenal",
    }),
    note: z.string().trim().min(5, { error: "Catatan tindak lanjut minimal 5 karakter" }).max(500, { error: "Catatan maksimal 500 karakter" }),
    scheduledAt: z.coerce.date().optional(),
  })
  .superRefine((value, context) => {
    if (value.status === "kunjungan_dijadwalkan") {
      if (!value.scheduledAt) {
        context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Tanggal dan jam kunjungan wajib diisi" });
      } else if (value.scheduledAt.getTime() <= Date.now()) {
        context.addIssue({ code: "custom", path: ["scheduledAt"], message: "Jadwal harus berada di masa mendatang" });
      }
    }
  });

export const inquiryCancelSchema = z.object({
  reason: z.string().trim().max(500, { error: "Alasan maksimal 500 karakter" }).optional(),
});

// --- Favorit ------------------------------------------------------------

export const favoriteSchema = z.object({
  propertyId: z.string().uuid({ error: "Properti tidak valid" }),
});

// --- Proyek & kategori --------------------------------------------------

export const projectSchema = z.object({
  name: text("Nama proyek", 2, 120),
  slug: slugField.optional(),
  description: z.string().trim().max(3000, { error: "Deskripsi maksimal 3000 karakter" }).default(""),
  address: z.string().trim().max(250, { error: "Alamat maksimal 250 karakter" }).default(""),
  latitude: coordinate("Latitude", -90, 90),
  longitude: coordinate("Longitude", -180, 180),
  coverImagePath: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
});

export const projectUpdateSchema = projectSchema.partial();

export const categorySchema = z.object({
  name: text("Nama kategori", 2, 80),
  slug: slugField.optional(),
  isActive: z.boolean().optional(),
});

export const categoryUpdateSchema = categorySchema.partial();

// --- Pengguna -----------------------------------------------------------

export const userUpdateSchema = z.object({
  role: z.enum(USER_ROLES, { error: "Role tidak dikenal" }).optional(),
  isActive: z.boolean().optional(),
});

export const staffCreateSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "Format email tidak valid" })),
  password: z
    .string()
    .min(8, { error: "Kata sandi minimal 8 karakter" })
    .max(72, { error: "Kata sandi maksimal 72 karakter" })
    .regex(/[A-Za-z]/, { error: "Kata sandi harus memuat huruf" })
    .regex(/[0-9]/, { error: "Kata sandi harus memuat angka" }),
  fullName: text("Nama lengkap", 3, 120),
  phone: z
    .string()
    .trim()
    .regex(/^\+62[0-9]{8,13}$/, { error: "Nomor WhatsApp tidak valid" })
    .optional(),
  role: z.enum(["agent", "admin"], { error: "Role staf harus agent atau admin" }),
});

export const profileUpdateSchema = z.object({
  fullName: text("Nama lengkap", 3, 120),
  phone: z
    .string()
    .trim()
    .regex(/^\+62[0-9]{8,13}$/, { error: "Nomor WhatsApp harus menggunakan format +62" })
    .nullable()
    .optional(),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Kata sandi saat ini wajib diisi" }),
    newPassword: z
      .string()
      .min(8, { error: "Kata sandi baru minimal 8 karakter" })
      .max(72, { error: "Kata sandi maksimal 72 karakter" })
      .regex(/[A-Za-z]/, { error: "Kata sandi harus memuat huruf" })
      .regex(/[0-9]/, { error: "Kata sandi harus memuat angka" }),
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    error: "Kata sandi baru harus berbeda dari yang lama",
    path: ["newPassword"],
  });

// --- Web Push -----------------------------------------------------------

export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .trim()
    .url({ error: "Endpoint subscription tidak valid" })
    .startsWith("https://", { error: "Endpoint wajib HTTPS" })
    .max(2000),
  keys: z.object({
    p256dh: z.string().trim().min(20, { error: "Kunci p256dh tidak valid" }).max(300),
    auth: z.string().trim().min(8, { error: "Kunci auth tidak valid" }).max(300),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().trim().url({ error: "Endpoint subscription tidak valid" }).max(2000),
});

export const imageOrderSchema = z.object({ imageIds: z.array(z.string().uuid()).min(1).max(8) });


export const imageUploadSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png"]),
  sizeBytes: z.number().int().positive().max(2 * 1024 * 1024),
});

export const imageCompleteSchema = imageUploadSchema.extend({
  storagePath: z.string().min(10).max(500),
  altText: z.string().max(300).optional().default(""),
});

const heroSlideFields = {
  imagePath: z
    .string()
    .trim()
    .min(3, { error: "Gambar slide wajib diisi" })
    .max(1000, { error: "URL atau path gambar maksimal 1000 karakter" }),
  imageAlt: z
    .string()
    .trim()
    .max(200, { error: "Teks alternatif maksimal 200 karakter" })
    .optional(),
  sortOrder: wholeNumber("Urutan slide", 0, 999).optional(),
  isActive: z.boolean().optional(),
};

export const heroSlideSchema = z.object(heroSlideFields);

export const heroSlideUpdateSchema = z.object(heroSlideFields).partial();

// --- Fasilitas ----------------------------------------------------------

export const FACILITY_KINDS = ["facility", "sport"];
export const FACILITY_TONES = ["cream", "dark"];

const facilityItemFields = {
  kind: z.enum(FACILITY_KINDS, { error: "Jenis konten fasilitas tidak dikenal" }),
  slug: slugField.optional(),
  category: z
    .string()
    .trim()
    .max(80, { error: "Kategori maksimal 80 karakter" })
    .optional(),
  title: text("Judul fasilitas", 2, 160),
  body: text("Deskripsi fasilitas", 5, 5000),
  badge: z
    .string()
    .trim()
    .max(80, { error: "Badge/tag maksimal 80 karakter" })
    .optional(),
  imagePath: z
    .string()
    .trim()
    .min(3, { error: "Gambar fasilitas wajib diisi" })
    .max(1000, { error: "URL atau path gambar maksimal 1000 karakter" }),
  imageAlt: z
    .string()
    .trim()
    .max(200, { error: "Teks alternatif maksimal 200 karakter" })
    .optional(),
  tone: z.enum(FACILITY_TONES, { error: "Warna section tidak dikenal" }).optional(),
  sortOrder: wholeNumber("Urutan fasilitas", 0, 999).optional(),
  isActive: z.boolean().optional(),
};

export const facilityItemSchema = z.object(facilityItemFields);

export const facilityItemUpdateSchema = z.object(facilityItemFields).partial();

// --- Berita -------------------------------------------------------------

const publishedDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Tanggal terbit harus berformat YYYY-MM-DD" });

const newsFields = {
  title: text("Judul berita", 3, 200),
  slug: slugField.optional(),
  excerpt: z
    .string()
    .trim()
    .max(600, { error: "Ringkasan maksimal 600 karakter" })
    .default(""),
  content: z
    .string()
    .trim()
    .max(20000, { error: "Isi berita maksimal 20000 karakter" })
    .default(""),
  categoryId: z.string().uuid({ error: "Pilih kategori berita" }),
  projectId: z
    .union([z.string().uuid({ error: "Proyek tidak valid" }), z.literal(""), z.null()])
    .optional(),
  coverImagePath: z
    .string()
    .trim()
    .max(1000, { error: "URL atau path gambar maksimal 1000 karakter" })
    .default(""),
  imageAlt: z
    .string()
    .trim()
    .max(200, { error: "Teks alternatif maksimal 200 karakter" })
    .default(""),
  readingMinutes: wholeNumber("Estimasi waktu baca", 1, 60).default(3),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isHomepageFeatured: z.boolean().optional(),
  publishedAt: publishedDate.optional(),
};

export const newsPostSchema = z.object(newsFields);

export const newsPostUpdateSchema = z.object(newsFields).partial();

export const newsCategorySchema = z.object({
  name: text("Nama kategori berita", 2, 80),
  slug: slugField.optional(),
  isActive: z.boolean().optional(),
  sortOrder: wholeNumber("Urutan kategori", 0, 999).optional(),
});

export const newsCategoryUpdateSchema = newsCategorySchema.partial();

// --- Pengguna -----------------------------------------------------------
