-- Modul hero beranda: slide latar yang dirotasi otomatis.
--
-- Hero publik (/ ) membaca slide aktif diurutkan berdasarkan sort_order.
-- Gambar boleh URL eksternal atau path Supabase Storage; admin mengelola
-- daftar slide lewat /dashboard/admin/hero dan penulisan dibatasi role admin.

create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_path text not null unique,
  image_alt text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  constraint hero_slides_image_path_len check (char_length(btrim(image_path)) between 3 and 1000),
  constraint hero_slides_image_alt_len check (char_length(image_alt) <= 200),
  constraint hero_slides_sort_order_non_negative check (sort_order >= 0)
);

create index hero_slides_active_order_idx
  on public.hero_slides (is_active, sort_order);

create trigger hero_slides_set_updated_at before update on public.hero_slides
  for each row execute function public.set_updated_at();

-- === RLS ===

alter table public.hero_slides enable row level security;

create policy hero_slides_select_public on public.hero_slides
  for select using (is_active or public.is_admin());

create policy hero_slides_admin_insert on public.hero_slides
  for insert with check (public.is_admin());

create policy hero_slides_admin_update on public.hero_slides
  for update using (public.is_admin()) with check (public.is_admin());

create policy hero_slides_admin_delete on public.hero_slides
  for delete using (public.is_admin());
