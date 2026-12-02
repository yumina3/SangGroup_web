-- RLS untuk riwayat moderasi listing (SRS-F-ADM-06).
--
-- Tabel ini berisi alasan internal admin dan jejak audit. Hanya admin yang
-- boleh membacanya lewat API Supabase; penulisan dilakukan backend Prisma
-- (role privileged) di transaksi yang sama dengan perubahan status listing.
-- Karena tidak ada policy INSERT/UPDATE/DELETE untuk `authenticated`, akses
-- langsung dari browser tidak dapat mengubah riwayat.

ALTER TABLE public.property_moderation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY moderation_logs_admin_read ON public.property_moderation_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());
