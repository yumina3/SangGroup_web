"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/current-user";
import { isAppError } from "@/lib/errors";
import { createStaffUser, updateUser } from "@/lib/services/admin";
import { createCategory, updateCategory } from "@/lib/services/categories";
import {
  createFacilityItem,
  deleteFacilityItem,
  updateFacilityItem,
} from "@/lib/services/facilities";
import {
  createHeroSlide,
  deleteHeroSlide,
  updateHeroSlide,
} from "@/lib/services/hero";
import { updateInquiryStatus, reassignInquiry } from "@/lib/services/inquiries";
import {
  createNewsCategory,
  createNewsPost,
  deleteNewsPost,
  updateNewsCategory,
  updateNewsPost,
} from "@/lib/services/news";
import { createProject, updateProject } from "@/lib/services/projects";
import { moderateProperty, verifyProperty } from "@/lib/services/properties";
import {
  categorySchema,
  categoryUpdateSchema,
  facilityItemSchema,
  facilityItemUpdateSchema,
  heroSlideSchema,
  heroSlideUpdateSchema,
  inquiryStatusSchema,
  moderationSchema,
  newsCategorySchema,
  newsCategoryUpdateSchema,
  newsPostSchema,
  newsPostUpdateSchema,
  projectSchema,
  projectUpdateSchema,
  staffCreateSchema,
  userUpdateSchema,
  verificationSchema,
} from "@/lib/validators/domain";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

function toFieldErrors(error) {
  const fieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path?.join(".") || "_";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

/** Setujui / tolak listing (FR-39). */
export async function verifyPropertyAction(propertyId, decision, note = "") {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin yang boleh memverifikasi listing." };

  const parsed = verificationSchema.safeParse({ decision, note });
  if (!parsed.success) {
    return { ok: false, formError: parsed.error.issues[0]?.message ?? "Keputusan tidak valid." };
  }

  try {
    await verifyProperty(user.id, propertyId, parsed.data);
    revalidatePath("/admin");
    revalidatePath("/admin/properti");
    revalidatePath("/dashboard/penjual/properti");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Sembunyikan/tampilkan kembali listing (SRS-F-ADM-06). */
export async function moderatePropertyAction(propertyId, input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin yang boleh memoderasi listing." };

  const parsed = moderationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      formError: parsed.error.issues[0]?.message ?? "Tindakan moderasi tidak valid.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const result = await moderateProperty(user.id, propertyId, parsed.data);
    revalidatePath("/dashboard/admin/moderasi");
    revalidatePath("/dashboard/admin");
    revalidatePath("/admin/properti");
    revalidatePath("/admin");
    revalidatePath("/dashboard/penjual/properti");
    revalidatePath(`/dashboard/penjual/properti/${propertyId}/ubah`);
    return { ok: true, result };
  } catch (error) {
    if (isAppError(error)) {
      return {
        ok: false,
        formError: error.message,
        fieldErrors: error.fieldErrors ?? {},
      };
    }
    throw error;
  }
}

/** Tambah/ubah kategori (FR-40). */
export async function saveCategoryAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = categoryUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian kategori.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateCategory(input.id, parsed.data);
    } else {
      const parsed = categorySchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian kategori.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createCategory(parsed.data);
    }
    revalidatePath("/dashboard/admin/kategori");
    revalidatePath("/dashboard/admin");
    revalidatePath("/admin/kategori");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Tambah/ubah proyek (FR-40). */
export async function saveProjectAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = projectUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian proyek.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateProject(input.id, parsed.data);
    } else {
      const parsed = projectSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian proyek.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createProject(parsed.data);
    }
    revalidatePath("/admin/proyek");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Ubah role/status pengguna (FR-41). */
export async function updateUserAction(userId, patch) {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, formError: "Hanya admin." };

  const parsed = userUpdateSchema.safeParse(patch);
  if (!parsed.success) {
    return { ok: false, formError: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  try {
    await updateUser(admin.id, userId, parsed.data);
    revalidatePath("/dashboard/admin/pengguna");
    revalidatePath("/dashboard/admin");
    revalidatePath("/admin/pengguna");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Buat akun staf agen/admin (FR-41). */
export async function createStaffAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  const parsed = staffCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      formError: "Periksa isian akun.",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const created = await createStaffUser(parsed.data);
    revalidatePath("/dashboard/admin/pengguna");
    revalidatePath("/dashboard/admin");
    revalidatePath("/admin/pengguna");
    return { ok: true, created };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Admin menindaklanjuti pengajuan (FR-42, VL-18). */
export async function updateInquiryStatusAction(inquiryId, input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  const parsed = inquiryStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, formError: parsed.error.issues[0]?.message ?? "Status tidak valid." };
  }

  try {
    await updateInquiryStatus(user, inquiryId, parsed.data);
    revalidatePath("/admin/pengajuan");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Admin memindahkan pengajuan ke agen lain (round-robin manual). */
export async function reassignInquiryAction(inquiryId, { agentId, note } = {}) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    await reassignInquiry(user, inquiryId, { agentId, note });
    revalidatePath("/admin/pengajuan");
    revalidatePath("/dashboard/penjual/pengajuan");
    revalidatePath("/admin");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) {
      return { ok: false, formError: error.message, fieldErrors: error.fieldErrors ?? {} };
    }
    throw error;
  }
}

export async function saveHeroSlideAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = heroSlideUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian slide hero.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateHeroSlide(input.id, parsed.data);
    } else {
      const parsed = heroSlideSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian slide hero.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createHeroSlide(parsed.data);
    }
    revalidatePath("/dashboard/admin/hero");
    revalidatePath("/dashboard/admin");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Hapus slide latar hero beranda. */
export async function deleteHeroSlideAction(slideId) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    await deleteHeroSlide(slideId);
    revalidatePath("/dashboard/admin/hero");
    revalidatePath("/dashboard/admin");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Tambah/ubah butir fasilitas atau kartu olahraga. */
export async function saveFacilityItemAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = facilityItemUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian fasilitas.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateFacilityItem(input.id, parsed.data);
    } else {
      const parsed = facilityItemSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian fasilitas.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createFacilityItem(parsed.data);
    }
    revalidatePath("/dashboard/admin/fasilitas");
    revalidatePath("/dashboard/admin");
    revalidatePath("/fasilitas");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Hapus butir fasilitas atau kartu olahraga. */
export async function deleteFacilityItemAction(itemId) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    await deleteFacilityItem(itemId);
    revalidatePath("/dashboard/admin/fasilitas");
    revalidatePath("/dashboard/admin");
    revalidatePath("/fasilitas");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Tambah/ubah berita dan pengaturan terbitnya. */
export async function saveNewsAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = newsPostUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian berita.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateNewsPost(input.id, parsed.data);
    } else {
      const parsed = newsPostSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian berita.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createNewsPost(parsed.data, user.id);
    }
    revalidatePath("/dashboard/admin/berita");
    revalidatePath("/dashboard/admin");
    revalidatePath("/berita");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Hapus berita. */
export async function deleteNewsAction(postId) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    await deleteNewsPost(postId);
    revalidatePath("/dashboard/admin/berita");
    revalidatePath("/dashboard/admin");
    revalidatePath("/berita");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}

/** Tambah/ubah kategori berita. */
export async function saveNewsCategoryAction(input) {
  const user = await requireAdmin();
  if (!user) return { ok: false, formError: "Hanya admin." };

  try {
    if (input?.id) {
      const parsed = newsCategoryUpdateSchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian kategori berita.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await updateNewsCategory(input.id, parsed.data);
    } else {
      const parsed = newsCategorySchema.safeParse(input);
      if (!parsed.success) {
        return {
          ok: false,
          formError: "Periksa isian kategori berita.",
          fieldErrors: toFieldErrors(parsed.error),
        };
      }
      await createNewsCategory(parsed.data);
    }
    revalidatePath("/dashboard/admin/berita");
    revalidatePath("/berita");
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isAppError(error)) return { ok: false, formError: error.message };
    throw error;
  }
}
