
import { Suspense } from "react";

import PropertyCatalogView from "@/components/site/PropertyCatalogView";
import { getSessionProfile } from "@/lib/auth/session";
import { favoriteViewer } from "@/lib/properties/viewer";
import { listFavoriteIds } from "@/lib/properties/catalog";
import { listPublicProperties } from "@/lib/services/properties";
import { listPublicCategories } from "@/lib/services/categories";

export const metadata = {
  title: "Katalog Properti — Sang Group",
  description: "Cari properti Sang Group berdasarkan lokasi, harga, luas, dan tipe.",
};

function numberParam(value) {
  if (value == null || value === "") return null;

  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

export default function PropertyCatalogPage({ searchParams }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <p className="text-sm text-gray-500">
            Memuat katalog properti...
          </p>
        </div>
      }
    >
      <PropertyCatalogContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PropertyCatalogContent({ searchParams }) {
  const params = await searchParams;

  const filters = {
    q: String(params?.q ?? "").trim(),
    category: String(params?.category ?? ""),
    status: ["tersedia", "dipesan", "terjual"].includes(
      String(params?.status ?? "")
    )
      ? String(params.status)
      : "",
    minPrice: numberParam(params?.minPrice),
    maxPrice: numberParam(params?.maxPrice),
    minLand: numberParam(params?.minLand),
    maxLand: numberParam(params?.maxLand),
    minBuilding: numberParam(params?.minBuilding),
    maxBuilding: numberParam(params?.maxBuilding),
    page: Math.max(
      1,
      Number.parseInt(params?.page ?? "1", 10) || 1
    ),
  };

  const profile = await getSessionProfile();

  let result = {
    items: [],
    page: filters.page,
    pageSize: 9,
    total: 0,
    totalPages: 1,
  };

  let categories = [];

  try {
    const [propertyResult, categoryResult] = await Promise.all([
      listPublicProperties({
        page: filters.page,
        pageSize: 9,
        q: filters.q,
        category: filters.category,
        businessStatus: filters.status,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        minLand: filters.minLand,
        maxLand: filters.maxLand,
        minBuilding: filters.minBuilding,
        maxBuilding: filters.maxBuilding,
      }),
      listPublicCategories(),
    ]);

    result = propertyResult;
    categories = categoryResult;
  } catch {
    // UI tetap menampilkan keadaan kosong.
    // Error detail dicatat di server service.
  }

  const favoriteIds =
    profile?.role === "buyer"
      ? await listFavoriteIds(profile.id)
      : new Set();

  const viewer = favoriteViewer(profile);

  return (
    <PropertyCatalogView
      properties={result.items}
      categories={categories}
      viewer={viewer}
      favoriteIds={[...favoriteIds]}
      page={result.page}
      totalPages={result.totalPages}
      total={result.total}
      filters={filters}
    />
  );
}