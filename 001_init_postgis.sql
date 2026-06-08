create extension if not exists postgis;

create table if not exists institutions (
  id text primary key,
  name text not null,
  type text not null,
  contact_email text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists settings (
  id text primary key default 'project',
  project_name text not null,
  project_full_name text not null,
  pilot_territory text not null,
  mission text not null,
  approval jsonb not null default '{}'::jsonb,
  risk_formula text not null,
  retention_days integer not null default 180,
  human_review_required boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists users (
  id text primary key,
  institution_id text references institutions(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin', 'operator', 'partner', 'community', 'viewer')),
  status text not null default 'active',
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists zones (
  id text primary key,
  name text not null,
  type text not null,
  risk_level text not null default 'medio',
  risk_score numeric(5,2) not null default 0,
  priority integer,
  population integer not null default 0,
  ecosystem text,
  recommended_route text,
  summary text,
  recommendations jsonb not null default '[]'::jsonb,
  dashboard_position jsonb not null default '{"x":50,"y":50}'::jsonb,
  geom geometry(MultiPolygon, 4326),
  centroid geometry(Point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists gis_layers (
  id text primary key,
  name text not null,
  source text not null,
  type text not null,
  enabled boolean not null default false,
  status text not null default 'configured',
  confidence numeric(5,2) not null default 70,
  resolution text,
  last_update timestamptz,
  description text,
  geom geometry(MultiPolygon, 4326)
);

create table if not exists sensors (
  id text primary key,
  name text not null,
  provider text not null,
  platform text,
  modality text,
  resolution text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists satellite_scenes (
  id text primary key,
  sensor_id text references sensors(id) on delete set null,
  provider text not null,
  product_type text not null,
  acquisition_at timestamptz not null,
  zone_id text references zones(id) on delete set null,
  footprint geometry(MultiPolygon, 4326),
  cloud_cover numeric(5,2),
  resolution_m numeric(8,2),
  status text not null default 'received',
  storage_uri text not null,
  checksum text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists processing_jobs (
  id text primary key,
  scene_id text references satellite_scenes(id) on delete set null,
  zone_id text references zones(id) on delete set null,
  source text not null,
  job_type text not null default 'pipeline',
  status text not null,
  started_at timestamptz,
  finished_at timestamptz,
  steps jsonb not null default '[]'::jsonb,
  error text,
  created_by text references users(id) on delete set null,
  created_by_email text,
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists zone_indicators (
  id text primary key,
  zone_id text not null references zones(id) on delete cascade,
  observed_at timestamptz not null,
  source text not null,
  ndvi numeric(6,3),
  ndwi numeric(6,3),
  lst numeric(6,2),
  sar_moisture numeric(6,2),
  heat_focuses numeric(8,2),
  precipitation numeric(8,2),
  urban_pressure numeric(6,2),
  health_exposure numeric(6,2),
  source_job_id text references processing_jobs(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists risk_scores (
  id text primary key,
  zone_id text not null references zones(id) on delete cascade,
  scored_at timestamptz not null,
  score numeric(5,2) not null,
  level text not null,
  threat numeric(8,2),
  exposure numeric(8,2),
  vulnerability numeric(8,2),
  response_capacity numeric(8,2),
  factors jsonb not null default '{}'::jsonb,
  formula_version text not null default 'mvp-v1',
  created_by text references users(id) on delete set null,
  created_by_email text
);

create table if not exists alerts (
  id text primary key,
  zone_id text references zones(id) on delete set null,
  type text not null,
  severity text not null,
  status text not null default 'open',
  title text not null,
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  recommendation text,
  owner_id text references users(id) on delete set null,
  owner_email text,
  source_score_id text references risk_scores(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists ai_reports (
  id text primary key,
  zone_id text references zones(id) on delete set null,
  event_type text not null,
  title text not null,
  severity text not null,
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  model_name text not null,
  prompt_version text not null,
  created_by text references users(id) on delete set null,
  created_by_email text,
  created_at timestamptz not null default now()
);

create table if not exists community_reports (
  id text primary key,
  zone_id text references zones(id) on delete set null,
  category text not null,
  description text not null,
  location geometry(Point, 4326),
  photo_uri text,
  confidence numeric(5,2) not null default 70,
  status text not null default 'pending',
  validated_by text references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists conae_jobs (
  id text primary key,
  name text not null,
  sensor text not null,
  product_type text not null,
  zone_id text references zones(id) on delete set null,
  cadence text not null,
  status text not null default 'configured',
  last_run timestamptz,
  next_run timestamptz,
  steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists audit_events (
  id text primary key,
  actor_user_id text references users(id) on delete set null,
  actor_email text not null,
  action text not null,
  entity_type text,
  entity_id text,
  detail text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists zones_geom_gix on zones using gist (geom);
create index if not exists zones_centroid_gix on zones using gist (centroid);
create index if not exists gis_layers_geom_gix on gis_layers using gist (geom);
create index if not exists satellite_scenes_footprint_gix on satellite_scenes using gist (footprint);
create index if not exists satellite_scenes_zone_idx on satellite_scenes(zone_id, acquisition_at desc);
create index if not exists processing_jobs_zone_idx on processing_jobs(zone_id, started_at desc);
create index if not exists zone_indicators_zone_time_idx on zone_indicators(zone_id, observed_at desc);
create index if not exists risk_scores_zone_time_idx on risk_scores(zone_id, scored_at desc);
create index if not exists alerts_zone_status_idx on alerts(zone_id, status);
create index if not exists community_reports_location_gix on community_reports using gist (location);
create index if not exists audit_events_created_idx on audit_events(created_at desc);

create or replace function set_savia_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists zones_set_updated_at on zones;
create trigger zones_set_updated_at
before update on zones
for each row execute function set_savia_updated_at();

drop trigger if exists alerts_set_updated_at on alerts;
create trigger alerts_set_updated_at
before update on alerts
for each row execute function set_savia_updated_at();

drop trigger if exists community_reports_set_updated_at on community_reports;
create trigger community_reports_set_updated_at
before update on community_reports
for each row execute function set_savia_updated_at();
