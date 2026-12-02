-- Riwayat tindakan moderasi listing (SRS-F-ADM-06).
--
-- Setiap kali admin menyembunyikan atau menampilkan kembali listing, satu baris
-- audit dicatat agar keputusan bisa ditelusuri (siapa, kapan, alasan apa).

CREATE TABLE public.property_moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL,
  admin_id UUID,
  action TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT NOW()
);

ALTER TABLE public.property_moderation_logs
  ADD CONSTRAINT property_moderation_logs_property_id_fkey
  FOREIGN KEY (property_id) REFERENCES public.properties(id)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE public.property_moderation_logs
  ADD CONSTRAINT property_moderation_logs_admin_id_fkey
  FOREIGN KEY (admin_id) REFERENCES public.profiles(id)
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Hanya "hide" dan "restore" yang sah.
ALTER TABLE public.property_moderation_logs
  ADD CONSTRAINT moderation_logs_action_check
  CHECK (action IN ('hide', 'restore'));

CREATE INDEX property_moderation_logs_property_idx
  ON public.property_moderation_logs (property_id, created_at DESC);
