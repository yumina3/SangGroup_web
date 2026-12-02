import "server-only";

import { getDb, isDatabaseConfigured } from "@/lib/db/client";
import { AppError, ERROR_CODES } from "@/lib/errors";
import { slugify } from "@/lib/slug";

/**
 * Berita publik dan pengelolaan admin (FR-PUB-04).
 *
 * Artikel selalu terhubung ke satu kategori dan opsional ke satu proyek
 * perumahan. Halaman publik hanya membaca artikel yang sudah terbit; seluruh
 * penulisan dilakukan dari server action setelah sesi admin diperiksa.
 */

const ZONE = "Asia/Jakarta";

const longDate = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: ZONE,
});

const shortDate = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: ZONE,
});

/** Gambar cadangan agar kartu tetap utuh bila admin belum mengisi cover. */
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80";

function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;

  const bucket =
    process.env.NEXT_PUBLIC_SUPABASE_NEWS_BUCKET ||
    process.env.SUPABASE_STORAGE_BUCKET ||
    "property-images";
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path.replace(/^\/+/, "")}`;
}

export function formatNewsDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return longDate.format(date);
}

function dateInputValue(value) {
  const date = value instanceof Date ? value : new Date(value);
  return shortDate.format(date);
}

function parsePublishedAt(value, fallback = new Date()) {
  if (!value) return fallback;
  const parsed = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function serializePost(post) {
  const dateText = formatNewsDate(post.publishedAt);
  const readText = `${post.readingMinutes} min baca`;

  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    categoryId: post.categoryId,
    category: post.category?.name ?? "Berita",
    categorySlug: post.category?.slug ?? "",
    projectId: post.projectId,
    projectName: post.project?.name ?? null,
    projectSlug: post.project?.slug ?? null,
    image: imageUrl(post.coverImagePath) ?? FALLBACK_IMAGE,
    alt: post.imageAlt || post.title,
    meta: `${dateText} · ${readText}`,
    metaPipe: `${dateText} | ${readText}`,
    dateText,
    readText,
    readingMinutes: post.readingMinutes,
    isPublished: post.isPublished,
    isFeatured: post.isFeatured,
    isHomepageFeatured: post.isHomepageFeatured,
    publishedAt: post.publishedAt.toISOString(),
    publishedDate: dateInputValue(post.publishedAt),
    coverImagePath: post.coverImagePath,
    imageAlt: post.imageAlt,
  };
}

function serializeCategory(category) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    isActive: category.isActive,
    sortOrder: category.sortOrder,
    postCount: category._count?.posts ?? 0,
    createdAt: category.createdAt.toISOString(),
  };
}

const postInclude = {
  category: { select: { id: true, name: true, slug: true } },
  project: { select: { id: true, name: true, slug: true } },
};

export async function listPublicNews() {
  if (!isDatabaseConfigured()) {
    return { ok: false, code: "db_not_configured" };
  }

  try {
    const db = getDb();
    const now = new Date();
    const publishedWhere = { isPublished: true, publishedAt: { lte: now } };

    const [featured, latest] = await Promise.all([
      db.newsPost.findFirst({
        where: { ...publishedWhere, isFeatured: true },
        include: postInclude,
        orderBy: { publishedAt: "desc" },
      }),
      db.newsPost.findMany({
        where: { ...publishedWhere, isFeatured: false },
        include: postInclude,
        orderBy: { publishedAt: "desc" },
      }),
    ]);

    return {
      ok: true,
      headline: featured ? serializePost(featured) : latest.length > 0 ? serializePost(latest[0]) : null,
      items: latest.map(serializePost),
    };
  } catch {
    return { ok: false, code: "db_unavailable" };
  }
}

export async function listHomepageNews(limit = 3) {
  if (!isDatabaseConfigured()) {
    return { ok: false, code: "db_not_configured" };
  }

  try {
    const posts = await getDb().newsPost.findMany({
      where: {
        isPublished: true,
        isHomepageFeatured: true,
        publishedAt: { lte: new Date() },
      },
      include: postInclude,
      orderBy: { publishedAt: "desc" },
      take: limit,
    });
    return { ok: true, items: posts.map(serializePost) };
  } catch {
    return { ok: false, code: "db_unavailable" };
  }
}

export async function listAdminNews() {
  const posts = await getDb().newsPost.findMany({
    include: postInclude,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });
  return posts.map(serializePost);
}

export async function listNewsCategories({ includeInactive = false } = {}) {
  const categories = await getDb().newsCategory.findMany({
    where: includeInactive ? undefined : { isActive: true },
    include: { _count: { select: { posts: true } } },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return categories.map(serializeCategory);
}

export async function listAdminNewsCategories() {
  return listNewsCategories({ includeInactive: true });
}

export async function findNewsPost(slug) {
  const post = await getDb().newsPost.findUnique({
    where: { slug },
    include: postInclude,
  });
  return post ? serializePost(post) : null;
}

async function uniqueNewsSlug(base, excludeId = null) {
  const db = getDb();
  let candidate = base;
  for (let suffix = 2; suffix <= 100; suffix += 1) {
    const existing = await db.newsPost.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
  }
  throw new AppError(ERROR_CODES.CONFLICT, "Slug berita tidak bisa dibuat unik.", {
    status: 409,
  });
}

function postData(input) {
  return {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
    ...(input.content !== undefined ? { content: input.content } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.projectId !== undefined ? { projectId: input.projectId || null } : {}),
    ...(input.coverImagePath !== undefined
      ? { coverImagePath: input.coverImagePath }
      : {}),
    ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt } : {}),
    ...(input.readingMinutes !== undefined
      ? { readingMinutes: input.readingMinutes }
      : {}),
    ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
    ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
    ...(input.isHomepageFeatured !== undefined
      ? { isHomepageFeatured: input.isHomepageFeatured }
      : {}),
  };
}

export async function createNewsPost(input, authorId = null) {
  const db = getDb();
  const slug = await uniqueNewsSlug(slugify(input.slug || input.title, "berita"));

  return db.newsPost.create({
    data: {
      ...postData(input),
      slug,
      authorId,
      publishedAt: parsePublishedAt(input.publishedAt),
    },
    include: postInclude,
  });
}

export async function updateNewsPost(postId, input) {
  const db = getDb();
  const existing = await db.newsPost.findUnique({
    where: { id: postId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Berita tidak ditemukan.", {
      status: 404,
    });
  }

  let slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await uniqueNewsSlug(slugify(input.slug, "berita"), postId);
  }

  const data = postData(input);
  if (slug) data.slug = slug;
  if (input.publishedAt !== undefined) {
    data.publishedAt = parsePublishedAt(input.publishedAt);
  }

  return db.newsPost.update({
    where: { id: postId },
    data,
    include: postInclude,
  });
}

export async function deleteNewsPost(postId) {
  const db = getDb();
  const existing = await db.newsPost.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Berita tidak ditemukan.", {
      status: 404,
    });
  }
  await db.newsPost.delete({ where: { id: postId } });
}

async function uniqueCategorySlug(base, excludeId = null) {
  const db = getDb();
  let candidate = base;
  for (let suffix = 2; suffix <= 50; suffix += 1) {
    const existing = await db.newsCategory.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${suffix}`;
  }
  throw new AppError(ERROR_CODES.CONFLICT, "Slug kategori berita tidak bisa dibuat unik.", {
    status: 409,
  });
}

async function assertCategoryNameAvailable(name, excludeId = null) {
  const existing = await getDb().newsCategory.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(ERROR_CODES.CONFLICT, "Nama kategori berita sudah dipakai.", {
      status: 409,
    });
  }
}

export async function createNewsCategory(input) {
  await assertCategoryNameAvailable(input.name);
  const slug = await uniqueCategorySlug(slugify(input.slug || input.name, "kategori-berita"));
  return getDb().newsCategory.create({
    data: {
      name: input.name,
      slug,
      isActive: input.isActive ?? true,
      sortOrder: input.sortOrder ?? 0,
    },
    include: { _count: { select: { posts: true } } },
  });
}

export async function updateNewsCategory(categoryId, input) {
  const db = getDb();
  const existing = await db.newsCategory.findUnique({
    where: { id: categoryId },
    select: { id: true, slug: true },
  });
  if (!existing) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Kategori berita tidak ditemukan.", {
      status: 404,
    });
  }

  if (input.name !== undefined) {
    await assertCategoryNameAvailable(input.name, categoryId);
  }

  let slug;
  if (input.slug && input.slug !== existing.slug) {
    slug = await uniqueCategorySlug(slugify(input.slug, "kategori-berita"), categoryId);
  }

  return db.newsCategory.update({
    where: { id: categoryId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(slug ? { slug } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
    },
    include: { _count: { select: { posts: true } } },
  });
}
