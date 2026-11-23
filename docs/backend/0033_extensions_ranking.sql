-- Copyright 2026 Scrakk Studio — fork Leand Shell, modificado por Leand
-- SPDX-License-Identifier: Apache-2.0
--
-- 0033 — Ranking del feed de extensiones.
--
-- El RPC de búsqueda pasa de orden fijo (rating → descargas) a modos
-- relevance / top / new / trending, con ventana de días para trending.
-- Se mantiene el resto del esquema tal cual: acá sólo entra lo que el feed
-- necesita para ordenar (señales editoriales, eventos y score bayesiano).

-- ── Columnas editoriales ──────────────────────────────────────────────────
alter table public.extensions
  add column if not exists featured boolean not null default false,
  add column if not exists pinned_until timestamptz,
  add column if not exists rank_weight numeric(6,2) not null default 0;

-- ── Eventos (trending) ────────────────────────────────────────────────────
create table if not exists public.extension_events (
  id uuid primary key default gen_random_uuid(),
  extension_id uuid not null references public.extensions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in ('install','view')),
  created_at timestamptz not null default now()
);
create index if not exists extension_events_ext_time_idx
  on public.extension_events (extension_id, created_at desc);

alter table public.extension_events enable row level security;

drop policy if exists "extension_events public select" on public.extension_events;
create policy "extension_events public select" on public.extension_events
  for select using (true);

-- ── Ranking compuesto ─────────────────────────────────────────────────────
-- Rating bayesiano: shrinkage hacia una prior de 4.0 con m=10 votos.
create or replace function public.extension_bayes_rating(
  p_avg numeric, p_count integer
) returns numeric language sql immutable as $$
  select (coalesce(p_avg,0) * coalesce(p_count,0) + 4.0 * 10.0)
         / (coalesce(p_count,0) + 10.0);
$$;

-- "Destacada automáticamente": señales reales, sin intervención del admin.
create or replace function public.extension_is_auto_featured(e public.extensions)
returns boolean language sql stable as $$
  select coalesce(e.rating_count,0) >= 20
     and coalesce(e.rating_avg,0) >= 4.5
     and coalesce(e.downloads,0) >= 100;
$$;

-- Score de tendencia: eventos (install pesa más que view) en los últimos días.
create or replace function public.extension_trend_score(
  p_extension_id uuid, p_days integer default 7
) returns numeric language sql stable as $$
  select coalesce((
    select sum(case when ev.event_type = 'install' then 3.0 else 1.0 end)
      from public.extension_events ev
     where ev.extension_id = p_extension_id
       and ev.created_at > now() - make_interval(days => greatest(1, p_days))
  ), 0);
$$;

-- ── Feed versionado ───────────────────────────────────────────────────────
-- Borrar la firma vieja de 4 args: si quedan DOS sobrecargas, PostgREST no
-- resuelve el rpc() y el catálogo sale vacío (la extensión "no aparece").
drop function if exists public.search_extensions(text, text, integer, integer);
create or replace function public.search_extensions(
  p_query text default null,
  p_category text default null,
  p_limit integer default 40,
  p_offset integer default 0,
  p_sort text default null,      -- relevance | top | new | trending
  p_days integer default 7
)
returns setof public.extensions
language sql stable as $$
  select e.*
  from public.extensions e
  where e.status = 'published'
    and (
      p_query is null or btrim(p_query) = ''
      or e.search_vector @@ websearch_to_tsquery('simple', p_query)
    )
    and (p_category is null or btrim(p_category) = '' or p_category = any (e.categories))
  order by
    -- Boost editorial (manual del admin + automático por señales).
    case
      when e.pinned_until is not null and e.pinned_until > now() then 1000
      when e.featured then 500
      when public.extension_is_auto_featured(e) then 100
      else 0
    end desc,
    coalesce(e.rank_weight, 0) desc,
    case
      when coalesce(p_sort,'') = 'new' then extract(epoch from e.created_at)
      when coalesce(p_sort,'') = 'trending'
        then public.extension_trend_score(e.id, p_days)
      when p_query is not null and btrim(p_query) <> ''
        then ts_rank(e.search_vector, websearch_to_tsquery('simple', p_query)) * 100
      else public.extension_bayes_rating(e.rating_avg, e.rating_count) * 10
           + ln(1 + coalesce(e.downloads,0)) * 2
           + extract(epoch from e.latest_release_at) / 1e9
    end desc,
    e.rating_avg desc,
    e.downloads desc
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
$$;

-- ── Permisos ──────────────────────────────────────────────────────────────
grant execute on function public.extension_bayes_rating(numeric, integer) to anon, authenticated;
grant execute on function public.extension_is_auto_featured(public.extensions) to anon, authenticated;
grant execute on function public.extension_trend_score(uuid, integer) to anon, authenticated;
grant execute on function public.search_extensions(text, text, integer, integer, text, integer) to anon, authenticated;
