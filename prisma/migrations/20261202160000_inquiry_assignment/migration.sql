-- Penugasan kunjungan: round-robin + reassign admin.
--
-- Murni aditif: hanya ADD COLUMN / CREATE TABLE / CREATE INDEX dan backfill.
-- Tidak menyentuh enum apa pun — menambah nilai enum di Postgres berisiko dan
-- pernah memblokir pengembangan (kasus `seller` -> `agent`).

ALTER TABLE public.property_inquiries
  ADD COLUMN IF NOT EXISTS assigned_by_id uuid
    REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS assigned_at timestamptz(3),
  ADD COLUMN IF NOT EXISTS assignment_source text,
  ADD COLUMN IF NOT EXISTS claimed_at timestamptz(3);

CREATE INDEX IF NOT EXISTS property_inquiries_assigned_by_id_status_idx
  ON public.property_inquiries (assigned_by_id, status);

CREATE INDEX IF NOT EXISTS property_inquiries_created_at_idx
  ON public.property_inquiries (created_at);

CREATE TABLE IF NOT EXISTS public.inquiry_assignment_cursor (
  id text PRIMARY KEY DEFAULT 'global',
  last_agent_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);

INSERT INTO public.inquiry_assignment_cursor (id)
VALUES ('global')
ON CONFLICT (id) DO NOTHING;

-- Backfill: pengajuan lama mengikuti pemilik listing yang berlaku saat itu.
-- Status tidak diubah; hanya kolom penugasan yang diisi.
UPDATE public.property_inquiries i
   SET assigned_by_id     = p.owner_id,
       assigned_at        = i.created_at,
       assignment_source  = 'backfill'
  FROM public.properties p
 WHERE p.id = i.property_id
   AND i.assigned_by_id IS NULL;
