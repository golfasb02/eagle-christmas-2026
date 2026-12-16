
-- ==========================================
-- EAGLE GROUP - CHRISTMAS 2026
-- Database Setup
-- ==========================================

create extension if not exists pgcrypto;

-- 1. Create players table
create table if not exists public.players (
    id uuid primary key default gen_random_uuid(),
    player_name text not null,
    created_at timestamptz default now()
);

-- 2. Create QR rewards table
create table if not exists public.qr_rewards (
    id uuid primary key default gen_random_uuid(),
    qr_code text unique not null,
    reward_name text not null,
    is_scratched boolean default false,
    scratched_by uuid references public.players(id),
    scratched_at timestamptz,
    created_at timestamptz default now()
);

-- 3. Enable Row Level Security
alter table public.players enable row level security;
alter table public.qr_rewards enable row level security;

-- 4. Allow public game access
create policy "Allow public insert players"
on public.players
for insert
to anon
with check (true);

create policy "Allow public read players"
on public.players
for select
to anon
using (true);

create policy "Allow public read rewards"
on public.qr_rewards
for select
to anon
using (true);

-- ==========================================
-- END OF SETUP
-- ==========================================
