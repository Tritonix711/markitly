-- Markitly Enquiries & Consumer Research Lead Table (Supabase / Postgres)
create table if not exists public.enquiries (
  id bigint generated always as identity primary key,
  enquiry_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  type text not null,
  status text not null default 'New',
  assigned_to text not null default '',
  follow_up_date text not null default '',
  internal_notes text not null default '',
  dedupe_hash text not null default '',
  full_name text not null default '',
  company text not null default '',
  email text not null default '',
  phone text not null default '',
  industry text not null default '',
  service text not null default '',
  geo_segment text not null default '',
  payload jsonb not null default '{}'::jsonb,
  brief_name text,
  brief_mime text,
  brief_size integer,
  brief_base64 text
);

create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);
create index if not exists enquiries_industry_idx on public.enquiries (industry);
create index if not exists enquiries_geo_segment_idx on public.enquiries (geo_segment);
create index if not exists enquiries_dedupe_idx on public.enquiries (dedupe_hash, created_at desc);

alter table public.enquiries enable row level security;
-- Service role bypasses RLS; public anon role has zero access to enquiries or private briefs.
