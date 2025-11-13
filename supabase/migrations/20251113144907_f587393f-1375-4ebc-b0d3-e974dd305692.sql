-- Create role enum
create type public.app_role as enum ('admin', 'configurator', 'viewer');

-- Create user_roles table
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  created_at timestamp with time zone default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

-- Security definer function to check roles
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  )
$$;

-- RLS policies for user_roles
create policy "Users can view their own roles"
  on public.user_roles
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Admins can manage all roles"
  on public.user_roles
  for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create enterprises table
create table public.enterprises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  description text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.enterprises enable row level security;

create policy "Authenticated users can view enterprises"
  on public.enterprises for select
  to authenticated using (true);

create policy "Admins can manage enterprises"
  on public.enterprises for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create sites table
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  enterprise_id uuid references public.enterprises(id) on delete cascade not null,
  name text not null,
  code text not null,
  address text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(enterprise_id, code)
);

alter table public.sites enable row level security;

create policy "Authenticated users can view sites"
  on public.sites for select
  to authenticated using (true);

create policy "Admins and configurators can manage sites"
  on public.sites for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create buildings table
create table public.buildings (
  id uuid primary key default gen_random_uuid(),
  site_id uuid references public.sites(id) on delete cascade not null,
  name text not null,
  code text not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(site_id, code)
);

alter table public.buildings enable row level security;

create policy "Authenticated users can view buildings"
  on public.buildings for select
  to authenticated using (true);

create policy "Admins and configurators can manage buildings"
  on public.buildings for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create floors table
create table public.floors (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings(id) on delete cascade not null,
  name text not null,
  code text not null,
  level integer,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(building_id, code)
);

alter table public.floors enable row level security;

create policy "Authenticated users can view floors"
  on public.floors for select
  to authenticated using (true);

create policy "Admins and configurators can manage floors"
  on public.floors for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create areas table
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  floor_id uuid references public.floors(id) on delete cascade not null,
  name text not null,
  code text not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(floor_id, code)
);

alter table public.areas enable row level security;

create policy "Authenticated users can view areas"
  on public.areas for select
  to authenticated using (true);

create policy "Admins and configurators can manage areas"
  on public.areas for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create asset_classes table
create table public.asset_classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  description text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.asset_classes enable row level security;

create policy "Everyone can view asset classes"
  on public.asset_classes for select
  to authenticated using (true);

create policy "Admins can manage asset classes"
  on public.asset_classes for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create asset_subclasses table
create table public.asset_subclasses (
  id uuid primary key default gen_random_uuid(),
  asset_class_id uuid references public.asset_classes(id) on delete cascade not null,
  name text not null,
  code text not null,
  description text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(asset_class_id, code)
);

alter table public.asset_subclasses enable row level security;

create policy "Everyone can view asset subclasses"
  on public.asset_subclasses for select
  to authenticated using (true);

create policy "Admins can manage asset subclasses"
  on public.asset_subclasses for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create services table
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  url text not null,
  icon text default 'link',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.services enable row level security;

create policy "Everyone can view services"
  on public.services for select
  to authenticated using (true);

create policy "Admins can manage services"
  on public.services for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create class_services (default services for asset classes)
create table public.class_services (
  id uuid primary key default gen_random_uuid(),
  asset_class_id uuid references public.asset_classes(id) on delete cascade,
  asset_subclass_id uuid references public.asset_subclasses(id) on delete cascade,
  service_id uuid references public.services(id) on delete cascade not null,
  created_at timestamp with time zone default now(),
  check (
    (asset_class_id is not null and asset_subclass_id is null) or
    (asset_class_id is null and asset_subclass_id is not null)
  )
);

alter table public.class_services enable row level security;

create policy "Everyone can view class services"
  on public.class_services for select
  to authenticated using (true);

create policy "Admins can manage class services"
  on public.class_services for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- Create assets table
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  uid text not null unique,
  name text not null,
  description text,
  asset_class_id uuid references public.asset_classes(id) not null,
  asset_subclass_id uuid references public.asset_subclasses(id),
  area_id uuid references public.areas(id) on delete set null,
  qr_code_data text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

alter table public.assets enable row level security;

create policy "Everyone can view assets"
  on public.assets for select
  to authenticated using (true);

create policy "Admins and configurators can manage assets"
  on public.assets for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create asset_services (custom services for specific assets)
create table public.asset_services (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.assets(id) on delete cascade not null,
  service_id uuid references public.services(id) on delete cascade not null,
  created_at timestamp with time zone default now(),
  unique(asset_id, service_id)
);

alter table public.asset_services enable row level security;

create policy "Everyone can view asset services"
  on public.asset_services for select
  to authenticated using (true);

create policy "Admins and configurators can manage asset services"
  on public.asset_services for all
  to authenticated
  using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'configurator'));

-- Create updated_at trigger function
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Add updated_at triggers
create trigger update_enterprises_updated_at before update on public.enterprises
  for each row execute function public.update_updated_at_column();

create trigger update_sites_updated_at before update on public.sites
  for each row execute function public.update_updated_at_column();

create trigger update_buildings_updated_at before update on public.buildings
  for each row execute function public.update_updated_at_column();

create trigger update_floors_updated_at before update on public.floors
  for each row execute function public.update_updated_at_column();

create trigger update_areas_updated_at before update on public.areas
  for each row execute function public.update_updated_at_column();

create trigger update_asset_classes_updated_at before update on public.asset_classes
  for each row execute function public.update_updated_at_column();

create trigger update_asset_subclasses_updated_at before update on public.asset_subclasses
  for each row execute function public.update_updated_at_column();

create trigger update_services_updated_at before update on public.services
  for each row execute function public.update_updated_at_column();

create trigger update_assets_updated_at before update on public.assets
  for each row execute function public.update_updated_at_column();