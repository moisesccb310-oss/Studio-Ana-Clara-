-- ============================================================================
-- Studio Ana Clara — Upgrade do Painel CEO para Supabase Auth (Email + Senha)
--
-- IMPORTANTE: Nenhuma senha fica salva neste arquivo!
-- 1. No Supabase Dashboard -> Authentication -> Users -> Add user -> Create new user
--    Cadastre o e-mail: moisesccb310@gmail.com e a senha desejada (marque "Auto Confirm User").
-- 2. Depois, abra o SQL Editor -> New query, cole este script e clique em "Run".
-- ============================================================================

-- 1. Lista privada de administradores autorizados (schema nao exposto na API)
create schema if not exists private;

create table if not exists private.admin_users (
  email text primary key,
  created_at timestamptz not null default now()
);

insert into private.admin_users (email)
values ('moisesccb310@gmail.com')
on conflict (email) do nothing;

-- Funcao interna para verificar se o usuario autenticado e administrador
create or replace function private.is_ceo_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from private.admin_users u
      where lower(u.email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    );
$$;

-- 2. Remover antigas funcoes de PIN (substituidas por Supabase Auth real)
drop function if exists public.ceo_verify_pin(text);
drop function if exists public.ceo_get_dashboard_data(text);
drop function if exists public.ceo_update_booking_status(text, text, text);
drop function if exists public.ceo_delete_booking(text, text);
drop function if exists public.ceo_upsert_service(text, text, text, text, numeric, integer, text, text, boolean);
drop function if exists public.ceo_upsert_coupon(text, text, integer);
drop function if exists public.ceo_delete_coupon(text, text);
drop function if exists public.ceo_change_pin(text, text);
drop function if exists private.assert_ceo_pin(text);

-- 3. Permissoes explicitas para role authenticated (controladas por RLS abaixo)
grant select, insert, update, delete on public.services to authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;

-- 4. Politicas RLS exclusivas para o Admin autenticado
drop policy if exists "CEO admin full access on services" on public.services;
create policy "CEO admin full access on services"
  on public.services for all
  to authenticated
  using (private.is_ceo_admin())
  with check (private.is_ceo_admin());

drop policy if exists "CEO admin full access on coupons" on public.coupons;
create policy "CEO admin full access on coupons"
  on public.coupons for all
  to authenticated
  using (private.is_ceo_admin())
  with check (private.is_ceo_admin());

drop policy if exists "CEO admin full access on bookings" on public.bookings;
create policy "CEO admin full access on bookings"
  on public.bookings for all
  to authenticated
  using (private.is_ceo_admin())
  with check (private.is_ceo_admin());
