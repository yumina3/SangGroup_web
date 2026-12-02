-- Jadwal kunjungan pada pengajuan (SRS-F-BUY-02, SRS-F-SEL-10).
--
-- `preferred_at` menyimpan usulan pembeli saat mengirim pengajuan, sedangkan
-- `scheduled_at` diisi agen ketika kunjungan benar-benar dijadwalkan. Keduanya
-- dipisah agar pembeli tetap bisa melihat jadwal yang ia usulkan meskipun agen
-- menawarkan waktu lain.

ALTER TABLE public.property_inquiries
  ADD COLUMN preferred_at TIMESTAMPTZ(3),
  ADD COLUMN scheduled_at TIMESTAMPTZ(3);

CREATE INDEX property_inquiries_scheduled_idx
  ON public.property_inquiries (scheduled_at)
  WHERE scheduled_at IS NOT NULL;
