import {
  IconAlert,
  IconBadge,
  IconHome,
  IconList,
  IconMail,
  IconMap,
  IconSettings,
  IconTableChart,
  IconUsers,
} from "@/components/dashboard/icons";

/**
 * Status menu sidebar admin.
 *
 * - "ready" : halaman sudah dibangun dan bisa diklik.
 * - "later" : layar sudah ada di docs/admin tetapi modulnya dikerjakan pada
 *             tahap berikutnya. Menu tetap tampil dengan label "Segera" agar
 *             pengguna tahu urutannya, bukan disembunyikan.
 */
export const ADMIN_NAV_STATUS = {
  ready: "ready",
  later: "later",
};

/**
 * Menu sidebar admin mengikuti kelompok pada
 * docs/admin/dashboard_admin_sang_group_semarang_icon_update.
 */
export const ADMIN_NAV_GROUPS = [
  {
    title: "Operasional Admin",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard/admin",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconHome,
      },
      {
        label: "Verifikasi Listing",
        href: "/dashboard/admin#antrean-verifikasi",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconBadge,
      },
      {
        label: "Pengguna",
        href: "/dashboard/admin/pengguna",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconUsers,
      },
      {
        label: "Kategori",
        href: "/dashboard/admin/kategori",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconList,
      },
      {
        label: "Pesan Kontak",
        href: "/dashboard/admin/pesan-kontak",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconMail,
      },
      {
        label: "Moderasi Data",
        href: "/dashboard/admin/moderasi",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconAlert,
      },
    ],
  },
  {
    title: "Laporan & GIS",
    items: [
      {
        label: "Rekap Properti",
        href: "/dashboard/admin/rekap",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconTableChart,
      },
      {
        label: "Masterplan GIS",
        href: "/dashboard/admin/masterplan",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconMap,
      },
    ],
  },
  {
    title: "Pengaturan Sistem",
    items: [
      {
        label: "Pengaturan Sistem",
        href: "/dashboard/admin/pengaturan",
        status: ADMIN_NAV_STATUS.ready,
        icon: IconSettings,
      },
    ],
  },
];
