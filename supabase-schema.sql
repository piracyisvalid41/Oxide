create table if not exists public.measurement_profiles (
    user_id uuid primary key references auth.users (id) on delete cascade,
    unit text not null default 'in' check (unit in ('in', 'cm')),
    height numeric(6, 1) check (height is null or height > 0),
    wingspan numeric(6, 1) check (wingspan is null or wingspan > 0),
    arm_length numeric(6, 1) check (arm_length is null or arm_length > 0),
    forearm_length numeric(6, 1) check (forearm_length is null or forearm_length > 0),
    shoulder_width numeric(6, 1) check (shoulder_width is null or shoulder_width > 0),
    torso_length numeric(6, 1) check (torso_length is null or torso_length > 0),
    inseam numeric(6, 1) check (inseam is null or inseam > 0),
    thigh_length numeric(6, 1) check (thigh_length is null or thigh_length > 0),
    calf_length numeric(6, 1) check (calf_length is null or calf_length > 0),
    other_measurements text not null default '',
    updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.measurement_profiles to authenticated;

alter table public.measurement_profiles enable row level security;

drop policy if exists "Users can view their own measurements" on public.measurement_profiles;
create policy "Users can view their own measurements"
    on public.measurement_profiles for select
    using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own measurements" on public.measurement_profiles;
create policy "Users can create their own measurements"
    on public.measurement_profiles for insert
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own measurements" on public.measurement_profiles;
create policy "Users can update their own measurements"
    on public.measurement_profiles for update
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own measurements" on public.measurement_profiles;
create policy "Users can delete their own measurements"
    on public.measurement_profiles for delete
    using ((select auth.uid()) = user_id);

create table if not exists public.quote_requests (
    id uuid primary key,
    user_id uuid references auth.users (id) on delete cascade,
    customer_name text not null,
    reply_email text not null,
    equipment_type text not null,
    equipment_item text not null default '',
    dimensions text not null default '',
    material text not null default '',
    finish text not null default '',
    features text not null default '',
    quantity integer not null check (quantity > 0),
    details text not null,
    attachment_paths text[] not null default '{}',
    attachment_metadata jsonb not null default '[]'::jsonb,
    created_at timestamptz not null default now()
);

grant select, insert on public.quote_requests to service_role;

alter table public.quote_requests enable row level security;

create index if not exists quote_requests_email_created_at_idx
    on public.quote_requests (reply_email, created_at desc);
create index if not exists quote_requests_user_id_idx
    on public.quote_requests (user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'quote-attachments',
    'quote-attachments',
    false,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp', 'text/plain', 'text/markdown']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
