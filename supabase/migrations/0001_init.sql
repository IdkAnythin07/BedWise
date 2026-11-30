-- BedWise Supabase schema, tenancy cloning, atomic allocation RPCs, and RLS
-- Non-destructive by default (IF NOT EXISTS, CREATE OR REPLACE, no DROPs).

-- 1. Tables -------------------------------------------------------------------

create table if not exists public.workspaces (
  id text primary key,
  kind text not null check (kind in ('template', 'demo')),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.departments (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  id text not null,
  code text not null,
  name text not null,
  floor integer not null,
  wing text not null,
  primary key (workspace_id, id)
);

create table if not exists public.beds (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  id text not null,
  code text not null,
  department_id text not null,
  department_name text not null,
  room text not null,
  status text not null check (
    status in ('available', 'occupied', 'cleaning', 'reserved', 'out_of_service')
  ),
  features text[] not null default '{}',
  supports_isolation text[] not null default '{}',
  assigned_patient_id text,
  updated_at timestamptz not null default now(),
  primary key (workspace_id, id),
  foreign key (workspace_id, department_id)
    references public.departments(workspace_id, id) on delete restrict
);

create table if not exists public.patients (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  id text not null,
  age_group text not null,
  priority text not null check (priority in ('P1', 'P2', 'P3', 'P4')),
  preferred_department_id text not null,
  isolation text not null check (isolation in ('none', 'contact', 'droplet', 'airborne')),
  required_care text[] not null default '{}',
  status text not null check (status in ('pending', 'admitted', 'discharged')),
  assigned_bed_id text,
  waiting_since timestamptz not null,
  clinical_summary text not null,
  primary key (workspace_id, id),
  foreign key (workspace_id, preferred_department_id)
    references public.departments(workspace_id, id) on delete restrict
);

create table if not exists public.allocations (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  id text not null,
  patient_id text not null,
  bed_id text not null,
  department_id text not null,
  confirmed_by text not null,
  confirmed_at timestamptz not null default now(),
  notes text,
  recommendation_score integer,
  released_at timestamptz,
  primary key (workspace_id, id),
  foreign key (workspace_id, patient_id)
    references public.patients(workspace_id, id) on delete cascade,
  foreign key (workspace_id, bed_id)
    references public.beds(workspace_id, id) on delete cascade,
  foreign key (workspace_id, department_id)
    references public.departments(workspace_id, id) on delete restrict
);

create table if not exists public.activity_events (
  workspace_id text not null references public.workspaces(id) on delete cascade,
  id text not null,
  type text not null check (
    type in (
      'allocation_confirmed',
      'bed_released',
      'cleaning_completed',
      'cleaning_started',
      'patient_queued',
      'alert_triggered'
    )
  ),
  summary text not null,
  actor text not null,
  timestamp timestamptz not null default now(),
  patient_id text,
  bed_id text,
  department_id text,
  primary key (workspace_id, id)
);

-- 2. Invariants & Indexes -----------------------------------------------------

create unique index if not exists idx_allocations_active_bed
  on public.allocations (workspace_id, bed_id)
  where released_at is null;

create unique index if not exists idx_allocations_active_patient
  on public.allocations (workspace_id, patient_id)
  where released_at is null;

create index if not exists idx_beds_workspace_status
  on public.beds (workspace_id, status);

create index if not exists idx_patients_workspace_status
  on public.patients (workspace_id, status);

create index if not exists idx_activity_workspace_timestamp
  on public.activity_events (workspace_id, timestamp desc);

-- 3. Internal Clone Helper ----------------------------------------------------

create or replace function public._clone_template_into_workspace(p_target_ws text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.departments (workspace_id, id, code, name, floor, wing)
  select p_target_ws, id, code, name, floor, wing
  from public.departments
  where workspace_id = 'template';

  insert into public.beds (
    workspace_id, id, code, department_id, department_name, room,
    status, features, supports_isolation, assigned_patient_id, updated_at
  )
  select
    p_target_ws, id, code, department_id, department_name, room,
    status, features, supports_isolation, assigned_patient_id, updated_at
  from public.beds
  where workspace_id = 'template';

  insert into public.patients (
    workspace_id, id, age_group, priority, preferred_department_id,
    isolation, required_care, status, assigned_bed_id, waiting_since, clinical_summary
  )
  select
    p_target_ws, id, age_group, priority, preferred_department_id,
    isolation, required_care, status, assigned_bed_id, waiting_since, clinical_summary
  from public.patients
  where workspace_id = 'template';

  insert into public.allocations (
    workspace_id, id, patient_id, bed_id, department_id,
    confirmed_by, confirmed_at, notes, recommendation_score, released_at
  )
  select
    p_target_ws, id, patient_id, bed_id, department_id,
    confirmed_by, confirmed_at, notes, recommendation_score, released_at
  from public.allocations
  where workspace_id = 'template';

  insert into public.activity_events (
    workspace_id, id, type, summary, actor, timestamp,
    patient_id, bed_id, department_id
  )
  select
    p_target_ws, id, type, summary, actor, timestamp,
    patient_id, bed_id, department_id
  from public.activity_events
  where workspace_id = 'template';
end;
$$;

-- 4. Workspace & Atomic Allocation Functions ----------------------------------

create or replace function public.create_workspace()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ws text;
begin
  -- Clean up expired demo workspaces (idle >= 24h)
  delete from public.workspaces
  where kind = 'demo'
    and last_seen_at < now() - interval '24 hours';

  if not exists (select 1 from public.workspaces where id = 'template') then
    raise exception 'template_missing'
      using detail = 'Template workspace has not been seeded yet.';
  end if;

  v_ws := gen_random_uuid()::text;
  insert into public.workspaces (id, kind, created_at, last_seen_at)
  values (v_ws, 'demo', now(), now());

  perform public._clone_template_into_workspace(v_ws);
  return v_ws;
end;
$$;

create or replace function public.reset_workspace(p_workspace_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_workspace_id = 'template' then
    raise exception 'template_immutable'
      using detail = 'The template workspace cannot be reset by the app.';
  end if;

  if not exists (
    select 1 from public.workspaces where id = p_workspace_id and kind = 'demo'
  ) then
    raise exception 'workspace_not_found'
      using detail = format('Demo workspace %s not found.', p_workspace_id);
  end if;

  delete from public.activity_events where workspace_id = p_workspace_id;
  delete from public.allocations where workspace_id = p_workspace_id;
  delete from public.patients where workspace_id = p_workspace_id;
  delete from public.beds where workspace_id = p_workspace_id;
  delete from public.departments where workspace_id = p_workspace_id;

  update public.workspaces
  set last_seen_at = now()
  where id = p_workspace_id;

  perform public._clone_template_into_workspace(p_workspace_id);
end;
$$;

create or replace function public.allocate_bed(
  p_workspace_id text,
  p_patient_id text,
  p_bed_id text,
  p_confirmed_by text,
  p_notes text default null,
  p_recommendation_score integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bed public.beds%rowtype;
  v_patient public.patients%rowtype;
  v_alloc public.allocations%rowtype;
  v_now timestamptz := now();
  v_alloc_id text := 'alloc-' || gen_random_uuid()::text;
  v_act_id text := 'act-' || gen_random_uuid()::text;
begin
  if p_workspace_id = 'template' then
    raise exception 'template_immutable'
      using detail = 'The template workspace cannot be mutated.';
  end if;

  update public.workspaces
  set last_seen_at = v_now
  where id = p_workspace_id and kind = 'demo';

  if not found then
    raise exception 'workspace_not_found'
      using detail = format('Demo workspace %s not found.', p_workspace_id);
  end if;

  -- Lock bed and patient rows in deterministic order to prevent races
  select * into v_bed
  from public.beds
  where workspace_id = p_workspace_id and id = p_bed_id
  for update;

  if not found or v_bed.status not in ('available', 'reserved') then
    raise exception 'bed_unavailable'
      using detail = format(
        'Bed %s is not available for assignment (status: %s).',
        p_bed_id,
        coalesce(v_bed.status, 'missing')
      );
  end if;

  select * into v_patient
  from public.patients
  where workspace_id = p_workspace_id and id = p_patient_id
  for update;

  if not found or v_patient.status <> 'pending' then
    raise exception 'patient_not_pending'
      using detail = format(
        'Patient %s is not pending placement (status: %s).',
        p_patient_id,
        coalesce(v_patient.status, 'missing')
      );
  end if;

  update public.beds
  set status = 'occupied',
      assigned_patient_id = p_patient_id,
      updated_at = v_now
  where workspace_id = p_workspace_id and id = p_bed_id;

  update public.patients
  set status = 'admitted',
      assigned_bed_id = p_bed_id
  where workspace_id = p_workspace_id and id = p_patient_id;

  insert into public.allocations (
    workspace_id, id, patient_id, bed_id, department_id,
    confirmed_by, confirmed_at, notes, recommendation_score, released_at
  )
  values (
    p_workspace_id, v_alloc_id, p_patient_id, p_bed_id, v_bed.department_id,
    p_confirmed_by, v_now, p_notes, p_recommendation_score, null
  )
  returning * into v_alloc;

  insert into public.activity_events (
    workspace_id, id, type, summary, actor, timestamp,
    patient_id, bed_id, department_id
  )
  values (
    p_workspace_id,
    v_act_id,
    'allocation_confirmed',
    format('%s confirmed into %s.', p_patient_id, v_bed.code),
    p_confirmed_by,
    v_now,
    p_patient_id,
    p_bed_id,
    v_bed.department_id
  );

  return to_jsonb(v_alloc);
end;
$$;

create or replace function public.release_bed(
  p_workspace_id text,
  p_bed_id text,
  p_next_status text default 'cleaning',
  p_actor text default 'Ward Nurse'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bed public.beds%rowtype;
  v_now timestamptz := now();
  v_act_id text := 'act-' || gen_random_uuid()::text;
begin
  if p_workspace_id = 'template' then
    raise exception 'template_immutable'
      using detail = 'The template workspace cannot be mutated.';
  end if;

  if p_next_status not in ('cleaning', 'available') then
    raise exception 'invalid_release_status'
      using detail = format('Invalid next status %s; expected cleaning or available.', p_next_status);
  end if;

  update public.workspaces
  set last_seen_at = v_now
  where id = p_workspace_id and kind = 'demo';

  if not found then
    raise exception 'workspace_not_found'
      using detail = format('Demo workspace %s not found.', p_workspace_id);
  end if;

  select * into v_bed
  from public.beds
  where workspace_id = p_workspace_id and id = p_bed_id
  for update;

  if not found then
    raise exception 'bed_unavailable'
      using detail = format('Bed %s not found.', p_bed_id);
  end if;

  if v_bed.assigned_patient_id is not null then
    update public.patients
    set status = 'discharged',
        assigned_bed_id = null
    where workspace_id = p_workspace_id and id = v_bed.assigned_patient_id;
  end if;

  update public.allocations
  set released_at = v_now
  where workspace_id = p_workspace_id
    and bed_id = p_bed_id
    and released_at is null;

  update public.beds
  set status = p_next_status,
      assigned_patient_id = null,
      updated_at = v_now
  where workspace_id = p_workspace_id and id = p_bed_id;

  insert into public.activity_events (
    workspace_id, id, type, summary, actor, timestamp,
    patient_id, bed_id, department_id
  )
  values (
    p_workspace_id,
    v_act_id,
    'bed_released',
    format('Bed %s released (%s).', v_bed.code, p_next_status),
    coalesce(p_actor, 'Ward Nurse'),
    v_now,
    v_bed.assigned_patient_id,
    v_bed.id,
    v_bed.department_id
  );
end;
$$;

-- 5. Row Level Security & Least-Privilege Grants ----------------------------

alter table public.workspaces enable row level security;
alter table public.departments enable row level security;
alter table public.beds enable row level security;
alter table public.patients enable row level security;
alter table public.allocations enable row level security;
alter table public.activity_events enable row level security;

revoke all on public.workspaces from public, anon, authenticated;
revoke all on public.departments from public, anon, authenticated;
revoke all on public.beds from public, anon, authenticated;
revoke all on public.patients from public, anon, authenticated;
revoke all on public.allocations from public, anon, authenticated;
revoke all on public.activity_events from public, anon, authenticated;

grant select, insert, update, delete on public.workspaces to service_role;
grant select, insert, update, delete on public.departments to service_role;
grant select, insert, update, delete on public.beds to service_role;
grant select, insert, update, delete on public.patients to service_role;
grant select, insert, update, delete on public.allocations to service_role;
grant select, insert, update, delete on public.activity_events to service_role;

revoke execute on function public._clone_template_into_workspace(text) from public, anon, authenticated;
revoke execute on function public.create_workspace() from public, anon, authenticated;
revoke execute on function public.reset_workspace(text) from public, anon, authenticated;
revoke execute on function public.allocate_bed(text, text, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.release_bed(text, text, text, text) from public, anon, authenticated;

grant execute on function public.create_workspace() to service_role;
grant execute on function public.reset_workspace(text) to service_role;
grant execute on function public.allocate_bed(text, text, text, text, text, integer) to service_role;
grant execute on function public.release_bed(text, text, text, text) to service_role;

notify pgrst, 'reload schema';
