import {
  IconBuilding,
  IconChart,
  IconCheckSquare,
  IconHelp,
  IconHome,
  IconInbox,
  IconMap,
  IconMessage,
  IconSettings,
  IconSliders,
} from "@/components/dashboard/icons";

export const NAV_STATUS = {
  ready: "ready",
  later: "later",
  outOfScope: "outOfScope",
};

/** Menu hanya menampilkan modul yang masuk ruang lingkup SRS. */
export const AGENT_NAV_GROUPS = [
  {
    title: null,
    items: [
      { label: "Dashboard", href: "/dashboard/penjual", status: NAV_STATUS.ready, icon: IconHome },
    ],
  },
  {
    title: "Operasional",
    items: [
      { label: "Properti Saya", href: "/dashboard/penjual/properti", status: NAV_STATUS.ready, icon: IconBuilding },
      { label: "Pengajuan Masuk", href: "/dashboard/penjual/pengajuan", status: NAV_STATUS.ready, icon: IconInbox },
    ],
  },
  {
    title: "Intelligence & GIS",
    items: [
      {
        label: "Analitik Penjualan",
        href: "/dashboard/penjual/analitik",
        status: NAV_STATUS.ready,
        icon: IconChart,
      },
      {
        label: "Kinerja Agen",
        href: "/dashboard/penjual/kinerja",
        status: NAV_STATUS.ready,
        icon: IconBadge,
      },
      {
        label: "Masterplan GIS",
        href: "/dashboard/penjual/masterplan",
        status: NAV_STATUS.ready,
        icon: IconMap,
      },
    ],
  },
  {
    title: "Pengaturan Sistem",
    items: [
      {
        label: "Pengaturan",
        href: "/dashboard/penjual/pengaturan",
        status: NAV_STATUS.ready,
        icon: IconSliders,
      },
      {
        label: "Pusat Bantuan",
        href: "/dashboard/penjual/bantuan",
        status: NAV_STATUS.ready,
        icon: IconHelp,
      },
    ],
  },
];

export const FALLBACK_NAV_ICON = IconSettings;

export function isNavActive(href, pathname) {
  if (!href || !pathname) return false;
  if (href === "/dashboard/penjual") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
