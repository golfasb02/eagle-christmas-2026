
-- =====================================================
-- EAGLE GROUP - CHRISTMAS 2026
-- Database Setup - Version 2
-- =====================================================

create extension if not exists pgcrypto;

-- =====================================================
-- 1. GAME ROUNDS
-- =====================================================

create table if not exists public.game_rounds (
    id uuid primary key default gen_random_uuid(),

    round_name text not null default 'CHRISTMAS 2026',

    max_players integer not null
        check (max_players > 0),

    winner_count integer not null
        check (
            winner_count >= 0
            and winner_count <= max_players
        ),

    issued_count integer not null default 0
        check (
            issued_count >= 0
            and issued_count <= max_players
        ),

    winner_positions integer[] not null default '{}',

    winner_prize_numbers integer[] not null default '{}',

    status text not null default 'open'
        check (status in ('open', 'closed')),

    created_at timestamptz not null default now(),

    closed_at timestamptz
);

-- Only one active round at a time
create unique index if not exists
    one_open_game_round
on public.game_rounds (status)
where status = 'open';


-- =====================================================
-- 2. GAME CARDS
-- =====================================================

create table if not exists public.game_cards (
    id uuid primary key default gen_random_uuid(),

    round_id uuid not null
        references public.game_rounds(id),

    card_number integer not null,

    prize_number integer,

    created_at timestamptz not null default now(),

    unique (round_id, card_number),

    unique (round_id, prize_number),

    check (card_number > 0),

    check (
        prize_number is null
        or prize_number > 0
    )
);


-- =====================================================
-- 3. ENABLE ROW LEVEL SECURITY
-- =====================================================

alter table public.game_rounds
enable row level security;

alter table public.game_cards
enable row level security;

-- No public access to tables.
-- Server functions will use Supabase service_role.


-- =====================================================
-- 4. CREATE NEW GAME ROUND
-- =====================================================

create or replace function public.admin_create_round(
    p_max_players integer,
    p_winner_count integer,
    p_round_name text default 'CHRISTMAS 2026'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_round_id uuid;
    v_positions integer[];
    v_prizes integer[];
begin

    if p_max_players <= 0 then
        raise exception 'Invalid player limit';
    end if;

    if p_winner_count < 0
       or p_winner_count > p_max_players then
        raise exception 'Invalid winner count';
    end if;

    -- Randomly select winning card positions
    with selected as (
        select s.card_no
        from generate_series(
            1,
            p_max_players
        ) as s(card_no)
        order by gen_random_uuid()
        limit p_winner_count
    ),
    numbered as (
        select
            card_no,
            row_number() over (
                order by gen_random_uuid()
            )::integer as prize_no
        from selected
    )
    select
        coalesce(
            array_agg(card_no order by card_no),
            '{}'
        ),
        coalesce(
            array_agg(prize_no order by card_no),
            '{}'
        )
    into v_positions, v_prizes
    from numbered;

    insert into public.game_rounds (
        round_name,
        max_players,
        winner_count,
        winner_positions,
        winner_prize_numbers,
        status
    )
    values (
        coalesce(
            nullif(trim(p_round_name), ''),
            'CHRISTMAS 2026'
        ),
        p_max_players,
        p_winner_count,
        v_positions,
        v_prizes,
        'open'
    )
    returning id into v_round_id;

    return jsonb_build_object(
        'success', true,
        'round_id', v_round_id,
        'max_players', p_max_players,
        'winner_count', p_winner_count,
        'status', 'open'
    );

end;
$$;


-- =====================================================
-- 5. ISSUE GAME CARD
-- =====================================================

create or replace function public.claim_game_card(
    p_round_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_round public.game_rounds%rowtype;
    v_card_number integer;
    v_prize_number integer;
    v_card_id uuid;
    v_round_complete boolean;
    v_index integer;
begin

    -- Lock round to prevent simultaneous over-issuing
    select *
    into v_round
    from public.game_rounds
    where id = p_round_id
    for update;

    if not found then
        return jsonb_build_object(
            'success', false,
            'message', 'ไม่พบรอบเกมนี้'
        );
    end if;

    if v_round.status <> 'open' then
        return jsonb_build_object(
            'success', false,
            'message', 'รอบนี้ปิดรับผู้เล่นแล้ว'
        );
    end if;

    if v_round.issued_count >= v_round.max_players then
        return jsonb_build_object(
            'success', false,
            'message', 'ผู้เล่นครบจำนวนแล้ว'
        );
    end if;

    -- Assign next card number
    v_card_number := v_round.issued_count + 1;

    -- Check whether this card is a winner
    v_index := array_position(
        v_round.winner_positions,
        v_card_number
    );

    if v_index is not null then
        v_prize_number :=
            v_round.winner_prize_numbers[v_index];
    else
        v_prize_number := null;
    end if;

    -- Save card result
    insert into public.game_cards (
        round_id,
        card_number,
        prize_number
    )
    values (
        p_round_id,
        v_card_number,
        v_prize_number
    )
    returning id into v_card_id;

    -- Update round count
    update public.game_rounds
    set
        issued_count = v_card_number,
        status = case
            when v_card_number >= max_players
            then 'closed'
            else 'open'
        end,
        closed_at = case
            when v_card_number >= max_players
            then now()
            else null
        end
    where id = p_round_id;

    v_round_complete :=
        v_card_number >= v_round.max_players;

    return jsonb_build_object(
        'success', true,
        'card_id', v_card_id,
        'card_number', v_card_number,
        'is_winner', v_prize_number is not null,
        'prize_number', v_prize_number,
        'round_complete', v_round_complete,
        'message', case
            when v_prize_number is not null
            then 'ยินดีด้วย คุณได้รับรางวัล!'
            else 'ขอบคุณที่ร่วมสนุก'
        end
    );

end;
$$;


-- =====================================================
-- 6. SECURE DATABASE FUNCTIONS
-- =====================================================

revoke all on function public.admin_create_round(
    integer,
    integer,
    text
) from public, anon, authenticated;

revoke all on function public.claim_game_card(
    uuid
) from public, anon, authenticated;

grant execute on function public.admin_create_round(
    integer,
    integer,
    text
) to service_role;

grant execute on function public.claim_game_card(
    uuid
) to service_role;


-- =====================================================
-- 7. DATABASE ACCESS
-- =====================================================

grant all on public.game_rounds
to service_role;

grant all on public.game_cards
to service_role;


-- =====================================================
-- CHRISTMAS 2026 - DATABASE SETUP COMPLETE
-- =====================================================
