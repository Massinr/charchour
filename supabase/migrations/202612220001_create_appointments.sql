create extension if not exists pgcrypto;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (char_length(client_name) between 2 and 80),
  client_phone text not null check (char_length(client_phone) between 7 and 24),
  service text not null check (service in ('The classic cut', 'Skin and ritual', 'Beard trim')),
  appointment_date date not null,
  appointment_time time without time zone not null,
  duration_minutes integer not null default 60 check (duration_minutes = 60),
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint appointments_one_client_per_hour unique (appointment_date, appointment_time),
  constraint appointments_shop_hours check (
    appointment_time >= time '11:00' and appointment_time <= time '22:00'
  )
);

alter table public.appointments enable row level security;
revoke all on table public.appointments from anon, authenticated;
