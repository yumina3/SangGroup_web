"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconClose, IconPlus } from "@/components/dashboard/icons";

export const PHOTO_LIMITS = {
  maxFiles: 8,
  maxBytes: 2 * 1024 * 1024,
  accept: "image/jpeg,image/png",
};
const ACCEPTED_TYPES = ["image/jpeg", "image/png"];

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function PhotoUploader({ onFilesChange, propertyId = null, initialImages = [], disabled = false }) {
  const [photos, setPhotos] = useState([]);
  const [existingImages, setExistingImages] = useState(initialImages);
  const [errors, setErrors] = useState([]);
  const [busyImageId, setBusyImageId] = useState(null);
  const [imageError, setImageError] = useState("");
  const inputRef = useRef(null);
  const counter = useRef(0);
  const photosRef = useRef([]);
  const router = useRouter();
  const primaryId = useMemo(() => photos[0]?.id ?? null, [photos]);

  useEffect(() => {
    onFilesChange?.(photos.map((photo) => photo.file));
  }, [photos, onFilesChange]);

  useEffect(() => { photosRef.current = photos; }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), []);

  function addFiles(fileList) {
    const incoming = Array.from(fileList ?? []);
    const nextErrors = [];
    const accepted = [];
    for (const file of incoming) {
      if (!ACCEPTED_TYPES.includes(file.type)) { nextErrors.push(`${file.name}: format harus JPG atau PNG.`); continue; }
      if (file.size <= 0 || file.size > PHOTO_LIMITS.maxBytes) { nextErrors.push(`${file.name}: ukuran harus lebih dari 0 dan maksimal 2 MB.`); continue; }
      accepted.push(file);
    }
    setPhotos((current) => {
      const room = Math.max(PHOTO_LIMITS.maxFiles - existingImages.length - current.length, 0);
      if (accepted.length > room) nextErrors.push(room === 0 ? "Maksimal 8 foto per listing." : `Hanya ${room} foto lagi yang bisa ditambahkan.`);
      return [...current, ...accepted.slice(0, room).map((file) => {
        counter.current += 1;
        return { id: `photo-${counter.current}`, name: file.name, size: file.size, url: URL.createObjectURL(file), file };
      })];
    });
    setErrors(nextErrors);
    if (inputRef.current) inputRef.current.value = "";
  }

  function removePhoto(id) {
    setPhotos((current) => {
      const target = current.find((photo) => photo.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return current.filter((photo) => photo.id !== id);
    });
  }

  async function imageAction(imageId, action) {
    if (!propertyId || busyImageId || disabled) return;
    setBusyImageId(imageId); setImageError("");
    try {
      const response = await fetch(`/api/agent/properties/${propertyId}/images/${imageId}`, { method: action });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Foto gagal diperbarui.");
      const listResponse = await fetch(`/api/agent/properties/${propertyId}/images`, { cache: "no-store" });
      const listResult = await listResponse.json();
      if (!listResponse.ok) throw new Error(listResult?.error?.message || "Daftar foto gagal dimuat ulang.");
      setExistingImages(listResult?.data?.items ?? []);
      router.refresh();
    } catch (error) { setImageError(error.message); }
    finally { setBusyImageId(null); }
  }

  async function moveImage(index, direction) {
    const next = [...existingImages];
    const target = index + direction;
    if (!propertyId || target < 0 || target >= next.length || busyImageId || disabled) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBusyImageId(next[index].id); setImageError("");
    try {
      const response = await fetch(`/api/agent/properties/${propertyId}/images/order`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageIds: next.map((item) => item.id) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "Urutan foto gagal diperbarui.");
      setExistingImages(result?.data?.items ?? []);
    } catch (error) { setImageError(error.message); }
    finally { setBusyImageId(null); }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-ag-slate-secondary"><span className="font-semibold text-ag-slate">{existingImages.length + photos.length}</span> dari 8 foto</p>
        <p className="text-[11.5px] text-ag-slate-muted">JPG/PNG · maksimal 2 MB per foto</p>
      </div>

      {existingImages.length ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {existingImages.map((image, index) => <li key={image.id} className="overflow-hidden rounded-dash border border-ag-line bg-white">
          <div className="relative h-28 bg-slate-100">{image.url ? <img src={image.url} alt={image.altText || "Foto properti"} className="h-full w-full object-cover" /> : null}{image.isPrimary ? <span className="absolute left-2 top-2 rounded-tag bg-ag-forest px-2 py-0.5 text-[10px] font-bold text-white">Foto utama</span> : null}</div>
          <div className="flex flex-wrap gap-1 p-2">
            <button type="button" disabled={disabled || busyImageId === image.id || index === 0} onClick={() => moveImage(index, -1)} className="rounded border border-ag-line px-2 py-1 text-[10px]">↑</button>
            <button type="button" disabled={disabled || busyImageId === image.id || index === existingImages.length - 1} onClick={() => moveImage(index, 1)} className="rounded border border-ag-line px-2 py-1 text-[10px]">↓</button>
            <button type="button" disabled={disabled || busyImageId === image.id || image.isPrimary} onClick={() => imageAction(image.id, "PATCH")} className="rounded border border-ag-line px-2 py-1 text-[10px]">Utama</button>
            <button type="button" disabled={disabled || busyImageId === image.id} onClick={() => imageAction(image.id, "DELETE")} className="rounded border border-red-200 px-2 py-1 text-[10px] text-red-700">Hapus</button>
          </div>
        </li>)}
      </ul> : null}
      {imageError ? <p role="alert" className="text-xs text-red-700">{imageError}</p> : null}

      <div className="rounded-dash border-2 border-dashed border-ag-line bg-ag-ivory-surface/60 p-6 text-center">
        <p className="text-[13px] font-semibold text-ag-slate">Tarik foto ke sini atau pilih dari perangkat</p>
        <p className="mt-1 text-[12px] text-ag-slate-secondary">Maksimal 8 foto per listing, 2 MB per foto.</p>
        <label className="mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-dash border border-ag-line bg-white px-3 text-[12px] font-semibold text-ag-forest hover:bg-ag-surface-low">
          <IconPlus size={16} /> Pilih berkas
          <input ref={inputRef} type="file" multiple disabled={disabled || existingImages.length + photos.length >= PHOTO_LIMITS.maxFiles} accept={PHOTO_LIMITS.accept} onChange={(event) => addFiles(event.target.files)} className="sr-only" />
        </label>
      </div>

      {errors.length ? <ul role="alert" className="space-y-1 rounded-dash border border-red-200 bg-red-50 px-3 py-2">{errors.map((message) => <li key={message} className="text-[12px] font-medium text-red-700">{message}</li>)}</ul> : null}
      {photos.length ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{photos.map((photo) => <li key={photo.id} className="overflow-hidden rounded-dash border border-ag-line bg-white"><div className="relative h-32 bg-slate-100"><img src={photo.url} alt={photo.name} className="h-full w-full object-cover" /><button type="button" onClick={() => removePhoto(photo.id)} className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-tag bg-slate-800/80 text-white hover:bg-red-600"><IconClose size={14} /><span className="sr-only">Hapus {photo.name}</span></button></div><div className="space-y-1 p-2.5"><p className="truncate text-[12px] font-medium text-ag-slate" title={photo.name}>{photo.name}</p><span className="text-[11px] text-ag-slate-muted">{formatBytes(photo.size)}</span></div></li>)}</ul> : null}
      <p className="rounded-dash border border-ag-line bg-ag-surface-low px-3 py-2 text-[12px] leading-relaxed text-ag-slate-secondary">Foto baru akan diunggah ke Supabase Storage setelah data properti berhasil disimpan. Foto yang sudah tersimpan dapat diurutkan, dijadikan foto utama, atau dihapus.</p>
    </div>
  );
}
