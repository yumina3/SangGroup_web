-- Reassign admin & pengalihan otomatis (K2, K3).
--
-- Status pengajuan yang masih aktif harus kembali ke `menunggu` saat agen
-- diganti. Trigger baseline melarang transisi mundur, jadi izinnya dibuka
-- hanya untuk transaksi yang menandai dirinya sebagai perubahan penugasan
-- lewat `set_config('app.inquiry_assignment', 'on', true)`. Transisi status
-- biasa tetap mengikuti matriks SRS.
--
-- Migrasi aditif: tidak mengubah enum dan tidak menghapus data.

create or replace function public.guard_inquiry_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assignment_change boolean :=
    coalesce(current_setting('app.inquiry_assignment', true), '') = 'on';
begin
  if new.status is distinct from old.status then
    if old.status in ('selesai', 'dibatalkan', 'ditolak') then
      raise exception 'status pengajuan % sudah final', old.status using errcode = '46004';
    end if;

    -- Pembeli hanya boleh membatalkan.
    if auth.uid() is not null
       and coalesce(public.current_user_role(), '') = 'buyer'
       and new.status <> 'dibatalkan' then
      raise exception 'pembeli hanya dapat membatalkan pengajuan' using errcode = '46005';
    end if;

    if new.status <> 'dibatalkan' and not (
      (old.status = 'menunggu' and new.status in ('dihubungi', 'kunjungan_dijadwalkan', 'ditolak'))
      or (old.status = 'dihubungi' and new.status in ('kunjungan_dijadwalkan', 'selesai', 'ditolak'))
      or (old.status = 'kunjungan_dijadwalkan' and new.status in ('selesai', 'ditolak'))
      or (
        assignment_change
        and old.status in ('dihubungi', 'kunjungan_dijadwalkan')
        and new.status = 'menunggu'
      )
    ) then
      raise exception 'transisi status pengajuan % -> % tidak diizinkan', old.status, new.status
        using errcode = '46006';
    end if;
  end if;
  return new;
end;
$$;

-- Selaraskan kolom jadwal usulan yang sudah dipakai constraint database.
-- `IF NOT EXISTS` menjaga migrasi tetap aman pada database yang sudah memilikinya.
alter table public.property_inquiries
  add column if not exists proposed_visit_at timestamptz(3);

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.property_inquiries'::regclass
       and conname = 'property_inquiries_visit_schedule_required'
  ) then
    alter table public.property_inquiries
      add constraint property_inquiries_visit_schedule_required
      check (
        inquiry_type <> 'kunjungan'::"InquiryType"
        or proposed_visit_at is not null
      );
  end if;
end;
$$;
