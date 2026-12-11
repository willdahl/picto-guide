-- Run once via Supabase CLI or SQL editor. All exposed relations enforce RLS.
create table public.stops (
 id uuid primary key, agency text not null, source_stop_id text not null,
 name text not null, latitude double precision not null check (latitude between -90 and 90),
 longitude double precision not null check (longitude between -180 and 180), locality text not null,
 verified boolean not null default false, unique (agency, source_stop_id)
);
create table public.route_stops (
 route_id text not null, stop_id uuid not null references public.stops(id), direction_id text not null,
 headsign text not null, direction_label text not null, sequence integer not null,
 pattern_id text not null default 'curated-timing-points', primary key(route_id, stop_id, direction_id, pattern_id)
);
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (length(trim(display_name)) between 1 and 80)
);
create table public.photos (
 id uuid primary key default gen_random_uuid(), stop_id uuid not null references public.stops(id),
 storage_path text unique not null, caption text not null default '' check(length(caption) <= 500),
 category text not null check(category in ('boarding_point','landmark','entrance')),
 contributor_id uuid not null default auth.uid() references public.profiles(id),
 uploaded_at timestamptz not null default now(), captured_at timestamptz,
 status text not null default 'active' check(status in ('active','flagged','removed')),
 is_placeholder boolean not null default false,
 check(captured_at is null or captured_at <= uploaded_at)
);
create table public.photo_flags (
 photo_id uuid references public.photos(id) on delete cascade,
 contributor_id uuid default auth.uid() references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(photo_id, contributor_id)
);
create index photos_stop_status_idx on public.photos(stop_id,status);
alter table public.stops enable row level security;
alter table public.route_stops enable row level security;
alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.photo_flags enable row level security;
create policy stops_read on public.stops for select using(true);
create policy route_stops_read on public.route_stops for select using(true);
create policy profiles_read on public.profiles for select using(true);
create policy profiles_insert on public.profiles for insert to authenticated with check(id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using(id = auth.uid()) with check(id = auth.uid());
create policy photos_read on public.photos for select using(status = 'active' or contributor_id = auth.uid());
create policy photos_insert on public.photos for insert to authenticated with check(contributor_id = auth.uid() and status = 'active' and not is_placeholder and split_part(storage_path,'/',1) = auth.uid()::text);
create policy photos_update on public.photos for update to authenticated using(contributor_id = auth.uid()) with check(contributor_id = auth.uid());
-- Column grants prevent changing ownership, upload time, storage identity, and stop after creation.
revoke all on public.photos from anon, authenticated;
grant select on public.photos to anon, authenticated;
grant insert(id,stop_id,storage_path,caption,category,captured_at) on public.photos to authenticated;
grant update(caption,category,captured_at,status) on public.photos to authenticated;
grant select on public.stops, public.route_stops, public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
create function public.guard_photo_status() returns trigger language plpgsql set search_path = '' as $$
begin
 if current_user in ('authenticated','anon') and new.status is distinct from old.status and new.status <> 'removed' then
  raise exception 'Only removal is available to contributors';
 end if;
 if old.status = 'removed' and new.status <> 'removed' then raise exception 'Removed photos cannot be restored'; end if;
 return new;
end $$;
create trigger guard_photo_status before update on public.photos for each row execute function public.guard_photo_status();
create function public.flag_photo(photo_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 if not exists(select 1 from public.photos p where p.id = photo_id and p.status = 'active') then raise exception 'Active photo not found'; end if;
 insert into public.photo_flags(photo_id,contributor_id) values(photo_id,auth.uid()) on conflict do nothing;
 update public.photos set status = 'flagged' where id = photo_id;
end $$;
revoke all on function public.flag_photo(uuid) from public, anon;
grant execute on function public.flag_photo(uuid) to authenticated;
create view public.route_stop_details with (security_invoker = true) as
 select s.id,s.agency,s.source_stop_id as "sourceStopId",s.name,s.latitude,s.longitude,s.locality,s.verified,
 r.route_id as "routeId",r.headsign,r.direction_label as "directionLabel",r.sequence
 from public.stops s join public.route_stops r on r.stop_id = s.id;
create view public.public_photos with (security_invoker = true) as
 select p.id,p.stop_id as "stopId",p.storage_path as "storagePath",p.caption,p.category,
 p.contributor_id as "contributorId",u.display_name as "contributorName",p.uploaded_at as "uploadedAt",
 p.captured_at as "capturedAt",p.status,p.is_placeholder as "isPlaceholder"
 from public.photos p join public.profiles u on u.id = p.contributor_id where p.status = 'active';
create view public.photo_coverage with (security_invoker = true) as
 select s.id as stop_id,s.name,r.route_id,r.headsign,r.direction_id,
 count(p.id) filter(where p.status = 'active' and not p.is_placeholder) as real_photo_count,
 max(p.uploaded_at) filter(where p.status = 'active' and not p.is_placeholder) as latest_upload_at
 from public.stops s join public.route_stops r on r.stop_id = s.id
 left join public.photos p on p.stop_id = s.id group by s.id,r.route_id,r.headsign,r.direction_id;
grant select on public.route_stop_details,public.public_photos,public.photo_coverage to anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('stop-photos','stop-photos',false,5242880,array['image/jpeg','image/png','image/webp'])
 on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
create policy photo_files_read on storage.objects for select using(bucket_id = 'stop-photos' and
 (owner_id = auth.uid()::text or exists(select 1 from public.photos p where p.storage_path = name and p.status = 'active')));
create policy photo_files_insert on storage.objects for insert to authenticated with check(bucket_id = 'stop-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photo_files_delete on storage.objects for delete to authenticated using(bucket_id = 'stop-photos' and owner_id = auth.uid()::text);
-- No Storage UPDATE policy: uploaded files cannot be overwritten by another request.
