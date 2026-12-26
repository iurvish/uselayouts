-- Schema carried over from Supabase. Two things changed in the move:
--   * user ids reference neon_auth."user" instead of auth.users;
--   * there are no RLS policies. The browser no longer talks to the database,
--     so ownership is enforced in the route handlers under app/api.

-- Component catalog metadata (code/registry stay on filesystem for now).
create table public.components (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text,
  poster_url text,
  video_url text,
  dependencies text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index components_category_idx on public.components (category);

-- Auth-required copy tracking.
create table public.copy_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user" (id) on delete cascade,
  component_slug text not null,
  source text not null default 'cli',
  created_at timestamptz not null default now()
);

create index copy_events_user_id_idx on public.copy_events (user_id);
create index copy_events_component_slug_idx on public.copy_events (component_slug);

-- Aggregate of copy_events, so ranking never has to count the events table.
create table public.component_copy_counts (
  component_slug text primary key,
  copies bigint not null default 0,
  last_copied_at timestamptz not null default now()
);

create function public.bump_component_copy_count()
returns trigger
language plpgsql
as $$
begin
  insert into public.component_copy_counts as c (component_slug, copies, last_copied_at)
  values (new.component_slug, 1, new.created_at)
  on conflict (component_slug) do update
    set
      copies = c.copies + 1,
      last_copied_at = greatest(c.last_copied_at, excluded.last_copied_at);
  return new;
end;
$$;

create trigger copy_events_bump_counts
  after insert on public.copy_events
  for each row
  execute function public.bump_component_copy_count();

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  -- Null once the author deletes their account; the note is still worth having.
  user_id uuid references neon_auth."user" (id) on delete set null,
  -- Optional: the comment is the thing worth having, the face is a nicety.
  rating smallint check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 2000),
  path text,
  created_at timestamptz not null default now()
);

create index feedback_created_at_idx on public.feedback (created_at desc);
create index feedback_user_recent_idx on public.feedback (user_id, created_at desc);

-- One person gets one say per fortnight.
create function public.enforce_feedback_interval()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is null then
    return new;
  end if;

  -- Two submissions at once would each miss the other's uncommitted row.
  perform pg_advisory_xact_lock(hashtextextended('feedback:' || new.user_id::text, 0));

  if exists (
    select 1
    from public.feedback f
    where f.user_id = new.user_id
      and f.created_at > now() - interval '14 days'
  ) then
    raise exception 'feedback_rate_limited'
      using hint = 'One feedback per user every 14 days.';
  end if;

  return new;
end;
$$;

create trigger feedback_one_per_fortnight
  before insert on public.feedback
  for each row
  execute function public.enforce_feedback_interval();
