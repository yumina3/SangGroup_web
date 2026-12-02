-- Selaraskan integritas data dengan PRD/SRS (properti, pengajuan, pesan kontak).
--
-- Catatan role: skema aplikasi & database memakai nilai 'agent' (lihat
-- migrasi 20261203090000_restore_business_rls dan perbaikan role). Rename
-- 'agent' -> 'seller' lama sengaja dibatalkan karena bertentangan dengan data
-- Supabase. Blok di bawah membuat langkah ini idempoten: hanya berjalan bila
-- database lama masih memakai label 'agent' DAN belum punya 'seller', sehingga
-- migration ulang dari nol (fresh) tidak mengubah apa pun.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'UserRole' AND e.enumlabel = 'agent'
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'UserRole' AND e.enumlabel = 'seller'
  ) THEN
    ALTER TYPE public."UserRole" RENAME VALUE 'agent' TO 'seller';
  END IF;
END $$;

-- Selaraskan integritas data dengan PRD/SRS: harga positif, pengajuan spesifik tipe,
-- jadwal kunjungan, dan tawaran harga minat beli.

ALTER TYPE public."VerificationStatus" ADD VALUE IF NOT EXISTS 'draft';
ALTER TYPE public."VerificationStatus" ADD VALUE IF NOT EXISTS 'hidden';

ALTER TABLE public.properties
  DROP CONSTRAINT IF EXISTS properties_price_non_negative;
ALTER TABLE public.properties
  ADD CONSTRAINT properties_price_positive CHECK (price > 0);

ALTER TABLE public.property_inquiries
  ADD COLUMN IF NOT EXISTS proposed_visit_at timestamptz(3),
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz(3),
  ADD COLUMN IF NOT EXISTS offer_price bigint;

-- Data kunjungan lama diberi timestamp pembuatan sebagai nilai historis,
-- agar constraint baru tidak menghapus/menggagalkan data yang sudah ada.
UPDATE public.property_inquiries
SET proposed_visit_at = created_at
WHERE inquiry_type = 'kunjungan' AND proposed_visit_at IS NULL;

UPDATE public.property_inquiries
SET scheduled_at = created_at
WHERE status = 'kunjungan_dijadwalkan' AND scheduled_at IS NULL;

ALTER TABLE public.property_inquiries
  ADD CONSTRAINT property_inquiries_offer_price_positive
    CHECK (offer_price IS NULL OR offer_price > 0),
  ADD CONSTRAINT property_inquiries_visit_schedule_required
    CHECK (inquiry_type <> 'kunjungan' OR proposed_visit_at IS NOT NULL),
  ADD CONSTRAINT property_inquiries_scheduled_status_required
    CHECK (status <> 'kunjungan_dijadwalkan' OR scheduled_at IS NOT NULL);

-- Satu pengajuan aktif per pembeli + properti + jenis pengajuan.
DROP INDEX IF EXISTS public.property_inquiries_one_active_idx;
CREATE UNIQUE INDEX property_inquiries_one_active_idx
  ON public.property_inquiries (buyer_id, property_id, inquiry_type)
  WHERE status IN ('menunggu', 'dihubungi', 'kunjungan_dijadwalkan');


-- PRD/SRS: semua akses data bisnis dilakukan lewat Next.js + Prisma.
-- Supabase anon/authenticated tidak boleh membaca/menulis tabel bisnis langsung.
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
DROP POLICY IF EXISTS projects_public_read ON public.projects;
DROP POLICY IF EXISTS projects_admin_write ON public.projects;
DROP POLICY IF EXISTS categories_public_read ON public.property_categories;
DROP POLICY IF EXISTS categories_admin_write ON public.property_categories;
DROP POLICY IF EXISTS properties_public_read ON public.properties;
DROP POLICY IF EXISTS properties_owner_read ON public.properties;
DROP POLICY IF EXISTS properties_admin_all ON public.properties;
DROP POLICY IF EXISTS properties_owner_insert ON public.properties;
DROP POLICY IF EXISTS properties_owner_update ON public.properties;
DROP POLICY IF EXISTS properties_owner_delete ON public.properties;
DROP POLICY IF EXISTS images_public_read ON public.property_images;
DROP POLICY IF EXISTS images_owner_read ON public.property_images;
DROP POLICY IF EXISTS images_admin_all ON public.property_images;
DROP POLICY IF EXISTS images_owner_write ON public.property_images;
DROP POLICY IF EXISTS favorites_own ON public.favorites;
DROP POLICY IF EXISTS inquiries_buyer_read ON public.property_inquiries;
DROP POLICY IF EXISTS inquiries_agent_read ON public.property_inquiries;
DROP POLICY IF EXISTS inquiries_admin_all ON public.property_inquiries;
DROP POLICY IF EXISTS inquiries_buyer_insert ON public.property_inquiries;
DROP POLICY IF EXISTS inquiries_buyer_cancel ON public.property_inquiries;
DROP POLICY IF EXISTS inquiries_agent_update ON public.property_inquiries;
DROP POLICY IF EXISTS inquiry_updates_read ON public.inquiry_updates;
DROP POLICY IF EXISTS inquiry_updates_insert ON public.inquiry_updates;
DROP POLICY IF EXISTS site_plans_public_read ON public.site_plans;
DROP POLICY IF EXISTS site_plans_admin_all ON public.site_plans;
DROP POLICY IF EXISTS push_subscriptions_own ON public.push_subscriptions;
DROP POLICY IF EXISTS notifications_own_read ON public.notifications;
DROP POLICY IF EXISTS notifications_own_update ON public.notifications;

REVOKE ALL ON FUNCTION public.current_user_role() FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon, authenticated;



-- Riwayat keputusan verifikasi/moderasi harus tetap tersimpan meskipun listing
-- kemudian diedit atau dikirim ulang.
CREATE TABLE public.verification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL,
  admin_id uuid NOT NULL,
  decision varchar(20) NOT NULL CHECK (decision IN ('approved', 'rejected', 'hidden')),
  note varchar(500),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  CONSTRAINT verification_logs_property_id_fkey
    FOREIGN KEY (property_id) REFERENCES public.properties(id) ON DELETE CASCADE,
  CONSTRAINT verification_logs_admin_id_fkey
    FOREIGN KEY (admin_id) REFERENCES public.profiles(id) ON DELETE RESTRICT
);
CREATE INDEX verification_logs_property_created_idx
  ON public.verification_logs(property_id, created_at DESC);
CREATE INDEX verification_logs_admin_created_idx
  ON public.verification_logs(admin_id, created_at DESC);
ALTER TABLE public.verification_logs ENABLE ROW LEVEL SECURITY;



-- Pesan umum dari halaman /kontak dipisahkan dari pengajuan minat properti.
-- Selaraskan enum lama jika sudah pernah dibuat dengan label bahasa Indonesia.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type
    WHERE typname = 'ContactMessageStatus'
  ) THEN
    CREATE TYPE public."ContactMessageStatus"
      AS ENUM ('new', 'read', 'follow_up', 'done');
  ELSE
    IF EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'ContactMessageStatus'
        AND e.enumlabel = 'baru'
    ) THEN
      ALTER TYPE public."ContactMessageStatus"
        RENAME VALUE 'baru' TO 'new';
    END IF;

    IF EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'ContactMessageStatus'
        AND e.enumlabel = 'dibaca'
    ) THEN
      ALTER TYPE public."ContactMessageStatus"
        RENAME VALUE 'dibaca' TO 'read';
    END IF;

    IF EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'ContactMessageStatus'
        AND e.enumlabel = 'ditindaklanjuti'
    ) THEN
      ALTER TYPE public."ContactMessageStatus"
        RENAME VALUE 'ditindaklanjuti' TO 'follow_up';
    END IF;

    IF EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'ContactMessageStatus'
        AND e.enumlabel = 'selesai'
    ) THEN
      ALTER TYPE public."ContactMessageStatus"
        RENAME VALUE 'selesai' TO 'done';
    END IF;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  phone varchar(30) NOT NULL,
  email varchar(254) NOT NULL,
  project_name varchar(160) NOT NULL,
  message varchar(2000) NOT NULL,
  status public."ContactMessageStatus" NOT NULL DEFAULT 'new',
  admin_note varchar(1000),
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);

-- Lengkapi tabel lama tanpa menghapus data yang sudah tersimpan.
ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS admin_note varchar(1000);

ALTER TABLE public.contact_messages
  ALTER COLUMN name TYPE varchar(120),
  ALTER COLUMN phone TYPE varchar(30),
  ALTER COLUMN email TYPE varchar(254),
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN project_name TYPE varchar(160),
  ALTER COLUMN message TYPE varchar(2000);

CREATE INDEX IF NOT EXISTS contact_messages_status_created_idx
  ON public.contact_messages(status, created_at DESC);

CREATE INDEX IF NOT EXISTS contact_messages_email_created_idx
  ON public.contact_messages(email, created_at DESC);

DROP TRIGGER IF EXISTS contact_messages_set_updated_at
  ON public.contact_messages;

CREATE TRIGGER contact_messages_set_updated_at
  BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;


-- Nomor telepon bersifat unik bila diisi; migrasi berhenti dengan pesan jelas
-- bila data lama memiliki duplikasi agar admin dapat memperbaikinya dahulu.
DO $$
BEGIN
  IF EXISTS (
    SELECT phone FROM public.profiles
    WHERE phone IS NOT NULL
    GROUP BY phone HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplikasi nomor telepon pada profiles. Perbaiki nomor yang sama sebelum migrasi dilanjutkan.';
  END IF;
END $$;
CREATE UNIQUE INDEX profiles_phone_key ON public.profiles(phone);
