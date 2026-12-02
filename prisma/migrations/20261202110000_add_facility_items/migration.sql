-- Modul fasilitas: butir halaman /fasilitas yang bisa dikelola admin.
--
-- Satu tabel menampung dua jenis konten:
--   kind = 'facility' : delapan blok fasilitas (tone cream/dark)
--   kind = 'sport'    : empat kartu klub olahraga
-- Halaman publik hanya membaca butir aktif; penulisan dibatasi role admin.

create table public.facility_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'facility',
  slug text not null unique,
  category text not null default '',
  title text not null,
  body text not null default '',
  badge text not null default '',
  image_path text not null,
  image_alt text not null default '',
  tone text not null default 'cream',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  constraint facility_items_kind_check check (kind in ('facility', 'sport')),
  constraint facility_items_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint facility_items_title_len check (char_length(btrim(title)) between 2 and 160),
  constraint facility_items_category_len check (char_length(category) <= 80),
  constraint facility_items_body_len check (char_length(body) <= 5000),
  constraint facility_items_badge_len check (char_length(badge) <= 80),
  constraint facility_items_image_path_len check (char_length(btrim(image_path)) between 3 and 1000),
  constraint facility_items_image_alt_len check (char_length(image_alt) <= 200),
  constraint facility_items_tone_check check (tone in ('cream', 'dark')),
  constraint facility_items_sort_order_non_negative check (sort_order >= 0)
);

create index facility_items_kind_active_order_idx
  on public.facility_items (kind, is_active, sort_order);

create trigger facility_items_set_updated_at before update on public.facility_items
  for each row execute function public.set_updated_at();

-- === RLS ===

alter table public.facility_items enable row level security;

create policy facility_items_select_public on public.facility_items
  for select using (is_active or public.is_admin());

create policy facility_items_admin_insert on public.facility_items
  for insert with check (public.is_admin());

create policy facility_items_admin_update on public.facility_items
  for update using (public.is_admin()) with check (public.is_admin());

create policy facility_items_admin_delete on public.facility_items
  for delete using (public.is_admin());
