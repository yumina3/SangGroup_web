-- Modul berita: kategori dan artikel yang terhubung ke proyek perumahan.
--
-- Tabel dipakai halaman publik /berita dan section berita di beranda, serta
-- dikelola admin melalui /dashboard/admin/berita. RLS publik hanya membaca
-- artikel yang sudah terbit; penulisan dibatasi role admin.

create table public.news_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  constraint news_categories_name_len check (char_length(btrim(name)) between 2 and 80),
  constraint news_categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint news_categories_sort_order_non_negative check (sort_order >= 0)
);

create unique index news_categories_name_lower_key
  on public.news_categories (lower(btrim(name)));

create table public.news_posts (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null,
  project_id uuid,
  author_id uuid,
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  content text not null default '',
  cover_image_path text not null default '',
  image_alt text not null default '',
  reading_minutes integer not null default 3,
  is_published boolean not null default true,
  is_featured boolean not null default false,
  is_homepage_featured boolean not null default false,
  published_at timestamptz(3) not null default now(),
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  constraint news_posts_title_len check (char_length(btrim(title)) between 3 and 200),
  constraint news_posts_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint news_posts_excerpt_len check (char_length(excerpt) <= 600),
  constraint news_posts_content_len check (char_length(content) <= 20000),
  constraint news_posts_reading_minutes_range check (reading_minutes between 1 and 60),
  constraint news_posts_category_fkey foreign key (category_id)
    references public.news_categories (id) on delete restrict,
  constraint news_posts_project_fkey foreign key (project_id)
    references public.projects (id) on delete set null,
  constraint news_posts_author_fkey foreign key (author_id)
    references public.profiles (id) on delete set null
);

create index news_posts_published_idx
  on public.news_posts (is_published, published_at desc);

create index news_posts_category_idx
  on public.news_posts (category_id, is_published);

create index news_posts_project_idx
  on public.news_posts (project_id);

create index news_posts_featured_idx
  on public.news_posts (is_featured, is_published);

create index news_posts_homepage_idx
  on public.news_posts (is_homepage_featured, is_published);

create trigger news_categories_set_updated_at before update on public.news_categories
  for each row execute function public.set_updated_at();

create trigger news_posts_set_updated_at before update on public.news_posts
  for each row execute function public.set_updated_at();

-- === RLS ===

alter table public.news_categories enable row level security;
alter table public.news_posts enable row level security;

create policy news_categories_select_public on public.news_categories
  for select using (is_active or public.is_admin());

create policy news_categories_admin_insert on public.news_categories
  for insert with check (public.is_admin());

create policy news_categories_admin_update on public.news_categories
  for update using (public.is_admin()) with check (public.is_admin());

create policy news_categories_admin_delete on public.news_categories
  for delete using (public.is_admin());

create policy news_posts_select_public on public.news_posts
  for select using ((is_published and published_at <= now()) or public.is_admin());

create policy news_posts_admin_insert on public.news_posts
  for insert with check (public.is_admin());

create policy news_posts_admin_update on public.news_posts
  for update using (public.is_admin()) with check (public.is_admin());

create policy news_posts_admin_delete on public.news_posts
  for delete using (public.is_admin());
