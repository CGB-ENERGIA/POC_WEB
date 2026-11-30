-- Validade das fotos do PWA (24 h) e lixeira de 7 dias no painel.
--
-- Regra:
--   * Toda foto do app (galeria interna, inclusive as tiradas durante o preenchimento) vale 24 h a partir de quando
--     foi tirada. Depois disso some de todos os celulares (galeria e registros em andamento).
--   * A cópia na nuvem (bucket galeria-fotos) fica mais 7 dias: é a lixeira, visível só para os administradores.
--   * Um administrador pode "devolver ao celular": a foto volta a valer por mais 24 h (tabela galeria_liberacoes).
--   * Fotos que já existiam quando a regra entrou ganham 24 h a partir de galeria_validade_config.inicio
--     (transição: nada some de uma vez no momento da implantação).
--
-- O id da foto começa pelo instante em que foi tirada (epoch ms, horário do servidor): "1764590000000-ab12c".

-- Início da regra: gravado no momento em que esta migração é aplicada. Enquanto o app não conhece esta data,
-- ele não esconde nem apaga nenhuma foto.
create table if not exists public.galeria_validade_config (
  id      boolean primary key default true check (id),
  inicio  timestamptz not null default now()
);
insert into public.galeria_validade_config (id) values (true) on conflict (id) do nothing;

alter table public.galeria_validade_config enable row level security;
drop policy if exists galeria_validade_config_read on public.galeria_validade_config;
create policy galeria_validade_config_read on public.galeria_validade_config
  for select to anon, authenticated using (true);

-- Fotos devolvidas ao celular por um administrador: valem até valida_ate.
create table if not exists public.galeria_liberacoes (
  foto_id       text primary key,
  matricula     text not null,
  valida_ate    timestamptz not null,
  liberada_por  text,
  liberada_em   timestamptz not null default now()
);
create index if not exists galeria_liberacoes_matricula_idx on public.galeria_liberacoes (matricula);

alter table public.galeria_liberacoes enable row level security;

-- O app lê as liberações da própria matrícula (sem login de usuário: anon).
drop policy if exists galeria_liberacoes_read on public.galeria_liberacoes;
create policy galeria_liberacoes_read on public.galeria_liberacoes
  for select to anon, authenticated using (true);

-- Só os administradores devolvem fotos.
drop policy if exists galeria_liberacoes_admin_write on public.galeria_liberacoes;
create policy galeria_liberacoes_admin_write on public.galeria_liberacoes
  for all to authenticated
  using (public.eh_admin_mestre(auth.email()))
  with check (public.eh_admin_mestre(auth.email()));

-- Fotos guardadas na nuvem (bucket galeria-fotos), para a página Lixeira do painel. Só administradores.
-- A conta de "venceu / apaga quando" é feita no painel com a mesma regra do app.
create or replace function public.lixeira_galeria()
returns table (nome text, matricula text, foto_id text, tamanho bigint, enviada_em timestamptz)
language plpgsql
stable
security definer
set search_path = public, storage
as $$
begin
  if not public.eh_admin_mestre(auth.email()) then
    raise exception 'Somente administradores' using errcode = '42501';
  end if;
  return query
    select o.name::text,
           split_part(o.name, '/', 1)::text,
           regexp_replace(split_part(o.name, '/', 2), '\.jpg$', '')::text,
           coalesce((o.metadata ->> 'size')::bigint, 0),
           o.created_at
    from storage.objects o
    where o.bucket_id = 'galeria-fotos'
      and o.name like '%/%.jpg'
    order by o.name; -- ordem fixa: o painel busca em páginas de 1000 (limite do PostgREST)
end;
$$;

revoke all on function public.lixeira_galeria() from public, anon;
grant execute on function public.lixeira_galeria() to authenticated;
