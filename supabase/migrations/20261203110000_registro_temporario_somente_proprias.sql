-- Registro Temporário: cada usuário do painel vê só as próprias fotos; os administradores mestres veem todas.
--
-- Como se sabe a matrícula de uma conta:
--   1. matrícula vinda do portal (auth.users.app_metadata.portal_matricula, que só o servidor grava); se houver, vale ela;
--   2. senão, o vínculo cadastrado pelos administradores mestres (tabela vinculos_matricula).
-- Sem nenhuma das duas, a conta não vê foto alguma.

create table if not exists public.vinculos_matricula (
  user_id        uuid not null references auth.users (id) on delete cascade,
  matricula      text not null check (btrim(matricula) <> ''),
  vinculado_por  text,
  criado_em      timestamptz not null default now(),
  primary key (user_id, matricula)
);

alter table public.vinculos_matricula enable row level security;

drop policy if exists vinculos_matricula_read on public.vinculos_matricula;
create policy vinculos_matricula_read on public.vinculos_matricula
  for select to authenticated
  using (user_id = auth.uid() or public.eh_admin_mestre(auth.email()));

drop policy if exists vinculos_matricula_admin_write on public.vinculos_matricula;
create policy vinculos_matricula_admin_write on public.vinculos_matricula
  for all to authenticated
  using (public.eh_admin_mestre(auth.email()))
  with check (public.eh_admin_mestre(auth.email()));

-- Matrículas da conta logada, sem zeros à esquerda (é assim que se comparam).
create or replace function public.minhas_matriculas()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  with portal as (
    select ltrim(btrim(coalesce(auth.jwt() -> 'app_metadata' ->> 'portal_matricula', '')), '0') as m
  )
  select coalesce(array_agg(distinct t.m) filter (where t.m <> ''), '{}'::text[])
  from (
    select p.m from portal p
    union all
    select ltrim(btrim(v.matricula), '0')
    from public.vinculos_matricula v, portal p
    where v.user_id = auth.uid() and p.m = ''
  ) t;
$$;

revoke all on function public.minhas_matriculas() from public, anon;
grant execute on function public.minhas_matriculas() to authenticated;

create or replace function public.lixeira_galeria()
returns table (nome text, matricula text, foto_id text, tamanho bigint, enviada_em timestamptz)
language plpgsql
stable
security definer
set search_path = public, storage
as $$
declare
  v_tudo boolean;
  v_minhas text[];
begin
  if auth.uid() is null then
    raise exception 'Faça login para ver o registro temporário' using errcode = '42501';
  end if;
  v_tudo := public.eh_admin_mestre(auth.email());
  v_minhas := public.minhas_matriculas();
  return query
    select o.name::text,
           split_part(o.name, '/', 1)::text,
           regexp_replace(split_part(o.name, '/', 2), '\.jpg$', '')::text,
           coalesce((o.metadata ->> 'size')::bigint, 0),
           o.created_at
    from storage.objects o
    where o.bucket_id = 'galeria-fotos'
      and o.name like '%/%.jpg'
      and (v_tudo or ltrim(split_part(o.name, '/', 1), '0') = any (v_minhas))
    order by o.name; -- ordem fixa: o painel busca em páginas de 1000 (limite do PostgREST)
end;
$$;

revoke all on function public.lixeira_galeria() from public, anon;
grant execute on function public.lixeira_galeria() to authenticated;

-- Tela de vínculo (só administradores mestres): todas as contas, com a matrícula do portal e as vinculadas.
create or replace function public.contas_para_vinculo()
returns table (user_id uuid, email text, portal_matricula text, matriculas text[])
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.eh_admin_mestre(auth.email()) then
    raise exception 'Somente administradores' using errcode = '42501';
  end if;
  return query
    select u.id,
           u.email::text,
           nullif(btrim(coalesce(u.raw_app_meta_data ->> 'portal_matricula', '')), ''),
           coalesce((select array_agg(v.matricula order by v.matricula) from public.vinculos_matricula v where v.user_id = u.id), '{}'::text[])
    from auth.users u
    order by u.email;
end;
$$;

revoke all on function public.contas_para_vinculo() from public, anon;
grant execute on function public.contas_para_vinculo() to authenticated;
