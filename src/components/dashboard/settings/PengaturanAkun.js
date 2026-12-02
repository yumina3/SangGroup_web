"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  changeAccountPasswordAction,
  removeAccountAvatarAction,
  saveAccountProfileAction,
  uploadAccountAvatarAction,
} from "@/app/dashboard/akun-actions";
import ActionButton from "@/components/dashboard/ActionButton";
import InfoNotice from "@/components/dashboard/InfoNotice";
import PageHeader from "@/components/dashboard/PageHeader";
import ToggleSwitch from "@/components/dashboard/ToggleSwitch";
import AgentAvatar from "@/components/dashboard/AgentAvatar";
import PushNotifications from "@/components/notifications/PushNotifications";
import { useToast } from "@/components/dashboard/Toast";
import { IconCamera, IconExit, IconLock, IconPlus } from "@/components/dashboard/icons";
import PropertyField from "@/components/dashboard/property/PropertyField";
import { formatDateTime } from "@/lib/dashboard/format";

/**
 * Pengaturan akun untuk SEMUA role (SRS-F-ACC-01, SRS-F-AUTH-05).
 *
 * Satu komponen dipakai halaman agen dan admin agar formulir, validasi, dan
 * pesan error tidak bercabang dua. Yang berubah hanya teks konteks portal dan
 * aksi keluar, karena tombol keluar memakai Server Action milik portal
 * masing-masing.
 *
 * Hanya nama, nomor WhatsApp, foto profil, dan kata sandi yang bisa diubah di
 * sini. Email dan peran ditampilkan sebagai field terkunci dan tidak pernah
 * dikirim ke server.
 */

const TABS = [
  { key: "profil", label: "Profil" },
  { key: "keamanan", label: "Keamanan" },
  { key: "notifikasi", label: "Notifikasi" },
];

const NOTIFICATIONS = [
  {
    key: "inquiry",
    label: "Pengajuan baru",
    description: "Pemberitahuan saat calon pembeli mengajukan kunjungan atau minat beli.",
    defaultChecked: true,
  },
  {
    key: "visit",
    label: "Jadwal kunjungan",
    description: "Pengingat sebelum jadwal survei lokasi di Marketing Gallery.",
    defaultChecked: true,
  },
  {
    key: "verification",
    label: "Hasil verifikasi",
    description: "Status verifikasi listing dan persetujuan unit oleh tim admin.",
    defaultChecked: true,
  },
  {
    key: "weekly",
    label: "Ringkasan mingguan",
    description: "Rekap listing aktif, pengajuan, dan unit terjual setiap awal pekan.",
    defaultChecked: false,
  },
];

const PHONE_PATTERN = /^\+62[0-9]{8,13}$/;

function normalizePhone(value) {
  const digits = String(value ?? "").replace(/[\s().-]/g, "");
  if (!digits) return "";
  if (digits.startsWith("+62")) return `+62${digits.slice(3)}`;
  if (digits.startsWith("62")) return `+62${digits.slice(2)}`;
  if (digits.startsWith("08")) return `+62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `+62${digits}`;
  return digits;
}

export default function PengaturanAkun({
  profile,
  logoutAction,
  showNotifications = false,
  contextLabel = "Akun",
  initialTab = "profil",
}) {
  const [tab, setTab] = useState(
    TABS.some((item) => item.key === initialTab) ? initialTab : "profil",
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={[contextLabel, "Pengaturan"]}
        title="Pengaturan Akun"
        description="Kelola profil, keamanan, dan preferensi notifikasi akun Anda."
        meta={
          <span className="inline-flex items-center gap-1.5 rounded-tag border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">
            {profile.roleLabel} · {profile.accountCode}
          </span>
        }
      />

      <div
        role="tablist"
        aria-label="Bagian pengaturan akun"
        className="flex gap-5 overflow-x-auto border-b border-ag-line"
      >
        {TABS.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${item.key}`}
              id={`tab-${item.key}`}
              onClick={() => setTab(item.key)}
              className={[
                "ag-tab -mb-px whitespace-nowrap border-b-2 pb-2.5 pt-1 text-[13px] font-semibold",
                active
                  ? "border-ag-gold-base text-ag-forest"
                  : "border-transparent text-ag-slate-secondary hover:text-ag-slate",
              ].join(" ")}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="max-w-4xl space-y-5"
      >
        {tab === "profil" ? (
          <>
            <ProfilTab profile={profile} />
            <SesiTab logoutAction={logoutAction} />
          </>
        ) : null}
        {tab === "keamanan" ? <KeamananTab /> : null}
        {tab === "notifikasi" ? <NotifikasiTab showPush={showNotifications} /> : null}
      </div>
    </div>
  );
}

function ProfilTab({ profile }) {
  const toast = useToast();
  const inputRef = useRef(null);

  const [form, setForm] = useState({
    fullName: profile.name,
    phone: profile.phone,
  });
  const [avatar, setAvatar] = useState({
    url: profile.avatarUrl,
    path: profile.avatarPath,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(profile.updatedAt);

  const dirty =
    form.fullName.trim() !== profile.name ||
    normalizePhone(form.phone) !== normalizePhone(profile.phone);

  function setField(name) {
    return (value) => {
      setForm((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      setFormError("");
    };
  }

  function reset() {
    setForm({ fullName: profile.name, phone: profile.phone });
    setErrors({});
    setFormError("");
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = {};
    if (form.fullName.trim().length < 3) {
      nextErrors.fullName = "Nama lengkap minimal 3 karakter.";
    }
    const phone = normalizePhone(form.phone);
    if (!phone) {
      nextErrors.phone = "Nomor WhatsApp wajib diisi.";
    } else if (!PHONE_PATTERN.test(phone)) {
      nextErrors.phone = "Nomor WhatsApp tidak valid. Gunakan +62 diikuti 8–13 digit.";
    }

    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const result = await saveAccountProfileAction({ fullName: form.fullName, phone });
    setSaving(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.formError ?? "Gagal menyimpan profil.");
      toast.push(result.formError ?? "Gagal menyimpan profil.", "danger");
      return;
    }

    setForm({ fullName: result.profile.name, phone: result.profile.phone });
    setUpdatedAt(result.profile.updatedAt);
    toast.push("Profil berhasil disimpan.", "success");
  }

  async function uploadAvatar(file) {
    if (!file || uploading) return;

    setErrors((current) => ({ ...current, avatar: undefined }));
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrors((current) => ({ ...current, avatar: "Format JPG, PNG, atau WEBP." }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((current) => ({ ...current, avatar: "Ukuran foto maksimal 2 MB." }));
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    const result = await uploadAccountAvatarAction(formData);
    setUploading(false);

    if (!result.ok) {
      setErrors((current) => ({
        ...current,
        avatar: result.fieldErrors?.avatar ?? "Gagal mengunggah foto.",
      }));
      toast.push(result.formError ?? "Gagal mengunggah foto.", "danger");
      return;
    }

    setAvatar({ url: result.avatarUrl, path: result.avatarPath });
    toast.push("Foto profil diperbarui.", "success");
    if (inputRef.current) inputRef.current.value = "";
  }

  async function removeAvatar() {
    if (removing) return;
    setRemoving(true);
    const result = await removeAccountAvatarAction();
    setRemoving(false);

    if (!result.ok) {
      toast.push(result.formError ?? "Gagal menghapus foto.", "danger");
      return;
    }
    setAvatar({ url: null, path: null });
    toast.push("Foto profil dihapus.", "success");
  }

  return (
    <section className="space-y-5 rounded-dash border border-ag-line bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[16px] font-bold text-ag-slate">Data diri</h2>
          <p className="mt-0.5 text-[13px] text-ag-slate-secondary">
            Informasi ini tampil pada aktivitas sistem dan komunikasi dengan pembeli.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start rounded-tag border border-ag-line bg-ag-surface-low px-2.5 py-1 text-[11.5px] font-semibold text-ag-slate-secondary">
          {profile.roleLabel}
        </span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <AgentAvatar
          agent={{ name: form.fullName || profile.name, avatarUrl: avatar.url }}
          size={80}
        />
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-ag-slate">Foto profil</p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-ag-slate-secondary">
            Format JPG, PNG, atau WEBP. Maksimal 2 MB.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id="avatar-file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(event) => uploadAvatar(event.target.files?.[0])}
            />
            <label
              htmlFor="avatar-file"
              className={[
                "inline-flex h-9 items-center gap-1.5 rounded-dash bg-ag-forest px-3 text-[12px] font-semibold text-white",
                uploading
                  ? "pointer-events-none opacity-60"
                  : "cursor-pointer hover:bg-ag-forest-medium",
              ].join(" ")}
              aria-disabled={uploading || undefined}
            >
              {uploading ? <IconPlus size={16} /> : <IconCamera size={16} />}
              {uploading ? "Mengunggah…" : "Unggah foto baru"}
            </label>
            {avatar.path ? (
              <button
                type="button"
                onClick={removeAvatar}
                disabled={removing}
                className="inline-flex h-9 items-center rounded-dash bg-ag-surface-low px-3 text-[12px] font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                {removing ? "Menghapus…" : "Hapus foto"}
              </button>
            ) : null}
          </div>
          {errors.avatar ? (
            <p role="alert" className="mt-1.5 text-[11.5px] font-semibold text-red-600">
              {errors.avatar}
            </p>
          ) : null}
        </div>
      </div>

      {formError ? (
        <InfoNotice tone="danger" title="Profil belum tersimpan">
          {formError}
        </InfoNotice>
      ) : null}

      <form noValidate onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PropertyField
            label="Nama lengkap"
            name="fullName"
            value={form.fullName}
            onChange={setField("fullName")}
            required
            error={errors.fullName}
          />
          <PropertyField
            label="Email resmi"
            name="email"
            type="email"
            value={profile.email}
            readOnly
            hint="Email dipakai untuk masuk dan tidak bisa diubah sendiri."
          />
          <PropertyField
            label="Nomor WhatsApp"
            name="phone"
            type="tel"
            prefix="+62"
            value={form.phone.replace(/^\+62/, "")}
            onChange={(value) => setField("phone")(`+62${value.replace(/[^0-9]/g, "")}`)}
            hint="Dipakai untuk notifikasi verifikasi dan tindak lanjut."
            required
            error={errors.phone}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ag-slate">Peran akun</span>
            <div className="flex h-10 items-center justify-between rounded-lg border border-ag-line bg-ag-surface-low px-3 text-[13px] text-ag-slate-secondary">
              <span>{profile.roleLabel}</span>
              <IconLock size={16} className="text-ag-slate-muted" />
            </div>
            <p className="text-[11.5px] text-ag-slate-secondary">
              Peran hanya dapat diubah oleh Administrator SANG Group.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11.5px] text-ag-slate-muted">
            Terakhir diperbarui: {updatedAt ? `${formatDateTime(updatedAt)} WIB` : "—"}
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <ActionButton variant="outline" onClick={reset} disabled={!dirty || saving}>
              Batal
            </ActionButton>
            <ActionButton type="submit" variant="primary" pending={saving} disabled={!dirty}>
              Simpan perubahan
            </ActionButton>
          </div>
        </div>
      </form>
    </section>
  );
}

function SesiTab({ logoutAction }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="rounded-dash border border-ag-line bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-[16px] font-bold text-ag-slate">Sesi &amp; keluar</h2>
        <p className="mt-0.5 text-[13px] text-ag-slate-secondary">
          Akhiri sesi di perangkat ini. Anda perlu masuk kembali untuk membuka dashboard.
        </p>
      </div>

      <form
        action={logoutAction}
        className="mt-4 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="max-w-md text-[12.5px] leading-relaxed text-ag-slate-secondary">
          Keluar sekarang menghapus cookie sesi di browser ini.
        </p>
        <ActionButton
          type={confirming ? "submit" : "button"}
          variant={confirming ? "danger" : "outline"}
          onClick={confirming ? undefined : () => setConfirming(true)}
        >
          <IconExit size={16} />
          {confirming ? "Ya, keluar sekarang" : "Keluar dari akun"}
        </ActionButton>
      </form>

      {confirming ? (
        <p
          role="status"
          className="mt-3 rounded-tag bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700"
        >
          Tekan “Ya, keluar sekarang” untuk mengakhiri sesi, atau{" "}
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="font-semibold underline underline-offset-2"
          >
            batalkan
          </button>
          .
        </p>
      ) : null}
    </section>
  );
}

function scoreOf(password) {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
}

const STRENGTH = [
  { label: "Belum diisi", color: "bg-slate-200" },
  { label: "Lemah", color: "bg-red-500" },
  { label: "Cukup", color: "bg-amber-500" },
  { label: "Kuat", color: "bg-emerald-500" },
  { label: "Sangat kuat", color: "bg-ag-forest" },
];

function KeamananTab() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const score = scoreOf(form.newPassword);
  const strength = STRENGTH[score] ?? STRENGTH[0];

  function setField(name) {
    return (value) => {
      setForm((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      setFormError("");
    };
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;

    const nextErrors = {};
    if (!form.currentPassword) nextErrors.currentPassword = "Kata sandi lama wajib diisi.";
    if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/[0-9]/.test(form.newPassword)) {
      nextErrors.newPassword = "Minimal 8 karakter, kombinasi huruf dan angka.";
    } else if (form.newPassword === form.currentPassword) {
      nextErrors.newPassword = "Kata sandi baru harus berbeda dari kata sandi lama.";
    }
    if (form.confirm !== form.newPassword) {
      nextErrors.confirm = "Konfirmasi tidak sama dengan kata sandi baru.";
    }

    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    const result = await changeAccountPasswordAction({
      currentPassword: form.currentPassword,
      newPassword: form.newPassword,
    });
    setSaving(false);

    if (!result.ok) {
      setErrors(result.fieldErrors ?? {});
      setFormError(result.formError ?? "Gagal memperbarui kata sandi.");
      toast.push(result.formError ?? "Gagal memperbarui kata sandi.", "danger");
      return;
    }

    setForm({ currentPassword: "", newPassword: "", confirm: "" });
    setErrors({});
    toast.push("Kata sandi berhasil diperbarui.", "success");
  }

  return (
    <section className="space-y-5 rounded-dash border border-ag-line bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-[16px] font-bold text-ag-slate">Keamanan &amp; kata sandi</h2>
        <p className="mt-0.5 text-[13px] text-ag-slate-secondary">
          Perbarui kata sandi secara berkala untuk melindungi akses akun Anda.
        </p>
      </div>

      {formError ? (
        <InfoNotice tone="danger" title="Kata sandi belum berubah">
          {formError}
        </InfoNotice>
      ) : null}

      <form noValidate onSubmit={save} className="max-w-2xl space-y-4">
        <PropertyField
          label="Kata sandi lama"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={setField("currentPassword")}
          required
          error={errors.currentPassword}
        />

        <div>
          <PropertyField
            label="Kata sandi baru"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={setField("newPassword")}
            required
            placeholder="Minimal 8 karakter kombinasi huruf & angka"
            error={errors.newPassword}
          />
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex h-1.5 flex-1 gap-1" aria-hidden="true">
              {[1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-full flex-1 rounded-full ${level <= score ? strength.color : "bg-slate-200"}`}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-ag-slate-secondary">
              {strength.label}
            </span>
          </div>
        </div>

        <PropertyField
          label="Konfirmasi kata sandi baru"
          name="confirm"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={setField("confirm")}
          required
          error={errors.confirm}
        />

        <div className="border-t border-slate-100 pt-4">
          <ActionButton type="submit" variant="primary" pending={saving}>
            Perbarui kata sandi
          </ActionButton>
        </div>
      </form>
    </section>
  );
}

function NotifikasiTab({ showPush }) {
  const toast = useToast();
  const [prefs, setPrefs] = useState(() =>
    Object.fromEntries(NOTIFICATIONS.map((item) => [item.key, item.defaultChecked])),
  );

  return (
    <section className="space-y-5 rounded-dash border border-ag-line bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.03)]">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-[16px] font-bold text-ag-slate">Preferensi notifikasi</h2>
        <p className="mt-0.5 text-[13px] text-ag-slate-secondary">
          Pilih peristiwa yang ingin Anda ketahui lewat Web Push.
        </p>
      </div>

      {showPush ? (
        <div className="rounded-dash border border-ag-line bg-ag-ivory-surface px-4 py-3">
          <p className="text-[13px] font-semibold text-ag-slate">
            Notifikasi push di perangkat ini
          </p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-ag-slate-secondary">
            Izin browser diminta setelah Anda menekan tombol. Di iOS perlu memasang situs ke Home
            Screen.
          </p>
          <div className="mt-3">
            <PushNotifications />
          </div>
        </div>
      ) : (
        <InfoNotice title="Preferensi belum tersimpan per pengguna">
          Langganan Web Push bisa diaktifkan dari portal pembeli. Sakelar di bawah hanya pratinjau
          dan belum dikirim ke server.
        </InfoNotice>
      )}

      <div className="divide-y divide-slate-100">
        {NOTIFICATIONS.map((item) => (
          <ToggleSwitch
            key={item.key}
            id={`notif-${item.key}`}
            label={item.label}
            description={item.description}
            checked={prefs[item.key]}
            onChange={(value) => {
              setPrefs((current) => ({ ...current, [item.key]: value }));
              toast.push(
                `“${item.label}” ${value ? "diaktifkan" : "dinonaktifkan"} di layar ini — belum tersimpan.`,
                "info",
              );
            }}
          />
        ))}
      </div>
    </section>
  );
}
