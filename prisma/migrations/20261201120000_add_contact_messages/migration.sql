-- Pesan umum dari halaman Kontak, terpisah dari property_inquiries.
create type public."ContactMessageStatus" as enum (
  'baru',
  'dibaca',
  'ditindaklanjuti',
  'selesai'
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  project_name text not null,
  message text not null,
  status public."ContactMessageStatus" not null default 'baru',
  created_at timestamptz(3) not null default now(),
  updated_at timestamptz(3) not null default now(),
  constraint contact_messages_name_len check (char_length(btrim(name)) between 3 and 120),
  constraint contact_messages_phone_len check (char_length(btrim(phone)) between 8 and 30),
  constraint contact_messages_email_len check (email is null or char_length(email) <= 254),
  constraint contact_messages_project_len check (char_length(btrim(project_name)) between 2 and 160),
  constraint contact_messages_message_len check (char_length(btrim(message)) between 10 and 2000)
);

create index contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);
create index contact_messages_created_idx
  on public.contact_messages (created_at desc);

create trigger contact_messages_set_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- Semua akses dilakukan melalui backend server. Tidak ada akses publik langsung.
alter table public.contact_messages enable row level security;

create policy contact_messages_admin_read
  on public.contact_messages
  for select to authenticated
  using (public.is_admin());

create policy contact_messages_admin_update
  on public.contact_messages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());
