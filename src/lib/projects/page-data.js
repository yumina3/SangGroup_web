import "server-only";

import { getSessionProfile } from "@/lib/auth/session";
import {
  listFavoriteIds,
  listPublicProperties,
} from "@/lib/properties/catalog";
import { favoriteViewer } from "@/lib/properties/viewer";

/**
 * Data bersama untuk halaman detail proyek.
 *
 * Katalog properti dan favorit pembeli dibaca sekali per request; daftar tipe
 * hunian pada halaman lalu difilter berdasarkan slug proyek.
 */
export async function loadProjectPageData() {
  const [propertiesResult, profile] = await Promise.all([
    listPublicProperties(),
    getSessionProfile(),
  ]);

  const viewer = favoriteViewer(profile);
  const favoriteIds =
    viewer.isBuyer && viewer.isActive
      ? await listFavoriteIds(profile.id)
      : new Set();

  return {
    properties: propertiesResult.ok ? propertiesResult.properties : [],
    viewer,
    favoriteIds,
  };
}
