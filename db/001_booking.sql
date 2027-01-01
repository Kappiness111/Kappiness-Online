-- Kappiness Online: accounts, psychologists, bookings, payment screenshots and messages.
-- Everything lives in its own schema. Supabase's public API can't reach it, and no table
-- in "public" is read or changed. Only the site's server connects.
create schema if not exists kappi;
revoke all on schema kappi from public;

create table kappi.psychologists (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  native_name text[],
  title text not null,
  type text not null,
  qualification text not null,
  experience_years int not null check (experience_years >= 0),
  fee_inr int not null check (fee_inr > 0),
  languages text[] not null,
  concerns text[] not null,
  approach text[] not null,
  intro text not null,
  about text not null,
  photo_url text,
  intro_audio jsonb,
  -- Start hours in India time. days_off: 0 = Sunday.
  first_hour int not null check (first_hour between 0 and 23),
  last_hour int not null check (last_hour between 0 and 23),
  start_minute int not null default 0 check (start_minute between 0 and 59),
  days_off int[] not null default '{}',
  accepting boolean not null default true,
  -- Two people sharing a room would let one client walk into another's session.
  meet_room text unique,
  google_token text, -- encrypted by the server before it is saved
  position serial
);

create table kappi.users (
  id uuid primary key,
  role text not null check (role in ('client', 'psychologist', 'team')),
  name text not null,
  email text not null unique check (email = lower(email)),
  phone text,
  slug text unique references kappi.psychologists (slug),
  password text not null, -- salted scrypt hash
  created_at timestamptz not null default now(),
  check ((role = 'psychologist') = (slug is not null))
);

create table kappi.sessions (
  hash text primary key, -- of the login cookie, never the cookie itself
  user_id uuid not null references kappi.users (id) on delete cascade,
  expires_at timestamptz not null
);
create index on kappi.sessions (user_id);

create table kappi.login_tries (email text not null, at timestamptz not null);
create index on kappi.login_tries (email, at);

create table kappi.oauth_states (
  key text primary key,
  user_id uuid not null references kappi.users (id) on delete cascade,
  expires_at timestamptz not null
);

create table kappi.bookings (
  id uuid primary key,
  reference text not null unique,
  status text not null check (status in ('pending_payment', 'payment_review', 'confirmed', 'expired', 'paid_slot_lost')),
  client_id uuid not null references kappi.users (id),
  client_name text not null,
  client_email text not null,
  client_phone text not null,
  slug text not null references kappi.psychologists (slug),
  starts_at timestamptz not null,
  duration_minutes int not null,
  fee_inr int not null,
  concern text,
  note text check (char_length(note) <= 500),
  hold_expires_at timestamptz not null,
  slot_lost boolean not null default false,
  rejection text,
  receipt_number text unique,
  receipt_at timestamptz,
  meet_url text,
  calendar_event_id text,
  calendar_tried_at timestamptz,
  calendar_failed boolean not null default false,
  created_at timestamptz not null default now(),
  check (status <> 'confirmed' or receipt_number is not null)
);
-- The last word on double booking: one live booking per psychologist and time.
create unique index one_booking_per_slot on kappi.bookings (slug, starts_at)
  where status in ('pending_payment', 'payment_review', 'confirmed') and not slot_lost;
create index on kappi.bookings (client_id);
create index on kappi.bookings (status, starts_at);

create table kappi.proofs (
  booking_id uuid primary key references kappi.bookings (id) on delete cascade,
  type text not null,
  hash text not null,
  bytes bytea not null check (octet_length(bytes) <= 5242880),
  sent_at timestamptz not null
);
create index on kappi.proofs (hash);

create table kappi.messages (
  id uuid primary key,
  seq bigserial,
  booking_id uuid not null references kappi.bookings (id) on delete cascade,
  kind text not null check (kind in ('confirmed', 'link', 'hour', 'now')),
  status text not null check (status in ('queued', 'manual', 'sent')),
  attempts int not null default 0,
  claimed_at timestamptz,
  created_at timestamptz not null,
  unique (booking_id, kind)
);
create index on kappi.messages (status);

create table kappi.counters (name text primary key, value int not null);

-- A second lock on the door, should this schema ever be exposed by mistake.
alter table kappi.psychologists enable row level security;
alter table kappi.users enable row level security;
alter table kappi.sessions enable row level security;
alter table kappi.login_tries enable row level security;
alter table kappi.oauth_states enable row level security;
alter table kappi.bookings enable row level security;
alter table kappi.proofs enable row level security;
alter table kappi.messages enable row level security;
alter table kappi.counters enable row level security;
