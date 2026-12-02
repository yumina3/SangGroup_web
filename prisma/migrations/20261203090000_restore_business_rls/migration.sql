-- Pulihkan policy RLS tabel bisnis yang terhapus.
--
-- Migrasi 20261202120000_align_inquiry_and_property_rules men-DROP policy di
-- bawah (blok "PRD/SRS: semua akses data bisnis ...") untuk tabel bisnis, tetapi
-- tidak pernah membuatnya kembali, sehingga tabel ber-RLS tanpa policy dan
-- Supabase anon/authenticated tidak bisa membaca/menulis sama sekali.
--
-- Migrasi ini mengembalikan policy baca/tulis sesuai model ancaman SRS baseline
-- (agen hanya data miliknya, admin lewat is_admin(), publik hanya data publik).
-- Aditif dan idempoten: DROP IF EXISTS sebelum CREATE POLICY.
-- Akses baca/tulis utama aplikasi tetap lewat Prisma (role postgres, bypass RLS),
-- jadi policy ini melindungi jalur Supabase client (anon/authenticated), bukan
-- mengubah perilaku aplikasi.

-- --- profiles ------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- --- projects ------------------------------------------------------------
DROP POLICY IF EXISTS projects_public_read ON public.projects;
CREATE POLICY projects_public_read ON public.projects
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS projects_admin_write ON public.projects;
CREATE POLICY projects_admin_write ON public.projects
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- property_categories -------------------------------------------------
DROP POLICY IF EXISTS categories_public_read ON public.property_categories;
CREATE POLICY categories_public_read ON public.property_categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS categories_admin_write ON public.property_categories;
CREATE POLICY categories_admin_write ON public.property_categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- properties ----------------------------------------------------------
DROP POLICY IF EXISTS properties_public_read ON public.properties;
CREATE POLICY properties_public_read ON public.properties
  FOR SELECT TO anon, authenticated
  USING (verification_status = 'approved');

DROP POLICY IF EXISTS properties_owner_read ON public.properties;
CREATE POLICY properties_owner_read ON public.properties
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS properties_admin_all ON public.properties;
CREATE POLICY properties_admin_all ON public.properties
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS properties_owner_insert ON public.properties;
CREATE POLICY properties_owner_insert ON public.properties
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND coalesce(public.current_user_role(), '') IN ('agent', 'admin')
  );

DROP POLICY IF EXISTS properties_owner_update ON public.properties;
CREATE POLICY properties_owner_update ON public.properties
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS properties_owner_delete ON public.properties;
CREATE POLICY properties_owner_delete ON public.properties
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid() AND verification_status IN ('pending', 'rejected'));

-- --- property_images -----------------------------------------------------
DROP POLICY IF EXISTS images_public_read ON public.property_images;
CREATE POLICY images_public_read ON public.property_images
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id AND p.verification_status = 'approved'
    )
  );

DROP POLICY IF EXISTS images_owner_read ON public.property_images;
CREATE POLICY images_owner_read ON public.property_images
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS images_admin_all ON public.property_images;
CREATE POLICY images_admin_all ON public.property_images
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS images_owner_write ON public.property_images;
CREATE POLICY images_owner_write ON public.property_images
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  );

-- --- favorites -----------------------------------------------------------
DROP POLICY IF EXISTS favorites_own ON public.favorites;
CREATE POLICY favorites_own ON public.favorites
  FOR ALL TO authenticated
  USING (buyer_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid());

-- --- property_inquiries --------------------------------------------------
DROP POLICY IF EXISTS inquiries_buyer_read ON public.property_inquiries;
CREATE POLICY inquiries_buyer_read ON public.property_inquiries
  FOR SELECT TO authenticated
  USING (buyer_id = auth.uid());

DROP POLICY IF EXISTS inquiries_agent_read ON public.property_inquiries;
CREATE POLICY inquiries_agent_read ON public.property_inquiries
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS inquiries_admin_all ON public.property_inquiries;
CREATE POLICY inquiries_admin_all ON public.property_inquiries
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS inquiries_buyer_insert ON public.property_inquiries;
CREATE POLICY inquiries_buyer_insert ON public.property_inquiries
  FOR INSERT TO authenticated
  WITH CHECK (
    buyer_id = auth.uid()
    AND coalesce(public.current_user_role(), '') = 'buyer'
    AND EXISTS (
      SELECT 1 FROM public.properties p
      WHERE p.id = property_id
        AND p.verification_status = 'approved'
        AND p.business_status <> 'terjual'
    )
  );

DROP POLICY IF EXISTS inquiries_buyer_cancel ON public.property_inquiries;
CREATE POLICY inquiries_buyer_cancel ON public.property_inquiries
  FOR UPDATE TO authenticated
  USING (buyer_id = auth.uid() AND status IN ('menunggu', 'dihubungi', 'kunjungan_dijadwalkan'))
  WITH CHECK (buyer_id = auth.uid());

DROP POLICY IF EXISTS inquiries_agent_update ON public.property_inquiries;
CREATE POLICY inquiries_agent_update ON public.property_inquiries
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = auth.uid())
  );

-- --- inquiry_updates -----------------------------------------------------
DROP POLICY IF EXISTS inquiry_updates_read ON public.inquiry_updates;
CREATE POLICY inquiry_updates_read ON public.inquiry_updates
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.property_inquiries i
      JOIN public.properties p ON p.id = i.property_id
      WHERE i.id = inquiry_id
        AND (i.buyer_id = auth.uid() OR p.owner_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS inquiry_updates_insert ON public.inquiry_updates;
CREATE POLICY inquiry_updates_insert ON public.inquiry_updates
  FOR INSERT TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.property_inquiries i
      JOIN public.properties p ON p.id = i.property_id
      WHERE i.id = inquiry_id
        AND (i.buyer_id = auth.uid() OR p.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- --- site_plans ----------------------------------------------------------
DROP POLICY IF EXISTS site_plans_public_read ON public.site_plans;
CREATE POLICY site_plans_public_read ON public.site_plans
  FOR SELECT TO anon, authenticated
  USING (approved_for_use = true OR public.is_admin());

DROP POLICY IF EXISTS site_plans_admin_all ON public.site_plans;
CREATE POLICY site_plans_admin_all ON public.site_plans
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --- push_subscriptions --------------------------------------------------
DROP POLICY IF EXISTS push_subscriptions_own ON public.push_subscriptions;
CREATE POLICY push_subscriptions_own ON public.push_subscriptions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- --- notifications -------------------------------------------------------
DROP POLICY IF EXISTS notifications_own_read ON public.notifications;
CREATE POLICY notifications_own_read ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_own_update ON public.notifications;
CREATE POLICY notifications_own_update ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- --- verification_logs ---------------------------------------------------
-- Riwayat keputusan verifikasi: hanya admin yang boleh membaca.
DROP POLICY IF EXISTS verification_logs_admin_read ON public.verification_logs;
CREATE POLICY verification_logs_admin_read ON public.verification_logs
  FOR SELECT TO authenticated
  USING (public.is_admin());
