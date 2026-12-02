-- Moderasi listing (SRS-F-ADM-06).
--
-- Admin dapat menyembunyikan listing berstatus approved dari katalog publik
-- dengan alasan wajib. Status baru `hidden` ditambahkan ke enum verifikasi,
-- dan jejak moderasi disimpan pada baris properti agar dapat diaudit.

-- 1. Nilai enum baru. `IF NOT EXISTS` membuat migrasi ini idempoten.
ALTER TYPE public."VerificationStatus" ADD VALUE IF NOT EXISTS 'hidden';

-- 2. Kolom jejak moderasi.
ALTER TABLE public.properties
  ADD COLUMN moderation_note TEXT,
  ADD COLUMN moderated_at TIMESTAMPTZ(3),
  ADD COLUMN moderated_by UUID;

-- 3. Alasan wajib saat status hidden; minimal 5 karakter agar bermakna.
ALTER TABLE public.properties
  ADD CONSTRAINT properties_moderation_note_check
  CHECK (
    verification_status <> 'hidden'
    OR (
      moderation_note IS NOT NULL
      AND char_length(btrim(moderation_note)) BETWEEN 5 AND 500
    )
  );

-- 4. Foreign key moderator, tanpa menghapus listing saat akun admin dihapus.
ALTER TABLE public.properties
  ADD CONSTRAINT properties_moderated_by_fkey
  FOREIGN KEY (moderated_by) REFERENCES public.profiles(id)
  ON DELETE SET NULL ON UPDATE CASCADE;

-- 5. Index untuk antrean moderasi.
CREATE INDEX IF NOT EXISTS properties_verification_moderated_idx
  ON public.properties (verification_status, moderated_at DESC);
