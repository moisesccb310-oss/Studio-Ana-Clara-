-- ============================================================================
-- Studio Ana Clara — Supabase Database Schema (Production-Ready + RLS)
-- Project: studio-ana-clara (jvalqhfhhswkvyfxgbtr)
--
-- Como aplicar:
-- 1. Abra o Supabase Dashboard -> SQL Editor -> New query
-- 2. Cole todo este arquivo e clique em "Run"
-- ============================================================================

-- 1. Extensions & Private Schema (nao exposto na Data API)
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create table if not exists private.admin_config (
  id smallint primary key default 1 check (id = 1),
  pin_hash text not null,
  updated_at timestamptz not null default now()
);

-- PIN inicial padrao: 2026 (pode ser alterado pelo Painel CEO)
insert into private.admin_config (id, pin_hash)
values (1, extensions.crypt('2026', extensions.gen_salt('bf')))
on conflict (id) do nothing;

-- ============================================================================
-- 2. Public Tables
-- ============================================================================

create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null check (category in ('unhas', 'cilios', 'combos')),
  price numeric(10, 2) not null check (price > 0),
  duration integer not null default 45 check (duration > 0),
  badge text not null default '',
  is_save boolean not null default false,
  description text not null default '',
  active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.coupons (
  code text primary key,
  percent integer not null check (percent >= 1 and percent <= 80),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id text primary key,
  client_name text not null,
  client_phone text not null default '',
  neighborhood text not null,
  booking_date date not null,
  booking_time text not null,
  notes text not null default '',
  services jsonb not null default '[]'::jsonb,
  duration integer not null default 0,
  subtotal numeric(10, 2) not null default 0,
  discount numeric(10, 2) not null default 0,
  coupon text,
  total numeric(10, 2) not null default 0,
  status text not null default 'pendente'
    check (status in ('pendente', 'confirmado', 'concluido', 'cancelado')),
  created_at timestamptz not null default now()
);

-- Indexes for fast storefront and CEO dashboard queries
create index if not exists idx_services_active_sort on public.services (active, sort_order);
create index if not exists idx_bookings_created_at on public.bookings (created_at desc);
create index if not exists idx_bookings_status on public.bookings (status);

-- ============================================================================
-- 3. Row Level Security (RLS) & Explicit Grants
-- ============================================================================

alter table public.services enable row level security;
alter table public.coupons enable row level security;
alter table public.bookings enable row level security;

-- Explicit minimal grants for public (anon) role
revoke all on public.services from anon, authenticated;
revoke all on public.coupons from anon, authenticated;
revoke all on public.bookings from anon, authenticated;

grant select on public.services to anon, authenticated;
grant select on public.coupons to anon, authenticated;
grant insert on public.bookings to anon, authenticated;

-- RLS Policies (usando TO anon, authenticated — nunca auth.role())
drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services"
  on public.services for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Public can read active coupons" on public.coupons;
create policy "Public can read active coupons"
  on public.coupons for select
  to anon, authenticated
  using (active = true);

drop policy if exists "Public can create bookings" on public.bookings;
create policy "Public can create bookings"
  on public.bookings for insert
  to anon, authenticated
  with check (
    char_length(trim(client_name)) >= 2
    and char_length(trim(neighborhood)) >= 2
    and total >= 0
    and status = 'pendente'
  );

-- ============================================================================
-- 4. Seed Initial Data (Catalogo Real Studio Ana Clara + Cupom BEMVINDA10)
-- ============================================================================

insert into public.services (id, name, category, price, duration, badge, is_save, description, active, sort_order)
values
  ('mao-completa', 'Mão completa', 'unhas', 25, 45, 'Clássico', false, 'Cutilagem cuidadosa, lixamento técnico, hidratação e esmaltação com acabamento impecável.', true, 10),
  ('pe-completo', 'Pé completo', 'unhas', 25, 45, 'Bem-estar', false, 'Cutilagem completa, cuidados com os pés e esmaltação duradoura no conforto da sua casa.', true, 20),
  ('pe-e-mao', 'Pé + mão', 'combos', 45, 85, 'Mais pedido • Economize R$ 5', true, 'Combo completo de manicure e pedicure (cutícula + esmaltação) com valor especial.', true, 30),
  ('so-esmaltacao-maos', 'Só esmaltação (mãos)', 'unhas', 15, 25, 'Express', false, 'Troca rápida de esmalte nas mãos com brilho intenso e limpeza perfeita das bordas.', true, 40),
  ('so-esmaltacao-pes', 'Só esmaltação (pés)', 'unhas', 15, 25, 'Express', false, 'Renovação da esmaltação nos pés para manter o visual sempre impecável.', true, 50),
  ('cilios-tufinho', 'Cílios tufinho', 'cilios', 30, 40, 'Destaque', false, 'Aplicação delicada de cílios tufinho para realçar o olhar com volume natural e leveza.', true, 60),
  ('combo-beleza-completa', 'Combo VIP: Pé + Mão + Cílios', 'combos', 70, 120, 'VIP • Economize R$ 10', true, 'Experiência completa de beleza a domicílio: manicure, pedicure e cílios tufinho em um só atendimento.', true, 70)
on conflict (id) do nothing;

insert into public.coupons (code, percent, active)
values ('BEMVINDA10', 10, true)
on conflict (code) do nothing;

-- ============================================================================
-- 5. Server-Validated CEO Panel RPC Functions (PIN checked inside Postgres)
-- ============================================================================

create or replace function private.assert_ceo_pin(p_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash from private.admin_config where id = 1;
  if v_hash is null or p_pin is null or extensions.crypt(p_pin, v_hash) <> v_hash then
    raise exception 'PIN executivo invalido' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.ceo_verify_pin(p_pin text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash from private.admin_config where id = 1;
  return v_hash is not null and p_pin is not null and extensions.crypt(p_pin, v_hash) = v_hash;
end;
$$;

create or replace function public.ceo_get_dashboard_data(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  return jsonb_build_object(
    'services', coalesce((select jsonb_agg(s order by s.sort_order, s.created_at) from public.services s), '[]'::jsonb),
    'bookings', coalesce((select jsonb_agg(b order by b.created_at desc) from public.bookings b), '[]'::jsonb),
    'coupons', coalesce((select jsonb_agg(c order by c.created_at desc) from public.coupons c), '[]'::jsonb)
  );
end;
$$;

create or replace function public.ceo_update_booking_status(p_pin text, p_booking_id text, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  update public.bookings set status = p_status where id = p_booking_id;
end;
$$;

create or replace function public.ceo_delete_booking(p_pin text, p_booking_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  delete from public.bookings where id = p_booking_id;
end;
$$;

create or replace function public.ceo_upsert_service(
  p_pin text,
  p_id text,
  p_name text,
  p_category text,
  p_price numeric,
  p_duration integer,
  p_badge text,
  p_description text,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  insert into public.services (id, name, category, price, duration, badge, description, active)
  values (p_id, p_name, p_category, p_price, p_duration, coalesce(p_badge, ''), coalesce(p_description, ''), coalesce(p_active, true))
  on conflict (id) do update set
    name = excluded.name,
    category = excluded.category,
    price = excluded.price,
    duration = excluded.duration,
    active = excluded.active;
end;
$$;

create or replace function public.ceo_upsert_coupon(p_pin text, p_code text, p_percent integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  insert into public.coupons (code, percent, active)
  values (upper(trim(p_code)), p_percent, true)
  on conflict (code) do update set
    percent = excluded.percent,
    active = true;
end;
$$;

create or replace function public.ceo_delete_coupon(p_pin text, p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_pin);
  delete from public.coupons where code = upper(trim(p_code));
end;
$$;

create or replace function public.ceo_change_pin(p_current_pin text, p_new_pin text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_ceo_pin(p_current_pin);
  if char_length(trim(p_new_pin)) < 4 then
    raise exception 'O novo PIN deve ter pelo menos 4 digitos';
  end if;
  update private.admin_config
  set pin_hash = extensions.crypt(trim(p_new_pin), extensions.gen_salt('bf')),
      updated_at = now()
  where id = 1;
end;
$$;

grant execute on function public.ceo_verify_pin(text) to anon, authenticated;
grant execute on function public.ceo_get_dashboard_data(text) to anon, authenticated;
grant execute on function public.ceo_update_booking_status(text, text, text) to anon, authenticated;
grant execute on function public.ceo_delete_booking(text, text) to anon, authenticated;
grant execute on function public.ceo_upsert_service(text, text, text, text, numeric, integer, text, text, boolean) to anon, authenticated;
grant execute on function public.ceo_upsert_coupon(text, text, integer) to anon, authenticated;
grant execute on function public.ceo_delete_coupon(text, text) to anon, authenticated;
grant execute on function public.ceo_change_pin(text, text) to anon, authenticated;
